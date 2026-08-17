# TESTING.md

How to test, and current coverage. Verified by actually running the suite this session.

## Running tests

```bash
npx vitest run
```

Config: `vitest.config.ts`. Verified this session: **4 test files, 40 tests, all passing** (0 failures), completing in ~190ms. A cosmetic Vite warning appears about CommonJS/ESM in `vitest.config.ts` ("uses features unsupported by `configLoader: 'native'`") — does not affect results, safe to ignore or fix opportunistically.

## Test files (all under `/tests`, mirroring `src/lib`)

- `tests/shared/cards.test.ts` — deck/shuffle integrity: unique 52- and 54-card decks (per `README.md`'s description; confirms `src/lib/games/shared/cards.ts`'s `shuffle()`/`secureRandomInt()`).
- `tests/poker/hand-evaluator.test.ts` — poker hand evaluator correctness.
- `tests/poker/engine.test.ts` — poker betting engine: blinds, side pots, all-ins, dealer rotation, heads-up rules.
- `tests/blackjack/engine.test.ts` — blackjack engine: hand values, blackjack/bust detection, double/split, dealer soft-17 rule. Contains `buildManualState`/`padDeck` helper patterns for constructing deterministic test states by hand (bypassing real shuffle) — the documented pattern to follow (`CLAUDE.md`, `AGENTS.md`) when adding tests for a new engine.

## Type checking

```bash
npx tsc --noEmit
```

Verified this session: exits 0, no errors.

## Linting

```bash
npx eslint .
```

Verified this session: **0 errors, 4 warnings**, all `react-hooks/set-state-in-effect` (calling `setState` synchronously inside a `useEffect` body):
- `src/components/games/poker/poker-table-client.tsx:55`
- `src/components/games/poker/turn-timer.tsx:21`
- `src/components/social/friends-panel.tsx:53`
- one additional instance (4 total reported, same rule) in a `useRoomChannel`-adjacent effect.

These are pre-existing, not newly introduced. `next build` (v16) no longer runs ESLint automatically — lint must be run as a separate step; a clean build does not imply clean lint.

## Build verification

```bash
DATABASE_URL="postgres://user:pass@localhost:5432/fake" npx next build
```

Verified this session: succeeds. Requires *some* `DATABASE_URL` value (unreachable is fine) because route modules that import the DB client are statically evaluated at build time. Produces the full expected route table (see `FILE_MAP.md`).

## Coverage gaps (things with no automated test found)

- No tests found for: AI decision logic (`src/lib/ai/poker-ai.ts`, `src/lib/ai/blackjack-ai.ts`), `<game>/table-service.ts` files (DB/Ably/AI-turn-loop glue), API routes, `<game>/redact.ts` files, rooms logic (`src/lib/rooms/rooms.ts`), auth (`src/lib/auth/current-user.ts`), rate limiting, or any React component. Testing is currently scoped entirely to the pure game-engine layer (`src/lib/games/*/engine.ts`, `src/lib/games/poker/hand-evaluator.ts`) and shared card utilities — consistent with the architectural principle that engines are the one deterministic, framework-free layer worth unit testing in isolation (see `CLAUDE.md`/`ARCHITECTURE.md`).
- No end-to-end/integration test tooling (Playwright, Cypress, etc.) found configured in the repo.
- No CI workflow (`.github/workflows/`) found — tests/lint/typecheck/build are run manually, not automated on push/PR. Confirm this hasn't changed before assuming it's still true.

## No coverage-percentage tool configured

No `vitest.config.ts` coverage provider (e.g. `@vitest/coverage-v8`) was found wired up — "40 tests passing" is a count, not a % coverage figure. If a coverage number is needed, it isn't currently produced by any script in `package.json`.
