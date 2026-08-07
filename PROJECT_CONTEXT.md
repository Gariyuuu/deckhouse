# Deckhouse — Project Context

This document is the handoff brief for anyone (human or AI agent) continuing this project. Read this before making architectural changes.

## Product vision

Deckhouse is a social, browser-based multiplayer card game hub — **not** a gambling site. Five games (Texas Hold'em, Blackjack, Baccarat, Dou Dizhu, Old Maid), played with friends or AI, with a shared profile/career/cosmetics system tying them together. All currency (Tokens, XP) is fictional and cannot be purchased or cashed out.

Brand identity: name **Deckhouse**, tagline "Your table. Your friends. Every game." Logo is a white spade glyph on a violet→cyan gradient rounded square (`src/components/layout/logo.tsx`, `public/favicon.svg`). Palette lives in `src/app/globals.css` (`:root` / `.dark` blocks) — deliberately not red/black/gold to avoid the tacky-casino look.

## Current status (v0.3.0) — LIVE

Deployed at **https://deckhouse-three.vercel.app**, backed by a real Neon database, a real Clerk app, and a real Ably app (not just local/keyless dev credentials). Repo: `github.com/Gariyuuu/deckhouse`.

**Fully playable:**
- Landing page, `/play` hub, `/lobby`, `/patch-notes`, `/tutorials` (+ written tutorials for Poker/Blackjack), `/leaderboards`, `/profile/[username]`, `/settings`, `/themes` (drag-to-spin wheel + grid picker + favorites, both write-through to the same equip/favorite state), `/collection` (now populated as soon as a player equips or favorites any theme), `/career` (progress header only, no venue challenges yet).
- **Texas Hold'em**: full engine (blinds, betting rounds, side pots, all-ins, heads-up rules, dealer rotation) + hand evaluator, both with unit tests. Rule-based AI. Private rooms with join codes, AI seat-filling, realtime sync via Ably, one-click "Practice vs AI".
- **Blackjack**: engine (hit/stand/double/split, dealer stands on soft 17, blackjack pays 3:2) + basic-strategy AI, built on the same rooms infrastructure. Practice mode is a solo 1-seat table by default.
- Clerk auth with server-side profile sync (`src/lib/auth/current-user.ts`), Neon + Drizzle schema covering the full product surface (career, achievements, cosmetics, challenges, notifications — most of these tables are provisioned but not yet populated/used by UI).
- Friends system (send/accept/decline/remove) and a notifications dropdown, both real CRUD against the DB.
- Theme wheel (`src/app/themes/theme-wheel.tsx`) — pointer-drag rotation with spring-snap to the nearest of 12 segments, live center preview, Apply/Favorite/Random buttons. Favoriting or equipping a theme upserts a row into `player_cosmetics` (cosmetic id `table-theme-{id}`, seeded in `src/lib/db/seed.ts`), which is also what `/collection` reads — so themes are the one cosmetic category with a real, working unlock/favorite loop end to end.
- Backgrounds are now real PNGs, not CSS gradients. Each of the 12 themes has a procedurally generated 960x540 PNG (`public/backgrounds/{id}.png`, regenerate via `node scripts/generate-backgrounds.mjs` — pure-JS via `pngjs`, no native canvas dependency) shown in the wheel/grid previews and as the actual page backdrop behind Poker/Blackjack tables (`src/components/layout/game-backdrop.tsx`). Players can also upload their own image (`/api/user/background`, stored in Vercel Blob, `users.customBackgroundUrl` + `useCustomBackground`) which overrides the theme backdrop on every table they view — this is a per-viewer preference, not shared with the room, so the table felt (room-level, host-controlled) and each player's personal backdrop are independent.

**Not yet built** (scoped out of this session, see "First version target" in the original brief):
- Baccarat, Dou Dizhu, Old Maid — no engine, AI, or UI yet. `/baccarat`, `/doudizhu`, `/old-maid` routes don't exist; the `/play` and landing game cards show them as "Coming soon" and are disabled.
- Career mode venues/challenges/boss characters, daily/weekly challenges, achievements unlocking — schema exists (`career_matches`, `challenges`, `achievements`, `player_achievements` tables), no server logic or UI wired up.
- Cosmetics unlock flow beyond table themes — card backs, profile frames, etc. are seeded as rows but nothing grants or displays them as equippable yet.
- The in-app "What's New" modal mentioned as shipped in the v0.1.0 patch notes was never actually built — that patch note entry was aspirational and wrong; corrected in the v0.2.0 entry's Known Issues rather than editing the old one.
- Tournament/Sit & Go poker mode, spectator mode, reconnect-with-AI-takeover, table chat/emoji reactions, sound design, PWA icons beyond the favicon.
- Elo/MMR — leaderboards use a simple `rating` int that nudges ±10-16 per hand/round; not true Elo.

## Architecture

- **Next.js 16.3.0** (App Router, Turbopack, React 19.2), TypeScript strict mode, Tailwind v4, shadcn/ui (`radix` base, `nova` preset — see `components.json`).
- **Next.js 16 specifics that matter here**: `params`/`searchParams` are async (`await props.params`), middleware is `src/proxy.ts` exporting `proxy` convention (not `middleware.ts`), use the generated `PageProps<'/route'>` / `LayoutProps<'/route'>` / `RouteContext<'/route'>` helpers (from `next typegen`, already run — regenerate with `npx next typegen` if route files are added/renamed and TS complains about missing `PageProps`/`RouteContext`).
- **Auth**: Clerk (`@clerk/nextjs` v7). `src/proxy.ts` just calls `clerkMiddleware()` with no route matching/`.protect()` — auth is enforced per-resource (`getOrCreateProfile()` + `redirect()` in pages, `requireProfile()` which throws in API routes), per Clerk's current guidance that middleware-based path matching is deprecated. (Also: `auth.protect()` inside middleware was flaky under Clerk's "keyless" dev mode + Turbopack in this session — see below.)
- **Database**: Neon Postgres + Drizzle ORM. Schema: `src/lib/db/schema.ts`. Client: `src/lib/db/client.ts` (uses `drizzle-orm/neon-http`, needs `DATABASE_URL`).
- **Realtime**: Ably. Server never puts hidden game state on the wire — `publishRoomUpdate()` (`src/lib/realtime/ably-server.ts`) sends a content-free "something changed" ping to `room:{CODE}`, and clients (`useRoomChannel` hook) react by re-fetching their *own* redacted state over authenticated REST. Ably tokens are scoped subscribe-only per room via `/api/realtime/token`. If `ABLY_API_KEY` isn't set, publishing silently no-ops and the UI falls back to polling (every 2.5–4s) — so the app still works without Ably configured, just less snappy.
- **Game engines are pure, framework-free reducers** under `src/lib/games/<game>/engine.ts`: `(state, action) -> newState`, throw a typed `*RuleError` on illegal moves, never touch the DB or network. This is what's unit tested. Everything DB/Ably/AI-turn-loop-related lives in a `table-service.ts` next to each engine, which is the only thing API routes call.
- **Redaction pattern**: `src/lib/games/<game>/redact.ts` strips the deck and any hole cards the requesting viewer shouldn't see, based on `viewerSeat`. API state routes always run state through this before returning JSON — there is no code path that sends the raw engine state to a client.
- **Persistence for live games**: one table, `live_game_states` (`roomId` PK, `game`, `state` jsonb, `version` int). Optimistic concurrency: `savePokerState`/`saveBlackjackState` do `UPDATE ... WHERE version = expectedVersion`, throw `StateConflictError` (→ HTTP 409) on 0 rows affected. Match *results* (for stats/leaderboards) are separate, permanent rows in `player_game_stats`/`matches`/`match_players` — the live-state row is scratch space, not history.
- **Rooms are game-agnostic**: `game_rooms` + `room_members` (`src/lib/rooms/rooms.ts`) work the same way for Poker and Blackjack (and would for the other three games). 5-character room codes avoid ambiguous characters (no `0/O/1/I/L`). `/join/[code]` just resolves the room's game and redirects to `/{game}/{code}`.
- **AI**: no LLM calls anywhere in gameplay — deliberately, per the brief ("Do NOT require expensive LLM API calls for basic bot decisions"). Poker AI (`src/lib/ai/poker-ai.ts`) is a hand-strength heuristic (simplified Chen-formula preflop, hand-category-based postflop) blended with persona traits (tightness/aggression/bluff frequency). Blackjack AI (`src/lib/ai/blackjack-ai.ts`) is basic strategy. AI turns resolve synchronously server-side inside the same request that triggered them (`runAiTurns` loop in each `table-service.ts`) — there's no artificial "thinking" delay server-side; if you want the staggered/animated feel described in the brief, animate client-side off the returned `actionLog` diff instead of adding server sleeps (costs real money on serverless).
- **10 AI personas** in `src/lib/ai/personas.ts` (Ace, Mika, Jun, Luna, Cipher, Rex, The Rock, The Professor, Wildcard, Penny) with traits, descriptions, and preset dialogue lines — currently only wired into Poker/Blackjack decision-making; the "preferredGame" field anticipates Dou Dizhu/Old Maid personas.

