# CHANGELOG.md

Reconstructed from `git log` (5 commits total, all on `main`) and `content/patch-notes/index.ts`. Dates are commit-author dates from `git log`.

## v0.3.1 — 2026-08-07 (commit `f62b684`)

**fix: apply theme/custom backgrounds site-wide, not just game tables**

- v0.3.0 only rendered the theme/custom background on Poker and Blackjack room pages via a per-page `GameBackdrop` wrapper. Every other route (landing, hub, etc.) never showed it.
- Root layout (`src/app/layout.tsx`) now sets the resolved backdrop as an inline `background-image` on `<body>` for every route, for signed-in users.
- `getOrCreateProfile()` wrapped in React's `cache()` so the layout and `Navbar` (which both call it per-request) share one DB query instead of two.
- Theme apply / background upload / toggle / remove now call `router.refresh()` so changes are visible immediately without a manual page reload.
- Removed the now-redundant per-page `GameBackdrop` component.

Files touched: `PROJECT_CONTEXT.md`, `content/patch-notes/index.ts`, `package.json`, `src/app/blackjack/[code]/page.tsx`, `src/app/layout.tsx`, `src/app/poker/[code]/page.tsx`, `src/app/themes/custom-background.tsx`, `src/app/themes/page.tsx`, `src/app/themes/themes-client.tsx`, `src/components/layout/game-backdrop.tsx` (removed), `src/lib/auth/current-user.ts`.

## v0.3.0 — 2026-08-07 (commit `c0c9f11`)

**feat: real PNG theme backdrops + custom background uploads**

- Replaced CSS-gradient theme previews with real, procedurally generated 960x540 PNGs per theme (`public/backgrounds/{id}.png`, generated via `scripts/generate-backgrounds.mjs`, pure-JS via `pngjs`, no native canvas dependency).
- Added custom background image upload (`/api/user/background`), stored in Vercel Blob, controlled by new `users.customBackgroundUrl` / `useCustomBackground` schema columns.
- New `GameBackdrop` component applying the backdrop on game-table pages (later found to be too narrowly scoped, fixed in v0.3.1).

Files touched (29 total): includes all 12 `public/backgrounds/*.png`, `scripts/generate-backgrounds.mjs`, `src/app/api/user/background/route.ts`, `src/app/themes/custom-background.tsx`, schema/theme-lib changes.

## v0.2.0 — (commit `34233f1`, same date range as above per repo history)

**feat: add draggable theme picker wheel, favorites, and v0.2.0 patch notes**

- New `/themes` draggable wheel UI (`theme-wheel.tsx`) — pointer-drag rotation with spring-snap to nearest of 12 segments, live center preview, Apply/Favorite/Random buttons.
- Favorite/equip endpoints (`src/app/api/user/theme/favorite/route.ts`, updates to `src/app/api/user/theme/route.ts`).
- Corrected a known-issue note about the v0.1.0 patch notes' "What's New modal" claim (see `DECISIONS.md`) rather than editing the old entry.

## v0.1.x — (commit `a371b40`)

**fix: resolve pnpm-workspace build-approval placeholders**

- `pnpm-workspace.yaml`'s `allowBuilds` section had literal placeholder text (`"set this to true or false"`) instead of real booleans for `bufferutil`/`core-js`/`utf-8-validate` (transitive deps of `ably`/`ws`). Invalid under strict/CI mode, broke `pnpm install` on Vercel even though it worked locally. Fixed with real `true`/`false` values. See `DECISIONS.md`.

## v0.1.0 — (commit `fba322f`, initial commit)

**feat: initialize Deckhouse card game platform**

- Full initial scaffold: Next.js 16 App Router, Clerk auth, Neon+Drizzle schema, Ably realtime wiring, Poker and Blackjack engines + AI + rooms + practice tables, friends/notifications, initial theme system, tutorials/patch-notes content, base UI (shadcn).
- Patch notes for this version claimed an in-app "What's New" modal shipped — this was aspirational/incorrect and was never actually built (corrected later, see `DECISIONS.md`).

## Unreleased / this session — 2026-08-07 (documentation pass)

- No code changes. Added/expanded canonical documentation set (`CLAUDE.md` expanded, plus 14 new files: `PROJECT_STATE.md`, `TASKS.md`, `HANDOFF.md`, `SESSION_LOG.md`, `CHANGELOG.md`, `ARCHITECTURE.md`, `FEATURES.md`, `DATABASE.md`, `SECURITY.md`, `DEPLOYMENT.md`, `TESTING.md`, `DECISIONS.md`, `FILE_MAP.md`, `ROADMAP.md`, `UI_SYSTEM.md`) to bring the repo to the 17-file handoff standard. Verified typecheck/lint/test/build all pass; verified repo is actually pushed and site is actually live (see `PROJECT_STATE.md`).
