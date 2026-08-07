import { NextResponse } from "next/server";
import { requireProfile } from "@/lib/auth/current-user";
import { getRoomByCode } from "@/lib/rooms/rooms";
import { ensureTable } from "@/lib/games/blackjack/table-service";
import { redactBlackjackState } from "@/lib/games/blackjack/redact";

export async function POST(_req: Request, ctx: RouteContext<"/api/rooms/[code]/blackjack/start">) {
  const profile = await requireProfile();
  const { code } = await ctx.params;
  const room = await getRoomByCode(code);
  if (!room) return NextResponse.json({ error: "Room not found" }, { status: 404 });
  if (room.game !== "blackjack") return NextResponse.json({ error: "Not a blackjack room" }, { status: 400 });
  if (room.hostUserId !== profile.id) {
    return NextResponse.json({ error: "Only the host can start the table" }, { status: 403 });
  }

  const state = await ensureTable(room.id);
  const seat = state.players.find((p) => p.userId === profile.id)?.seat ?? null;
  return NextResponse.json({ state: redactBlackjackState(state, seat) });
}
