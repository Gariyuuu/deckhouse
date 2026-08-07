"use client";

import { motion } from "framer-motion";
import { Bot } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { PlayingCard } from "@/components/cards/playing-card";
import { cn } from "@/lib/utils";
import type { RedactedPokerState } from "@/lib/games/poker/redact";

type RedactedPlayer = RedactedPokerState["players"][number];

export function PlayerSeat({
  player,
  isViewer,
  isTurn,
  isDealer,
  handName,
}: {
  player: RedactedPlayer;
  isViewer: boolean;
  isTurn: boolean;
  isDealer: boolean;
  handName?: string;
}) {
  if (player.status === "empty") {
    return (
      <div className="flex w-24 flex-col items-center gap-1 opacity-40">
        <div className="flex size-12 items-center justify-center rounded-full border-2 border-dashed border-white/30" />
        <span className="text-xs text-white/60">Open seat</span>
      </div>
    );
  }

  const folded = player.status === "folded";

  return (
    <motion.div
      layout
      className={cn(
        "flex w-24 flex-col items-center gap-1 rounded-xl p-1.5 transition-colors",
        isTurn && "bg-white/10 ring-2 ring-primary",
        folded && "opacity-40"
      )}
    >
      <div className="relative">
        <Avatar className={cn("size-11 border-2", isTurn ? "border-primary" : "border-white/20")}>
          <AvatarImage src={player.avatarUrl ?? undefined} />
          <AvatarFallback>{player.displayName[0]}</AvatarFallback>
        </Avatar>
        {player.isAi && (
          <span className="absolute -bottom-1 -right-1 flex size-4 items-center justify-center rounded-full bg-secondary text-[9px]">
            <Bot className="size-2.5" />
          </span>
        )}
        {isDealer && (
          <span className="absolute -left-1 -top-1 flex size-5 items-center justify-center rounded-full bg-white text-[10px] font-bold text-black shadow">
            D
          </span>
        )}
        {player.status === "all-in" && (
          <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full bg-destructive px-1.5 text-[8px] font-bold text-white">
            ALL IN
          </span>
        )}
      </div>

      <span className="flex items-center gap-1 max-w-full truncate text-[11px] font-medium text-white">
        {player.displayName}
        {isViewer && <span className="rounded bg-primary/80 px-1 text-[8px] font-bold">YOU</span>}
      </span>
      <span className="text-[10px] font-semibold text-emerald-300 tabular-nums">{player.stack.toLocaleString()}</span>

      <div className="flex gap-0.5">
        {player.holeCardCount > 0 ? (
          player.holeCards ? (
            player.holeCards.map((c) => <PlayingCard key={c.id} suit={c.suit} rank={c.rank} size="sm" />)
          ) : (
            Array.from({ length: player.holeCardCount }).map((_, i) => <PlayingCard key={i} faceDown size="sm" />)
          )
        ) : null}
      </div>

      {handName && <span className="truncate text-[9px] text-amber-300">{handName}</span>}

      {player.currentBet > 0 && (
        <span className="rounded-full bg-black/40 px-2 py-0.5 text-[10px] font-semibold text-white">
          {player.currentBet}
        </span>
      )}
    </motion.div>
  );
}
