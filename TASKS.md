# TASKS.md

Task tracking for Deckhouse. Reconstructed from `PROJECT_CONTEXT.md`'s "If you're picking this up next" list, `README.md`'s roadmap section, and verified code state. No formal issue tracker exists — this file is it.

## Current task

### `T-001` — Blackjack multiplayer bet-sync window

- **Status**: not started (no work in progress — the repo is at a clean, deployed,
  fully-passing resting point as of the 2026-08-17 sync; this is simply the top of the
  "Queued / backlog" list below, given a stable ID so `CLAUDE.md`/`PROJECT_STATE.md`/
  `HANDOFF.md` can reference it consistently).
- **Priority**: highest in the queue, per `PROJECT_CONTEXT.md`'s own "if you're picking
  this up next" ordering.
- **Objective**: currently the first human bet triggers `startRound` for the whole
  table; other un-bet human seats sit out that round. Needs a short "everyone ready"
  window before starting the round, for real multi-human tables.
- **Relevant files**: `src/lib/games/blackjack/table-service.ts`,
  `src/app/api/rooms/[code]/blackjack/bet/route.ts`,
  `src/components/games/blackjack/blackjack-table-client.tsx`.
- **Acceptance criteria**: a multi-human blackjack table waits for all connected human
  seats to bet (or a timeout) before dealing, instead of starting on the first bet.
- **Verification**: `npx vitest run` (add/extend blackjack engine tests if the state
  machine changes), manual multi-tab smoke test.

## Completed (verified in code/tests)

- [x] Core platform scaffold: Next.js 16 App Router, Tailwind v4, shadcn/ui, Clerk auth, Neon+Drizzle, Ably realtime (`fba322f`).
- [x] Texas Hold'em engine + hand evaluator + AI + unit tests (`tests/poker/`).
- [x] Blackjack engine + AI + unit tests (`tests/blackjack/`).
- [x] Private rooms with join codes, AI seat-filling, practice-vs-AI one-click tables.
- [x] Friends system (send/accept/decline/remove), notifications dropdown — real DB CRUD.
- [x] Theme picker: draggable wheel + grid, favorites, write-through to `player_cosmetics` (`34233f1`).
- [x] Real PNG theme backdrops (procedurally generated, `scripts/generate-backgrounds.mjs`) + custom background upload via Vercel Blob (`c0c9f11`).
- [x] Site-wide backdrop application (was previously scoped to game tables only) (`f62b684`).
- [x] `pnpm-workspace.yaml` build-approval placeholder bug fixed (`a371b40`).
- [x] Live deployment to Vercel with real Neon/Clerk/Ably (per `PROJECT_CONTEXT.md`, confirmed live via HTTP 200 check, re-confirmed 2026-08-17).
- [x] 17-file canonical documentation set (2026-08-07 session; API_REFERENCE.md added 2026-08-17 — was the one file missing from that original 17).
- [x] `safeQuery()` read-path DB fallback helper, `src/lib/db/client.ts` (`a0cc29e`, 2026-08-11).
- [x] SEO surface: OG images (`/opengraph-image`, `/profile/[username]/opengraph-image`), `src/app/robots.ts`, `src/app/sitemap.ts`, richer `<head>` metadata (`2756be4`/`5c3cc05`, 2026-08-13/14).
- [x] Motion polish pass: loading-state indicators, result-stamp animations, working "reduced motion" setting (`99bbd24`, 2026-08-15, shipped as v0.3.2).

## Queued / backlog (not started, in the priority order stated in `PROJECT_CONTEXT.md`)

1. **Blackjack multiplayer bet-sync window** — currently the first human bet triggers `startRound` for the whole table; other un-bet human seats sit out that round. Needs a short "everyone ready" window for real multi-human tables.
2. **Baccarat** — simplest unbuilt engine (no betting rounds, just third-card draw rules). `src/lib/games/baccarat/` and `src/app/baccarat/` are empty; follow the engine/redact/persistence/table-service shape documented in `CLAUDE.md`.
3. **Career venues/challenges** — wire `career_matches`, `challenges`, `achievements`, `player_achievements` (schema exists, no server logic/UI) to real XP thresholds.
4. **Dou Dizhu** — biggest unbuilt engine (combination parser/validator for the Chinese climbing game). `src/lib/games/doudizhu/` is empty.
5. **Old Maid** — simplest game overall, last priority because it's the least differentiated. `src/lib/games/old-maid/` is empty.
6. **Achievements/cosmetics unlock triggers** beyond table themes — card backs, profile frames, etc. are seeded rows with no grant/display logic yet.
7. **Table chat** — not implemented (schema doesn't yet anticipate it beyond general room membership).
8. **"What's New" first-login modal** — referenced as shipped in v0.1.0 patch notes but never actually built; this was corrected as a known issue in the v0.2.0 patch-notes entry rather than editing the old (wrong) one. See `DECISIONS.md`.
9. **Custom background visibility scope** — if a custom background should ever be visible to *other* players at a table (not just the uploader), that needs a room-level field; currently `users.customBackgroundUrl`/`useCustomBackground` is strictly per-viewer.

## Explicitly out of scope / deliberate simplifications (not bugs, don't "fix" without discussion)

- Poker's incomplete-raise rule simplification (a short all-in raise reopens action to players who already acted, rather than restricting them to call/fold) — documented trade-off, most casual implementations make the same one.
- Turn timeouts are client-triggered (any connected client can call `.../timeout` once the deadline passes), not a server cron — acceptable because every table has at least the active player connected; no background job exists.
- API auth failures return generic 500s, not 401, from `requireProfile()` — no data exposure, just not REST-ideal.
- No LLM calls anywhere in gameplay AI — deliberate, per the original product brief (cost/latency).

## Unknown / needs the user's decision

- Whether to actively promote/link the live deployment anywhere, or keep iterating privately before wider sharing — no evidence in the repo of a decision either way.
