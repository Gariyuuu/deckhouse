import { describe, expect, it } from "vitest";
import {
  createTable,
  seatPlayer,
  startHand,
  applyAction,
  PokerRuleError,
} from "@/lib/games/poker/engine";
import type { PokerState } from "@/lib/games/poker/types";

function seatBasicPlayers(count: number, buyIn = 1000): PokerState {
  let state = createTable({ maxPlayers: count, smallBlind: 5, bigBlind: 10, mode: "cash" });
  for (let i = 0; i < count; i++) {
    state = seatPlayer(state, i, {
      userId: `user-${i}`,
      isAi: false,
      displayName: `Player ${i}`,
      buyIn,
    });
  }
  return state;
}

function totalChips(state: PokerState): number {
  // Once a hand finishes, pot money has already been swept into stacks and
  // currentBet is zeroed (see finishHand) — summing stacks + currentBet alone
  // is the correct conservation check both mid-hand and post-hand.
  const stacks = state.players.reduce((sum, p) => sum + p.stack, 0);
  const bets = state.players.reduce((sum, p) => sum + p.currentBet, 0);
  return stacks + bets;
}

describe("heads-up blind rules", () => {
  it("has the dealer post the small blind and act first preflop", () => {
    let state = seatBasicPlayers(2);
    state = startHand(state);

    expect(state.dealerSeat).toBe(0);
    expect(state.players[0].currentBet).toBe(5); // dealer = SB
    expect(state.players[1].currentBet).toBe(10); // BB
    expect(state.currentSeat).toBe(0); // dealer/SB acts first preflop heads-up
  });
});

describe("multiway blind rules and turn order", () => {
  it("has the first player left of the big blind act first (UTG)", () => {
    let state = seatBasicPlayers(4);
    state = startHand(state);
    // dealer=0, sb=1, bb=2, utg=3
    expect(state.players[1].currentBet).toBe(5);
    expect(state.players[2].currentBet).toBe(10);
    expect(state.currentSeat).toBe(3);
  });
});

describe("basic betting round flow", () => {
  it("advances to the flop once everyone has called the big blind", () => {
    let state = seatBasicPlayers(3); // dealer=0, sb=1, bb=2, utg=0
    state = startHand(state);
    expect(state.currentSeat).toBe(0);

    state = applyAction(state, 0, { type: "call" }); // UTG calls 10
    expect(state.currentSeat).toBe(1);
    state = applyAction(state, 1, { type: "call" }); // SB completes to 10
    expect(state.currentSeat).toBe(2);
    state = applyAction(state, 2, { type: "check" }); // BB checks option closes round

    expect(state.phase).toBe("flop");
    expect(state.communityCards.length).toBe(3);
    expect(state.currentBet).toBe(0);
    expect(state.players.every((p) => p.currentBet === 0)).toBe(true);
  });

  it("rejects acting out of turn", () => {
    let state = seatBasicPlayers(3);
    state = startHand(state);
    expect(() => applyAction(state, 1, { type: "call" })).toThrow(PokerRuleError);
  });

  it("rejects checking when facing a bet", () => {
    let state = seatBasicPlayers(3);
    state = startHand(state);
    expect(() => applyAction(state, 0, { type: "check" })).toThrow(PokerRuleError);
  });

  it("reopens action to everyone after a full raise", () => {
    let state = seatBasicPlayers(3);
    state = startHand(state);
    state = applyAction(state, 0, { type: "call" }); // UTG calls 10
    state = applyAction(state, 1, { type: "raise", amount: 30 }); // SB raises to 30 (full raise, +20 >= minRaise 10)
    expect(state.currentSeat).toBe(2);
    // BB and UTG must respond even though UTG already called once
    state = applyAction(state, 2, { type: "call" });
    expect(state.currentSeat).toBe(0);
    state = applyAction(state, 0, { type: "call" });
    expect(state.phase).toBe("flop");
  });
});

describe("folding out a hand", () => {
  it("awards the pot immediately when only one player remains", () => {
    let state = seatBasicPlayers(3, 500);
    state = startHand(state);
    const before = totalChips(state);

    state = applyAction(state, 0, { type: "fold" }); // UTG folds
    state = applyAction(state, 1, { type: "fold" }); // SB folds

    expect(state.phase).toBe("hand-complete");
    expect(state.winners.length).toBe(1);
    expect(state.winners[0].seat).toBe(2); // BB wins uncontested
    expect(totalChips(state)).toBe(before);
  });
});

describe("side pots with an all-in short stack", () => {
  it("creates a correctly sized side pot and conserves all chips", () => {
    let state = createTable({ maxPlayers: 3, smallBlind: 5, bigBlind: 10, mode: "cash" });
    state = seatPlayer(state, 0, { userId: "a", isAi: false, displayName: "A", buyIn: 1000 });
    state = seatPlayer(state, 1, { userId: "b", isAi: false, displayName: "B", buyIn: 40 }); // short stack
    state = seatPlayer(state, 2, { userId: "c", isAi: false, displayName: "C", buyIn: 1000 });
    const before = state.players.reduce((sum, p) => sum + p.stack, 0);

    state = startHand(state); // dealer=0(A), sb=1(B, posts 5), bb=2(C, posts 10), utg=0(A)
    state = applyAction(state, 0, { type: "raise", amount: 200 }); // A raises big
    state = applyAction(state, 1, { type: "all-in" }); // B all-in for remaining 35 (total 40, a capped call)
    state = applyAction(state, 2, { type: "all-in" }); // C shoves for 1000 — a full re-raise
    state = applyAction(state, 0, { type: "all-in" }); // A calls off the rest of their stack, also capped at 1000

    // Everyone is all-in — no more voluntary action possible, board runs straight to showdown.
    expect(state.phase).toBe("hand-complete");
    expect(state.pots.length).toBe(2);

    const mainPot = state.pots[0];
    expect(mainPot.amount).toBe(40 * 3); // everyone contributed at least 40
    expect(mainPot.eligibleSeats.sort()).toEqual([0, 1, 2]);

    expect(state.pots[1].amount).toBe((1000 - 40) * 2); // A and C each put in the remainder above B's cap
    expect(state.pots[1].eligibleSeats.sort()).toEqual([0, 2]);

    const totalAwarded = state.winners.reduce((sum, w) => sum + w.amount, 0);
    const totalPots = state.pots.reduce((sum, p) => sum + p.amount, 0);
    expect(totalAwarded).toBe(totalPots);

    const after = state.players.reduce((sum, p) => sum + p.stack, 0);
    expect(after).toBe(before); // no chips created or destroyed
  });
});

describe("dealer rotation", () => {
  it("moves the dealer button to the next occupied seat each hand", () => {
    let state = seatBasicPlayers(3, 500);
    state = startHand(state);
    expect(state.dealerSeat).toBe(0);

    // Fold the hand out quickly so we can start the next one.
    state = applyAction(state, 0, { type: "fold" });
    state = applyAction(state, 1, { type: "fold" });

    state = startHand(state);
    expect(state.dealerSeat).toBe(1);
  });
});
