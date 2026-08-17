# ARCHITECTURE.md

System design for Deckhouse. Verified against source; the deep narrative version of this lives in `PROJECT_CONTEXT.md` — this file is the structural summary.

## Stack

- **Framework**: Next.js `16.3.0` (App Router, Turbopack, React `19.2.8`), TypeScript strict mode (`tsconfig.json`).
- **UI**: Tailwind CSS v4, shadcn/ui (`components.json`: style `radix-nova`, base color `neutral`, icon library `lucide`), Framer Motion (`framer-motion` v13).
- **Auth**: Clerk (`@clerk/nextjs` v7.6.5, `@clerk/ui` v1.28.0).
- **Database**: Neon Postgres (serverless) + Drizzle ORM (`drizzle-orm` v0.45.2, `@neondatabase/serverless` v1.1.0).
- **Realtime**: Ably (`ably` v2.26.0).
- **File storage**: Vercel Blob (`@vercel/blob` v2.7.0) for custom background uploads.
- **Package manager**: pnpm `11.20.0` (pinned via `packageManager` field), pnpm workspace (`pnpm-workspace.yaml`).
- **Testing**: Vitest v4.1.10.

## Next.js 16 specifics (differ from older Next.js — see `AGENTS.md`'s auto-generated warning block too)

- `params`/`searchParams` are async: `await props.params`.
- Middleware is `src/proxy.ts` exporting a `proxy` convention default, not `middleware.ts`.
- Route typing uses generated `PageProps<'/route'>` / `LayoutProps<'/route'>` / `RouteContext<'/route'>` helpers (from `next typegen`).
- `next build` does not run ESLint (changed in v16) — lint is a separate step.

## Request/auth flow

- `src/proxy.ts` runs `clerkMiddleware()` on every request (matcher excludes static assets), with no path-based `.protect()` gating.
- Auth is enforced per-resource: pages call `getOrCreateProfile()` (`src/lib/auth/current-user.ts`) and `redirect()` if null; API routes call `requireProfile()`, which throws if unauthenticated.
- `getOrCreateProfile()` is the **only** place a Deckhouse `users` profile row is created for a Clerk identity — lazily, on first authenticated call, with a uniqueness-checked username. It's wrapped in React's `cache()` so multiple calls in one request (e.g. root layout + `Navbar`) share one DB round-trip.

## Game engine architecture

- Each game lives under `src/lib/games/<game>/` with the shape: `<game>/types.ts`, `<game>/engine.ts`, `<game>/redact.ts`, `<game>/persistence.ts`, `<game>/table-service.ts` (verified present for `poker` and `blackjack`; `poker` additionally has `src/lib/games/poker/hand-evaluator.ts` and `src/lib/games/poker/pots.ts`). `baccarat`, `doudizhu`, `old-maid` directories exist but are **empty** (0 files) — scaffolded in intent (via `src/lib/games/registry.ts`) but not implemented.
- **Engines are pure reducers**: `(state, action) -> newState`, throwing a typed `*RuleError` (e.g. presumably `PokerRuleError`, `BlackjackRuleError`) on illegal moves. No DB, no network, no wall-clock-dependent rules inside the engine — this is exactly what the unit tests in `/tests` exercise directly.
- **Redaction**: `<game>/redact.ts` per game strips the deck and any hole cards the requesting viewer (`viewerSeat`) shouldn't see. Every state-fetching API route runs the engine state through this before returning JSON.
- **`<game>/table-service.ts`** is the only layer that touches the DB, Ably, and the AI turn loop — it's what API routes call, not the engine directly.
- **Registry**: `src/lib/games/registry.ts` is the single source of truth for game metadata (name, route, player count, difficulty, `status: "live" | "coming-soon"`) used to render `/play` and the landing page's game cards.

## Persistence model

- **Live/in-progress game state**: one row per active room-game in `live_game_states` (`src/lib/db/schema.ts`), keyed by `roomId`, storing the full engine state as `jsonb`, with an `integer` `version` column for optimistic concurrency. `<game>/table-service.ts` save functions do `UPDATE ... WHERE version = expectedVersion`; 0 rows affected → `StateConflictError` → HTTP 409.
- **Permanent results**: separate from live state — `matches`, `match_players`, `player_game_stats` persist finished-game outcomes for stats/leaderboards. The live-state row is scratch space, not history.
- **Rooms are game-agnostic**: `game_rooms` + `room_members` work identically regardless of which game is played; `/join/[code]` resolves the room's `game` column and redirects to `/{game}/{code}`.

## Realtime model

- Server never puts hidden game state on the wire. `publishRoomUpdate()` (`src/lib/realtime/ably-server.ts`, per `PROJECT_CONTEXT.md` — not independently re-read line-by-line this session but referenced consistently across docs/code) sends a content-free "something changed" ping to `room:{CODE}`.
- Clients (`useRoomChannel` hook) react to the ping by re-fetching their own redacted state over authenticated REST — hidden information never travels over the Ably channel itself.
- Ably tokens are scoped subscribe-only per room via `/api/realtime/token`.
- If `ABLY_API_KEY` is unset, publishing silently no-ops and the UI polls every 2.5–4s instead — the app still functions, just less snappy.

## AI

- No LLM calls anywhere in gameplay (deliberate product/cost decision).
- `src/lib/ai/poker-ai.ts`: hand-strength heuristic (simplified Chen-formula preflop, hand-category-based postflop) blended with persona traits.
- `src/lib/ai/blackjack-ai.ts`: basic strategy.
- `src/lib/ai/personas.ts`: 10 named personas (Ace, Mika, Jun, Luna, Cipher, Rex, The Rock, The Professor, Wildcard, Penny) with traits/dialogue, currently wired into Poker/Blackjack only (`preferredGame` field anticipates future games).
- AI turns resolve synchronously server-side within the same request that triggers them (`runAiTurns` loop in each `<game>/table-service.ts`) — no artificial server-side delay.

## SEO surface (added commit `2756be4`, 2026-08-13)

`src/app/opengraph-image.tsx` and `src/app/profile/[username]/opengraph-image.tsx`
(per-profile OG image, generated via `next/og`'s `ImageResponse`, reads `safeQuery`-wrapped
profile/stats data), `src/app/robots.ts` (disallows game/social/settings routes —
`/career`, `/collection`, `/lobby`, `/themes`, `/settings`, `/poker`, `/blackjack`,
`/join/`, etc. — only the public marketing/informational surface is indexable), and
`src/app/sitemap.ts`. All read `NEXT_PUBLIC_SITE_URL` (client-exposed, not secret),
falling back to `https://deckhouse-three.vercel.app`. Confirmed present in
`next build`'s route table (`○ /opengraph-image`, `○ /robots.txt`, `○ /sitemap.xml`,
`ƒ /profile/[username]/opengraph-image`).

## Read-path resilience (added commit `a0cc29e`, 2026-08-11)

`safeQuery<T>(fn, fallback)` (`src/lib/db/client.ts`) wraps read queries so a transient
Neon error degrades to a fallback value instead of an uncaught 500. Adopted across most
read-heavy pages/routes, including both functions in `src/lib/auth/current-user.ts` —
see `DATABASE.md` for the full call-site list. Writes are never wrapped (by design).

## Directory map

See `FILE_MAP.md` for the annotated key-files guide.