## Routes

See `src/app/` for the full tree. Notable ones: `/poker`, `/poker/[code]`, `/blackjack`, `/blackjack/[code]`, `/lobby?game=poker|blackjack`, `/join/[code]`. API routes mirror this under `/api/rooms/[code]/poker/*` and `/api/rooms/[code]/blackjack/*` (start, state, action, timeout, + `bet` and `next-hand` where relevant), plus `/api/poker/practice` and `/api/blackjack/practice` for one-click AI tables.

## Known simplifications (intentional, documented in code comments too)

- **Blackjack betting is not synchronized across players.** The first human seat to place a bet triggers `startRound` for the whole table immediately (AI seats auto-bet a fixed amount); other human seats who haven't bet yet just sit that round out. Fine for solo practice (the primary use case); a real multi-human blackjack table would want a short "everyone ready" window instead.
- **Poker's incomplete-raise rule is simplified.** A short all-in raise (below a full minimum raise) still reopens the action to players who already acted, rather than restricting them to call/fold only. This is a real but rare edge case in formal poker rules; most casual implementations make the same trade-off. Minimum-raise *sizing* itself (`minRaise` tracking) is fully correct.
- **Turn timeouts are client-triggered, not a server cron.** Any connected client can call `POST .../timeout` once `turnExpiresAt` has passed; the server re-validates the deadline before acting, so this is safe even if multiple clients race, but a table with zero connected clients will never time out on its own (no background job). Acceptable for now — every table has at least the active player connected.
- **API auth failures return generic 500s, not 401.** `requireProfile()` throws on missing auth; most routes don't catch it separately. No data is exposed either way, just not a REST-ideal status code.
- **Reconnect/AI-takeover, spectator mode UI, table chat/emoji, and sound are not implemented**, even though the schema and some plumbing (e.g. `isSpectator` on `room_members`) anticipates them.

