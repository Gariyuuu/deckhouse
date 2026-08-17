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

- New `/themes` draggable wheel UI (`src/app/themes/theme-wheel.tsx`) — pointer-drag rotation with spring-snap to nearest of 12 segments, live center preview, Apply/Favorite/Random buttons.
- Favorite/equip endpoints (`src/app/api/user/theme/favorite/route.ts`, updates to `src/app/api/user/theme/route.ts`).
- Corrected a known-issue note about the v0.1.0 patch notes' "What's New modal" claim (see `DECISIONS.md`) rather than editing the old entry.

## v0.1.x — (commit `a371b40`)

**fix: resolve pnpm-workspace build-approval placeholders**

- `pnpm-workspace.yaml`'s `allowBuilds` section had literal placeholder text (`"set this to true or false"`) instead of real booleans for `bufferutil`/`core-js`/`utf-8-validate` (transitive deps of `ably`/`ws`). Invalid under strict/CI mode, broke `pnpm install` on Vercel even though it worked locally. Fixed with real `true`/`false` values. See `DECISIONS.md`.

## v0.1.0 — (commit `fba322f`, initial commit)

**feat: initialize Deckhouse card game platform**

- Full initial scaffold: Next.js 16 App Router, Clerk auth, Neon+Drizzle schema, Ably realtime wiring, Poker and Blackjack engines + AI + rooms + practice tables, friends/notifications, initial theme system, tutorials/patch-notes content, base UI (shadcn).
- Patch notes for this version claimed an in-app "What's New" modal shipped — this was aspirational/incorrect and was never actually built (corrected later, see `DECISIONS.md`).

## 2026-08-07 (documentation pass)

- No code changes. Added/expanded canonical documentation set (`CLAUDE.md` expanded, plus 14 new files: `PROJECT_STATE.md`, `TASKS.md`, `HANDOFF.md`, `SESSION_LOG.md`, `CHANGELOG.md`, `ARCHITECTURE.md`, `FEATURES.md`, `DATABASE.md`, `SECURITY.md`, `DEPLOYMENT.md`, `TESTING.md`, `DECISIONS.md`, `FILE_MAP.md`, `ROADMAP.md`, `UI_SYSTEM.md`) to bring the repo to the 17-file handoff standard. Verified typecheck/lint/test/build all pass; verified repo is actually pushed and site is actually live (see `PROJECT_STATE.md`).

## 2026-08-11 (commit `a0cc29e`)

**Add safeQuery fallback helper for read-path DB errors**

- `safeQuery<T>(fn, fallback)` added to `src/lib/db/client.ts` — wraps a read query so a
  transient Neon error degrades to a caller-supplied fallback instead of an uncaught 500.
- Adopted across most read-heavy pages/API routes, including both functions in
  `src/lib/auth/current-user.ts` — see `DATABASE.md` for the full call-site list.
- No version bump / patch-notes entry for this one (treated as infra, not user-facing).

## v0.3.2-prep — 2026-08-13/14 (commits `2756be4`, `5c3cc05`)

**chore: add OG images, robots.txt, sitemap, and richer metadata**

- New `src/app/opengraph-image.tsx`, `src/app/profile/[username]/opengraph-image.tsx`
  (both via `next/og`'s `ImageResponse`), `src/app/robots.ts` (disallows game/social/
  settings routes), `src/app/sitemap.ts`.
- New client-exposed `NEXT_PUBLIC_SITE_URL` env var (falls back to
  `https://deckhouse-three.vercel.app`), read by all of the above.
- Also touched `src/app/layout.tsx` (richer `<head>` metadata).
- No version bump / patch-notes entry for this one either — see `CLAUDE.md`.

## v0.3.2 — 2026-08-15/16 (commits `99bbd24`, `4d1b6f7`)

**feat(polish): motion polish pass**

- Animated loading-state indicators (tables, friends panel, realtime connection status).
- Result-badge settle-in animations, neon-glow poker winner announcement, count-up/down
  token balance, icon-morph invite-copy button.
- Fixed: "Reduced motion" in Settings was stored (`settings.reducedMotion`) but never
  actually suppressed animation — now wired up app-wide via
  `src/components/providers/motion-settings-provider.tsx`, layered on top of (not
  replacing) OS-level `prefers-reduced-motion`.
- `npx eslint .` warning count grew from 4 to 6 (two new `react-hooks/set-state-in-effect`
  warnings from the new status-tracking/count-up state — see `CLAUDE.md`, `TESTING.md`).
- See `content/patch-notes/index.ts`'s v0.3.2 entry for the full user-facing list.

## 2026-08-17 (onboard sync, this pass)

- No application code changed. Re-verified `main` at `4d1b6f7` (10 commits total) against
  the existing 17-file doc set (last fully updated 2026-08-07, partially updated
  2026-08-16 for the polish pass in `CLAUDE.md` only). Corrected `PROJECT_STATE.md`,
  `TASKS.md`, `HANDOFF.md`, `DEPLOYMENT.md`, `ARCHITECTURE.md`, `FILE_MAP.md`,
  `FEATURES.md`, `DATABASE.md`, `SECURITY.md` to reflect the 5 commits above. Added the
  one missing file from the original 17, `API_REFERENCE.md`. Added `NEXT_PUBLIC_SITE_URL`
  to `.env.example` (the code shipped it commit `2756be4` without a matching
  `.env.example` entry). Re-ran `npx tsc --noEmit` (clean), `npx eslint .` (0 errors, 6
  warnings, matches documented count), `npx vitest run` (40/40), and a local `next build`
  with a placeholder `DATABASE_URL` (succeeds, 4 new SEO routes present). Re-confirmed
  the live deployment (`https://deckhouse-three.vercel.app` → HTTP 200) and that the repo
  is still fully pushed to `origin/main`.
