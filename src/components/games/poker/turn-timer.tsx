"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export function TurnTimer({
  expiresAt,
  totalSeconds,
  onExpire,
}: {
  expiresAt: number | null;
  totalSeconds: number;
  onExpire: () => void;
}) {
  const [remainingMs, setRemainingMs] = useState(0);
  const firedRef = useRef(false);

  useEffect(() => {
    firedRef.current = false;
    if (!expiresAt) return;
    setRemainingMs(expiresAt - Date.now());
    const interval = setInterval(() => {
      const left = expiresAt - Date.now();
      setRemainingMs(left);
      if (left <= 0 && !firedRef.current) {
        firedRef.current = true;
        onExpire();
      }
    }, 250);
    return () => clearInterval(interval);
  }, [expiresAt, onExpire]);

  if (!expiresAt) return null;

  const seconds = Math.max(0, Math.ceil(remainingMs / 1000));
  const pct = Math.max(0, Math.min(100, (remainingMs / (totalSeconds * 1000)) * 100));
  const low = seconds <= 10;

  return (
    <div className="mx-auto w-40">
      <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
        <div
          className={cn("h-full rounded-full transition-all", low ? "bg-destructive" : "bg-primary")}
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className={cn("mt-1 text-center text-xs tabular-nums", low ? "text-destructive" : "text-muted-foreground")}>
        {seconds}s
      </p>
    </div>
  );
}
