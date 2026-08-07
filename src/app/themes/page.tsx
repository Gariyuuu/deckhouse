import { redirect } from "next/navigation";
import { getOrCreateProfile } from "@/lib/auth/current-user";
import { ThemePicker } from "./theme-picker";

export default async function ThemesPage() {
  const profile = await getOrCreateProfile();
  if (!profile) redirect("/sign-in");

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-12">
      <h1 className="font-heading text-3xl font-bold">Themes</h1>
      <p className="mb-8 text-muted-foreground">
        Pick the table felt and backdrop for every game you play. Purely cosmetic.
      </p>
      <ThemePicker initialThemeId={profile.equippedTableTheme} />
    </div>
  );
}
