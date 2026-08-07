import { NextResponse } from "next/server";
import { requireProfile } from "@/lib/auth/current-user";
import { getRoomByCode } from "@/lib/rooms/rooms";
import { startTable } from "@/lib/games/poker/table-service";
import { redactPokerState } from "@/lib/games/poker/redact";

export async function POST(_req: Request, ctx: RouteContext<"/api/rooms/[code]/poker/start">) {
  const profile = await requireProfile();
  const { code } = await ctx.params;
  const room = await getRoomByCode(code);
  if (!room) return NextResponse.json({ error: "Room not found" }, { status: 404 });
  if (room.game !== "poker") return NextResponse.json({ error: "Not a poker room" }, { status: 400 });
  if (room.hostUserId !== profile.id) {
    return NextResponse.json({ error: "Only the host can start the game" }, { status: 403 });
  }

  try {
    const state = await startTable(room.id, room.code);
    const seat = state.players.find((p) => p.userId === profile.id)?.seat ?? null;
    return NextResponse.json({ state: redactPokerState(state, seat) });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 400 });
  }
}
