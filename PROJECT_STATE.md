# PROJECT_STATE.md

Exact current stopping point. Last verified: 2026-08-07 (this session).

## Where things stand right now

- **Version**: `0.3.1` (per `package.json` and latest patch-notes entry in `content/patch-notes/index.ts`).
- **Git**: on `main`, working tree clean, `main` and `origin/main` are identical (0 ahead / 0 behind, verified via `git fetch origin` + `git rev-list --left-right --count main...origin/main`). **The repo IS pushed to GitHub** (`github.com/Gariyuuu/deckhouse`) — this contradicts older external notes claiming it was "committed locally but not pushed." Re-verify with `git status` / `git fetch` at the start of any new session since this can change.
- **Deployment**: `https://deckhouse-three.vercel.app` returned HTTP 200 when checked this session (`curl -s -o /dev/null -w "%{http_code}" https://deckhouse-three.vercel.app`). The app is live, not just deployed-but-dark.
- **Local checks, all verified passing this session**:
  - `npx tsc --noEmit` → exit 0, no errors.
  - `npx eslint .` → 0 errors, 4 pre-existing warnings (all `react-hooks/set-state-in-effect`, see `TESTING.md`).
  - `npx vitest run` → 4 test files, 40 tests, all passing.
  - `DATABASE_URL="postgres://user:pass@localhost:5432/fake" npx next build` → succeeds, produces the expected route list (see `FILE_MAP.md`/`ARCHITECTURE.md`).

## What's playable right now

- Texas Hold'em (`/poker`, `/poker/[code]`) — full engine, hand evaluator, rule-based AI, private rooms, realtime.
- Blackjack (`/blackjack`, `/blackjack/[code]`) — full engine, basic-strategy AI, same rooms infra.
- Supporting surface: landing page, `/play` hub, `/lobby`, `/join/[code]`, `/patch-notes`, `/tutorials`, `/leaderboards`, `/profile/[username]`, `/settings`, `/themes` (wheel + grid + favorites + custom background upload), `/collection` (populated by theme equips/favorites only).

## What's explicitly not built

- Baccarat, Dou Dizhu, Old Maid: **verified empty** — `src/app/baccarat/`, `src/app/doudizhu/`, `src/app/old-maid/` and their `src/lib/games/<game>/` counterparts contain zero files (checked with `find ... -type f`). `src/lib/games/registry.ts` marks all three `status: "coming-soon"`. No route exists for any of them (confirmed absent from the `next build` route table).
- Career mode: only a progress header, no venue challenges (schema exists: `career_progress`, `career_matches`; no server logic/UI).
- Cosmetics unlock flow beyond table themes (card backs, profile frames): rows are seeded but nothing grants/displays them as equippable.
- Tournament/Sit & Go poker, spectator mode, reconnect-with-AI-takeover, table chat/emoji, sound, PWA icons beyond favicon, true Elo/MMR (current rating is a simple ±10-16 nudge).
- The in-app "What's New" first-login modal referenced in old patch notes — never built (see `DECISIONS.md`).

## Immediate next step if resuming work

No task was in progress when this documentation pass was done — the repo was already at a clean, deployed, fully-passing stopping point. See `TASKS.md` for the prioritized backlog and `ROADMAP.md` for direction. The highest-leverage next item per `PROJECT_CONTEXT.md`'s own "If you're picking this up next" section is Blackjack's multiplayer bet-sync window, followed by Baccarat as the simplest unbuilt engine.

## Session log pointer

See `SESSION_LOG.md` for the reconstructed history of what happened in each of the 5 commits to date, and this session's documentation-only pass.
