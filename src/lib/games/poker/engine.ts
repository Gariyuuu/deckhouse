import { createStandardDeck, shuffle, type Card } from "@/lib/games/shared/cards";
import { evaluateBestHand, compareHands as _compareHands } from "@/lib/games/poker/hand-evaluator";
import { computePots, distributePots } from "@/lib/games/poker/pots";
import type {
  PokerAction,
  PokerPlayer,
  PokerState,
  PlayerStatus,
  PokerMode,
} from "@/lib/games/poker/types";

export class PokerRuleError extends Error {}

export interface CreateTableOptions {
  maxPlayers: number;
  smallBlind: number;
  bigBlind: number;
  mode: PokerMode;
  turnTimerSeconds?: number;
}

export function createTable(opts: CreateTableOptions): PokerState {
  const players: PokerPlayer[] = Array.from({ length: opts.maxPlayers }, (_, seat) => ({
    seat,
    userId: null,
    isAi: false,
    displayName: "Empty Seat",
    avatarUrl: null,
    stack: 0,
    holeCards: [],
    status: "empty" as PlayerStatus,
    currentBet: 0,
    totalContributed: 0,
    hasActed: false,
    isConnected: false,
  }));

  return {
    phase: "waiting",
    mode: opts.mode,
    maxPlayers: opts.maxPlayers,
    players,
    communityCards: [],
    deck: [],
    dealerSeat: 0,
    smallBlind: opts.smallBlind,
    bigBlind: opts.bigBlind,
    pots: [],
    currentSeat: null,
    currentBet: 0,
    minRaise: opts.bigBlind,
    lastAggressorSeat: null,
    turnExpiresAt: null,
    turnTimerSeconds: opts.turnTimerSeconds ?? 30,
    handNumber: 0,
    actionLog: [],
    winners: [],
  };
}

function clone(state: PokerState): PokerState {
  return structuredClone(state);
}

