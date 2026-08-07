"use client";

import { useEffect, useRef } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { PokerLogEntry } from "@/lib/games/poker/types";

export function GameLog({ entries }: { entries: PokerLogEntry[] }) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [entries.length]);

  return (
    <ScrollArea className="h-40 rounded-xl border border-border bg-card p-3">
      <div className="space-y-1 text-xs text-muted-foreground">
        {entries.slice(-40).map((e, i) => (
          <p key={i}>{e.message}</p>
        ))}
        <div ref={bottomRef} />
      </div>
    </ScrollArea>
  );
}
