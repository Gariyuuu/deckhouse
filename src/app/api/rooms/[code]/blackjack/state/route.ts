import { NextResponse } from "next/server";
import { requireProfile } from "@/lib/auth/current-user";
import { getRoomByCode } from "@/lib/rooms/rooms";
import { getRedactedStateForUser } from "@/lib/games/blackjack/table-service";

export async function GET(_req: Request, ctx: RouteContext<"/api/rooms/[code]/blackjack/state">) {
  const profile = await requireProfile();
  const { code } = await ctx.params;
  const room = await getRoomByCode(code);
  if (!room) return NextResponse.json({ error: "Room not found" }, { status: 404 });

  const state = await getRedactedStateForUser(room.id, profile.id);
  if (!state) return NextResponse.json({ error: "Table hasn't started" }, { status: 404 });
  return NextResponse.json({ state, room });
}
