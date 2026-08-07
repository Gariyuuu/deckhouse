import type { PokerPlayer, PotShare } from "@/lib/games/poker/types";

/**
 * Splits all chips contributed this hand into a main pot plus side pots.
 * Standard layered algorithm: each distinct contribution level a player went
 * all-in at creates a new layer; only players who contributed at least that
 * level are eligible to win it, and folded players' chips still count toward
 * the pot but they're never eligible.
 */
export function computePots(players: PokerPlayer[]): PotShare[] {
  const contributors = players.filter((p) => p.totalContributed > 0);
  if (contributors.length === 0) return [];

  const levels = [...new Set(contributors.map((p) => p.totalContributed))].sort((a, b) => a - b);

  const pots: PotShare[] = [];
  let prevLevel = 0;
  for (const level of levels) {
    let layerAmount = 0;
    const eligibleSeats: number[] = [];
    for (const p of contributors) {
      const atThisLayer = Math.min(p.totalContributed, level) - prevLevel;
      if (atThisLayer > 0) layerAmount += atThisLayer;
      if (p.totalContributed >= level && p.status !== "folded") eligibleSeats.push(p.seat);
    }
    if (layerAmount > 0 && eligibleSeats.length > 0) {
      pots.push({ amount: layerAmount, eligibleSeats });
    } else if (layerAmount > 0 && eligibleSeats.length === 0) {
      // Everyone who reached this layer folded — fold this layer's chips into the previous pot.
      if (pots.length > 0) pots[pots.length - 1].amount += layerAmount;
    }
    prevLevel = level;
  }
  return pots;
}

/**
 * Awards each pot to the best hand(s) among its eligible seats. `handScore(seat)`
 * returns a comparable score (higher wins); `null` means the seat isn't
 * contesting (already folded, should not happen given eligibility filtering).
 * Odd chips are distributed one at a time starting from the seat immediately
 * left of the dealer, cycling through tied winners.
 */
export function distributePots(
  pots: PotShare[],
  dealerSeat: number,
  maxPlayers: number,
  scoreFor: (seat: number) => number[] | null
): Array<{ seat: number; amount: number }> {
  const awards = new Map<number, number>();

  for (const pot of pots) {
    const scored = pot.eligibleSeats
      .map((seat) => ({ seat, score: scoreFor(seat) }))
      .filter((s): s is { seat: number; score: number[] } => s.score !== null);
    if (scored.length === 0) continue;

    let bestScore = scored[0].score;
    for (const s of scored) {
      if (compareScoreArrays(s.score, bestScore) > 0) bestScore = s.score;
    }
    const winners = scored.filter((s) => compareScoreArrays(s.score, bestScore) === 0).map((s) => s.seat);

    const share = Math.floor(pot.amount / winners.length);
    let remainder = pot.amount - share * winners.length;

    // Order winners by proximity to the seat left of the dealer for odd-chip distribution.
    const ordered = [...winners].sort(
      (a, b) => ((a - dealerSeat - 1 + maxPlayers) % maxPlayers) - ((b - dealerSeat - 1 + maxPlayers) % maxPlayers)
    );

    for (const seat of ordered) {
      let amount = share;
      if (remainder > 0) {
        amount += 1;
        remainder -= 1;
      }
      awards.set(seat, (awards.get(seat) ?? 0) + amount);
    }
  }

  return [...awards.entries()].map(([seat, amount]) => ({ seat, amount }));
}

function compareScoreArrays(a: number[], b: number[]): number {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const diff = (a[i] ?? 0) - (b[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}
