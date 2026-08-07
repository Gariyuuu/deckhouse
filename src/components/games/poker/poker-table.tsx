"use client";

import { PlayingCard } from "@/components/cards/playing-card";
import { PlayerSeat } from "@/components/games/poker/player-seat";
import { getTableTheme } from "@/lib/themes/table-themes";
import { cn } from "@/lib/utils";
import type { RedactedPokerState } from "@/lib/games/poker/redact";

function seatPosition(index: number, total: number): { top: string; left: string } {
  // Seat 0 is always at the bottom (the viewer's natural anchor point isn't
  // guaranteed to be seat 0, but this still reads as a natural round-table layout).
  const angle = (Math.PI / 2) + (index / total) * Math.PI * 2;
  const x = 50 + 44 * Math.cos(angle);
  const y = 50 + 40 * Math.sin(angle);
  return { top: `${y}%`, left: `${x}%` };
}

export function PokerTable({
  state,
  themeId,
}: {
  state: RedactedPokerState;
  themeId: string;
}) {
  const theme = getTableTheme(themeId);
  const potTotal =
    state.pots.reduce((s, p) => s + p.amount, 0) + state.players.reduce((s, p) => s + p.currentBet, 0);

  return (
    <div
      className={cn(
        "relative mx-auto aspect-[16/10] w-full max-w-3xl rounded-[999px] bg-gradient-to-br shadow-2xl",
        theme.feltGradient
      )}
    >
      <div className="absolute inset-3 rounded-[999px] border-4 border-black/20" />

      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
        <div className="flex gap-1.5">
          {state.communityCards.map((c) => (
            <PlayingCard key={c.id} suit={c.suit} rank={c.rank} size="md" />
          ))}
          {Array.from({ length: 5 - state.communityCards.length }).map((_, i) => (
            <div key={i} className="h-20 w-14 rounded-lg border-2 border-dashed border-white/15" />
          ))}
        </div>
        {potTotal > 0 && (
          <span className="rounded-full bg-black/40 px-3 py-1 text-sm font-bold text-amber-200">
            Pot: {potTotal.toLocaleString()}
          </span>
        )}
        <span className={cn("text-xs font-medium capitalize", theme.accentText)}>
          {state.phase.replace("-", " ")}
        </span>
      </div>

      {state.players.map((player, i) => {
        const winner = state.winners.find((w) => w.seat === player.seat);
        return (
          <div
            key={player.seat}
            className="absolute -translate-x-1/2 -translate-y-1/2"
            style={seatPosition(i, state.players.length)}
          >
            <PlayerSeat
              player={player}
              isViewer={player.seat === state.viewerSeat}
              isTurn={player.seat === state.currentSeat}
              isDealer={player.seat === state.dealerSeat}
              handName={winner?.handName}
            />
          </div>
        );
      })}
    </div>
  );
}
