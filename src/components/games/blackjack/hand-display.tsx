import { PlayingCard } from "@/components/cards/playing-card";
import { Badge } from "@/components/ui/badge";
import { handValue } from "@/lib/games/blackjack/engine";
import type { BlackjackHand } from "@/lib/games/blackjack/types";
import { cn } from "@/lib/utils";

const RESULT_LABEL: Record<NonNullable<BlackjackHand["result"]>, string> = {
  win: "Win",
  lose: "Lose",
  push: "Push",
  "blackjack-win": "Blackjack!",
};

export function HandDisplay({ hand, active }: { hand: BlackjackHand; active: boolean }) {
  const { total } = handValue(hand.cards);
  return (
    <div className={cn("flex flex-col items-center gap-1 rounded-lg p-1.5", active && "ring-2 ring-primary")}>
      <div className="flex gap-1">
        {hand.cards.map((c) => (
          <PlayingCard key={c.id} suit={c.suit} rank={c.rank} size="sm" />
        ))}
      </div>
      <div className="flex items-center gap-1.5">
        <span className="text-xs font-semibold tabular-nums">{total}</span>
        <span className="text-[10px] text-muted-foreground">bet {hand.bet}</span>
        {hand.status === "bust" && <Badge variant="destructive" className="h-4 px-1 text-[9px]">Bust</Badge>}
        {hand.result && (
          <Badge
            variant={hand.result === "lose" ? "destructive" : "secondary"}
            className="fx-stamp h-4 px-1 text-[9px]"
          >
            {RESULT_LABEL[hand.result]}
          </Badge>
        )}
      </div>
    </div>
  );
}
