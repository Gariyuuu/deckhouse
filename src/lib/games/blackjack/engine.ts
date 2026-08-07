import { createStandardDeck, shuffle, type Card } from "@/lib/games/shared/cards";
import { RANK_VALUE } from "@/lib/games/shared/cards";
import type {
  BlackjackAction,
  BlackjackHand,
  BlackjackPlayer,
  BlackjackState,
  SeatStatus,
} from "@/lib/games/blackjack/types";

export class BlackjackRuleError extends Error {}

export interface CreateBlackjackTableOptions {
  maxPlayers: number;
  minBet?: number;
  maxBet?: number;
  turnTimerSeconds?: number;
}

export function createTable(opts: CreateBlackjackTableOptions): BlackjackState {
  const players: BlackjackPlayer[] = Array.from({ length: opts.maxPlayers }, (_, seat) => ({
    seat,
    userId: null,
    isAi: false,
    displayName: "Empty Seat",
    avatarUrl: null,
    stack: 0,
    status: "empty" as SeatStatus,
    hands: [],
    activeHandIndex: 0,
    pendingBet: 0,
  }));

  return {
    phase: "waiting",
    maxPlayers: opts.maxPlayers,
    players,
    dealerCards: [],
    dealerHoleHidden: true,
    deck: [],
    currentSeat: null,
    minBet: opts.minBet ?? 10,
    maxBet: opts.maxBet ?? 500,
    roundNumber: 0,
    actionLog: [],
    turnExpiresAt: null,
    turnTimerSeconds: opts.turnTimerSeconds ?? 30,
  };
}

function clone(state: BlackjackState): BlackjackState {
  return structuredClone(state);
}

function log(state: BlackjackState, seat: number | null, message: string) {
  state.actionLog.push({ seat, message, ts: Date.now() });
  if (state.actionLog.length > 200) state.actionLog.splice(0, state.actionLog.length - 200);
}

export interface SeatPlayerInfo {
  userId: string | null;
  isAi: boolean;
  aiPersonaId?: string;
  displayName: string;
  avatarUrl?: string | null;
  buyIn: number;
}

export function seatPlayer(input: BlackjackState, seat: number, info: SeatPlayerInfo): BlackjackState {
  const state = clone(input);
  const player = state.players[seat];
  if (!player) throw new BlackjackRuleError("Invalid seat");
  if (player.status !== "empty") throw new BlackjackRuleError("Seat is occupied");

  state.players[seat] = {
    ...player,
    userId: info.userId,
    isAi: info.isAi,
    aiPersonaId: info.aiPersonaId,
    displayName: info.displayName,
    avatarUrl: info.avatarUrl ?? null,
    stack: info.buyIn,
    status: "active",
  };
  log(state, seat, `${info.displayName} sat down`);
  return state;
}

/** Hand value with soft-ace handling: [total, isSoft]. */
export function handValue(cards: Card[]): { total: number; soft: boolean } {
  let total = 0;
  let aces = 0;
  for (const c of cards) {
    if (c.rank === "A") {
      aces += 1;
      total += 11;
    } else if (["10", "J", "Q", "K"].includes(c.rank)) {
      total += 10;
    } else {
      total += RANK_VALUE[c.rank];
    }
  }
  let soft = aces > 0;
  while (total > 21 && aces > 0) {
    total -= 10;
    aces -= 1;
  }
  soft = aces > 0 && total <= 21;
  return { total, soft };
}

export function isBlackjack(cards: Card[]): boolean {
  return cards.length === 2 && handValue(cards).total === 21;
}

function draw(state: BlackjackState): Card {
  if (state.deck.length < 10) {
    state.deck = shuffle(createStandardDeck());
  }
  return state.deck.shift()!;
}

