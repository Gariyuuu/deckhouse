import { describe, expect, it } from "vitest";
import { createStandardDeck, createDouDizhuDeck, shuffle, isJoker } from "@/lib/games/shared/cards";

describe("createStandardDeck", () => {
  it("has exactly 52 unique cards", () => {
    const deck = createStandardDeck();
    expect(deck.length).toBe(52);
    expect(new Set(deck.map((c) => c.id)).size).toBe(52);
  });
});

describe("createDouDizhuDeck", () => {
  it("has exactly 54 unique cards including both jokers", () => {
    const deck = createDouDizhuDeck();
    expect(deck.length).toBe(54);
    expect(new Set(deck.map((c) => c.id)).size).toBe(54);
    const jokers = deck.filter(isJoker);
    expect(jokers.length).toBe(2);
    expect(jokers.map((j) => j.rank).sort()).toEqual(["big", "small"]);
  });
});

describe("shuffle", () => {
  it("preserves every card with no duplicates or losses", () => {
    const deck = createStandardDeck();
    const shuffled = shuffle(deck);
    expect(shuffled.length).toBe(deck.length);
    expect(new Set(shuffled.map((c) => c.id))).toEqual(new Set(deck.map((c) => c.id)));
  });

  it("does not mutate the input array", () => {
    const deck = createStandardDeck();
    const copy = [...deck];
    shuffle(deck);
    expect(deck).toEqual(copy);
  });

  it("produces different orderings across repeated shuffles", () => {
    const deck = createStandardDeck();
    const results = new Set<string>();
    for (let i = 0; i < 10; i++) {
      results.add(shuffle(deck).map((c) => c.id).join(","));
    }
    // Astronomically unlikely to collide if shuffling is working.
    expect(results.size).toBeGreaterThan(1);
  });
});
