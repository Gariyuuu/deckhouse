import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { getOrCreateProfile } from "@/lib/auth/current-user";
import { db } from "@/lib/db/client";
import { settings as settingsTable } from "@/lib/db/schema";
import { SettingsForm } from "./settings-form";

export default async function SettingsPage() {
  const profile = await getOrCreateProfile();
  if (!profile) redirect("/sign-in");

  const existing = await db.query.settings.findFirst({ where: eq(settingsTable.userId, profile.id) });
  const row =
    existing ??
    (await db.insert(settingsTable).values({ userId: profile.id }).returning())[0];

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-12">
      <h1 className="mb-1 font-heading text-3xl font-bold">Settings</h1>
      <p className="mb-8 text-muted-foreground">Changes save automatically.</p>
      <SettingsForm
        initial={{
          autoSortCards: row.autoSortCards,
          pokerActionConfirmation: row.pokerActionConfirmation,
          turnTimerWarning: row.turnTimerWarning,
          animationSpeed: row.animationSpeed as "slow" | "normal" | "fast",
          musicVolume: row.musicVolume,
          sfxVolume: row.sfxVolume,
          muteAll: row.muteAll,
          backgroundAnimation: row.backgroundAnimation,
          reducedMotion: row.reducedMotion,
          highContrast: row.highContrast,
          largeCards: row.largeCards,
          colorblindMode: row.colorblindMode,
        }}
      />
    </div>
  );
}
