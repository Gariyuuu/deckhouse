"use client";

import { motion } from "framer-motion";
import { Bot, UserPlus } from "lucide-react";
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
      <div className="flex w-24 flex-col items-center gap-1 opacity-60" data-seat="empty">
        <div className="flex size-12 items-center justify-center rounded-full border-2 border-dashed border-white/40">
          <UserPlus className="size-5 text-white/50" aria-hidden strokeWidth={1.75} />
        </div>
        <span className="text-xs italic text-white/70">Open seat</span>
      </div>
    );
  }

  const folded = player.status === "folded";

  return (
    <motion.div
      layout
      /* W4 turn feedback. `isTurn` gave every seat the same ring, so at a
         glance you could not tell whether the table was waiting on YOU or on
         somebody else — the only difference was which avatar it landed on.
         Your own turn takes the heavier ring and the breathing outline; another
         seat's turn takes a flat neutral one. */
      className={cn(
        "flex w-24 flex-col items-center gap-1 rounded-xl p-1.5 transition-colors",
        isTurn && isViewer && "gl-live bg-primary/15 ring-2 ring-primary",
        isTurn && !isViewer && "bg-white/10 ring-1 ring-white/60",
        folded && "opacity-40"
      )}
      data-turn={isTurn ? (isViewer ? "you" : "them") : undefined}
    >
      <div className="relative">
        <Avatar className={cn("size-11 border-2", isTurn ? "border-primary" : "border-white/20")}>
          <AvatarImage src={player.avatarUrl ?? undefined} />
          <AvatarFallback>{player.displayName[0]}</AvatarFallback>
        </Avatar>
        {player.isAi && (
          <span className="absolute -bottom-1 -right-1 flex size-4 items-center justify-center rounded-full bg-secondary text-xs">
            <Bot className="size-2.5" />
          </span>
        )}
        {isDealer && (
          <span className="absolute -left-1 -top-1 flex size-5 items-center justify-center rounded-full bg-white text-xs font-bold text-black shadow">
            D
          </span>
        )}
        {player.status === "all-in" && (
          <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-destructive px-1.5 text-xs font-bold leading-tight text-white">
            ALL IN
          </span>
        )}
      </div>

      <span className="flex items-center gap-1 max-w-full truncate text-xs font-medium text-white">
        {player.displayName}
        {isViewer && <span className="rounded bg-primary/80 px-1 text-xs font-bold">YOU</span>}
      </span>
      <span className="gl-num text-xs font-semibold text-emerald-300">{player.stack.toLocaleString()}</span>

      <div className="flex gap-0.5">
        {player.holeCardCount > 0 ? (
          player.holeCards ? (
            player.holeCards.map((c) => <PlayingCard key={c.id} suit={c.suit} rank={c.rank} size="sm" />)
          ) : (
            Array.from({ length: player.holeCardCount }).map((_, i) => <PlayingCard key={i} faceDown size="sm" />)
          )
        ) : null}
      </div>

      {handName && <span className="max-w-full truncate text-xs text-amber-300">{handName}</span>}

      {player.currentBet > 0 && (
        <span className="rounded-full bg-black/40 px-2 py-0.5 text-xs font-semibold text-white">
          {player.currentBet}
        </span>
      )}
    </motion.div>
  );
}
