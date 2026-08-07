import { NextResponse } from "next/server";
import { z } from "zod";
import { requireProfile } from "@/lib/auth/current-user";
import { respondToRequest } from "@/lib/social/friends";

const bodySchema = z.object({ accept: z.boolean() });

export async function POST(req: Request, ctx: RouteContext<"/api/friends/requests/[id]">) {
  const profile = await requireProfile();
  const { id } = await ctx.params;
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  try {
    await respondToRequest(profile.id, id, parsed.data.accept);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 400 });
  }
}
