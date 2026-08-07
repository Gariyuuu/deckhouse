"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { TABLE_THEMES } from "@/lib/themes/table-themes";
import { ThemeWheel } from "./theme-wheel";
import { ThemePicker } from "./theme-picker";

export function ThemesClient({
  initialThemeId,
  initialFavoriteThemeIds,
}: {
  initialThemeId: string;
  initialFavoriteThemeIds: string[];
}) {
  const [equipped, setEquipped] = useState(initialThemeId);
  const [favorites, setFavorites] = useState(new Set(initialFavoriteThemeIds));
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function apply(themeId: string) {
    const previous = equipped;
    setEquipped(themeId);
    startTransition(async () => {
      const res = await fetch("/api/user/theme", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ themeId }),
      });
      if (res.ok) {
        toast.success(`${TABLE_THEMES.find((t) => t.id === themeId)?.name} equipped`);
        // Re-render server components (root layout's site-wide backdrop, table pages) with the new theme.
        router.refresh();
      } else {
        setEquipped(previous);
        toast.error("Couldn't save theme");
      }
    });
  }

  function toggleFavorite(themeId: string) {
    setFavorites((prev) => {
      const next = new Set(prev);
      if (next.has(themeId)) next.delete(themeId);
      else next.add(themeId);
      return next;
    });
    startTransition(async () => {
      const res = await fetch("/api/user/theme/favorite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ themeId }),
      });
      if (!res.ok) {
        toast.error("Couldn't update favorite");
        setFavorites((prev) => {
          const next = new Set(prev);
          if (next.has(themeId)) next.delete(themeId);
          else next.add(themeId);
          return next;
        });
      }
    });
  }

  return (
    <div className="space-y-10">
      <ThemeWheel
        equippedThemeId={equipped}
        favoriteThemeIds={favorites}
        onApply={apply}
        onToggleFavorite={toggleFavorite}
      />

      <div>
        <p className="mb-4 text-sm text-muted-foreground">Or pick directly — {TABLE_THEMES.length} themes available.</p>
        <ThemePicker activeThemeId={equipped} favoriteThemeIds={favorites} onApply={apply} disabled={pending} />
      </div>
    </div>
  );
}
