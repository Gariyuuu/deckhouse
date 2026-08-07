import { NextResponse } from "next/server";
import { z } from "zod";
import { requireProfile } from "@/lib/auth/current-user";
import { getRoomByCode } from "@/lib/rooms/rooms";
import { performAction, BlackjackRuleError, StateConflictError } from "@/lib/games/blackjack/table-service";
import { rateLimit } from "@/lib/security/rate-limit";

const actionSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("hit") }),
  z.object({ type: z.literal("stand") }),
  z.object({ type: z.literal("double") }),
  z.object({ type: z.literal("split") }),
]);

export async function POST(req: Request, ctx: RouteContext<"/api/rooms/[code]/blackjack/action">) {
  const profile = await requireProfile();
  if (!rateLimit(`blackjack-action:${profile.id}`, 60, 60_000)) {
    return NextResponse.json({ error: "Slow down." }, { status: 429 });
  }

  const { code } = await ctx.params;
  const room = await getRoomByCode(code);
  if (!room) return NextResponse.json({ error: "Room not found" }, { status: 404 });

  const parsed = actionSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid action" }, { status: 400 });

  try {
    const state = await performAction(room.id, room.code, profile.id, parsed.data);
    return NextResponse.json({ state });
  } catch (err) {
    if (err instanceof BlackjackRuleError) return NextResponse.json({ error: err.message }, { status: 400 });
    if (err instanceof StateConflictError) return NextResponse.json({ error: err.message }, { status: 409 });
    throw err;
  }
}
