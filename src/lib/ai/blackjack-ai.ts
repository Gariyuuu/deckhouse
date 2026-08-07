import { handValue } from "@/lib/games/blackjack/engine";
import type { BlackjackAction, BlackjackPlayer } from "@/lib/games/blackjack/types";
import type { Card, Rank } from "@/lib/games/shared/cards";

function dealerUpValue(upCard: Card): number {
  if (upCard.rank === "A") return 11;
  if (["10", "J", "Q", "K"].includes(upCard.rank)) return 10;
  return Number(upCard.rank);
}

/** Simplified basic strategy — not a full composition-dependent chart, but close to optimal. */
export function decideBlackjackAction(
  player: BlackjackPlayer,
  dealerUpCard: Card,
  canDouble: boolean,
  canSplit: boolean
): BlackjackAction {
  const hand = player.hands[player.activeHandIndex];
  const { total, soft } = handValue(hand.cards);
  const dealerValue = dealerUpValue(dealerUpCard);

  if (canSplit && hand.cards.length === 2 && hand.cards[0].rank === hand.cards[1].rank) {
    const rank: Rank = hand.cards[0].rank;
    if (rank === "A" || rank === "8") return { type: "split" };
    if (["10", "J", "Q", "K", "5"].includes(rank)) {
      // Never split tens; treat 5s as a hard 10 below.
    } else if ((rank === "9" && dealerValue !== 7 && dealerValue < 10) || rank === "7" || rank === "6" || rank === "3" || rank === "2") {
      if (dealerValue <= 7) return { type: "split" };
    }
  }

  if (soft) {
    if (total >= 19) return { type: "stand" };
    if (total === 18) {
      if (canDouble && dealerValue >= 3 && dealerValue <= 6) return { type: "double" };
      return dealerValue >= 9 ? { type: "hit" } : { type: "stand" };
    }
    if (canDouble && total >= 13 && total <= 17 && dealerValue >= 4 && dealerValue <= 6) {
      return { type: "double" };
    }
    return { type: "hit" };
  }

  if (total >= 17) return { type: "stand" };
  if (total >= 13 && total <= 16) return dealerValue <= 6 ? { type: "stand" } : { type: "hit" };
  if (total === 12) return dealerValue >= 4 && dealerValue <= 6 ? { type: "stand" } : { type: "hit" };
  if (total === 11) return canDouble ? { type: "double" } : { type: "hit" };
  if (total === 10) return canDouble && dealerValue <= 9 ? { type: "double" } : { type: "hit" };
  if (total === 9) return canDouble && dealerValue >= 3 && dealerValue <= 6 ? { type: "double" } : { type: "hit" };
  return { type: "hit" };
}
