import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { getOrCreateProfile } from "@/lib/auth/current-user";
import { db, safeQuery } from "@/lib/db/client";
import { settings as settingsTable } from "@/lib/db/schema";
import { SettingsForm } from "./settings-form";

// Mirrors the schema's own column defaults (src/lib/db/schema.ts) -- used
// when a Neon hiccup prevents reading or lazily creating the real row, so
// the page still renders the form instead of crashing.
const DEFAULT_SETTINGS = {
  autoSortCards: true,
  pokerActionConfirmation: false,
  turnTimerWarning: true,
  animationSpeed: "normal" as const,
  musicVolume: 50,
  sfxVolume: 70,
  muteAll: false,
  backgroundAnimation: true,
  reducedMotion: false,
  highContrast: false,
  largeCards: false,
  colorblindMode: false,
};

export default async function SettingsPage() {
  const profile = await getOrCreateProfile();
  if (!profile) redirect("/sign-in");

  const row = await safeQuery(async () => {
    const existing = await db.query.settings.findFirst({ where: eq(settingsTable.userId, profile.id) });
    return existing ?? (await db.insert(settingsTable).values({ userId: profile.id }).returning())[0];
  }, { userId: profile.id, ...DEFAULT_SETTINGS });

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
