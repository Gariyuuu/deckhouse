"use client";

import { Check, Heart } from "lucide-react";
import { cn } from "@/lib/utils";
import { TABLE_THEMES } from "@/lib/themes/table-themes";

export function ThemePicker({
  activeThemeId,
  favoriteThemeIds,
  onApply,
  disabled,
}: {
  activeThemeId: string;
  favoriteThemeIds: Set<string>;
  onApply: (themeId: string) => void;
  disabled?: boolean;
}) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {TABLE_THEMES.map((theme) => (
        <button
          key={theme.id}
          onClick={() => onApply(theme.id)}
          disabled={disabled}
          className={cn(
            "group relative flex h-24 flex-col items-center justify-center gap-1 overflow-hidden rounded-xl bg-gradient-to-br text-sm font-medium shadow-md transition-transform hover:-translate-y-0.5",
            theme.feltGradient,
            activeThemeId === theme.id && "ring-2 ring-primary ring-offset-2 ring-offset-background"
          )}
        >
          {activeThemeId === theme.id && (
            <span className="absolute right-2 top-2 flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <Check className="size-3" />
            </span>
          )}
          {favoriteThemeIds.has(theme.id) && (
            <span className="absolute left-2 top-2">
              <Heart className="size-3.5 fill-current text-red-400" />
            </span>
          )}
          <span className={cn("drop-shadow", theme.accentText)}>{theme.name}</span>
        </button>
      ))}
    </div>
  );
}
