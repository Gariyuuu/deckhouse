import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { requireProfile } from "@/lib/auth/current-user";
import { db } from "@/lib/db/client";
import { settings } from "@/lib/db/schema";

const bodySchema = z.object({
  autoSortCards: z.boolean(),
  pokerActionConfirmation: z.boolean(),
  turnTimerWarning: z.boolean(),
  animationSpeed: z.enum(["slow", "normal", "fast"]),
  musicVolume: z.number().min(0).max(100),
  sfxVolume: z.number().min(0).max(100),
  muteAll: z.boolean(),
  backgroundAnimation: z.boolean(),
  reducedMotion: z.boolean(),
  highContrast: z.boolean(),
  largeCards: z.boolean(),
  colorblindMode: z.boolean(),
});

export async function GET() {
  const profile = await requireProfile();
  const row =
    (await db.query.settings.findFirst({ where: eq(settings.userId, profile.id) })) ??
    (await db.insert(settings).values({ userId: profile.id }).returning())[0];
  return NextResponse.json({ settings: row });
}

export async function PATCH(req: Request) {
  const profile = await requireProfile();
  const parsed = bodySchema.partial().safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid settings" }, { status: 400 });
  }

  await db
    .insert(settings)
    .values({ userId: profile.id, ...parsed.data })
    .onConflictDoUpdate({ target: settings.userId, set: parsed.data });

  return NextResponse.json({ ok: true });
}
