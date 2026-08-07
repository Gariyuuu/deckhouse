import type { Card } from "@/lib/games/shared/cards";

export type PokerPhase =
  | "waiting"
  | "preflop"
  | "flop"
  | "turn"
  | "river"
  | "showdown"
  | "hand-complete";

export type PlayerStatus = "active" | "folded" | "all-in" | "sitting-out" | "empty";

export interface PokerPlayer {
  seat: number;
  userId: string | null;
  isAi: boolean;
  aiPersonaId?: string;
  displayName: string;
  avatarUrl?: string | null;
  stack: number;
  holeCards: Card[];
  status: PlayerStatus;
  currentBet: number;
  totalContributed: number;
  hasActed: boolean;
  isConnected: boolean;
}

export interface PotShare {
  amount: number;
  eligibleSeats: number[];
}

export interface PokerWinner {
  seat: number;
  amount: number;
  handName?: string;
  handCards?: Card[];
}

export interface PokerLogEntry {
  seat: number | null;
  message: string;
  ts: number;
}

export type PokerMode = "cash" | "heads-up" | "sit-n-go" | "practice";

export interface PokerState {
  phase: PokerPhase;
  mode: PokerMode;
  maxPlayers: number;
  players: PokerPlayer[];
  communityCards: Card[];
  deck: Card[];
  dealerSeat: number;
  smallBlind: number;
  bigBlind: number;
  pots: PotShare[];
  currentSeat: number | null;
  currentBet: number;
  minRaise: number;
  lastAggressorSeat: number | null;
  turnExpiresAt: number | null;
  turnTimerSeconds: number;
  handNumber: number;
  actionLog: PokerLogEntry[];
  winners: PokerWinner[];
}

export type PokerAction =
  | { type: "fold" }
  | { type: "check" }
  | { type: "call" }
  | { type: "bet"; amount: number }
  | { type: "raise"; amount: number }
  | { type: "all-in" };

export const ACTIVE_STATUSES: PlayerStatus[] = ["active", "all-in"];

export function totalPotAmount(state: PokerState): number {
  return state.pots.reduce((sum, p) => sum + p.amount, 0) + state.players.reduce((sum, p) => sum + p.currentBet, 0);
}
