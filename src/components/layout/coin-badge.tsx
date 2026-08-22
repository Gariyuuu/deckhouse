"use client";

import { useEffect, useRef, useState } from "react";
import { animate } from "framer-motion";
import { Coins } from "lucide-react";
import { useAppReducedMotion } from "@/components/providers/motion-settings-provider";
import { cn } from "@/lib/utils";

export function CoinBadge({ tokens, className }: { tokens: number; className?: string }) {
  // The count-up is an imperative spring, so MotionConfig does not reach it --
  // read the layered OS + in-app state directly.
  const reduceMotion = useAppReducedMotion();
  const [display, setDisplay] = useState(tokens);
  const prevTokens = useRef(tokens);

  useEffect(() => {
    if (prevTokens.current === tokens) return;
    if (reduceMotion) {
      setDisplay(tokens);
      prevTokens.current = tokens;
      return;
    }
    const controls = animate(prevTokens.current, tokens, {
      type: "spring",
      stiffness: 260,
      damping: 26,
      onUpdate: (v) => setDisplay(Math.round(v)),
    });
    prevTokens.current = tokens;
    return () => controls.stop();
  }, [tokens, reduceMotion]);

  return (
    <div
      className={cn(
        "flex items-center gap-1.5 rounded-full border border-border bg-secondary/60 px-3 py-1.5 text-sm font-semibold tabular-nums",
        className
      )}
      title="Tokens — fictional currency, cannot be purchased or redeemed for cash"
    >
      <Coins className="size-4 text-amber-400" />
      {display.toLocaleString()}
    </div>
  );
}
