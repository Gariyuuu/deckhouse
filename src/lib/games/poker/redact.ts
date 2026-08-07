import type { PokerState } from "@/lib/games/poker/types";

export type RedactedPokerState = Omit<PokerState, "deck" | "players"> & {
  viewerSeat: number | null;
  players: Array<
    Omit<PokerState["players"][number], "holeCards"> & {
      holeCards: PokerState["players"][number]["holeCards"] | null;
      holeCardCount: number;
    }
  >;
};

/**
 * Strips the deck and every hole card the requesting viewer isn't allowed to
 * see. Only the viewer's own cards, and cards of players who reached
 * showdown without folding, are ever included.
 */
export function redactPokerState(state: PokerState, viewerSeat: number | null): RedactedPokerState {
  const atShowdown = state.phase === "showdown" || state.phase === "hand-complete";

  const players = state.players.map((p) => {
    const isViewer = p.seat === viewerSeat;
    const revealAtShowdown = atShowdown && p.status !== "folded" && p.holeCards.length > 0;
    const visible = isViewer || revealAtShowdown;
    return {
      ...p,
      holeCards: visible ? p.holeCards : null,
      holeCardCount: p.holeCards.length,
    };
  });

  const { deck: _deck, players: _players, ...rest } = state;
  void _deck;
  void _players;

  return { ...rest, players, viewerSeat };
}