## Deployment

**Live now.** Provisioned via CLI, not the dashboard — useful to know if something needs debugging:
- Neon: created through Vercel's marketplace integration (`vercel integration add neon`), not `neonctl` directly — the Vercel org here is Vercel-managed, so `neonctl projects create` fails with "organization is managed by Vercel." The integration wrote `DATABASE_URL` (and a bunch of `POSTGRES_*`/`PG*` aliases) straight into Vercel's env vars for all three environments.
- Clerk: created via `clerk apps create` + `clerk link` + `clerk env pull` (writes to `.env.local`), then `vercel env add` by hand to push `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`/`CLERK_SECRET_KEY` into Vercel — `clerk env pull` does not push to Vercel itself.
- Ably: no Vercel marketplace integration exists for it. Provisioned via `npx @ably/cli` (`accounts login --no-browser` → user approves a device code in their browser → `apps create` → `auth keys list` for the root key), then `vercel env add ABLY_API_KEY` by hand. This app landed on the same Ably account already used by the sound-clash project (`garywangsmes@gmail.com`), as a separate Ably "app" (id `lyyKsA`) — Ably apps, unlike Neon/Clerk, don't get their own top-level account per project.
- Schema: `npx drizzle-kit push` against the live `DATABASE_URL` (pulled into `.env.local` by the Neon integration). Seed data: `npx tsx src/lib/db/seed.ts` (also needs `DATABASE_URL` in the environment — `dotenv/config` at the top of that file loads `.env.local` automatically when run locally).
- Blob storage (custom background uploads): `vercel blob create-store <name> --access public --yes`, run from the project directory — auto-links to the project and writes `BLOB_READ_WRITE_TOKEN` into Vercel env for all three environments (and `.env.local` locally). Public access is intentional — uploaded backgrounds are rendered directly as CSS `background-image` URLs client-side, no signed-URL fetch.
- Deploy: `vercel deploy --prod`.
- **Real bug fixed along the way**: `pnpm-workspace.yaml`'s `allowBuilds` had literal placeholder text (`"set this to true or false"`) instead of real booleans for `bufferutil`/`core-js`/`utf-8-validate` (transitive deps of `ably`/`ws`). That's invalid in strict/CI mode and made `pnpm install` hard-fail on Vercel even though it worked locally — fixed by setting real `true`/`false` values.

## If you're picking this up next

Highest-leverage next steps, roughly in order: (1) Blackjack multiplayer bet-sync window, (2) Baccarat (simplest remaining engine — no betting rounds, just third-card rules), (3) career venues/challenges wired to real XP thresholds, (4) Dou Dizhu (biggest remaining engine — combination parser/validator), (5) Old Maid, (6) achievements/cosmetics unlock triggers beyond table themes, (7) table chat, (8) the "What's New" first-login modal (referenced in patch notes, never built), (9) if a custom background should ever be visible to *other* players (not just the uploader), that needs a room-level field, not the current per-user one.
