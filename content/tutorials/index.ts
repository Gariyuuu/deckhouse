import type { GameId } from "@/lib/db/schema";

export interface TutorialSection {
  heading: string;
  body: string[];
}

export interface Tutorial {
  game: GameId;
  summary: string;
  sections: TutorialSection[];
  quickReference: string[];
}

export const TUTORIALS: Partial<Record<GameId, Tutorial>> = {
  poker: {
    game: "poker",
    summary:
      "No-Limit Texas Hold'em: make the best five-card hand using your two hole cards and five shared community cards.",
    sections: [
      {
        heading: "The deal",
        body: [
          "Each player gets two private hole cards. A dealer button marks who deals; the two players to its left post the small and big blind before any cards are dealt.",
          "Betting happens in four rounds: preflop (after hole cards), the flop (3 community cards), the turn (1 more), and the river (1 more).",
        ],
      },
      {
        heading: "Your actions",
        body: [
          "Fold — give up your hand and any chance at the pot.",
          "Check — pass the action without betting, only legal if no one has bet yet this round.",
          "Call — match the current bet.",
          "Bet / Raise — put in more chips than the current bet, forcing others to match or fold.",
          "All-In — bet every chip you have left.",
        ],
      },
      {
        heading: "Showdown",
        body: [
          "If two or more players remain after the river, hands are revealed and the best five-card hand wins the pot.",
          "Ties split the pot evenly. Side pots form when a player goes all-in for less than the current bet — they can only win chips they matched.",
        ],
      },
    ],
    quickReference: [
      "Royal Flush > Straight Flush > Four of a Kind > Full House > Flush > Straight > Three of a Kind > Two Pair > One Pair > High Card",
      "Ace can play low in A-2-3-4-5 (\"the wheel\") — the only time it's not the highest card.",
      "Position matters: acting later in a round gives you more information.",
    ],
  },
  blackjack: {
    game: "blackjack",
    summary: "Beat the dealer by getting closer to 21 without going over.",
    sections: [
      {
        heading: "Card values",
        body: [
          "Number cards are worth their face value. Face cards (J, Q, K) are worth 10. Aces are worth 1 or 11, whichever helps your hand more.",
          "A starting hand of an Ace and a 10-value card is a Blackjack — an automatic win unless the dealer also has one (a push).",
        ],
      },
      {
        heading: "Your actions",
        body: [
          "Hit — take another card.",
          "Stand — keep your current total and end your turn.",
          "Double Down — double your bet, take exactly one more card, then stand.",
          "Split — if your first two cards match, split them into two separate hands with equal bets.",
        ],
      },
      {
        heading: "The dealer",
        body: [
          "The dealer plays last and must hit until reaching 17 or more. Deckhouse tables use the standard 'dealer stands on soft 17' rule by default.",
          "If you go over 21, you bust and lose immediately — even if the dealer later busts too.",
        ],
      },
    ],
    quickReference: [
      "21 on the first two cards = Blackjack, pays out immediately.",
      "A 'soft' hand counts an Ace as 11; a 'hard' hand can't (or the Ace is being counted as 1).",
      "Busting (over 21) is an instant loss regardless of the dealer's hand.",
    ],
  },
};
