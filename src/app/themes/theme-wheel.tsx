"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion, animate, useMotionValue } from "framer-motion";
import { Check, Heart, Shuffle, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAppReducedMotion } from "@/components/providers/motion-settings-provider";
import { cn } from "@/lib/utils";
import { TABLE_THEMES, type TableTheme } from "@/lib/themes/table-themes";

const SEGMENT_ANGLE = 360 / TABLE_THEMES.length;
const RADIUS = 130;

/** Which theme index currently sits at the top marker for a given wheel rotation. */
function indexAtTop(rotation: number): number {
  const normalized = ((-rotation % 360) + 360) % 360;
  return Math.round(normalized / SEGMENT_ANGLE) % TABLE_THEMES.length;
}

function angleOf(clientX: number, clientY: number, cx: number, cy: number): number {
  return (Math.atan2(clientY - cy, clientX - cx) * 180) / Math.PI;
}

export function ThemeWheel({
  equippedThemeId,
  favoriteThemeIds,
  onApply,
  onToggleFavorite,
}: {
  equippedThemeId: string;
  favoriteThemeIds: Set<string>;
  onApply: (themeId: string) => void;
  onToggleFavorite: (themeId: string) => void;
}) {
  // Drag-settle and the random spin are imperative springs on a motion value, so
  // MotionConfig does not reach them -- read the layered OS + in-app state directly.
  const reduceMotion = useAppReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const rotation = useMotionValue(
    -(Math.max(0, TABLE_THEMES.findIndex((t) => t.id === equippedThemeId)) * SEGMENT_ANGLE)
  );
  const [previewIndex, setPreviewIndex] = useState(() => indexAtTop(rotation.get()));
  const dragState = useRef<{ startPointerAngle: number; startRotation: number } | null>(null);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const unsub = rotation.on("change", (v) => setPreviewIndex(indexAtTop(v)));
    return unsub;
  }, [rotation]);

  const settleToNearest = useCallback(() => {
    const current = rotation.get();
    const target = Math.round(current / SEGMENT_ANGLE) * SEGMENT_ANGLE;
    if (reduceMotion) {
      rotation.set(target);
      return;
    }
    animate(rotation, target, { type: "spring", stiffness: 260, damping: 26 });
  }, [rotation, reduceMotion]);

  function handlePointerDown(e: React.PointerEvent) {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    dragState.current = {
      startPointerAngle: angleOf(e.clientX, e.clientY, cx, cy),
      startRotation: rotation.get(),
    };
    setDragging(true);
    (e.target as Element).setPointerCapture(e.pointerId);
  }

  function handlePointerMove(e: React.PointerEvent) {
    if (!dragState.current || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const currentAngle = angleOf(e.clientX, e.clientY, cx, cy);
    const delta = currentAngle - dragState.current.startPointerAngle;
    rotation.set(dragState.current.startRotation + delta);
  }

  function handlePointerUp() {
    dragState.current = null;
    setDragging(false);
    settleToNearest();
  }

  function spinRandom() {
    const targetIndex = Math.floor(Math.random() * TABLE_THEMES.length);
    const currentIndex = indexAtTop(rotation.get());
    if (reduceMotion) {
      // Same destination, no flourish: settle straight onto the picked theme
      // rather than travelling the extra full turns.
      const steps = (targetIndex - currentIndex + TABLE_THEMES.length) % TABLE_THEMES.length;
      rotation.set(rotation.get() - steps * SEGMENT_ANGLE);
      return;
    }
    // Always spin forward at least a couple full turns for a satisfying flourish.
    const forwardSteps =
      ((targetIndex - currentIndex + TABLE_THEMES.length) % TABLE_THEMES.length) + TABLE_THEMES.length * 3;
    const target = rotation.get() - forwardSteps * SEGMENT_ANGLE;
    animate(rotation, target, { type: "spring", stiffness: 60, damping: 18, mass: 1.2 });
  }

  const preview = TABLE_THEMES[previewIndex];
  const isEquipped = preview.id === equippedThemeId;
  const isFavorite = favoriteThemeIds.has(preview.id);

  return (
    <div className="flex flex-col items-center gap-6">
      <div className="relative select-none">
        {/* Top marker */}
        <div className="absolute left-1/2 top-0 z-10 -translate-x-1/2 -translate-y-1/2">
          <div className="size-0 border-x-8 border-t-[14px] border-x-transparent border-t-primary drop-shadow" />
        </div>

        <div
          ref={containerRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className={cn(
            "relative flex size-[320px] items-center justify-center rounded-full border border-border bg-secondary/40 shadow-inner touch-none",
            dragging ? "cursor-grabbing" : "cursor-grab"
          )}
        >
          <motion.div className="absolute inset-0" style={{ rotate: rotation }}>
            {TABLE_THEMES.map((theme, i) => (
              <WheelSpoke key={theme.id} theme={theme} index={i} highlighted={i === previewIndex} />
            ))}
          </motion.div>

          {/* Center preview — shows the real backdrop art, not just the felt gradient */}
          <div
            className={cn(
              "pointer-events-none relative z-10 flex size-32 flex-col items-center justify-center gap-1 overflow-hidden rounded-full bg-gradient-to-br bg-cover bg-center text-center shadow-lg",
              preview.feltGradient
            )}
            style={{ backgroundImage: `url(${preview.backgroundImageUrl})` }}
          >
            <div className="absolute inset-0 bg-black/25" />
            {isEquipped && (
              <span className="absolute -top-1.5 z-10 flex items-center gap-0.5 rounded-full bg-primary px-2 py-0.5 text-[9px] font-bold text-primary-foreground">
                <Check className="size-2.5" /> EQUIPPED
              </span>
            )}
            <Sparkles className={cn("relative z-10 size-4 drop-shadow", preview.accentText)} />
            <span className={cn("relative z-10 px-2 text-xs font-bold leading-tight drop-shadow", preview.accentText)}>
              {preview.name}
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button
          className="bg-brand-gradient text-white hover:opacity-90"
          disabled={isEquipped}
          onClick={() => onApply(preview.id)}
        >
          <Check className="size-4" /> {isEquipped ? "Equipped" : "Apply"}
        </Button>
        <Button variant="outline" onClick={() => onToggleFavorite(preview.id)}>
          <Heart className={cn("size-4", isFavorite && "fill-current text-red-500")} />
          {isFavorite ? "Favorited" : "Favorite"}
        </Button>
        <Button variant="outline" onClick={spinRandom}>
          <Shuffle className="size-4" /> Random
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">Drag the wheel to browse — release to snap to a theme.</p>
    </div>
  );
}

function WheelSpoke({ theme, index, highlighted }: { theme: TableTheme; index: number; highlighted: boolean }) {
  const angle = index * SEGMENT_ANGLE;
  return (
    <div
      className="absolute left-1/2 top-1/2 origin-center"
      style={{ transform: `rotate(${angle}deg) translateY(-${RADIUS}px)` }}
    >
      <div
        className={cn(
          "flex size-14 items-center justify-center rounded-full bg-gradient-to-br shadow-md transition-[scale,opacity]",
          theme.feltGradient,
          highlighted ? "scale-110 opacity-100 ring-2 ring-primary ring-offset-2 ring-offset-background" : "scale-90 opacity-80"
        )}
        style={{ transform: `translate(-50%, -50%) rotate(${-angle}deg)` }}
      >
        <span className={cn("text-[9px] font-bold leading-none", theme.accentText)}>
          {theme.name.split(" ")[0]}
        </span>
      </div>
    </div>
  );
}
