import { NextResponse } from "next/server";
import { z } from "zod";
import { requireProfile } from "@/lib/auth/current-user";
import { getRoomByCode } from "@/lib/rooms/rooms";
import { placeBetAndDeal, BlackjackRuleError, StateConflictError } from "@/lib/games/blackjack/table-service";
import { rateLimit } from "@/lib/security/rate-limit";

const bodySchema = z.object({ amount: z.number().int().positive() });

export async function POST(req: Request, ctx: RouteContext<"/api/rooms/[code]/blackjack/bet">) {
  const profile = await requireProfile();
  if (!rateLimit(`blackjack-bet:${profile.id}`, 30, 60_000)) {
    return NextResponse.json({ error: "Slow down." }, { status: 429 });
  }

  const { code } = await ctx.params;
  const room = await getRoomByCode(code);
  if (!room) return NextResponse.json({ error: "Room not found" }, { status: 404 });

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid bet" }, { status: 400 });

  try {
    const state = await placeBetAndDeal(room.id, room.code, profile.id, parsed.data.amount);
    return NextResponse.json({ state });
  } catch (err) {
    if (err instanceof BlackjackRuleError) return NextResponse.json({ error: err.message }, { status: 400 });
    if (err instanceof StateConflictError) return NextResponse.json({ error: err.message }, { status: 409 });
    throw err;
  }
}
