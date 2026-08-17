# FILE_MAP.md

Annotated key-files guide. Not exhaustive — points to the files that matter most for orientation, verified present via `find`/`ls` this session.

## Root

- `package.json` — scripts (`dev`, `build`, `lint`, `test`, `db:generate`, `db:push`, `db:seed`), version `0.3.1`, pnpm `11.20.0` pinned.
- `CLAUDE.md` — operating manual (read this + `HANDOFF.md` first in any new session).
- `AGENTS.md` — points to `PROJECT_CONTEXT.md`; also contains an auto-managed Next.js warning block rewritten by `next dev` — leave it.
- `PROJECT_CONTEXT.md` — the original deep handoff narrative; still the richest single source for "why," predates and partially overlaps the 17-file canonical set.
- `drizzle.config.ts`, `drizzle/` — Drizzle Kit config + the one migration so far (`drizzle/0000_romantic_ezekiel_stane.sql`) + snapshot metadata.
- `components.json` — shadcn/ui config (style `radix-nova`, base color `neutral`).
- `eslint.config.mjs`, `vitest.config.ts`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs` — standard tool configs.
- `.env.example` — placeholder env var template (safe, no real secrets). `.env.local` — real secrets, gitignored, present locally only.
- `pnpm-workspace.yaml` — contains `allowBuilds` for `bufferutil`/`core-js`/`utf-8-validate`; must stay real booleans (see `DECISIONS.md`).
- `scripts/generate-backgrounds.mjs` — regenerates the 12 theme backdrop PNGs (pure-JS via `pngjs`, no native canvas dep).

## `src/app/` — routes (App Router)

- `src/app/page.tsx` — landing page.
- `src/app/opengraph-image.tsx`, `profile/[username]/opengraph-image.tsx` — OG images via `next/og` (added commit `2756be4`).
- `src/app/robots.ts`, `src/app/sitemap.ts` — added commit `2756be4`; both read `NEXT_PUBLIC_SITE_URL`.
- `play/` — game hub (shows all 5 games from `src/lib/games/registry.ts`, 3 marked coming-soon).
- `poker/`, `poker/[code]/` — Texas Hold'em hub + live table. `blackjack/`, `blackjack/[code]/` — same for Blackjack.
- `baccarat/`, `doudizhu/`, `old-maid/` — **empty directories, no files**. Not routes. Verified via `find` and absent from `next build`'s route table.
- `lobby/`, `join/[code]/` — room browsing/joining.
- `themes/` — wheel + grid picker + favorites + custom background upload UI.
- `collection/`, `career/`, `leaderboards/`, `profile/[username]/`, `settings/`, `patch-notes/`, `tutorials/`, `tutorials/[game]/` — supporting pages, see `FEATURES.md` for status of each.
- `sign-in/[[...sign-in]]/`, `sign-up/[[...sign-up]]/` — Clerk catch-all auth routes.
- `src/app/layout.tsx` — root layout; as of v0.3.1 sets the resolved theme/background as inline `background-image` on `<body>` site-wide.
- `src/app/globals.css` — Tailwind v4 + brand tokens (`.text-brand-gradient`/`.bg-brand-gradient`), light/dark CSS variable blocks.
- `api/` — see below.

## `src/app/api/` — API routes

- `rooms/[code]/poker/{start,state,action,timeout,next-hand}` and `rooms/[code]/blackjack/{start,state,action,timeout,bet}` — per-game table endpoints, thin wrappers around each `<game>/table-service.ts`.
- `poker/practice`, `blackjack/practice` — one-click AI practice tables.
- `rooms`, `rooms/[code]/join`, `rooms/[code]/fill-ai` — room lifecycle.
- `friends`, `friends/[id]`, `friends/requests`, `friends/requests/[id]` — friends CRUD.
- `notifications`, `notifications/[id]/read` — notifications.
- `realtime/token` — issues scoped Ably subscribe tokens.
- `user/theme`, `user/theme/favorite`, `user/background`, `user/settings` — profile cosmetics/prefs.

## `src/lib/`

- `src/lib/db/schema.ts` — the entire data model (326 lines, see `DATABASE.md`). `src/lib/db/client.ts` — Drizzle/Neon client + `safeQuery()` read-fallback helper (added commit `a0cc29e`, see `DATABASE.md`). `src/lib/db/seed.ts` — seed script.
- `games/poker/` — `<game>/engine.ts`, `src/lib/games/poker/hand-evaluator.ts`, `src/lib/games/poker/pots.ts`, `<game>/persistence.ts`, `<game>/redact.ts`, `<game>/table-service.ts`, `<game>/types.ts`. `games/blackjack/` — same minus the poker-specific files.
- `games/baccarat/`, `games/doudizhu/`, `games/old-maid/` — **empty**, scaffolded intent only.
- `src/lib/games/shared/cards.ts` — deck construction, `shuffle()`/`secureRandomInt()` (crypto-secure), shared card types.
- `src/lib/games/registry.ts` — single source of truth for game metadata + `status: "live" | "coming-soon"`, drives `/play` and landing cards.
- `src/lib/ai/poker-ai.ts`, `src/lib/ai/blackjack-ai.ts`, `src/lib/ai/personas.ts` — non-LLM heuristic AI + 10 named personas.
- `src/lib/auth/current-user.ts` — `getOrCreateProfile()` (the only place a profile row is created) + `requireProfile()`.
- `src/lib/rooms/rooms.ts` — game-agnostic room creation/join-code logic.
- `src/lib/realtime/ably-server.ts` (referenced consistently in docs; publishes the content-free room ping) — pair with client-side `useRoomChannel` hook.
- `src/lib/security/rate-limit.ts` — in-memory per-key rate limiter (documented as not multi-instance-safe).
- `src/lib/themes/table-themes.ts` — the 12 cosmetic table themes. `src/lib/themes/theme-cosmetics.ts`, `src/lib/themes/backdrop.ts` — supporting theme logic.
- `social/` — friends/notifications helpers.
- `utils/`, `src/lib/utils.ts` — shared utilities (shadcn's `cn()` helper convention).

## `src/components/`

- `ui/` — shadcn primitives: `avatar`, `badge`, `button`, `card`, `dialog`, `dropdown-menu`, `input`, `label`, `progress`, `scroll-area`, `select`, `separator`, `sheet`, `skeleton`, `slider`, `sonner`, `switch`, `tabs`, `tooltip`.
- `games/poker/`, `games/blackjack/` (under `games/`) — table UI, action controls, turn timer.
- `layout/` — `src/components/layout/logo.tsx`, navbar, etc.
- `social/` — `src/components/social/friends-panel.tsx` and related.
- `lobby/`, `career/`, `landing/`, `themes/` — page-specific component groups.
- `src/components/theme-provider.tsx` — light/dark mode provider (`next-themes`).
- `src/components/providers/motion-settings-provider.tsx` — added commit `99bbd24` (2026-08-15); wires the `settings.reducedMotion` DB column up so it actually suppresses animation app-wide, layered on top of (not replacing) the OS-level `prefers-reduced-motion` preference. Previously the DB column existed but nothing read it.

## `tests/`

Mirrors `src/lib`: `tests/poker/{engine,hand-evaluator}.test.ts`, `tests/blackjack/engine.test.ts`, `tests/shared/cards.test.ts`. See `TESTING.md`.

## `content/`

- `content/patch-notes/index.ts` — versioned patch notes (v0.1.0–v0.3.1), append-only by convention.
- `content/tutorials/index.ts` — written tutorial content for Poker/Blackjack.

## `public/backgrounds/`

12 procedurally generated theme PNGs (960x540), regenerable via `scripts/generate-backgrounds.mjs`, already committed.