function log(state: PokerState, seat: number | null, message: string) {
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

export function seatPlayer(input: PokerState, seat: number, info: SeatPlayerInfo): PokerState {
  const state = clone(input);
  const player = state.players[seat];
  if (!player) throw new PokerRuleError("Invalid seat");
  if (player.status !== "empty") throw new PokerRuleError("Seat is occupied");

  state.players[seat] = {
    ...player,
    userId: info.userId,
    isAi: info.isAi,
    aiPersonaId: info.aiPersonaId,
    displayName: info.displayName,
    avatarUrl: info.avatarUrl ?? null,
    stack: info.buyIn,
    status: state.phase === "waiting" ? "active" : "sitting-out",
    isConnected: true,
  };
  log(state, seat, `${info.displayName} sat down`);
  return state;
}

export function leaveSeat(input: PokerState, seat: number): PokerState {
  const state = clone(input);
  const player = state.players[seat];
  if (!player || player.status === "empty") return state;

  const isMidHand = state.phase !== "waiting" && state.phase !== "hand-complete";
  if (isMidHand && (player.status === "active" || player.status === "all-in")) {
    // Treat a mid-hand departure as a fold so the hand can continue fairly.
    state.players[seat] = { ...player, status: "folded", isConnected: false };
    log(state, seat, `${player.displayName} left the table (folded)`);
    return resolveAfterAction(state, seat);
  }

  log(state, seat, `${player.displayName} left the table`);
  state.players[seat] = {
    seat,
    userId: null,
    isAi: false,
    displayName: "Empty Seat",
    avatarUrl: null,
    stack: 0,
    holeCards: [],
    status: "empty",
    currentBet: 0,
    totalContributed: 0,
    hasActed: false,
    isConnected: false,
  };
  return state;
}

function seatable(p: PokerPlayer): boolean {
  return p.status !== "empty" && p.stack > 0;
}

export function canStartHand(state: PokerState): boolean {
  const eligible = state.players.filter((p) => p.status !== "empty" && (p.stack > 0 || p.status === "sitting-out"));
  return eligible.filter((p) => p.stack > 0).length >= 2;
}

function nextSeat(state: PokerState, from: number, predicate: (p: PokerPlayer) => boolean): number | null {
  for (let i = 1; i <= state.maxPlayers; i++) {
    const seat = (from + i) % state.maxPlayers;
    if (predicate(state.players[seat])) return seat;
  }
  return null;
}

export function startHand(input: PokerState): PokerState {
  if (!canStartHand(input)) throw new PokerRuleError("Need at least 2 players with chips to start a hand");
  const state = clone(input);

  // Bust players with no chips out to sitting-out; bring back sitting-out players who rebought (buyIn handled by seatPlayer).
  for (const p of state.players) {
    if (p.status === "empty") continue;
    p.status = p.stack > 0 ? "active" : "sitting-out";
    p.holeCards = [];
    p.currentBet = 0;
    p.totalContributed = 0;
    p.hasActed = false;
  }

  const dealtIn = state.players.filter(seatable);
  if (dealtIn.length < 2) throw new PokerRuleError("Need at least 2 players with chips to start a hand");

  state.dealerSeat =
    state.handNumber === 0
      ? dealtIn[0].seat
      : (nextSeat(state, state.dealerSeat, seatable) ?? dealtIn[0].seat);

  state.handNumber += 1;
  state.communityCards = [];
  state.pots = [];
  state.winners = [];
  state.deck = shuffle(createStandardDeck());

  // Deal two hole cards round-robin starting left of the dealer.
  let dealSeat = state.dealerSeat;
  for (let round = 0; round < 2; round++) {
    for (let i = 0; i < dealtIn.length; i++) {
      dealSeat = nextSeat(state, dealSeat, seatable)!;
      const player = state.players[dealSeat];
      player.holeCards.push(state.deck.shift()!);
    }
  }

  const headsUp = dealtIn.length === 2;
  const sbSeat = headsUp ? state.dealerSeat : nextSeat(state, state.dealerSeat, seatable)!;
  const bbSeat = nextSeat(state, sbSeat, seatable)!;

  postBlind(state, sbSeat, state.smallBlind);
  postBlind(state, bbSeat, state.bigBlind);

  state.currentBet = state.bigBlind;
  state.minRaise = state.bigBlind;
  state.lastAggressorSeat = bbSeat;
  state.phase = "preflop";
  state.currentSeat = headsUp ? sbSeat : nextSeat(state, bbSeat, (p) => p.status === "active")!;
  state.turnExpiresAt = Date.now() + state.turnTimerSeconds * 1000;

  log(state, null, `Hand #${state.handNumber} — ${state.players[sbSeat].displayName} posts SB, ${state.players[bbSeat].displayName} posts BB`);

  return state;
}

function postBlind(state: PokerState, seat: number, amount: number) {
  const player = state.players[seat];
  const posted = Math.min(amount, player.stack);
  player.stack -= posted;
  player.currentBet += posted;
  player.totalContributed += posted;
  if (player.stack === 0) player.status = "all-in";
}

function activeCanAct(p: PokerPlayer): boolean {
  return p.status === "active" && p.stack > 0;
}

function contesting(p: PokerPlayer): boolean {
  return p.status === "active" || p.status === "all-in";
}

export function applyAction(input: PokerState, seat: number, action: PokerAction): PokerState {
  const state = clone(input);
  if (state.phase === "waiting" || state.phase === "showdown" || state.phase === "hand-complete") {
    throw new PokerRuleError("No hand is currently in progress");
  }
  if (state.currentSeat !== seat) throw new PokerRuleError("It's not your turn");

  const player = state.players[seat];
  if (!activeCanAct(player)) throw new PokerRuleError("You can't act right now");

  const toCall = state.currentBet - player.currentBet;

  switch (action.type) {
    case "fold": {
      player.status = "folded";
      log(state, seat, `${player.displayName} folds`);
      break;
    }
    case "check": {
      if (toCall > 0) throw new PokerRuleError("You must call, raise, or fold — you can't check");
      player.hasActed = true;
      log(state, seat, `${player.displayName} checks`);
      break;
    }
    case "call": {
      if (toCall <= 0) throw new PokerRuleError("Nothing to call — check instead");
      const amount = Math.min(toCall, player.stack);
      player.stack -= amount;
      player.currentBet += amount;
      player.totalContributed += amount;
      player.hasActed = true;
      if (player.stack === 0) player.status = "all-in";
      log(state, seat, `${player.displayName} calls ${amount}`);
      break;
    }
    case "bet": {
      if (state.currentBet > 0) throw new PokerRuleError("There's already a bet — raise instead");
      const isAllIn = action.amount === player.currentBet + player.stack;
      if (action.amount < state.bigBlind && !isAllIn) {
        throw new PokerRuleError(`Minimum bet is ${state.bigBlind}`);
      }
      applyRaiseTo(state, player, action.amount, seat);
      log(state, seat, `${player.displayName} bets ${action.amount}`);
      break;
    }
    case "raise": {
      if (state.currentBet === 0) throw new PokerRuleError("Nothing to raise — bet instead");
      if (action.amount <= state.currentBet) {
        throw new PokerRuleError("Raise must increase the current bet");
      }
      const minTotal = state.currentBet + state.minRaise;
      const isAllIn = action.amount === player.currentBet + player.stack;
      if (action.amount < minTotal && !isAllIn) {
        throw new PokerRuleError(`Raise must be to at least ${minTotal}`);
      }
      applyRaiseTo(state, player, action.amount, seat);
      log(state, seat, `${player.displayName} raises to ${action.amount}`);
      break;
    }
    case "all-in": {
      const total = player.currentBet + player.stack;
      if (total <= state.currentBet) {
        // Short all-in that doesn't even cover the current bet — a capped call.
        const amount = player.stack;
        player.stack = 0;
        player.currentBet += amount;
        player.totalContributed += amount;
        player.status = "all-in";
        player.hasActed = true;
        log(state, seat, `${player.displayName} calls all-in for ${player.currentBet}`);
      } else {
        applyRaiseTo(state, player, total, seat);
        log(state, seat, `${player.displayName} is all-in for ${total}`);
      }
      break;
    }
  }

  return resolveAfterAction(state, seat);
}

function applyRaiseTo(state: PokerState, player: PokerPlayer, newTotal: number, seat: number) {
  const additional = newTotal - player.currentBet;
  if (additional <= 0) throw new PokerRuleError("Invalid raise amount");
  if (additional > player.stack) throw new PokerRuleError("You don't have enough chips");

  const increment = newTotal - state.currentBet;
  const isFullRaise = increment >= state.minRaise;

  player.stack -= additional;
  player.currentBet = newTotal;
  player.totalContributed += additional;
  player.hasActed = true;
  if (player.stack === 0) player.status = "all-in";

  state.currentBet = newTotal;
  if (isFullRaise) {
    state.minRaise = increment;
    state.lastAggressorSeat = seat;
    for (const p of state.players) {
      if (p.seat !== seat && p.status === "active") p.hasActed = false;
    }
  }
}

function resolveAfterAction(state: PokerState, actedSeat: number): PokerState {
  const stillContesting = state.players.filter(contesting);

  if (stillContesting.length <= 1) {
    awardUncontestedPot(state);
    return state;
  }

  if (!roundIsClosed(state)) {
    state.currentSeat = nextSeat(state, actedSeat, activeCanAct);
    if (state.currentSeat === null) {
      // No one left who can voluntarily act (rest are all-in) — run the board out.
      runOutRemainingStreets(state);
      goToShowdown(state);
      return state;
    }
    state.turnExpiresAt = Date.now() + state.turnTimerSeconds * 1000;
    return state;
  }

  const playersWhoCanStillAct = state.players.filter(activeCanAct).length;
  if (playersWhoCanStillAct <= 1) {
    runOutRemainingStreets(state);
    goToShowdown(state);
    return state;
  }

  advancePhase(state);
  return state;
}

function roundIsClosed(state: PokerState): boolean {
  const needToAct = state.players.filter(activeCanAct);
  if (needToAct.length === 0) return true;
  return needToAct.every((p) => p.hasActed && p.currentBet === state.currentBet);
}

function startNewBettingRound(state: PokerState) {
  for (const p of state.players) {
    p.currentBet = 0;
    p.hasActed = false;
  }
  state.currentBet = 0;
  state.minRaise = state.bigBlind;
  state.lastAggressorSeat = null;
  state.currentSeat = nextSeat(state, state.dealerSeat, activeCanAct);
  state.turnExpiresAt = state.currentSeat !== null ? Date.now() + state.turnTimerSeconds * 1000 : null;
}

function burnAndDeal(state: PokerState, count: number): Card[] {
  state.deck.shift(); // burn card
  const dealt: Card[] = [];
  for (let i = 0; i < count; i++) dealt.push(state.deck.shift()!);
  return dealt;
}

function advancePhase(state: PokerState) {
  switch (state.phase) {
    case "preflop":
      state.communityCards.push(...burnAndDeal(state, 3));
      state.phase = "flop";
      log(state, null, "Flop: " + state.communityCards.slice(-3).map(cardLabel).join(" "));
      startNewBettingRound(state);
      break;
    case "flop":
      state.communityCards.push(...burnAndDeal(state, 1));
      state.phase = "turn";
      log(state, null, "Turn: " + cardLabel(state.communityCards.at(-1)!));
      startNewBettingRound(state);
      break;
    case "turn":
      state.communityCards.push(...burnAndDeal(state, 1));
      state.phase = "river";
      log(state, null, "River: " + cardLabel(state.communityCards.at(-1)!));
      startNewBettingRound(state);
      break;
    case "river":
      goToShowdown(state);
      break;
    default:
      break;
  }
}

function runOutRemainingStreets(state: PokerState) {
  while (state.communityCards.length < 5) {
    const count = state.communityCards.length === 0 ? 3 : 1;
    state.communityCards.push(...burnAndDeal(state, count));
  }
}

function cardLabel(c: Card): string {
  return `${c.rank}${c.suit[0].toUpperCase()}`;
}

function awardUncontestedPot(state: PokerState) {
  const winner = state.players.find(contesting);
  state.pots = computePots(state.players);
  const total = state.pots.reduce((sum, p) => sum + p.amount, 0);
  if (winner && total > 0) {
    winner.stack += total;
    state.winners = [{ seat: winner.seat, amount: total }];
    log(state, null, `${winner.displayName} wins ${total} (everyone else folded)`);
  }
  finishHand(state);
}

function goToShowdown(state: PokerState) {
  state.phase = "showdown";
  state.pots = computePots(state.players);

  const contestants = state.players.filter(contesting);
  const scoreFor = (seat: number): number[] | null => {
    const p = state.players[seat];
    if (!contesting(p)) return null;
    const score = evaluateBestHand([...p.holeCards, ...state.communityCards]);
    return [score.category, ...score.tiebreakers];
  };

  const awards = distributePots(state.pots, state.dealerSeat, state.maxPlayers, scoreFor);
  state.winners = awards.map(({ seat, amount }) => {
    const p = state.players[seat];
    p.stack += amount;
    const score = evaluateBestHand([...p.holeCards, ...state.communityCards]);
    return { seat, amount, handName: handDisplayName(score.category, score.tiebreakers), handCards: score.cards };
  });

  for (const seat of state.winners.map((w) => w.seat)) {
    const w = state.winners.find((x) => x.seat === seat)!;
    log(state, null, `${state.players[seat].displayName} wins ${w.amount} with ${w.handName}`);
  }
  void contestants;
  finishHand(state);
}

function handDisplayName(category: number, tiebreakers: number[]): string {
  const names = [
    "High Card",
    "Pair",
    "Two Pair",
    "Three of a Kind",
    "Straight",
    "Flush",
    "Full House",
    "Four of a Kind",
    "Straight Flush",
  ];
  if (category === 8 && tiebreakers[0] === 14) return "Royal Flush";
  return names[category];
}

function finishHand(state: PokerState) {
  state.phase = "hand-complete";
  state.currentSeat = null;
  state.turnExpiresAt = null;
  for (const p of state.players) {
    // Bets have already been swept into totalContributed and paid out via
    // the pots above — zero currentBet so it can't be double-counted against
    // the awarded stacks by anything reading the post-hand state.
    p.currentBet = 0;
    if (p.status === "active" || p.status === "all-in") {
      p.status = p.stack > 0 ? "active" : "sitting-out";
    }
  }
}

export function applyTimeout(input: PokerState, seat: number): PokerState {
  const state = clone(input);
  if (state.currentSeat !== seat) return state;
  if (!state.turnExpiresAt || Date.now() < state.turnExpiresAt) return state;

  const player = state.players[seat];
  const toCall = state.currentBet - player.currentBet;
  if (toCall > 0) {
    return applyAction(state, seat, { type: "fold" });
  }
  return applyAction(state, seat, { type: "check" });
}

export const compareHands = _compareHands;
