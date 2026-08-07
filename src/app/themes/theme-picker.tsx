"use client";

import { useState, useTransition } from "react";
import { Check, Shuffle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { TABLE_THEMES } from "@/lib/themes/table-themes";

export function ThemePicker({ initialThemeId }: { initialThemeId: string }) {
  const [active, setActive] = useState(initialThemeId);
  const [pending, startTransition] = useTransition();

  function apply(id: string) {
    setActive(id);
    startTransition(async () => {
      const res = await fetch("/api/user/theme", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ themeId: id }),
      });
      if (res.ok) {
        toast.success(`${TABLE_THEMES.find((t) => t.id === id)?.name} equipped`);
      } else {
        toast.error("Couldn't save theme");
      }
    });
  }

  function spinRandom() {
    const others = TABLE_THEMES.filter((t) => t.id !== active);
    const pick = others[Math.floor(Math.random() * others.length)];
    if (pick) apply(pick.id);
  }

  const current = TABLE_THEMES.find((t) => t.id === active) ?? TABLE_THEMES[0];

  return (
    <div>
      <div
        className={cn(
          "mb-8 flex h-40 items-center justify-center rounded-2xl bg-gradient-to-br shadow-inner transition-all",
          current.feltGradient
        )}
      >
        <span className={cn("font-heading text-2xl font-bold drop-shadow", current.accentText)}>
          {current.name}
        </span>
      </div>

      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{TABLE_THEMES.length} themes unlocked</p>
        <Button variant="outline" size="sm" onClick={spinRandom} disabled={pending}>
          <Shuffle className="size-4" /> Spin for theme
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {TABLE_THEMES.map((theme) => (
          <button
            key={theme.id}
            onClick={() => apply(theme.id)}
            disabled={pending}
            className={cn(
              "group relative flex h-24 flex-col items-center justify-center gap-1 overflow-hidden rounded-xl bg-gradient-to-br text-sm font-medium shadow-md transition-transform hover:-translate-y-0.5",
              theme.feltGradient,
              active === theme.id && "ring-2 ring-primary ring-offset-2 ring-offset-background"
            )}
          >
            {active === theme.id && (
              <span className="absolute right-2 top-2 flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <Check className="size-3" />
              </span>
            )}
            <span className={cn("drop-shadow", theme.accentText)}>{theme.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
