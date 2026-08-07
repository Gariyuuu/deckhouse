import { describe, expect, it } from "vitest";
import type { Card, Rank, Suit } from "@/lib/games/shared/cards";
import { evaluateBestHand, compareHands, HandCategory, handName } from "@/lib/games/poker/hand-evaluator";

function c(rank: Rank, suit: Suit): Card {
  return { rank, suit, id: `${rank}-${suit}` };
}

describe("evaluateBestHand", () => {
  it("recognizes a royal flush", () => {
    const hand = [c("A", "spades"), c("K", "spades"), c("Q", "spades"), c("J", "spades"), c("10", "spades")];
    const score = evaluateBestHand(hand);
    expect(score.category).toBe(HandCategory.StraightFlush);
    expect(handName(score)).toBe("Royal Flush");
  });

  it("recognizes a straight flush that isn't royal", () => {
    const hand = [c("9", "hearts"), c("8", "hearts"), c("7", "hearts"), c("6", "hearts"), c("5", "hearts")];
    const score = evaluateBestHand(hand);
    expect(score.category).toBe(HandCategory.StraightFlush);
    expect(handName(score)).toBe("Straight Flush");
    expect(score.tiebreakers[0]).toBe(9);
  });

  it("recognizes four of a kind with correct kicker", () => {
    const hand = [c("7", "hearts"), c("7", "clubs"), c("7", "spades"), c("7", "diamonds"), c("K", "hearts")];
    const score = evaluateBestHand(hand);
    expect(score.category).toBe(HandCategory.FourOfAKind);
    expect(score.tiebreakers).toEqual([7, 13]);
  });

  it("recognizes a full house with trips over pair priority", () => {
    const hand = [c("3", "hearts"), c("3", "clubs"), c("3", "spades"), c("9", "diamonds"), c("9", "hearts")];
    const score = evaluateBestHand(hand);
    expect(score.category).toBe(HandCategory.FullHouse);
    expect(score.tiebreakers).toEqual([3, 9]);
  });

  it("recognizes a flush over a straight", () => {
    const hand = [c("2", "clubs"), c("5", "clubs"), c("9", "clubs"), c("J", "clubs"), c("K", "clubs")];
    const score = evaluateBestHand(hand);
    expect(score.category).toBe(HandCategory.Flush);
  });

  it("recognizes the ace-low wheel straight (A-2-3-4-5)", () => {
    const hand = [c("A", "hearts"), c("2", "clubs"), c("3", "spades"), c("4", "diamonds"), c("5", "hearts")];
    const score = evaluateBestHand(hand);
    expect(score.category).toBe(HandCategory.Straight);
    expect(score.tiebreakers[0]).toBe(5); // Ace plays low, high card is 5
  });

  it("does not treat a wheel as beating a normal low straight incorrectly", () => {
    const wheel = [c("A", "hearts"), c("2", "clubs"), c("3", "spades"), c("4", "diamonds"), c("5", "hearts")];
    const sixHigh = [c("2", "hearts"), c("3", "clubs"), c("4", "spades"), c("5", "diamonds"), c("6", "hearts")];
    expect(compareHands(sixHigh, wheel)).toBe(1);
  });

  it("finds the best 5 of 7 cards (2 hole + 5 community)", () => {
    const cards = [
      c("A", "spades"),
      c("A", "hearts"), // hole cards: pocket aces
      c("A", "clubs"),
      c("K", "diamonds"),
      c("K", "clubs"),
      c("2", "hearts"),
      c("7", "spades"),
    ];
    const score = evaluateBestHand(cards);
    expect(score.category).toBe(HandCategory.FullHouse);
    expect(score.tiebreakers).toEqual([14, 13]); // aces full of kings
  });

  it("breaks ties correctly using kickers for two pair", () => {
    const handA = [c("K", "hearts"), c("K", "clubs"), c("5", "spades"), c("5", "diamonds"), c("Q", "hearts")];
    const handB = [c("K", "spades"), c("K", "diamonds"), c("5", "hearts"), c("5", "clubs"), c("J", "spades")];
    expect(compareHands(handA, handB)).toBe(1); // Queen kicker beats Jack kicker
  });

  it("splits identical hands as a tie", () => {
    const handA = [c("A", "hearts"), c("K", "hearts"), c("9", "clubs"), c("4", "diamonds"), c("2", "spades")];
    const handB = [c("A", "clubs"), c("K", "spades"), c("9", "hearts"), c("4", "clubs"), c("2", "hearts")];
    expect(compareHands(handA, handB)).toBe(0);
  });

  it("ranks high card lowest and orders kickers correctly", () => {
    const handA = [c("A", "hearts"), c("Q", "clubs"), c("9", "spades"), c("4", "diamonds"), c("2", "hearts")];
    const handB = [c("A", "clubs"), c("J", "spades"), c("9", "hearts"), c("4", "clubs"), c("3", "hearts")];
    expect(compareHands(handA, handB)).toBe(1); // Queen kicker beats Jack kicker
  });
});
