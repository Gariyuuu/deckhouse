import type { BlackjackState } from "@/lib/games/blackjack/types";

export type RedactedBlackjackState = Omit<BlackjackState, "deck" | "dealerCards"> & {
  viewerSeat: number | null;
  dealerCards: BlackjackState["dealerCards"];
  dealerHoleCardCount: number;
};

/**
 * Player hands are public in blackjack (everyone plays openly against the
 * dealer) — the only hidden information is the dealer's hole card while
 * `dealerHoleHidden` is true.
 */
export function redactBlackjackState(state: BlackjackState, viewerSeat: number | null): RedactedBlackjackState {
  const { deck: _deck, dealerCards, ...rest } = state;
  void _deck;

  const visibleDealerCards = state.dealerHoleHidden ? dealerCards.slice(0, 1) : dealerCards;

  return {
    ...rest,
    dealerCards: visibleDealerCards,
    dealerHoleCardCount: dealerCards.length,
    viewerSeat,
  };
}
