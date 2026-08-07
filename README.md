# Deckhouse

**Your table. Your friends. Every game.**

Deckhouse is a social, browser-based multiplayer card game hub — Texas Hold'em, Blackjack, Baccarat, Dou Dizhu, and Old Maid — with real-time multiplayer, rule-based AI opponents, and a shared profile/progression system. It's a social game platform, not a casino: every chip, token, and cosmetic is fictional and cannot be bought with or redeemed for real money.

> **Status:** live at [deckhouse-three.vercel.app](https://deckhouse-three.vercel.app). Texas Hold'em and Blackjack are fully implemented (engine, AI, private rooms, realtime sync) and running against a real Neon database, Clerk app, and Ably app. Baccarat, Dou Dizhu, and Old Maid are not built yet. See [`PROJECT_CONTEXT.md`](./PROJECT_CONTEXT.md) for the full picture of what's done vs. planned.

## Games

| Game | Status | Notes |
|---|---|---|
| Texas Hold'em | ✅ Playable | Full betting engine (blinds, side pots, all-ins, heads-up rules), hand evaluator, rule-based AI, private rooms, realtime sync |
| Blackjack | ✅ Playable | Hit/stand/double/split, dealer stands on soft 17, basic-strategy AI |
| Baccarat | 🚧 Not started | |
| Dou Dizhu (斗地主) | 🚧 Not started | |
| Old Maid | 🚧 Not started | |

## Features

- Clerk accounts with guest browsing (tutorials and the landing page don't require sign-in)
- Private rooms with shareable 5-character join codes (`/join/ABCDE`) and one-click AI seat-filling
- One-click "Practice vs AI" tables for both live games
- Real-time multiplayer via Ably — server-authoritative state, hidden cards never sent to the wrong client
- Friends (send/accept/decline), notifications, per-game stats, leaderboards
- 12 cosmetic table themes + a "spin for theme" random picker
- Patch notes page, in-repo project docs for handoff

## Architecture

- **Framework**: Next.js 16 (App Router, Turbopack, React 19), TypeScript strict mode
- **UI**: Tailwind CSS v4, shadcn/ui, Framer Motion
- **Auth**: Clerk
- **Database**: Neon Postgres + Drizzle ORM
- **Realtime**: Ably — chosen for its generous free tier, simple pub/sub REST + client SDK, and because it needs no persistent server process (a hard requirement on Vercel's serverless model). The server publishes a content-free "something changed" ping per room; clients react by re-fetching their own redacted state over authenticated REST, so hidden information (hole cards, the deck) never travels over the broadcast channel. If `ABLY_API_KEY` isn't set, the app falls back to polling — it still works, just less snappy.
- **Game logic**: pure, framework-free reducers per game (`src/lib/games/<game>/engine.ts`) — deterministic `(state, action) → newState`, fully unit tested, no DB/network access. Live game state persists as JSON in a single `live_game_states` Postgres table with optimistic-concurrency versioning; match *results* are separate permanent rows for stats/leaderboards.
- **AI**: no LLM calls — deterministic heuristics (hand-strength/basic-strategy) blended with persona traits, so bot turns are instant and free.

Full architecture notes, what's simplified and why, and the roadmap live in [`PROJECT_CONTEXT.md`](./PROJECT_CONTEXT.md).

## Installation

```bash
pnpm install
```

## Environment variables

Copy `.env.example` to `.env.local` and fill in:

```bash
cp .env.example .env.local
```

| Variable | Required for | Notes |
|---|---|---|
| `DATABASE_URL` | Any DB access | Neon pooled connection string |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | Auth | Local `next dev` works without these via Clerk's "keyless" auto-provisioned dev mode — but don't rely on that in production |
| `ABLY_API_KEY` | Realtime multiplayer push | Optional locally — the app falls back to polling without it |

## Database setup

```bash
npx drizzle-kit push   # push the schema in src/lib/db/schema.ts to your Neon database
```

(A proper migration workflow — `drizzle-kit generate` + `drizzle-kit migrate` — is recommended once this ships past prototyping; `push` is fine for early development.)

## Local development

```bash
pnpm dev
```

## Testing

```bash
npx vitest run
```

Covers the poker hand evaluator, poker betting engine (blinds, side pots, all-ins, dealer rotation, heads-up rules), the blackjack engine (hand values, blackjack/bust detection, double/split, dealer soft-17 rule), and deck/shuffle integrity (unique 52- and 54-card decks).

## Build

```bash
npm run build
```

Note: building locally requires *some* value for `DATABASE_URL` (it doesn't need to be reachable — Next statically evaluates route modules that import the DB client at build time).

## Deployment

Live at **https://deckhouse-three.vercel.app**, deployed on Vercel with a real Neon database, Clerk app, Ably app, and Vercel Blob store. No persistent socket server is required — realtime uses Ably instead. To deploy your own instance:

1. Create a Neon project and run `npx drizzle-kit push` against it (or use Vercel's Neon marketplace integration — `vercel integration add neon` — which provisions the DB and writes `DATABASE_URL` into your Vercel env automatically).
2. Create a Clerk application and add its keys as environment variables.
3. Create an Ably application (free tier is enough) and add `ABLY_API_KEY`.
4. Create a Vercel Blob store (`vercel blob create-store <name> --access public --yes`) for custom background uploads — writes `BLOB_READ_WRITE_TOKEN` automatically.
5. `vercel deploy --prod` (or connect the repo in the Vercel dashboard).
6. `npx tsx src/lib/db/seed.ts` (with `DATABASE_URL` set) to seed achievements/cosmetics; the `challenges` table has no seed data yet.
7. `node scripts/generate-backgrounds.mjs` regenerates the 12 theme backdrop PNGs in `public/backgrounds/` if you ever want to change their palettes/patterns — already committed, so this is optional.

See `PROJECT_CONTEXT.md`'s Deployment section for the exact CLI commands used to provision this instance, including a couple of gotchas (a Vercel-managed Neon org rejects direct `neonctl` project creation; a malformed `pnpm-workspace.yaml` build-approval setting broke `pnpm install` in Vercel's CI specifically).

## Known limitations

See the "Known simplifications" and "Not yet built" sections of [`PROJECT_CONTEXT.md`](./PROJECT_CONTEXT.md) for the full list — highlights: Baccarat/Dou Dizhu/Old Maid don't exist yet, career mode only tracks XP/level (no venues or challenges yet), cosmetics unlock/favorite is only wired up for table themes so far, and there's no table chat or sound yet.

## Roadmap

Roughly in priority order: Blackjack multiplayer bet-sync, Baccarat, career venues/challenges, Dou Dizhu, Old Maid, achievements/cosmetics unlock triggers beyond table themes, table chat, the "What's New" first-login modal.
