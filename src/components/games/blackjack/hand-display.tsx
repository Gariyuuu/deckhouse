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

/* Blackjack is the one game in this group with a genuine three-way result, so
   it maps straight onto the shared W4 grammar: a win rises, a loss settles, and
   a push converges. Before this the three shared ONE animation (.fx-stamp) and
   differed only by badge variant — and "push" and "win" used the SAME variant,
   so a draw and a win were the same badge in two different words. */
const RESULT_OUTCOME: Record<NonNullable<BlackjackHand["result"]>, "win" | "lose" | "draw"> = {
  win: "win",
  lose: "lose",
  push: "draw",
  "blackjack-win": "win",
};

export function HandDisplay({ hand, active }: { hand: BlackjackHand; active: boolean }) {
  const { total } = handValue(hand.cards);
  return (
    <div className={cn("flex flex-col items-center gap-1 rounded-lg p-1.5", active && "ring-2 ring-primary")} data-active={active || undefined}>
      <div className="flex gap-1">
        {hand.cards.map((c) => (
          <PlayingCard key={c.id} suit={c.suit} rank={c.rank} size="sm" />
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-center gap-1.5">
        <span className="gl-num text-xs font-semibold">{total}</span>
        <span className="text-xs text-muted-foreground">
          bet <span className="gl-num">{hand.bet}</span>
        </span>
        {hand.status === "bust" && (
          <Badge variant="destructive" className="h-5 px-1.5 text-xs">
            Bust
          </Badge>
        )}
        {hand.result && (
          <Badge
            variant={hand.result === "lose" ? "destructive" : hand.result === "push" ? "outline" : "secondary"}
            className="gl-outcome fx-stamp h-5 px-1.5 text-xs"
            data-outcome={RESULT_OUTCOME[hand.result]}
            role="status"
            aria-live="polite"
          >
            {RESULT_LABEL[hand.result]}
          </Badge>
        )}
      </div>
    </div>
  );
}