/** Places bets for a new round and deals two cards to everyone, including the dealer. */
export function startRound(input: BlackjackState, bets: Record<number, number>): BlackjackState {
  const state = clone(input);

  for (const p of state.players) {
    if (p.status === "empty") continue;
    const bet = bets[p.seat];
    p.hands = [];
    p.activeHandIndex = 0;
    p.pendingBet = 0;
    p.status = bet && bet > 0 && bet <= p.stack ? "active" : "sitting-out";
  }

  const dealtIn = state.players.filter((p) => p.status === "active");
  if (dealtIn.length === 0) throw new BlackjackRuleError("At least one player must place a bet");

  state.roundNumber += 1;
  state.deck = shuffle(createStandardDeck());
  state.dealerCards = [];
  state.dealerHoleHidden = true;

  for (const p of dealtIn) {
    const bet = bets[p.seat];
    p.stack -= bet;
    p.hands = [{ cards: [draw(state), draw(state)], bet, status: "active", isDoubled: false, fromSplit: false }];
    if (isBlackjack(p.hands[0].cards)) p.hands[0].status = "blackjack";
  }
  state.dealerCards = [draw(state), draw(state)];

  state.phase = "player-turns";
  state.currentSeat = nextActingSeat(state, -1);
  state.turnExpiresAt = state.currentSeat !== null ? Date.now() + state.turnTimerSeconds * 1000 : null;

  log(state, null, `Round ${state.roundNumber} — cards dealt`);

  if (state.currentSeat === null) resolveDealer(state);

  return state;
}

function activeHand(player: BlackjackPlayer): BlackjackHand | null {
  return player.hands[player.activeHandIndex] ?? null;
}

function playerHasActingHand(player: BlackjackPlayer): boolean {
  return player.status === "active" && player.hands.some((h) => h.status === "active");
}

function nextActingSeat(state: BlackjackState, fromSeat: number): number | null {
  for (let i = fromSeat + 1; i < state.maxPlayers; i++) {
    if (playerHasActingHand(state.players[i])) return i;
  }
  return null;
}

export function applyAction(input: BlackjackState, seat: number, action: BlackjackAction): BlackjackState {
  const state = clone(input);
  if (state.phase !== "player-turns") throw new BlackjackRuleError("No hand is being played right now");
  if (state.currentSeat !== seat) throw new BlackjackRuleError("It's not your turn");

  const player = state.players[seat];
  // Advance to the next active hand for this player if the current one is already resolved.
  while (player.activeHandIndex < player.hands.length && player.hands[player.activeHandIndex].status !== "active") {
    player.activeHandIndex += 1;
  }
  const hand = activeHand(player);
  if (!hand || hand.status !== "active") throw new BlackjackRuleError("No active hand to act on");

  switch (action.type) {
    case "hit": {
      hand.cards.push(draw(state));
      const { total } = handValue(hand.cards);
      if (total > 21) hand.status = "bust";
      else if (total === 21) hand.status = "stand";
      log(state, seat, `${player.displayName} hits (${total}${total > 21 ? ", bust" : ""})`);
      break;
    }
    case "stand": {
      hand.status = "stand";
      log(state, seat, `${player.displayName} stands`);
      break;
    }
    case "double": {
      if (hand.cards.length !== 2) throw new BlackjackRuleError("Can only double on your first two cards");
      if (player.stack < hand.bet) throw new BlackjackRuleError("Not enough chips to double");
      player.stack -= hand.bet;
      hand.bet *= 2;
      hand.isDoubled = true;
      hand.cards.push(draw(state));
      const { total } = handValue(hand.cards);
      hand.status = total > 21 ? "bust" : "stand";
      log(state, seat, `${player.displayName} doubles down (${total}${total > 21 ? ", bust" : ""})`);
      break;
    }
    case "split": {
      if (hand.cards.length !== 2) throw new BlackjackRuleError("Can only split your first two cards");
      const [a, b] = hand.cards;
      const sameValue = handValue([a]).total === handValue([b]).total;
      if (!sameValue) throw new BlackjackRuleError("Cards must match to split");
      if (player.hands.length > 1) throw new BlackjackRuleError("Only one split allowed per round");
      if (player.stack < hand.bet) throw new BlackjackRuleError("Not enough chips to split");

      player.stack -= hand.bet;
      const wasAces = a.rank === "A";
      const newHand: BlackjackHand = { cards: [b], bet: hand.bet, status: "active", isDoubled: false, fromSplit: true };
      hand.cards = [a];
      hand.fromSplit = true;
      hand.cards.push(draw(state));
      newHand.cards.push(draw(state));

      if (wasAces) {
        // Split aces get exactly one card each and can't be hit further.
        hand.status = "stand";
        newHand.status = "stand";
      }

      player.hands.splice(player.activeHandIndex + 1, 0, newHand);
      log(state, seat, `${player.displayName} splits`);
      break;
    }
  }

  return advance(state, seat);
}

