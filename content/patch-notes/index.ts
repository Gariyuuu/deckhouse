export interface PatchNoteEntry {
  version: string;
  date: string; // ISO date
  categories: Partial<Record<"New" | "Improved" | "Fixed" | "Balance" | "UI" | "Known Issues", string[]>>;
}

/**
 * Newest first. Never rewrite or delete a past entry — append new ones above.
 */
export const PATCH_NOTES: PatchNoteEntry[] = [
  {
    version: "0.1.0",
    date: "2026-08-07",
    categories: {
      New: [
        "Deckhouse launches: landing page, game hub, and account system",
        "No-Limit Texas Hold'em — cash games, heads-up, and AI practice tables",
        "Full poker hand evaluator with side pots, all-ins, and split pots",
        "Blackjack against the dealer with hit / stand / double / split",
        "Private rooms with shareable join codes and AI-filled seats",
        "Clerk accounts, player profiles, and per-game statistics",
        "Basic table theme picker (12 themes)",
        "Patch Notes page and in-app 'What's New' modal",
      ],
      Improved: [],
      Fixed: [],
      Balance: [],
      UI: ["Dark-mode-first design system with a brand gradient identity"],
      "Known Issues": [
        "Baccarat, Dou Dizhu, and Old Maid are not yet playable",
        "Career mode, achievements, and daily challenges are not yet wired up",
        "Theme wheel picker (drag-to-spin) not yet built — themes use a grid picker for now",
      ],
    },
  },
];

export function latestVersion(): string {
  return PATCH_NOTES[0]?.version ?? "0.0.0";
}
