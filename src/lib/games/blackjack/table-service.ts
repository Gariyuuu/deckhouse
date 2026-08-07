import "server-only";
import { eq, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { gameRooms, playerGameStats, users } from "@/lib/db/schema";
import { getRoomMembers } from "@/lib/rooms/rooms";
import { getPersona } from "@/lib/ai/personas";
import { decideBlackjackAction } from "@/lib/ai/blackjack-ai";
import {
  createTable,
  seatPlayer,
  startRound,
  applyAction,
  applyTimeout,
  BlackjackRuleError,
} from "@/lib/games/blackjack/engine";
import type { BlackjackAction, BlackjackState } from "@/lib/games/blackjack/types";
import {
  loadBlackjackState,
  initBlackjackState,
  saveBlackjackState,
  StateConflictError,
} from "@/lib/games/blackjack/persistence";
import { redactBlackjackState, type RedactedBlackjackState } from "@/lib/games/blackjack/redact";
import { publishRoomUpdate } from "@/lib/realtime/ably-server";

const STARTING_STACK = 1000;
const DEFAULT_MIN_BET = 10;
const AI_BET = 25;
const MAX_AI_STEPS = 40;

export { BlackjackRuleError, StateConflictError };

function runAiTurns(state: BlackjackState): BlackjackState {
  let current = state;
  for (let i = 0; i < MAX_AI_STEPS; i++) {
    const actingSeat = current.currentSeat;
    if (current.phase !== "player-turns" || actingSeat === null) break;
    const player = current.players[actingSeat];
    if (!player.isAi) break;

    const hand = player.hands[player.activeHandIndex];
    const canDouble = hand.cards.length === 2 && player.stack >= hand.bet;
    const canSplit =
      hand.cards.length === 2 &&
      hand.cards[0].rank === hand.cards[1].rank &&
      player.hands.length === 1 &&
      player.stack >= hand.bet;

    const action = decideBlackjackAction(player, current.dealerCards[0], canDouble, canSplit);
    try {
      current = applyAction(current, actingSeat, action);
    } catch {
      current = applyAction(current, actingSeat, { type: "stand" });
    }
  }
  return current;
}

export async function ensureTable(roomId: string): Promise<BlackjackState> {
  const existing = await loadBlackjackState(roomId);
  if (existing) return existing.state;

  const room = await db.query.gameRooms.findFirst({ where: eq(gameRooms.id, roomId) });
  if (!room) throw new Error("Room not found");
  const members = await getRoomMembers(roomId);

  let state = createTable({ maxPlayers: room.maxPlayers, minBet: DEFAULT_MIN_BET, turnTimerSeconds: room.turnTimerSeconds });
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

  await initBlackjackState(roomId, state);
  await db.update(gameRooms).set({ status: "in_progress" }).where(eq(gameRooms.id, roomId));
  return state;
}

function seatForUser(state: BlackjackState, userId: string): number | null {
  const player = state.players.find((p) => p.userId === userId);
  return player ? player.seat : null;
}

export async function getRedactedStateForUser(roomId: string, userId: string): Promise<RedactedBlackjackState | null> {
  const loaded = await loadBlackjackState(roomId);
  if (!loaded) return null;
  return redactBlackjackState(loaded.state, seatForUser(loaded.state, userId));
}

export async function placeBetAndDeal(
  roomId: string,
  roomCode: string,
  userId: string,
  amount: number
): Promise<RedactedBlackjackState> {
  const loaded = await loadBlackjackState(roomId);
  if (!loaded) throw new BlackjackRuleError("This table hasn't started yet");
  const seat = seatForUser(loaded.state, userId);
  if (seat === null) throw new BlackjackRuleError("You're not seated at this table");
  if (loaded.state.phase !== "waiting" && loaded.state.phase !== "round-complete") {
    throw new BlackjackRuleError("A round is already in progress");
  }
  const player = loaded.state.players[seat];
  if (amount < loaded.state.minBet || amount > loaded.state.maxBet || amount > player.stack) {
    throw new BlackjackRuleError(`Bet must be between ${loaded.state.minBet} and ${Math.min(loaded.state.maxBet, player.stack)}`);
  }

  const bets: Record<number, number> = { [seat]: amount };
  for (const p of loaded.state.players) {
    if (p.status === "empty" || p.seat === seat) continue;
    if (p.isAi && p.stack >= AI_BET) bets[p.seat] = AI_BET;
  }

  let state = startRound(loaded.state, bets);
  state = runAiTurns(state);

  const wasComplete = state.phase === "round-complete";
  await saveBlackjackState(roomId, state, loaded.version);
  await publishRoomUpdate(roomCode, "blackjack");
  if (wasComplete) await recordRoundCompletion(state);

  return redactBlackjackState(state, seat);
}

export async function performAction(
  roomId: string,
  roomCode: string,
  userId: string,
  action: BlackjackAction
): Promise<RedactedBlackjackState> {
  const loaded = await loadBlackjackState(roomId);
  if (!loaded) throw new BlackjackRuleError("This table hasn't started yet");
  const seat = seatForUser(loaded.state, userId);
  if (seat === null) throw new BlackjackRuleError("You're not seated at this table");
  if (action.type === "bet") throw new BlackjackRuleError("Use the bet endpoint to start a round");

  let state = applyAction(loaded.state, seat, action);
  state = runAiTurns(state);

  const wasComplete = state.phase === "round-complete";
  await saveBlackjackState(roomId, state, loaded.version);
  await publishRoomUpdate(roomCode, "blackjack");
  if (wasComplete) await recordRoundCompletion(state);

  return redactBlackjackState(state, seat);
}

export async function performTimeout(roomId: string, roomCode: string, seat: number): Promise<void> {
  const loaded = await loadBlackjackState(roomId);
  if (!loaded || loaded.state.currentSeat !== seat) return;

  let state = applyTimeout(loaded.state, seat);
  if (state === loaded.state) return;
  state = runAiTurns(state);

  const wasComplete = state.phase === "round-complete";
  await saveBlackjackState(roomId, state, loaded.version);
  await publishRoomUpdate(roomCode, "blackjack");
  if (wasComplete) await recordRoundCompletion(state);
}

async function recordRoundCompletion(state: BlackjackState) {
  for (const player of state.players) {
    if (!player.userId || player.isAi || player.status !== "active") continue;
    const wins = player.hands.filter((h) => h.result === "win" || h.result === "blackjack-win").length;
    const blackjacks = player.hands.filter((h) => h.result === "blackjack-win").length;
    const pushes = player.hands.filter((h) => h.result === "push").length;
    const anyWin = wins > 0;
    const xpGain = 8 + wins * 6 + blackjacks * 10;

    await db
      .insert(playerGameStats)
      .values({
        userId: player.userId,
        game: "blackjack",
        gamesPlayed: 1,
        wins,
        losses: player.hands.length - wins - pushes,
        rating: anyWin ? 1010 : 998,
        extra: { blackjacks },
      })
      .onConflictDoUpdate({
        target: [playerGameStats.userId, playerGameStats.game],
        set: {
          gamesPlayed: sql`${playerGameStats.gamesPlayed} + 1`,
          wins: sql`${playerGameStats.wins} + ${wins}`,
          losses: sql`${playerGameStats.losses} + ${player.hands.length - wins - pushes}`,
          rating: sql`${playerGameStats.rating} + ${anyWin ? 10 : -2}`,
          updatedAt: new Date(),
        },
      });

    await db
      .update(users)
      .set({ xp: sql`${users.xp} + ${xpGain}`, updatedAt: new Date() })
      .where(eq(users.id, player.userId));
  }
}
