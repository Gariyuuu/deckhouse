# DECISIONS.md

Dated architecture decision record. Items marked **(inferred)** are reconstructed from code/doc evidence rather than an explicit stated rationale found verbatim — flagged as such.

## 2026-08-07 — No real-money gambling, fictional currency only

**Decision**: Tokens/XP are entirely fictional, cannot be purchased or cashed out.
**Why**: Stated product constraint from the outset (`PROJECT_CONTEXT.md`, `AGENTS.md`) — Deckhouse is positioned as a social game platform, explicitly not a casino.
**Status**: Still true; `users.tokens` defaults to 500 with no payment integration anywhere in the codebase (no Stripe, no payment routes found).

## 2026-08-07 — Auth enforced per-resource, not via middleware path-matching

**Decision**: `src/proxy.ts` calls bare `clerkMiddleware()` with no `.protect()`/matcher-based route gating. Every page calls `getOrCreateProfile()`+`redirect()`; every protected API route calls `requireProfile()` (throws if unauthenticated).
**Why**: Two stated reasons in `PROJECT_CONTEXT.md`/`AGENTS.md`: (1) Clerk's current guidance deprecates middleware-based path matching in favor of per-resource checks; (2) `auth.protect()` inside middleware was observed to be flaky under Clerk's "keyless" dev-mode auto-provisioning combined with Turbopack during this project's initial build.
**Consequence**: API auth failures surface as generic 500s rather than 401s (accepted trade-off, documented, no data exposure).
**Status**: Current and intentional — `CLAUDE.md` explicitly instructs not to reintroduce middleware-based gating without re-reading this context.

## 2026-08-07 — Ably for realtime, content-free "ping" pattern

**Decision**: Use Ably for the realtime transport; the server never puts actual game state on the Ably wire, only a content-free "something changed" ping per room. Clients react by re-fetching their own redacted state via authenticated REST.
**Why (per `README.md`)**: Ably's free tier, simple pub/sub REST + client SDK, and — critically — no persistent server process requirement, which is a hard constraint on Vercel's serverless model (a raw WebSocket server wouldn't survive Vercel's execution model).
**Why the content-free-ping design specifically (inferred from `AGENTS.md`'s non-negotiables + `ARCHITECTURE.md`)**: keeps hidden game information (deck, hole cards) from ever traveling over a broadcast channel, even if a subscribe token were somehow misused — redaction happens once, centrally, on the authenticated REST path, not duplicated per-transport.
**Fallback**: If `ABLY_API_KEY` is unset, publish silently no-ops and clients poll every 2.5–4s instead — the app still functions without Ably configured.

## 2026-08-07 — Game engines as pure, framework-free reducers

**Decision**: `src/lib/games/<game>/engine.ts` files are pure `(state, action) -> newState` functions: no DB, no network, no wall-clock-dependent rule logic.
**Why (inferred from `AGENTS.md`'s stated rationale)**: this is what makes them unit-testable in isolation and keeps them server-authoritative — the client is never trusted to compute game outcomes.
**Evidence it's actually followed**: `tests/poker/engine.test.ts` and `tests/blackjack/engine.test.ts` construct state by hand and call the engine directly with no DB/mocking infrastructure needed, which would not be possible if the engines had side effects.

## 2026-08-07 — Neon via Vercel marketplace integration, not `neonctl` directly

**Decision**: Provisioned Neon through `vercel integration add neon` rather than `neonctl projects create`.
**Why**: `neonctl projects create` failed with "organization is managed by Vercel" — the Vercel org backing this project is Vercel-managed, which blocks direct Neon CLI project creation. The marketplace integration path works around this and additionally auto-writes `DATABASE_URL` and `POSTGRES_*`/`PG*` aliases into Vercel env vars for all environments.
**Status**: This is environment-specific troubleshooting more than a preference — if a future session hits the same `neonctl` error on a different Vercel org, this is the known workaround.

## 2026-08-07 — `pnpm-workspace.yaml` `allowBuilds` must use real booleans

**Decision/incident**: `allowBuilds` (governing which transitive deps, e.g. `bufferutil`/`core-js`/`utf-8-validate` pulled in by `ably`/`ws`, are allowed to run install scripts) briefly contained literal placeholder text (`"set this to true or false"`) instead of real `true`/`false` values.
**Why it mattered**: valid under pnpm locally but invalid under strict/CI mode, which hard-failed `pnpm install` specifically on Vercel (not reproducible locally) — a classic "works on my machine" CI gotcha.
**Fix**: commit `a371b40`, real booleans substituted.
**Status**: Fixed and flagged in `CLAUDE.md` as a "don't touch without review" area — if this file is ever regenerated or merged carelessly, re-check it didn't regress.

## 2026-08-07 — "What's New" modal patch-note correction, not retroactive edit

**Decision**: The v0.1.0 patch notes claimed an in-app "What's New" modal had shipped. It hadn't — that entry was aspirational/incorrect. Rather than editing the historical v0.1.0 entry, the correction was made as a Known Issues note in the v0.2.0 entry.
**Why (inferred)**: preserves patch notes as an honest historical record (don't rewrite history to hide a documentation mistake) even at the cost of leaving a technically-inaccurate old entry in place, clearly annotated as wrong going forward.
**Status**: The modal itself is still not built (see `TASKS.md`/`FEATURES.md`).

## 2026-08-07 (this session) — Kept `PROJECT_CONTEXT.md` alongside the new 17-file set

**Decision**: `PROJECT_CONTEXT.md` (pre-existing, not one of the 17 canonical filenames) was left in place rather than deleted, since it contains real narrative detail — much of it was the primary source used to write `ARCHITECTURE.md`, `FEATURES.md`, `DEPLOYMENT.md`, etc. this session.
**Why**: Deleting a file with genuine unique content (the "if you're picking this up next" prioritized list, the exact CLI provisioning commands used) to satisfy a filename standard would be a net loss of information. Redundant sections now duplicated across the canonical files are acceptable overlap, not a reason to delete the source.
**Status**: `AGENTS.md`'s existing instruction ("Read `PROJECT_CONTEXT.md` first ... don't rediscover it by grepping") still points here — consider whether to update `AGENTS.md` to point new agents at `HANDOFF.md` first instead, since that's now the more complete entry point. Left as-is this session since `AGENTS.md` wasn't in scope of the requested file set, but flagging for a future pass.
