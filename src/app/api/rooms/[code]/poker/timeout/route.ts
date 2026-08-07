import { NextResponse } from "next/server";
import { requireProfile } from "@/lib/auth/current-user";
import { getRoomByCode } from "@/lib/rooms/rooms";
import { getRedactedStateForUser, performTimeout } from "@/lib/games/poker/table-service";
import { loadPokerState } from "@/lib/games/poker/persistence";

/** Any connected client can nudge a timed-out seat forward — first one to notice wins the race. */
export async function POST(_req: Request, ctx: RouteContext<"/api/rooms/[code]/poker/timeout">) {
  const profile = await requireProfile();
  const { code } = await ctx.params;
  const room = await getRoomByCode(code);
  if (!room) return NextResponse.json({ error: "Room not found" }, { status: 404 });

  const loaded = await loadPokerState(room.id);
  if (loaded?.state.currentSeat !== null && loaded?.state.currentSeat !== undefined) {
    await performTimeout(room.id, room.code, loaded.state.currentSeat);
  }

  const state = await getRedactedStateForUser(room.id, profile.id);
  return NextResponse.json({ state });
}
