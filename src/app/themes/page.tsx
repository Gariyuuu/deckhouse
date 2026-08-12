import { and, eq, like } from "drizzle-orm";
import { redirect } from "next/navigation";
import { getOrCreateProfile } from "@/lib/auth/current-user";
import { db, safeQuery } from "@/lib/db/client";
import { playerCosmetics } from "@/lib/db/schema";
import { themeIdFromCosmeticId } from "@/lib/themes/theme-cosmetics";
import { ThemesClient } from "./themes-client";
import { CustomBackground } from "./custom-background";

export default async function ThemesPage() {
  const profile = await getOrCreateProfile();
  if (!profile) redirect("/sign-in");

  const favoriteRows = await safeQuery(
    () =>
      db
        .select({ cosmeticId: playerCosmetics.cosmeticId })
        .from(playerCosmetics)
        .where(
          and(
            eq(playerCosmetics.userId, profile.id),
            eq(playerCosmetics.isFavorite, true),
            like(playerCosmetics.cosmeticId, "table-theme-%")
          )
        ),
    [],
  );
  const favoriteThemeIds = favoriteRows
    .map((r) => themeIdFromCosmeticId(r.cosmeticId))
    .filter((id): id is string => id !== null);

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-12">
      <h1 className="font-heading text-3xl font-bold">Themes</h1>
      <p className="mb-8 text-muted-foreground">
        Spin the wheel or pick directly — your backdrop shows up across the whole app, not just at the table. Purely cosmetic.
      </p>
      <ThemesClient initialThemeId={profile.equippedTableTheme} initialFavoriteThemeIds={favoriteThemeIds} />

      <div className="mt-10">
        <CustomBackground
          initialUrl={profile.customBackgroundUrl}
          initialEnabled={profile.useCustomBackground}
        />
      </div>
    </div>
  );
}
