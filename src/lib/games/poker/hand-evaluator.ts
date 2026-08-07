import type { Card } from "@/lib/games/shared/cards";
import { RANK_VALUE } from "@/lib/games/shared/cards";

export enum HandCategory {
  HighCard = 0,
  Pair = 1,
  TwoPair = 2,
  ThreeOfAKind = 3,
  Straight = 4,
  Flush = 5,
  FullHouse = 6,
  FourOfAKind = 7,
  StraightFlush = 8,
}

export const HAND_CATEGORY_NAMES: Record<HandCategory, string> = {
  [HandCategory.HighCard]: "High Card",
  [HandCategory.Pair]: "Pair",
  [HandCategory.TwoPair]: "Two Pair",
  [HandCategory.ThreeOfAKind]: "Three of a Kind",
  [HandCategory.Straight]: "Straight",
  [HandCategory.Flush]: "Flush",
  [HandCategory.FullHouse]: "Full House",
  [HandCategory.FourOfAKind]: "Four of a Kind",
  [HandCategory.StraightFlush]: "Straight Flush",
};

export interface HandScore {
  category: HandCategory;
  /** Descending-priority tiebreaker values, compared lexicographically. */
  tiebreakers: number[];
  cards: Card[];
}

export function handName(score: HandScore): string {
  if (score.category === HandCategory.StraightFlush && score.tiebreakers[0] === 14) {
    return "Royal Flush";
  }
  return HAND_CATEGORY_NAMES[score.category];
}

/** Straight high card, honoring the wheel (A-2-3-4-5, high card = 5). Null if no straight. */
function straightHighCard(uniqueDescRanks: number[]): number | null {
  const set = new Set(uniqueDescRanks);
  for (const high of uniqueDescRanks) {
    if ([0, 1, 2, 3, 4].every((offset) => set.has(high - offset))) {
      return high;
    }
  }
  // Wheel: A, 5, 4, 3, 2
  if ([14, 5, 4, 3, 2].every((r) => set.has(r))) return 5;
  return null;
}

/** Evaluates exactly 5 cards. */
export function evaluateFiveCardHand(cards: Card[]): HandScore {
  if (cards.length !== 5) throw new Error("evaluateFiveCardHand requires exactly 5 cards");

  const ranks = cards.map((c) => RANK_VALUE[c.rank]);
  const isFlush = cards.every((c) => c.suit === cards[0].suit);

  const counts = new Map<number, number>();
  for (const r of ranks) counts.set(r, (counts.get(r) ?? 0) + 1);

  const groups = [...counts.entries()]
    .map(([rank, count]) => ({ rank, count }))
    .sort((a, b) => (b.count !== a.count ? b.count - a.count : b.rank - a.rank));

  const uniqueDesc = [...new Set(ranks)].sort((a, b) => b - a);
  const straightHigh = straightHighCard(uniqueDesc);

  if (isFlush && straightHigh !== null) {
    return { category: HandCategory.StraightFlush, tiebreakers: [straightHigh], cards };
  }
  if (groups[0].count === 4) {
    const kicker = groups.find((g) => g.count === 1)!.rank;
    return { category: HandCategory.FourOfAKind, tiebreakers: [groups[0].rank, kicker], cards };
  }
  if (groups[0].count === 3 && groups[1]?.count === 2) {
    return { category: HandCategory.FullHouse, tiebreakers: [groups[0].rank, groups[1].rank], cards };
  }
  if (isFlush) {
    return { category: HandCategory.Flush, tiebreakers: uniqueDesc, cards };
  }
  if (straightHigh !== null) {
    return { category: HandCategory.Straight, tiebreakers: [straightHigh], cards };
  }
  if (groups[0].count === 3) {
    const kickers = groups.filter((g) => g.count === 1).map((g) => g.rank);
    return { category: HandCategory.ThreeOfAKind, tiebreakers: [groups[0].rank, ...kickers], cards };
  }
  if (groups[0].count === 2 && groups[1]?.count === 2) {
    const [pairHi, pairLo] = [groups[0].rank, groups[1].rank].sort((a, b) => b - a);
    const kicker = groups.find((g) => g.count === 1)!.rank;
    return { category: HandCategory.TwoPair, tiebreakers: [pairHi, pairLo, kicker], cards };
  }
  if (groups[0].count === 2) {
    const kickers = groups.filter((g) => g.count === 1).map((g) => g.rank);
    return { category: HandCategory.Pair, tiebreakers: [groups[0].rank, ...kickers], cards };
  }
  return { category: HandCategory.HighCard, tiebreakers: uniqueDesc, cards };
}

function compareScores(a: HandScore, b: HandScore): number {
  if (a.category !== b.category) return a.category - b.category;
  for (let i = 0; i < Math.max(a.tiebreakers.length, b.tiebreakers.length); i++) {
    const diff = (a.tiebreakers[i] ?? 0) - (b.tiebreakers[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

function combinations<T>(items: T[], k: number): T[][] {
  if (k === 0) return [[]];
  if (items.length < k) return [];
  const [first, ...rest] = items;
  const withFirst = combinations(rest, k - 1).map((c) => [first, ...c]);
  const withoutFirst = combinations(rest, k);
  return [...withFirst, ...withoutFirst];
}

/** Best 5-card hand out of 5-7 available cards (2 hole + up to 5 community). */
export function evaluateBestHand(cards: Card[]): HandScore {
  if (cards.length < 5) throw new Error("Need at least 5 cards to evaluate a hand");
  if (cards.length === 5) return evaluateFiveCardHand(cards);

  let best: HandScore | null = null;
  for (const combo of combinations(cards, 5)) {
    const score = evaluateFiveCardHand(combo);
    if (!best || compareScores(score, best) > 0) best = score;
  }
  return best!;
}

/** -1 if a < b, 0 if tied, 1 if a > b. */
export function compareHands(a: Card[], b: Card[]): -1 | 0 | 1 {
  const result = compareScores(evaluateBestHand(a), evaluateBestHand(b));
  return result < 0 ? -1 : result > 0 ? 1 : 0;
}
