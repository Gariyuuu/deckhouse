import { NextResponse } from "next/server";
import { and, eq, like } from "drizzle-orm";
import { z } from "zod";
import { requireProfile } from "@/lib/auth/current-user";
import { db, safeQuery } from "@/lib/db/client";
import { playerCosmetics } from "@/lib/db/schema";
import { TABLE_THEMES } from "@/lib/themes/table-themes";
import { tableThemeCosmeticId, themeIdFromCosmeticId } from "@/lib/themes/theme-cosmetics";

const bodySchema = z.object({
  themeId: z.enum(TABLE_THEMES.map((t) => t.id) as [string, ...string[]]),
});

export async function GET() {
  const profile = await requireProfile();
  const rows = await safeQuery(
    () =>
      db
        .select({ cosmeticId: playerCosmetics.cosmeticId })
        .from(playerCosmetics)
        .where(and(eq(playerCosmetics.userId, profile.id), eq(playerCosmetics.isFavorite, true), like(playerCosmetics.cosmeticId, "table-theme-%"))),
    [],
  );

  const themeIds = rows.map((r) => themeIdFromCosmeticId(r.cosmeticId)).filter((id): id is string => id !== null);
  return NextResponse.json({ favoriteThemeIds: themeIds });
}

export async function POST(req: Request) {
  const profile = await requireProfile();
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid theme" }, { status: 400 });
  }

  const cosmeticId = tableThemeCosmeticId(parsed.data.themeId);
  const existing = await db.query.playerCosmetics.findFirst({
    where: and(eq(playerCosmetics.userId, profile.id), eq(playerCosmetics.cosmeticId, cosmeticId)),
  });

  const nextFavorite = !existing?.isFavorite;

  await db
    .insert(playerCosmetics)
    .values({ userId: profile.id, cosmeticId, isFavorite: nextFavorite })
    .onConflictDoUpdate({
      target: [playerCosmetics.userId, playerCosmetics.cosmeticId],
      set: { isFavorite: nextFavorite },
    });

  return NextResponse.json({ ok: true, isFavorite: nextFavorite });
}
