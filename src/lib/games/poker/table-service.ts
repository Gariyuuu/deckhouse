import "server-only";
import { eq, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { gameRooms, playerGameStats, users } from "@/lib/db/schema";
import { getRoomMembers } from "@/lib/rooms/rooms";
import { getPersona } from "@/lib/ai/personas";
import { decidePokerAction } from "@/lib/ai/poker-ai";
import {
  createTable,
  seatPlayer,
  startHand,
  applyAction,
  applyTimeout,
  canStartHand,
  PokerRuleError,
} from "@/lib/games/poker/engine";
import type { PokerAction, PokerState } from "@/lib/games/poker/types";
import { loadPokerState, initPokerState, savePokerState, StateConflictError } from "@/lib/games/poker/persistence";
import { redactPokerState, type RedactedPokerState } from "@/lib/games/poker/redact";
import { publishRoomUpdate } from "@/lib/realtime/ably-server";

const STARTING_STACK = 1000;
const DEFAULT_SMALL_BLIND = 10;
const DEFAULT_BIG_BLIND = 20;
const MAX_AI_STEPS = 60;

export { PokerRuleError, StateConflictError };

function runAiTurns(state: PokerState): PokerState {
  let current = state;
  for (let i = 0; i < MAX_AI_STEPS; i++) {
    const isBettingPhase = ["preflop", "flop", "turn", "river"].includes(current.phase);
    const actingSeat = current.currentSeat;
    if (!isBettingPhase || actingSeat === null) break;
    const player = current.players[actingSeat];
    if (!player.isAi) break;

    const persona = getPersona(player.aiPersonaId ?? "mika");
    const action: PokerAction = decidePokerAction(current, actingSeat, persona);
    try {
      current = applyAction(current, actingSeat, action);
    } catch {
      // Should not happen with a well-formed AI, but never let a bad decision hang the table.
      current = applyAction(current, actingSeat, { type: "fold" });
    }
  }
  return current;
}

export async function startTable(roomId: string, roomCode: string): Promise<PokerState> {
  const room = await db.query.gameRooms.findFirst({ where: eq(gameRooms.id, roomId) });
  if (!room) throw new Error("Room not found");

  const members = await getRoomMembers(roomId);
  let state = createTable({
    maxPlayers: room.maxPlayers,
    smallBlind: DEFAULT_SMALL_BLIND,
    bigBlind: DEFAULT_BIG_BLIND,
    mode: members.filter((m) => !m.isSpectator).length === 2 ? "heads-up" : "cash",
    turnTimerSeconds: room.turnTimerSeconds,
  });

  for (const member of members) {
    if (member.isSpectator) continue;
    state = seatPlayer(state, member.seat, {
      userId: member.userId,
      isAi: member.isAi,
      aiPersonaId: member.aiPersonaId ?? undefined,
      displayName: member.isAi ? getPersona(member.aiPersonaId ?? "mika").name : (member.displayName ?? "Player"),
      avatarUrl: member.avatarUrl,
      buyIn: STARTING_STACK,
    });
  }

  if (!canStartHand(state)) throw new Error("Need at least 2 players to start");

  state = startHand(state);
  state = runAiTurns(state);

  await initPokerState(roomId, state);
  await db.update(gameRooms).set({ status: "in_progress" }).where(eq(gameRooms.id, roomId));
  await publishRoomUpdate(roomCode, "poker");

  return state;
}

function seatForUser(state: PokerState, userId: string): number | null {
  const player = state.players.find((p) => p.userId === userId);
  return player ? player.seat : null;
}

export async function getRedactedStateForUser(roomId: string, userId: string): Promise<RedactedPokerState | null> {
  const loaded = await loadPokerState(roomId);
  if (!loaded) return null;
  const seat = seatForUser(loaded.state, userId);
  return redactPokerState(loaded.state, seat);
}

async function persistAndBroadcast(roomId: string, roomCode: string, state: PokerState, version: number) {
  const wasComplete = state.phase === "hand-complete";
  await savePokerState(roomId, state, version);
  await publishRoomUpdate(roomCode, "poker");
  if (wasComplete) await recordHandCompletion(state);
}

export async function performAction(
  roomId: string,
  roomCode: string,
  userId: string,
  action: PokerAction
): Promise<RedactedPokerState> {
  const loaded = await loadPokerState(roomId);
  if (!loaded) throw new PokerRuleError("This table hasn't started yet");
  const seat = seatForUser(loaded.state, userId);
  if (seat === null) throw new PokerRuleError("You're not seated at this table");

  let state = applyAction(loaded.state, seat, action);
  state = runAiTurns(state);

  await persistAndBroadcast(roomId, roomCode, state, loaded.version);
  return redactPokerState(state, seat);
}

export async function performTimeout(roomId: string, roomCode: string, seat: number): Promise<void> {
  const loaded = await loadPokerState(roomId);
  if (!loaded) return;
  if (loaded.state.currentSeat !== seat) return;

  let state = applyTimeout(loaded.state, seat);
  if (state === loaded.state) return; // timeout not yet due, no-op
  state = runAiTurns(state);

  await persistAndBroadcast(roomId, roomCode, state, loaded.version);
}

export async function startNextHand(roomId: string, roomCode: string, userId: string): Promise<RedactedPokerState> {
  const loaded = await loadPokerState(roomId);
  if (!loaded) throw new PokerRuleError("This table hasn't started yet");
  if (loaded.state.phase !== "hand-complete") throw new PokerRuleError("The current hand isn't finished yet");
  if (!canStartHand(loaded.state)) throw new PokerRuleError("Not enough players with chips remain");

  let state = startHand(loaded.state);
  state = runAiTurns(state);

  await savePokerState(roomId, state, loaded.version);
  await publishRoomUpdate(roomCode, "poker");
  return redactPokerState(state, seatForUser(state, userId));
}

async function recordHandCompletion(state: PokerState) {
  const winnerSeats = new Set(state.winners.map((w) => w.seat));
  for (const player of state.players) {
    if (!player.userId || player.isAi) continue;
    const isWinner = winnerSeats.has(player.seat);
    const winAmount = state.winners.find((w) => w.seat === player.seat)?.amount ?? 0;
    const xpGain = 10 + (isWinner ? 25 + Math.min(50, Math.round(winAmount / 20)) : 0);

    await db
      .insert(playerGameStats)
      .values({
        userId: player.userId,
        game: "poker",
        gamesPlayed: 1,
        wins: isWinner ? 1 : 0,
        losses: isWinner ? 0 : 1,
        currentStreak: isWinner ? 1 : 0,
        longestStreak: isWinner ? 1 : 0,
        rating: isWinner ? 1016 : 996,
      })
      .onConflictDoUpdate({
        target: [playerGameStats.userId, playerGameStats.game],
        set: {
          gamesPlayed: sqlIncrement(playerGameStats.gamesPlayed, 1),
          wins: sqlIncrement(playerGameStats.wins, isWinner ? 1 : 0),
          losses: sqlIncrement(playerGameStats.losses, isWinner ? 0 : 1),
          rating: sqlIncrement(playerGameStats.rating, isWinner ? 16 : -4),
          currentStreak: isWinner ? sqlIncrement(playerGameStats.currentStreak, 1) : 0,
          updatedAt: new Date(),
        },
      });

    await db
      .update(users)
      .set({ xp: sqlIncrement(users.xp, xpGain), updatedAt: new Date() })
      .where(eq(users.id, player.userId));
  }
}

// Small helper so onConflictDoUpdate can express `column = column + delta`.
function sqlIncrement(column: { name: string }, delta: number) {
  return sql`${sql.identifier(column.name)} + ${delta}`;
}
