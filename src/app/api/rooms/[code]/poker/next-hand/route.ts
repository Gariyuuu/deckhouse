import { NextResponse } from "next/server";
import { requireProfile } from "@/lib/auth/current-user";
import { getRoomByCode } from "@/lib/rooms/rooms";
import { startNextHand, PokerRuleError, StateConflictError } from "@/lib/games/poker/table-service";

export async function POST(_req: Request, ctx: RouteContext<"/api/rooms/[code]/poker/next-hand">) {
  const profile = await requireProfile();
  const { code } = await ctx.params;
  const room = await getRoomByCode(code);
  if (!room) return NextResponse.json({ error: "Room not found" }, { status: 404 });

  try {
    const state = await startNextHand(room.id, room.code, profile.id);
    return NextResponse.json({ state });
  } catch (err) {
    if (err instanceof PokerRuleError) return NextResponse.json({ error: err.message }, { status: 400 });
    if (err instanceof StateConflictError) return NextResponse.json({ error: err.message }, { status: 409 });
    throw err;
  }
}
