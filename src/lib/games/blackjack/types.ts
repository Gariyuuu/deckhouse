import type { Card } from "@/lib/games/shared/cards";

export type HandStatus = "active" | "stand" | "bust" | "blackjack";

export interface BlackjackHand {
  cards: Card[];
  bet: number;
  status: HandStatus;
  isDoubled: boolean;
  fromSplit: boolean;
  result?: "win" | "lose" | "push" | "blackjack-win";
  payout?: number;
}

export type SeatStatus = "active" | "sitting-out" | "empty";

export interface BlackjackPlayer {
  seat: number;
  userId: string | null;
  isAi: boolean;
  aiPersonaId?: string;
  displayName: string;
  avatarUrl?: string | null;
  stack: number;
  status: SeatStatus;
  hands: BlackjackHand[];
  activeHandIndex: number;
  pendingBet: number;
}

export type BlackjackPhase = "waiting" | "betting" | "player-turns" | "dealer-turn" | "round-complete";

export interface BlackjackLogEntry {
  seat: number | null;
  message: string;
  ts: number;
}

export interface BlackjackState {
  phase: BlackjackPhase;
  maxPlayers: number;
  players: BlackjackPlayer[];
  dealerCards: Card[];
  dealerHoleHidden: boolean;
  deck: Card[];
  currentSeat: number | null;
  minBet: number;
  maxBet: number;
  roundNumber: number;
  actionLog: BlackjackLogEntry[];
  turnExpiresAt: number | null;
  turnTimerSeconds: number;
}

export type BlackjackAction =
  | { type: "bet"; amount: number }
  | { type: "hit" }
  | { type: "stand" }
  | { type: "double" }
  | { type: "split" };
