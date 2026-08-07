@AGENTS.md

# Deckhouse

Social multiplayer card game hub (Poker, Blackjack, Baccarat, Dou Dizhu, Old Maid). No real-money gambling anywhere — all chips/XP/tokens are fictional and that must stay true of anything you add.

**Read `PROJECT_CONTEXT.md` first** — it has the full architecture, what's built vs. not, and known simplifications. Don't rediscover it by grepping.

## Non-negotiables

- Game engines (`src/lib/games/*/engine.ts`) are pure reducers: no DB, no network, no `Date.now()`-dependent logic baked into game rules (timers are handled by the caller). Keep them that way — it's what makes them unit-testable and server-authoritative.
- Never send hidden information (deck contents, other players' hole cards) to a client. Every live-state API response must go through that game's `redact.ts` first. If you add a new piece of hidden state, redact it there, not ad hoc in the route.
- Client never decides who won, how much someone bet, or what card was dealt — always call the engine and trust its return value. Validate every action server-side even if the UI already prevents illegal moves.
- Randomness (deck shuffling) happens server-side only, via `shuffle()`/`secureRandomInt()` in `src/lib/games/shared/cards.ts` (uses `crypto.getRandomValues`). Don't shuffle client-side or accept a client-supplied deck order.
- New game engines should follow the existing shape: `types.ts`, `engine.ts` (+ `PokerRuleError`-style typed error class), `redact.ts`, `persistence.ts` (reuses the shared `live_game_states` table — see Poker/Blackjack's for the pattern), `table-service.ts` (DB + Ably + AI-turn-loop glue), then API routes under `/api/rooms/[code]/<game>/*`.

## Working in this codebase

- This is Next.js **16**, not the Next.js you know — `params`/`searchParams` are async, middleware lives at `src/proxy.ts` (not `middleware.ts`), use `PageProps<'/route'>`/`LayoutProps<'/route'>`/`RouteContext<'/route'>` from the generated types. If TypeScript can't find those types after adding/renaming a route, run `npx next typegen`.
- `next build` no longer runs ESLint (that changed in v16) — run `npx eslint .` separately, don't assume a clean build means clean lint.
- Local build/typecheck needs *a* `DATABASE_URL` (even a fake-but-well-formed one) because Next statically evaluates route modules that import the DB client at build time. It doesn't need to be reachable for `npm run build`/`tsc --noEmit` to succeed.
- Auth is enforced per-resource (`getOrCreateProfile()`+`redirect()` in pages, `requireProfile()` in API routes), not via middleware path matching — Clerk deprecated the latter, and `auth.protect()` in `proxy.ts` was also flaky under Clerk's keyless dev mode + Turbopack in this session. Don't reintroduce route-matcher-based protection in `proxy.ts`.
- Tests live in `/tests`, mirroring `src/lib`. Run with `npx vitest run`. The poker/blackjack engine tests construct state by hand (bypassing the real shuffle) to get deterministic scenarios — see `buildManualState`/`padDeck` helpers in `tests/blackjack/engine.test.ts` for the pattern if you add tests for a new engine.
- Brand colors, fonts, and the `.text-brand-gradient`/`.bg-brand-gradient` utilities live in `src/app/globals.css`. Table felt/background themes (the 12 cosmetic themes, separate from light/dark mode) are in `src/lib/themes/table-themes.ts`.
- Bump `content/patch-notes/index.ts` (new entry, never edit old ones) and the version in `package.json` after any user-facing feature lands.

