import { describe, expect, it } from "vitest";
import type { Card, Rank, Suit } from "@/lib/games/shared/cards";
import { createStandardDeck, shuffle } from "@/lib/games/shared/cards";
import {
  createTable,
  seatPlayer,
  startRound,
  applyAction,
  handValue,
  isBlackjack,
} from "@/lib/games/blackjack/engine";
import type { BlackjackState } from "@/lib/games/blackjack/types";

function card(rank: Rank, suit: Suit): Card {
  return { rank, suit, id: `${rank}-${suit}` };
}

function padDeck(cards: Card[]): Card[] {
  // Keep the deck above the reshuffle threshold (10) so draw() doesn't reshuffle mid-test.
  return [...cards, ...shuffle(createStandardDeck())];
}

describe("handValue", () => {
  it("counts a two-card ace as soft 21 (blackjack)", () => {
    const v = handValue([card("A", "spades"), card("K", "hearts")]);
    expect(v.total).toBe(21);
    expect(v.soft).toBe(true);
  });

  it("demotes an ace from 11 to 1 to avoid busting", () => {
    const v = handValue([card("A", "spades"), card("9", "hearts"), card("A", "clubs")]);
    expect(v.total).toBe(21);
    expect(v.soft).toBe(true); // one ace still counted as 11
  });

  it("forces all aces low once a hand would otherwise bust", () => {
    const v = handValue([card("A", "spades"), card("K", "hearts"), card("Q", "clubs")]);
    expect(v.total).toBe(21);
    expect(v.soft).toBe(false);
  });

  it("computes a plain hard total", () => {
    const v = handValue([card("10", "spades"), card("7", "hearts")]);
    expect(v).toEqual({ total: 17, soft: false });
  });
});

describe("isBlackjack", () => {
  it("recognizes an ace + ten-value two-card hand", () => {
    expect(isBlackjack([card("A", "spades"), card("Q", "hearts")])).toBe(true);
  });

  it("rejects 21 made with three cards", () => {
    expect(isBlackjack([card("7", "spades"), card("7", "hearts"), card("7", "clubs")])).toBe(false);
  });

  it("rejects a non-21 two-card hand", () => {
    expect(isBlackjack([card("10", "spades"), card("9", "hearts")])).toBe(false);
  });
});

describe("startRound", () => {
  it("deals two cards to each betting player and the dealer, and deducts the bet", () => {
    let state = createTable({ maxPlayers: 3 });
    state = seatPlayer(state, 0, { userId: "a", isAi: false, displayName: "A", buyIn: 500 });
    state = seatPlayer(state, 1, { userId: "b", isAi: false, displayName: "B", buyIn: 500 });

    state = startRound(state, { 0: 20, 1: 50 });

    expect(state.players[0].hands[0].cards.length).toBe(2);
    expect(state.players[1].hands[0].cards.length).toBe(2);
    expect(state.dealerCards.length).toBe(2);
    expect(state.players[0].stack).toBe(480);
    expect(state.players[1].stack).toBe(450);
    expect(state.dealerHoleHidden).toBe(true);
  });

  it("seats without a bet sit the round out", () => {
    let state = createTable({ maxPlayers: 3 });
    state = seatPlayer(state, 0, { userId: "a", isAi: false, displayName: "A", buyIn: 500 });
    state = seatPlayer(state, 1, { userId: "b", isAi: false, displayName: "B", buyIn: 500 });

    state = startRound(state, { 0: 20 });
    expect(state.players[1].status).toBe("sitting-out");
    expect(state.players[1].hands.length).toBe(0);
  });
});

function buildManualState(overrides: {
  playerCards: Card[];
  dealerCards: Card[];
  bet: number;
  nextDeckCards?: Card[];
}): BlackjackState {
  let state = createTable({ maxPlayers: 2 });
  state = seatPlayer(state, 0, { userId: "a", isAi: false, displayName: "A", buyIn: 500 });
  state.phase = "player-turns";
  state.currentSeat = 0;
  state.dealerCards = overrides.dealerCards;
  state.dealerHoleHidden = true;
  state.players[0].status = "active";
  state.players[0].stack -= overrides.bet;
  state.players[0].hands = [
    { cards: overrides.playerCards, bet: overrides.bet, status: "active", isDoubled: false, fromSplit: false },
  ];
  state.deck = padDeck(overrides.nextDeckCards ?? []);
  return state;
}

