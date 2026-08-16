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
    version: "0.3.2",
    date: "2026-08-15",
    categories: {
      New: [
        "Loading states for tables, the friends panel, and live realtime connections now show an animated status indicator alongside the existing text",
      ],
      Improved: [
        "Blackjack/Poker/Push result badges now stamp in with a quick settle animation",
        "The poker winner announcement gets a subtle neon glow treatment",
        "Your token balance now counts up/down smoothly instead of snapping to the new number",
        "The invite-link copy button's icon now morphs between Copy and Check instead of swapping instantly",
      ],
      Fixed: [
        "\"Reduced motion\" in Settings was stored but never actually suppressed any animation — it's now wired up app-wide, and layers on top of (never replaces) your OS-level reduced-motion preference",
      ],
      Balance: [],
      UI: [],
      "Known Issues": [],
    },
  },
  {
    version: "0.3.1",
    date: "2026-08-07",
    categories: {
      New: [],
      Improved: [
        "Your equipped theme (or custom background) now shows up across the entire app — landing page, hub, lobby, everywhere — not just behind Poker/Blackjack tables",
        "Applying a theme, uploading a background, or toggling it now updates the whole app immediately, no refresh needed",
      ],
      Fixed: [
        "The v0.3.0 backdrop art only ever rendered on live Poker/Blackjack tables; picking a theme elsewhere had no visible effect anywhere else in the app",
      ],
      Balance: [],
      UI: [],
      "Known Issues": [],
    },
  },
  {
    version: "0.3.0",
    date: "2026-08-07",
    categories: {
      New: [
        "Every table theme now has real generated artwork instead of a flat gradient — visible in the theme wheel, the grid picker, and as the actual page backdrop behind Poker and Blackjack tables",
        "Upload your own background — PNG, JPEG, or WebP up to 4MB, from Themes. Your upload overrides the theme backdrop on every table until you switch it off, and can be swapped or removed any time",
      ],
      Improved: [],
      Fixed: [],
      Balance: [],
      UI: [
        "Theme wheel's center preview and the theme grid cards now show the real backdrop image instead of just a gradient swatch",
      ],
      "Known Issues": [
        "Custom backgrounds are stored per-player, not per-room — the table felt (set by the room host) is still shared, but your personal backdrop is private to you and not visible to other players at your table",
      ],
    },
  },
  {
    version: "0.2.0",
    date: "2026-08-07",
    categories: {
      New: [
        "Theme wheel — drag to spin the circular picker, live preview snaps to the nearest theme on release",
        "Favorite themes — mark any table theme as a favorite from the wheel or the grid; favorites persist and show up in your Collection",
        "Deckhouse is live in production, backed by a real Neon database, Clerk auth, and Ably realtime multiplayer",
      ],
      Improved: [
        "Equipping a theme now also unlocks it into your Collection automatically",
      ],
      Fixed: [
        "A malformed pnpm build-approval setting was breaking installs in production — fixed",
      ],
      Balance: [],
      UI: [],
      "Known Issues": [
        "The in-app 'What's New' modal mentioned in v0.1.0 hasn't actually been built yet",
        "Baccarat, Dou Dizhu, and Old Maid are still not playable",
        "Career mode, achievements, and daily challenges are still not wired up",
      ],
    },
  },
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
