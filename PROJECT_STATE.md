# PROJECT_STATE.md

Exact current stopping point. Last verified: 2026-08-17 (onboard sync; supersedes the
2026-08-07 snapshot below where they conflict).

## Where things stand right now

- **Version**: `0.3.2` (per `package.json` and latest patch-notes entry in
  `content/patch-notes/index.ts`, motion-polish pass, commit `99bbd24`). Previously
  documented as `0.3.1` — that was accurate as of 2026-08-07 but is now [Outdated].
- **Git**: on `main`, working tree clean at `4d1b6f7` ("Merge branch 'chore/polish' into
  main", 2026-08-16), `main` and `origin/main` identical (0 ahead / 0 behind, re-verified
  2026-08-17 via `git fetch origin` + `git rev-list --left-right --count`). **The repo IS
  pushed to GitHub** (`github.com/Gariyuuu/deckhouse`, confirmed public via `gh repo view`)
  — this still contradicts older external notes claiming it was "committed locally but
  not pushed." 10 commits total as of this sync (5 more landed since the 2026-08-07
  snapshot: `a0cc29e` safeQuery helper, `2756be4`/`5c3cc05` SEO metadata/OG/robots/sitemap,
  `99bbd24`/`4d1b6f7` motion polish). Re-verify with `git status` / `git fetch` at the
  start of any new session since this can change.
- **Deployment**: `https://deckhouse-three.vercel.app` returned HTTP 200 when re-checked
  2026-08-17 (`curl -s -o /dev/null -w "%{http_code}"`). The app is live, not just
  deployed-but-dark. The new `src/app/robots.ts`/`src/app/sitemap.ts` (commit `2756be4`) both
  hardcode this exact URL as their `NEXT_PUBLIC_SITE_URL` fallback, independently
  corroborating it.
- **Local checks, all re-verified passing 2026-08-17**:
  - `npx tsc --noEmit` → exit 0, no errors.
  - `npx eslint .` → 0 errors, 6 pre-existing warnings (grew from 4 to 6 during the
    2026-08-15 motion-polish pass — see `CLAUDE.md`'s "Known noisy-but-harmless states"
    and `TESTING.md`).
  - `npx vitest run` → 4 test files, 40 tests, all passing.
  - `DATABASE_URL="postgres://user:pass@localhost:5432/fake" npx next build` → succeeds,
    12 routes now includes `/opengraph-image`, `/profile/[username]/opengraph-image`,
    `/robots.txt`, `/sitemap.xml` in addition to the previously documented route list.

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

## Immediate next step if resuming work / current task

**Current task: `T-001`** — Blackjack multiplayer bet-sync window (not started). No
task was actually in progress when this documentation pass was done — the repo was
already at a clean, deployed, fully-passing stopping point (still true as of the
2026-08-17 sync); `T-001` is simply the top of the backlog, given a stable ID so the
core docs can reference it consistently. See `TASKS.md` for the prioritized backlog and
`ROADMAP.md` for direction. `T-001` is the highest-leverage next item per
`PROJECT_CONTEXT.md`'s own "If you're picking this up next" section, followed by
Baccarat as the simplest unbuilt engine — neither has been started by the 5 commits
that landed since the 2026-08-07 snapshot (those were infra/polish: DB fallback helper,
SEO surface, motion polish — not new gameplay).

## Session log pointer

See `SESSION_LOG.md` for the reconstructed history of what happened in each of the 10
commits to date, the 2026-08-07 documentation-only pass, and the 2026-08-17 onboard
sync.
