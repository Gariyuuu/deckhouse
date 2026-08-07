import { RANK_VALUE } from "@/lib/games/shared/cards";
import { evaluateBestHand } from "@/lib/games/poker/hand-evaluator";
import type { PokerAction, PokerPlayer, PokerState } from "@/lib/games/poker/types";
import type { AiPersona } from "@/lib/ai/personas";

/** Simplified Chen-formula-style preflop strength, normalized to roughly [0, 1]. */
function preflopStrength(player: PokerPlayer): number {
  const [a, b] = player.holeCards;
  if (!a || !b) return 0;
  const hi = Math.max(RANK_VALUE[a.rank], RANK_VALUE[b.rank]);
  const lo = Math.min(RANK_VALUE[a.rank], RANK_VALUE[b.rank]);
  const pair = a.rank === b.rank;
  const suited = a.suit === b.suit;
  const gap = hi - lo;

  let score = hi / 14;
  if (pair) score += 0.35 + hi / 60;
  if (suited) score += 0.08;
  if (!pair && gap <= 4) score += (5 - gap) * 0.025; // connector bonus
  return Math.min(1, score);
}

function postflopStrength(player: PokerPlayer, community: PokerState["communityCards"]): number {
  if (community.length === 0) return preflopStrength(player);
  const score = evaluateBestHand([...player.holeCards, ...community]);
  // category is 0-8; normalize with a slight curve so mid-strength hands (pair, two pair)
  // don't look artificially strong relative to how often they actually win.
  const base = score.category / 8;
  return Math.min(1, base * 0.85 + 0.1);
}

function randomBetween(min: number, max: number): number {
  return Math.round(min + Math.random() * (max - min));
}

export function decidePokerAction(state: PokerState, seat: number, persona: AiPersona): PokerAction {
  const player = state.players[seat];
  const toCall = state.currentBet - player.currentBet;
  const strength =
    state.phase === "preflop" ? preflopStrength(player) : postflopStrength(player, state.communityCards);

  const playThreshold = 0.32 + (1 - persona.tightness) * -0.15 + persona.tightness * 0.18;
  const raiseThreshold = 0.6 - persona.aggression * 0.15;

  const isBluffing = Math.random() < persona.bluffFrequency * (toCall === 0 ? 0.4 : 1);
  const effectiveStrength = isBluffing ? Math.max(strength, 0.75) : strength;

  const potOddsCall = toCall > 0 ? toCall / (potEstimate(state) + toCall) : 0;

  // Facing no bet: check unless strong enough (or bluffing) to bet.
  if (toCall === 0) {
    if (effectiveStrength >= raiseThreshold && player.stack > 0) {
      return sizedBet(state, player, effectiveStrength, persona);
    }
    return { type: "check" };
  }

  // Facing a bet.
  if (effectiveStrength < playThreshold && effectiveStrength < potOddsCall + 0.1) {
    return { type: "fold" };
  }
  if (effectiveStrength >= raiseThreshold + 0.1 && Math.random() < 0.6) {
    return sizedRaise(state, player, effectiveStrength, persona);
  }
  if (toCall >= player.stack) {
    return { type: "all-in" };
  }
  return { type: "call" };
}

function potEstimate(state: PokerState): number {
  return state.players.reduce((sum, p) => sum + p.currentBet, 0) + state.pots.reduce((s, p) => s + p.amount, 0);
}

function sizedBet(state: PokerState, player: PokerPlayer, strength: number, persona: AiPersona): PokerAction {
  const pot = Math.max(potEstimate(state), state.bigBlind * 2);
  const fraction = 0.4 + strength * 0.3 + persona.aggression * 0.2;
  const amount = Math.min(player.stack, Math.max(state.bigBlind, Math.round(pot * fraction)));
  if (amount >= player.stack) return { type: "all-in" };
  return { type: "bet", amount };
}

function sizedRaise(state: PokerState, player: PokerPlayer, strength: number, persona: AiPersona): PokerAction {
  const minTotal = state.currentBet + state.minRaise;
  const pot = Math.max(potEstimate(state), state.bigBlind * 2);
  const fraction = 0.5 + strength * 0.4 + persona.aggression * 0.3;
  const target = Math.max(minTotal, Math.round(state.currentBet + pot * fraction));
  const maxTotal = player.currentBet + player.stack;
  const amount = Math.min(target, maxTotal);
  if (amount >= maxTotal) return { type: "all-in" };
  return { type: "raise", amount };
}

/** Small delay so AI turns feel like a real player thinking, not an instant bot response. */
export function aiThinkDelayMs(persona: AiPersona): number {
  return randomBetween(500, 1400) + (persona.difficulty === "Hard" ? 300 : 0);
}
