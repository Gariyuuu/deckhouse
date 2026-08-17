# SECURITY.md

Auth/secrets posture. Verified against source this session; no formal security audit has been performed.

## Authentication

- Clerk (`@clerk/nextjs` v7) is the sole identity provider. `src/proxy.ts` runs `clerkMiddleware()` on every request but performs no path-based gating.
- Auth is enforced **per-resource**, not via middleware matching: pages call `getOrCreateProfile()` + `redirect()`; API routes call `requireProfile()`, which throws on missing auth. This is a deliberate choice (Clerk deprecated middleware path-matching; `auth.protect()` was also flaky under Clerk's keyless dev mode + Turbopack during initial development) — see `CLAUDE.md` and `DECISIONS.md`. Don't reintroduce middleware-based gating without re-reading that context.
- The only place a `users` profile row is created is `getOrCreateProfile()` (`src/lib/auth/current-user.ts`) — it never trusts a client-supplied user ID or profile payload; it derives everything from the verified Clerk session.
- **API auth failures return generic 500s, not 401** (documented, known, low-severity — `requireProfile()` throws and most routes don't catch it separately). No data is exposed either way, just not a REST-ideal status code.

## Authorization / data exposure

- Game state redaction: every live-game-state API response passes through a per-game `<game>/redact.ts` before being returned, stripping the deck and other players' hidden cards based on `viewerSeat`. This is the app's primary "don't leak game secrets" control and is structurally enforced (state routes call it, not optional).
- Realtime channel (Ably) carries only a content-free "something changed" ping — never game state itself — so hidden information can't leak via the pub/sub layer even if a token were misused. Ably tokens are scoped subscribe-only per room (`/api/realtime/token`).
- No Postgres row-level security (RLS) found in the schema/migrations — access control is entirely application-layer (`requireProfile()` + explicit `userId` scoping in queries). If this DB is ever queried through a path that bypasses the app layer, there is no DB-level backstop.

## Rate limiting

- In-memory rate limiter (`src/lib/security/rate-limit.ts`), explicitly documented in its own header comment as "good enough for a single Vercel region / low traffic; swap for a shared store (Upstash Redis, etc.) if the app scales past one instance" — i.e. it does **not** survive across serverless instances/regions and is not a strong guarantee under scale.
- Verified applied on: background upload (10/min), friend requests (10/min), room creation (15/min), poker actions (60/min), blackjack actions (60/min), blackjack bets (30/min). Not exhaustively applied to every mutation endpoint — this is a spot-check list from `grep`, not a claim of full coverage.

## Randomness

- Deck shuffling uses `crypto.getRandomValues` via `shuffle()`/`secureRandomInt()` in `src/lib/games/shared/cards.ts`, server-side only. Verified by unit tests in `tests/shared/cards.test.ts` checking deck uniqueness/integrity. Client never supplies or influences deck order.

## Room passwords

- `gameRooms.passwordHash` column exists in the schema but **no code was found that sets, checks, or otherwise uses it** (grepped `passwordHash` across `src/` — only the schema definition matches). Private-room password protection is schema-provisioned but not implemented. Don't assume password-protected rooms work.

## Client-exposed variables

- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and the `NEXT_PUBLIC_CLERK_*` URL vars — Clerk's
  own convention, publishable-by-design, not secrets.
- `NEXT_PUBLIC_SITE_URL` (added commit `2756be4`, 2026-08-13) — the site's own canonical
  URL, used only by the new OG-image/`src/app/robots.ts`/`src/app/sitemap.ts` routes. Not a secret.
- No other `NEXT_PUBLIC_*` variable exists. `CLERK_SECRET_KEY`, `DATABASE_URL`,
  `ABLY_API_KEY`, `BLOB_READ_WRITE_TOKEN` remain server-only.

## Secrets handling

- `.env.local` (containing real `DATABASE_URL`, `CLERK_SECRET_KEY`, `ABLY_API_KEY`, `BLOB_READ_WRITE_TOKEN`, and various Postgres/Neon aliases) is present locally and **is gitignored** (`.gitignore` has a blanket `.env*` rule). Verified: `git log --all --oneline -- .env.local .env` returns no results — it has never been committed.
- `.env.example` contains only placeholder values (`pk_test_xxx`, `sk_test_xxx`, `xxxx:yyyy`, an example Neon hostname) — safe as committed.
- `.clerk/` (may contain Clerk keyless-mode temp credentials) is also gitignored.
- A history grep for common secret patterns (`sk_live`, `sk_test`-style, Postgres connection strings with embedded credentials, Google API key shape, long bearer tokens) across all commits in this repo found **no matches**. This is not a substitute for a dedicated secret-scanning tool, but no obvious leak was found.
- **This documentation set (this file included) contains no real secret values** — only variable names and placeholder formats, per instruction.

## Known gaps / not implemented

- No CSRF-specific protection beyond what Next.js/Clerk provide by default — not independently verified this session.
- No dedicated audit logging for admin-style actions (there is no admin role/panel found in the codebase at all).
- No automated dependency vulnerability scanning found configured in the repo (no `.github/workflows/` directory exists — verify current state before assuming CI security scanning runs anywhere).
