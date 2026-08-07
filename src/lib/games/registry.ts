import type { GameId } from "@/lib/db/schema";

export interface GameMeta {
  id: GameId;
  name: string;
  shortName: string;
  route: string;
  players: string;
  difficulty: "Easy" | "Medium" | "Hard";
  description: string;
  tagline: string;
  accent: string; // tailwind gradient classes
  status: "live" | "coming-soon";
}

export const GAMES: GameMeta[] = [
  {
    id: "poker",
    name: "No-Limit Texas Hold'em",
    shortName: "Texas Hold'em",
    route: "/poker",
    players: "2–9 players",
    difficulty: "Medium",
    tagline: "The flagship table.",
    description:
      "Full no-limit hold'em with side pots, all-ins, and a real hand evaluator. Play cash games, heads-up, or sit & go tournaments.",
    accent: "from-violet-500 to-indigo-500",
    status: "live",
  },
  {
    id: "blackjack",
    name: "Blackjack",
    shortName: "Blackjack",
    route: "/blackjack",
    players: "1–7 players",
    difficulty: "Easy",
    tagline: "Fast, simple, addictive.",
    description:
      "Classic 21 against the dealer. Hit, stand, double, split — dealer stands on soft 17.",
    accent: "from-emerald-500 to-teal-500",
    status: "live",
  },
  {
    id: "baccarat",
    name: "Baccarat",
    shortName: "Baccarat",
    route: "/baccarat",
    players: "1–8 players",
    difficulty: "Easy",
    tagline: "Elegant and effortless.",
    description:
      "Bet on Player, Banker, or Tie. Built-in tutorial demystifies the third-card rule.",
    accent: "from-rose-500 to-orange-400",
    status: "coming-soon",
  },
  {
    id: "doudizhu",
    name: "Dou Dizhu (斗地主)",
    shortName: "Dou Dizhu",
    route: "/doudizhu",
    players: "3 players",
    difficulty: "Hard",
    tagline: "Landlord vs. farmers.",
    description:
      "The beloved Chinese climbing game. Bid for landlord, play bombs, and drop the rocket.",
    accent: "from-red-500 to-amber-500",
    status: "coming-soon",
  },
  {
    id: "old-maid",
    name: "Old Maid",
    shortName: "Old Maid",
    route: "/old-maid",
    players: "2–6 players",
    difficulty: "Easy",
    tagline: "Silly, casual, chaotic.",
    description:
      "Draw blind, ditch your pairs, and don't get stuck holding the Old Maid.",
    accent: "from-pink-500 to-fuchsia-500",
    status: "coming-soon",
  },
];

export function getGame(id: string): GameMeta | undefined {
  return GAMES.find((g) => g.id === id);
}
