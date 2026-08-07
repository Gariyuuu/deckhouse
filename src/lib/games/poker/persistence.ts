import "server-only";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { liveGameStates } from "@/lib/db/schema";
import type { PokerState } from "@/lib/games/poker/types";

export class StateConflictError extends Error {
  constructor() {
    super("Table state changed — please retry");
  }
}

export async function loadPokerState(roomId: string): Promise<{ state: PokerState; version: number } | null> {
  const row = await db.query.liveGameStates.findFirst({ where: eq(liveGameStates.roomId, roomId) });
  if (!row) return null;
  return { state: row.state as unknown as PokerState, version: row.version };
}

export async function initPokerState(roomId: string, state: PokerState) {
  await db
    .insert(liveGameStates)
    .values({ roomId, game: "poker", state: state as unknown as Record<string, unknown>, version: 1 })
    .onConflictDoUpdate({
      target: liveGameStates.roomId,
      set: { state: state as unknown as Record<string, unknown>, version: 1, updatedAt: new Date() },
    });
}

export async function savePokerState(roomId: string, state: PokerState, expectedVersion: number) {
  const result = await db
    .update(liveGameStates)
    .set({ state: state as unknown as Record<string, unknown>, version: expectedVersion + 1, updatedAt: new Date() })
    .where(and(eq(liveGameStates.roomId, roomId), eq(liveGameStates.version, expectedVersion)))
    .returning({ version: liveGameStates.version });

  if (result.length === 0) throw new StateConflictError();
  return result[0].version;
}