function advance(state: BlackjackState, seat: number): BlackjackState {
  const player = state.players[seat];
  while (player.activeHandIndex < player.hands.length && player.hands[player.activeHandIndex].status !== "active") {
    player.activeHandIndex += 1;
  }
  if (player.activeHandIndex < player.hands.length) {
    state.turnExpiresAt = Date.now() + state.turnTimerSeconds * 1000;
    return state; // still this player's turn (next split hand)
  }

  const next = nextActingSeat(state, seat);
  state.currentSeat = next;
  if (next === null) {
    resolveDealer(state);
  } else {
    state.turnExpiresAt = Date.now() + state.turnTimerSeconds * 1000;
  }
  return state;
}

function resolveDealer(state: BlackjackState) {
  state.phase = "dealer-turn";
  state.dealerHoleHidden = false;

  const anyoneLeft = state.players.some((p) => p.hands.some((h) => h.status !== "bust"));
  if (anyoneLeft) {
    // Dealer stands on soft 17 (the Deckhouse default) — hits on any total below 17 only.
    let total = handValue(state.dealerCards).total;
    while (total < 17) {
      state.dealerCards.push(draw(state));
      total = handValue(state.dealerCards).total;
    }
  }

  const dealerValue = handValue(state.dealerCards);
  const dealerBust = dealerValue.total > 21;
  const dealerBlackjack = isBlackjack(state.dealerCards);

  for (const player of state.players) {
    if (player.status !== "active") continue;
    for (const hand of player.hands) {
      if (hand.status === "bust") {
        hand.result = "lose";
        hand.payout = 0;
        continue;
      }
      const playerValue = handValue(hand.cards);
      const playerBlackjack = hand.status === "blackjack" && !hand.fromSplit;

      if (playerBlackjack && dealerBlackjack) {
        hand.result = "push";
        hand.payout = hand.bet;
      } else if (playerBlackjack) {
        hand.result = "blackjack-win";
        hand.payout = Math.round(hand.bet * 2.5);
      } else if (dealerBlackjack) {
        hand.result = "lose";
        hand.payout = 0;
      } else if (dealerBust || playerValue.total > dealerValue.total) {
        hand.result = "win";
        hand.payout = hand.bet * 2;
      } else if (playerValue.total === dealerValue.total) {
        hand.result = "push";
        hand.payout = hand.bet;
      } else {
        hand.result = "lose";
        hand.payout = 0;
      }
      player.stack += hand.payout;
    }
    log(
      state,
      player.seat,
      `${player.displayName}: ${player.hands.map((h) => `${h.result} (${h.payout})`).join(", ")}`
    );
  }

  log(state, null, `Dealer shows ${dealerValue.total}${dealerBust ? " (bust)" : ""}`);
  state.phase = "round-complete";
  state.currentSeat = null;
  state.turnExpiresAt = null;
}

export function applyTimeout(input: BlackjackState, seat: number): BlackjackState {
  const state = clone(input);
  if (state.currentSeat !== seat) return state;
  if (!state.turnExpiresAt || Date.now() < state.turnExpiresAt) return state;
  return applyAction(state, seat, { type: "stand" });
}

export function canStartRound(state: BlackjackState): boolean {
  return state.players.some((p) => p.status !== "empty" && p.stack > 0);
}
