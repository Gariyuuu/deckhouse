import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { requireProfile } from "@/lib/auth/current-user";
import { db } from "@/lib/db/client";
import { notifications } from "@/lib/db/schema";

export async function POST(_req: Request, ctx: RouteContext<"/api/notifications/[id]/read">) {
  const profile = await requireProfile();
  const { id } = await ctx.params;
  await db
    .update(notifications)
    .set({ read: true })
    .where(and(eq(notifications.id, id), eq(notifications.userId, profile.id)));
  return NextResponse.json({ ok: true });
}
