import { NextResponse } from "next/server";
import { requireProfile } from "@/lib/auth/current-user";
import { removeFriend } from "@/lib/social/friends";

export async function DELETE(_req: Request, ctx: RouteContext<"/api/friends/[id]">) {
  const profile = await requireProfile();
  const { id } = await ctx.params;
  await removeFriend(profile.id, id);
  return NextResponse.json({ ok: true });
}
