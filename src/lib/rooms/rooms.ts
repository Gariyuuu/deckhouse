import "server-only";
import { customAlphabet } from "nanoid";
import { and, asc, desc, eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { gameRooms, roomMembers, users } from "@/lib/db/schema";
import type { GameId } from "@/lib/db/schema";
import { randomPersonas } from "@/lib/ai/personas";

const ROOM_CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no 0/O/1/I/L
const generateCode = customAlphabet(ROOM_CODE_ALPHABET, 5);

export interface CreateRoomInput {
  hostUserId: string;
  name: string;
  game: GameId;
  isPublic: boolean;
  maxPlayers: number;
  turnTimerSeconds: number;
  aiSeatsAllowed: boolean;
  spectatorsAllowed: boolean;
  theme: string;
}

export async function createRoom(input: CreateRoomInput) {
  let code = generateCode();
  // Extremely unlikely to collide, but guard anyway.
  for (let i = 0; i < 5; i++) {
    const existing = await db.query.gameRooms.findFirst({ where: eq(gameRooms.code, code) });
    if (!existing) break;
    code = generateCode();
  }

  const [room] = await db
    .insert(gameRooms)
    .values({
      code,
      name: input.name,
      game: input.game,
      hostUserId: input.hostUserId,
      isPublic: input.isPublic,
      maxPlayers: input.maxPlayers,
      turnTimerSeconds: input.turnTimerSeconds,
      aiSeatsAllowed: input.aiSeatsAllowed,
      spectatorsAllowed: input.spectatorsAllowed,
      theme: input.theme,
    })
    .returning();

  await db.insert(roomMembers).values({
    roomId: room.id,
    userId: input.hostUserId,
    seat: 0,
    isAi: false,
  });

  return room;
}

export async function getRoomByCode(code: string) {
  return db.query.gameRooms.findFirst({ where: eq(gameRooms.code, code.toUpperCase()) });
}

export async function getRoomMembers(roomId: string) {
  return db
    .select({
      id: roomMembers.id,
      seat: roomMembers.seat,
      isAi: roomMembers.isAi,
      aiPersonaId: roomMembers.aiPersonaId,
      isSpectator: roomMembers.isSpectator,
      userId: roomMembers.userId,
      username: users.username,
      displayName: users.displayName,
      avatarUrl: users.avatarUrl,
    })
    .from(roomMembers)
    .leftJoin(users, eq(users.id, roomMembers.userId))
    .where(eq(roomMembers.roomId, roomId))
    .orderBy(asc(roomMembers.seat));
}

export async function joinRoom(roomId: string, userId: string) {
  const room = await db.query.gameRooms.findFirst({ where: eq(gameRooms.id, roomId) });
  if (!room) throw new Error("Room not found");

  const existing = await db.query.roomMembers.findFirst({
    where: and(eq(roomMembers.roomId, roomId), eq(roomMembers.userId, userId)),
  });
  if (existing) return existing;

  const members = await getRoomMembers(roomId);
  if (members.length >= room.maxPlayers) throw new Error("Room is full");

  const takenSeats = new Set(members.map((m) => m.seat));
  let seat = 0;
  while (takenSeats.has(seat) && seat < room.maxPlayers) seat++;
  if (seat >= room.maxPlayers) throw new Error("Room is full");

  const [member] = await db.insert(roomMembers).values({ roomId, userId, seat }).returning();
  return member;
}

export async function fillAiSeats(roomId: string) {
  const room = await db.query.gameRooms.findFirst({ where: eq(gameRooms.id, roomId) });
  if (!room || !room.aiSeatsAllowed) return;

  const members = await getRoomMembers(roomId);
  const takenSeats = new Set(members.map((m) => m.seat));
  const openSeats: number[] = [];
  for (let s = 0; s < room.maxPlayers; s++) if (!takenSeats.has(s)) openSeats.push(s);
  if (openSeats.length === 0) return;

  const personas = randomPersonas(openSeats.length);
  for (let i = 0; i < openSeats.length; i++) {
    const persona = personas[i % personas.length];
    await db.insert(roomMembers).values({
      roomId,
      userId: null,
      seat: openSeats[i],
      isAi: true,
      aiPersonaId: persona.id,
    });
  }
}

export async function listPublicRooms(game?: GameId) {
  const rows = await db
    .select()
    .from(gameRooms)
    .where(
      game
        ? and(eq(gameRooms.isPublic, true), eq(gameRooms.game, game))
        : eq(gameRooms.isPublic, true)
    )
    .orderBy(desc(gameRooms.createdAt))
    .limit(50);
  return rows;
}
