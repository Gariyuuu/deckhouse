# CLAUDE.md — Deckhouse Operating Manual

This is the operating manual for any Claude Code session (or other AI agent) working in this repo. It supplements, not replaces, the existing `AGENTS.md` and `PROJECT_CONTEXT.md` — read all three; this file is the "rules of the road," the other two are the "what and why."

**Read order for a fresh session:** `HANDOFF.md` first, then `PROJECT_STATE.md` and `TASKS.md`, then this file, then `PROJECT_CONTEXT.md` for full architectural depth.

## What this project is

Deckhouse is a social, browser-based multiplayer card-game hub (Next.js 16 + Clerk + Neon/Drizzle + Ably). Poker and Blackjack are real, playable, deployed. Baccarat/Dou Dizhu/Old Maid are registry entries only — no engine, no route, no UI. See `FEATURES.md` for the verified breakdown.

**Current task:** `T-001` — Blackjack multiplayer bet-sync window (not started; the repo
is otherwise at a clean, deployed, fully-passing resting point). See `TASKS.md`.

## Non-negotiables (do not violate without explicit user sign-off)

- **No real money, ever.** All chips/tokens/XP are fictional and cannot be bought or cashed out. This is a stated product constraint (`PROJECT_CONTEXT.md`, `AGENTS.md`), not a suggestion.
- **Game engines stay pure.** `src/lib/games/<game>/engine.ts` are framework-free reducers: `(state, action) -> newState`, no DB access, no network calls, no `Date.now()`-dependent rule logic (timers are the caller's job, not the engine's). This is what makes them unit-testable and server-authoritative. Don't add side effects to an engine file.
- **Never leak hidden state to a client.** Every live-state API response must pass through that game's `<game>/redact.ts` before going out. If you add new hidden state (a new hole card, a new secret field), redact it there — not ad hoc in the route handler.
- **Client never adjudicates.** The client never decides who won, what was bet, or what card was dealt. It calls the engine via an API route and trusts the return value. Validate every action server-side even if the UI already prevents illegal moves client-side.
- **Randomness is server-side only.** Deck shuffling uses `shuffle()`/`secureRandomInt()` in `src/lib/games/shared/cards.ts` (`crypto.getRandomValues`). Never shuffle client-side or accept a client-supplied deck order.
- **Don't reintroduce middleware-based route protection.** `src/proxy.ts` intentionally just calls `clerkMiddleware()` with no `.protect()`/matcher-based gating — auth is enforced per-resource (`getOrCreateProfile()`+`redirect()` in pages, `requireProfile()` in API routes) because Clerk's own guidance deprecates middleware path-matching, and `auth.protect()` was flaky under Clerk's keyless dev mode + Turbopack in the session that built this. If you're tempted to "simplify" auth by moving it back into `src/proxy.ts`, don't.
- **Never write real secret values into any doc or commit.** `.env.local` is gitignored (confirmed). Use placeholders (`sk_live_xxx`, `postgres://...`) in all documentation.

## Working in this codebase

- **Next.js 16, not the Next.js in your training data.** `params`/`searchParams` are async (`await props.params`). Middleware lives at `src/proxy.ts` exporting a `proxy`-convention default export, not `middleware.ts`. Use the generated `PageProps<'/route'>`/`LayoutProps<'/route'>`/`RouteContext<'/route'>` helpers. If TypeScript can't find those types after adding/renaming a route file, run `npx next typegen`.
- **`next build` no longer runs ESLint** (changed in v16). Run `npx eslint .` separately — a clean build does not imply clean lint.
- **Local build/typecheck needs *a* `DATABASE_URL`**, even a fake-but-well-formed one (e.g. `postgres://user:pass@localhost:5432/fake`), because Next statically evaluates route modules that import the DB client at build time. It does not need to be reachable. Verified: `DATABASE_URL="postgres://user:pass@localhost:5432/fake" npx next build` succeeds.
- **Tests live in `/tests`, mirroring `src/lib`.** Run with `npx vitest run`. Poker/Blackjack engine tests build state by hand (bypassing real shuffle) for determinism — see `buildManualState`/`padDeck` in `tests/blackjack/engine.test.ts` for the pattern when adding a new engine's tests.
- **New game engines follow the existing shape**: `<game>/types.ts`, `<game>/engine.ts` (+ a `<Game>RuleError`-style typed error class), `<game>/redact.ts`, `<game>/persistence.ts` (reuses the shared `live_game_states` table), `<game>/table-service.ts` (DB + Ably + AI-turn-loop glue) — then API routes under `/api/rooms/[code]/<game>/*`. `src/lib/games/baccarat|doudizhu|old-maid/` currently exist as empty directories — the scaffold is anticipated, not started.
- **Brand/theme system**: colors, fonts, `.text-brand-gradient`/`.bg-brand-gradient` utilities live in `src/app/globals.css`. The 12 cosmetic table themes (separate from light/dark mode) are in `src/lib/themes/table-themes.ts`.
- **Bump `content/patch-notes/index.ts`** (add a new entry, never edit old ones) and the version in `package.json` after any user-facing feature ships. Current version: `0.3.2` (motion-polish pass, commit `99bbd24`, 2026-08-15). Note: the SEO/metadata surface (OG images, `robots.ts`, `sitemap.ts`, commit `2756be4`) and the `safeQuery()` DB-fallback helper (commit `a0cc29e`) both landed without a version bump or patch-notes entry — apparently treated as infra, not user-facing features; not flagged as a bug, just worth knowing the convention isn't 100% consistently applied.
- **`safeQuery()` (`src/lib/db/client.ts`)** wraps a *read* query so a Neon hiccup degrades to a fallback value instead of an uncaught 500. Never wrap a write with it — see the function's own doc comment.
- **`NEXT_PUBLIC_SITE_URL`** (added commit `2756be4`) is a client-exposed env var used only by the new OG-image/`src/app/robots.ts`/`src/app/sitemap.ts` files; not a secret. Falls back to `https://deckhouse-three.vercel.app` if unset.
- **AGENTS.md contains an auto-managed block** ("This is NOT the Next.js you know...") that `next dev` rewrites on every run. Leave it — removing it from a diff just re-creates the uncommitted change; committing it with real work keeps the tree clean.

## Known noisy-but-harmless states

- `npx eslint .` currently reports 6 pre-existing warnings (react-hooks/set-state-in-effect in `src/components/games/poker/poker-table-client.tsx`, `src/components/games/blackjack/blackjack-table-client.tsx`, `src/components/games/poker/turn-timer.tsx`, `src/components/social/friends-panel.tsx`, `src/components/layout/coin-badge.tsx`, `src/lib/realtime/use-room-channel.ts`) — 0 errors. Count grew from 4 to 6 during the 2026-08-15 motion-polish pass (new `useRoomChannel` status tracking + `CoinBadge` count-up both sync external/animated state from an effect, the same accepted shape as the pre-existing ones). Don't treat these as newly-introduced unless the count changes again.
- `npx vitest run` reports a Vite config warning about CommonJS/ESM in `vitest.config.ts` — cosmetic, not a failure.

## Don't touch without review

- `src/proxy.ts` (see auth note above).
- `src/lib/games/*/engine.ts` purity (see non-negotiables above).
- `pnpm-workspace.yaml`'s `allowBuilds` section — a past incident had literal placeholder text (`"set this to true or false"`) instead of real booleans, which broke `pnpm install` in Vercel's CI (see `DECISIONS.md`). Keep this as real `true`/`false` values only.
