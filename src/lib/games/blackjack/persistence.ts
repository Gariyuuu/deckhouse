import "server-only";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { liveGameStates } from "@/lib/db/schema";
import type { BlackjackState } from "@/lib/games/blackjack/types";
import { StateConflictError } from "@/lib/games/poker/persistence";

export { StateConflictError };

export async function loadBlackjackState(roomId: string): Promise<{ state: BlackjackState; version: number } | null> {
  const row = await db.query.liveGameStates.findFirst({ where: eq(liveGameStates.roomId, roomId) });
  if (!row) return null;
  return { state: row.state as unknown as BlackjackState, version: row.version };
}

export async function initBlackjackState(roomId: string, state: BlackjackState) {
  await db
    .insert(liveGameStates)
    .values({ roomId, game: "blackjack", state: state as unknown as Record<string, unknown>, version: 1 })
    .onConflictDoUpdate({
      target: liveGameStates.roomId,
      set: { state: state as unknown as Record<string, unknown>, version: 1, updatedAt: new Date() },
    });
}

export async function saveBlackjackState(roomId: string, state: BlackjackState, expectedVersion: number) {
  const result = await db
    .update(liveGameStates)
    .set({ state: state as unknown as Record<string, unknown>, version: expectedVersion + 1, updatedAt: new Date() })
    .where(and(eq(liveGameStates.roomId, roomId), eq(liveGameStates.version, expectedVersion)))
    .returning({ version: liveGameStates.version });

  if (result.length === 0) throw new StateConflictError();
  return result[0].version;
}
