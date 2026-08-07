export type Suit = "spades" | "hearts" | "diamonds" | "clubs";

export const SUITS: Suit[] = ["spades", "hearts", "diamonds", "clubs"];

export type Rank =
  | "2"
  | "3"
  | "4"
  | "5"
  | "6"
  | "7"
  | "8"
  | "9"
  | "10"
  | "J"
  | "Q"
  | "K"
  | "A";

export const RANKS: Rank[] = [
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "10",
  "J",
  "Q",
  "K",
  "A",
];

/** Standard poker/blackjack/baccarat rank value. Ace defaults high (14). */
export const RANK_VALUE: Record<Rank, number> = {
  "2": 2,
  "3": 3,
  "4": 4,
  "5": 5,
  "6": 6,
  "7": 7,
  "8": 8,
  "9": 9,
  "10": 10,
  J: 11,
  Q: 12,
  K: 13,
  A: 14,
};

export interface Card {
  suit: Suit;
  rank: Rank;
  id: string;
}

/** Dou Dizhu joker card — not part of the standard 52-card deck. */
export interface JokerCard {
  suit: "joker";
  rank: "small" | "big";
  id: string;
}

export type AnyCard = Card | JokerCard;

export function isJoker(card: AnyCard): card is JokerCard {
  return card.suit === "joker";
}

export function cardId(suit: Suit, rank: Rank): string {
  return `${rank}-${suit}`;
}

export function createStandardDeck(): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({ suit, rank, id: cardId(suit, rank) });
    }
  }
  return deck;
}

/** 54-card Dou Dizhu deck: standard 52 + small (black) and big (red) jokers. */
export function createDouDizhuDeck(): AnyCard[] {
  const deck: AnyCard[] = createStandardDeck();
  deck.push({ suit: "joker", rank: "small", id: "joker-small" });
  deck.push({ suit: "joker", rank: "big", id: "joker-big" });
  return deck;
}

/**
 * Cryptographically secure Fisher-Yates shuffle. Must be run server-side only —
 * never derive shuffle order from client input.
 */
export function shuffle<T>(input: readonly T[]): T[] {
  const deck = [...input];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = secureRandomInt(i + 1);
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

/** Uniform random integer in [0, max) using rejection sampling over crypto bytes. */
export function secureRandomInt(max: number): number {
  if (max <= 0) return 0;
  const bytes = new Uint32Array(1);
  const range = Math.floor(0xffffffff / max) * max;
  let value: number;
  do {
    crypto.getRandomValues(bytes);
    value = bytes[0];
  } while (value >= range);
  return value % max;
}

export function dealFromDeck<T>(deck: T[], count: number): { dealt: T[]; remaining: T[] } {
  return { dealt: deck.slice(0, count), remaining: deck.slice(count) };
}

const SUIT_SYMBOL: Record<Suit, string> = {
  spades: "♠",
  hearts: "♥",
  diamonds: "♦",
  clubs: "♣",
};

export function suitSymbol(suit: Suit): string {
  return SUIT_SYMBOL[suit];
}

export function isRedSuit(suit: Suit): boolean {
  return suit === "hearts" || suit === "diamonds";
}
