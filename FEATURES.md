# FEATURES.md

Feature-by-feature status, verified against source code and (where noted) a local build/test run this session. Status legend: **Verified working** (code + tests/build confirm it), **Verified present, functionality not exercised live** (code exists and looks complete, but not clicked through in a browser this session), **Partial**, **Not built**.

## Games

| Game | Status | Evidence |
|---|---|---|
| Texas Hold'em | **Verified working** | `src/lib/games/poker/{engine,hand-evaluator,pots,persistence,redact,table-service,types}.ts` all present; `tests/poker/engine.test.ts` + `tests/poker/hand-evaluator.test.ts` pass (part of 40/40 `vitest run`); routes `/poker`, `/poker/[code]`, `/api/rooms/[code]/poker/*`, `/api/poker/practice` present in `next build` route table. |
| Blackjack | **Verified working** | `src/lib/games/blackjack/{engine,persistence,redact,table-service,types}.ts` present; `tests/blackjack/engine.test.ts` passes; routes `/blackjack`, `/blackjack/[code]`, `/api/rooms/[code]/blackjack/*`, `/api/blackjack/practice` present. |
| Baccarat | **Not built** | `src/app/baccarat/` and `src/lib/games/baccarat/` are empty directories (0 files, verified via `find`). No route in `next build` output. `src/lib/games/registry.ts` marks `status: "coming-soon"`. |
| Dou Dizhu | **Not built** | Same as above — `src/app/doudizhu/`, `src/lib/games/doudizhu/` empty. |
| Old Maid | **Not built** | Same as above — `src/app/old-maid/`, `src/lib/games/old-maid/` empty. |

## Platform features

| Feature | Status | Notes |
|---|---|---|
| Clerk auth (sign-in/sign-up, guest browsing for landing/tutorials) | **Verified present** | `/sign-in/[[...sign-in]]`, `/sign-up/[[...sign-up]]` routes exist; `src/proxy.ts` + `src/lib/auth/current-user.ts` implement per-resource gating. |
| Private rooms w/ 5-char join codes, AI seat-fill | **Verified present** | `src/lib/rooms/rooms.ts`, `/join/[code]`, `/api/rooms/[code]/fill-ai`, `/api/rooms/[code]/join`. |
| Practice vs AI (one-click) | **Verified present** | `/api/poker/practice`, `/api/blackjack/practice` routes exist. |
| Realtime multiplayer sync | **Verified present, falls back to polling without `ABLY_API_KEY`** | See `ARCHITECTURE.md`. |
| Friends (send/accept/decline/remove) | **Verified present** | `/api/friends`, `/api/friends/[id]`, `/api/friends/requests`, `/api/friends/requests/[id]` all present; `src/components/social/friends-panel.tsx`. |
| Notifications | **Verified present** | `/api/notifications`, `/api/notifications/[id]/read`. |
| Leaderboards | **Verified present** | `/leaderboards` route exists; backed by `leaderboard_ratings` table (simple ±10-16 rating nudge, **not true Elo/MMR** — explicit simplification). |
| Profile pages | **Verified present** | `/profile/[username]`. |
| Settings | **Verified present** | `/settings` route + `/api/user/settings`; extensive `settings` table (audio, accessibility, animation prefs). |
| Table themes (12 cosmetic themes, wheel + grid picker, favorites) | **Verified working** | `/themes`, `src/app/themes/theme-wheel.tsx`, `/api/user/theme`, `/api/user/theme/favorite`; write-through to `player_cosmetics`, which is also what `/collection` reads. Per `PROJECT_CONTEXT.md`, this is "the one cosmetic category with a real, working unlock/favorite loop end to end." |
| Custom background upload | **Verified present** | `/api/user/background`, Vercel Blob-backed, `users.customBackgroundUrl`/`useCustomBackground`. Per-viewer only, not room-shared (documented limitation). |
| Site-wide theme/background backdrop | **Verified present** | Fixed in v0.3.1 (`f62b684`) — was previously scoped to game-table pages only. |
| Collection page | **Partial** | Populated only by table-theme equips/favorites; other cosmetic categories (card backs, profile frames) are seeded but not grantable/displayable yet. |
| Career mode | **Partial** | `/career` shows a progress header only; `career_progress`/`career_matches`/`challenges`/`achievements` tables exist and are provisioned but have no venue/challenge server logic or UI. |
| Achievements | **Not built (schema only)** | `achievements`, `player_achievements` tables exist; no unlock-granting logic found wired to gameplay. |
| Patch notes | **Verified working** | `/patch-notes`, `content/patch-notes/index.ts` has 4 real entries (v0.1.0–v0.3.1). |
| Tutorials | **Verified present** | `/tutorials`, `/tutorials/[game]`, `content/tutorials/index.ts`. |
| "What's New" first-login modal | **Not built** | Referenced as shipped in the v0.1.0 patch note text, but that claim was itself wrong — never implemented. Corrected via a Known Issues note in the v0.2.0 entry rather than editing the old one. `patch_notes_seen` table exists (tracks per-user/version "seen" state) but no modal consumes it. |
| Table chat / emoji reactions | **Not built** | No route, component, or schema field found for chat messages. |
| Spectator mode (UI) | **Not built** | `room_members.isSpectator` column exists in schema; no UI/logic found consuming it. |
| Reconnect / AI-takeover on disconnect | **Not built** | No logic found. |
| Sound design | **Not built** | `settings` table has `musicVolume`/`sfxVolume`/`muteAll` columns anticipating this; no audio assets or playback code found. |

## Platform features, added since the 2026-08-07 snapshot

| Feature | Status | Notes |
|---|---|---|
| SEO metadata / OG images / sitemap / robots | **Verified working** | `src/app/opengraph-image.tsx`, `src/app/profile/[username]/opengraph-image.tsx`, `src/app/robots.ts`, `src/app/sitemap.ts` (commit `2756be4`, 2026-08-13). Confirmed compiling as real routes in `next build`'s route table. |
| Reduced-motion setting actually suppresses animation | **Verified working (was broken before)** | `settings.reducedMotion` existed in the schema/Settings UI since the original build but was never wired up — fixed commit `99bbd24` (2026-08-15, v0.3.2) via `src/components/providers/motion-settings-provider.tsx`. Layers on top of, doesn't replace, OS-level `prefers-reduced-motion`. |
| Loading-state / result-stamp animation polish | **Verified present** | Animated status indicators on table/friends-panel/realtime loading states, settle-in animations on win/loss/push badges, count-up token balance, icon-morph copy button (`99bbd24`). Not independently exercised in a browser this session — code-verified only. |
| `safeQuery()` read-path DB resilience | **Verified working** | See `DATABASE.md` and `ARCHITECTURE.md` — widely adopted across read paths including auth's own profile lookup (commit `a0cc29e`, 2026-08-11). |

## Testing coverage

40 passing tests across 4 files: poker engine, poker hand evaluator, blackjack engine, shared card/shuffle utilities. See `TESTING.md` for detail.