describe("applyAction", () => {
  it("busts a hand that goes over 21 on a hit", () => {
    let state = buildManualState({
      playerCards: [card("10", "spades"), card("9", "hearts")],
      dealerCards: [card("7", "clubs"), card("6", "diamonds")],
      bet: 20,
      nextDeckCards: [card("5", "clubs")],
    });
    state = applyAction(state, 0, { type: "hit" });
    expect(state.players[0].hands[0].status).toBe("bust");
  });

  it("makes the dealer hit below 17 and settles a win for the higher hand", () => {
    let state = buildManualState({
      playerCards: [card("10", "spades"), card("9", "hearts")], // 19
      dealerCards: [card("10", "clubs"), card("6", "diamonds")], // 16, must hit
      bet: 20,
      nextDeckCards: [card("2", "clubs")], // dealer draws to 18, still below the player's 19
    });
    const stackBefore = state.players[0].stack;
    state = applyAction(state, 0, { type: "stand" });

    expect(state.phase).toBe("round-complete");
    expect(state.dealerHoleHidden).toBe(false);
    expect(handValue(state.dealerCards).total).toBe(18);

    const hand = state.players[0].hands[0];
    expect(hand.result).toBe("win");
    expect(hand.payout).toBe(40);
    expect(state.players[0].stack).toBe(stackBefore + 40);
  });

  it("stands the dealer on soft 17 rather than hitting", () => {
    let state = buildManualState({
      playerCards: [card("10", "spades"), card("8", "hearts")], // 18
      dealerCards: [card("A", "clubs"), card("6", "diamonds")], // soft 17
      bet: 20,
      nextDeckCards: [card("K", "clubs")], // would bust the dealer if drawn
    });
    state = applyAction(state, 0, { type: "stand" });
    expect(state.dealerCards.length).toBe(2); // dealer stood without drawing
    expect(handValue(state.dealerCards)).toEqual({ total: 17, soft: true });
  });

  it("doubles down: doubles the bet, draws exactly one card, and stands", () => {
    let state = buildManualState({
      playerCards: [card("5", "spades"), card("6", "hearts")], // 11
      dealerCards: [card("7", "clubs"), card("6", "diamonds")],
      bet: 20,
      nextDeckCards: [card("K", "clubs")], // -> 21
    });
    // Seat a second player who still has to act, so the round doesn't
    // auto-resolve to the dealer the moment seat 0's single hand is done —
    // that would immediately settle payouts and change the stack we're checking.
    state = seatPlayer(state, 1, { userId: "b", isAi: false, displayName: "B", buyIn: 500 });
    state.players[1].status = "active";
    state.players[1].hands = [
      { cards: [card("9", "clubs"), card("9", "hearts")], bet: 20, status: "active", isDoubled: false, fromSplit: false },
    ];

    const stackBefore = state.players[0].stack;
    state = applyAction(state, 0, { type: "double" });
    const hand = state.players[0].hands[0];
    expect(hand.cards.length).toBe(3);
    expect(hand.isDoubled).toBe(true);
    expect(hand.bet).toBe(40);
    expect(state.players[0].stack).toBe(stackBefore - 20); // paid the extra 20 to double
    expect(state.phase).toBe("player-turns"); // seat 1 still needs to act
    expect(state.currentSeat).toBe(1);
  });

  it("splits a pair into two hands, each with a fresh card", () => {
    let state = buildManualState({
      playerCards: [card("8", "spades"), card("8", "hearts")],
      dealerCards: [card("7", "clubs"), card("6", "diamonds")],
      bet: 20,
      nextDeckCards: [card("3", "clubs"), card("4", "diamonds")],
    });
    state = applyAction(state, 0, { type: "split" });
    expect(state.players[0].hands.length).toBe(2);
    expect(state.players[0].hands[0].cards.length).toBe(2);
    expect(state.players[0].hands[1].cards.length).toBe(2);
    expect(state.players[0].hands[0].fromSplit).toBe(true);
    expect(state.players[0].hands[1].fromSplit).toBe(true);
  });

  it("only allows one card each on split aces and auto-stands them", () => {
    let state = buildManualState({
      playerCards: [card("A", "spades"), card("A", "hearts")],
      dealerCards: [card("7", "clubs"), card("6", "diamonds")],
      bet: 20,
      nextDeckCards: [card("K", "clubs"), card("Q", "diamonds")],
    });
    state = applyAction(state, 0, { type: "split" });
    expect(state.players[0].hands[0].cards.length).toBe(2);
    expect(state.players[0].hands[1].cards.length).toBe(2);
    expect(state.players[0].hands[0].status).toBe("stand");
    expect(state.players[0].hands[1].status).toBe("stand");
  });
});
