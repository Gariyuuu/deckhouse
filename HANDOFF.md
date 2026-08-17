# HANDOFF.md — Start Here

This is the onboarding entry point for a fresh Claude Code account (or any new session) picking up Deckhouse cold, with zero shared conversation history. The repo, not any chat log, is the durable memory for this project.

## Read order

1. **This file** (`HANDOFF.md`) — orientation.
2. `PROJECT_STATE.md` — exact current stopping point (git state, deploy state, what's verified working).
3. `TASKS.md` — active/queued/completed work.
4. `CLAUDE.md` — operating manual, non-negotiables, "don't touch without review."
5. `PROJECT_CONTEXT.md` — deepest existing narrative (predates the 17-file doc set, still the richest single "why" document; kept alongside rather than deleted, see `DECISIONS.md`).
6. As needed: `ARCHITECTURE.md`, `FEATURES.md`, `DATABASE.md`, `API_REFERENCE.md`, `SECURITY.md`, `DEPLOYMENT.md`, `TESTING.md`, `DECISIONS.md`, `FILE_MAP.md`, `ROADMAP.md`, `UI_SYSTEM.md`, `SESSION_LOG.md`, `CHANGELOG.md`.

## What is the current task?

`T-001` — Blackjack multiplayer bet-sync window (not started). See `TASKS.md`. Nothing
was actually in progress when this doc set was last synced (2026-08-17) — the repo is
at a clean, deployed, fully-passing resting point; `T-001` is just the top of the
backlog.

## What Deckhouse is, in one paragraph

A social, browser-based multiplayer card-game hub (Next.js 16 + Clerk + Neon/Drizzle + Ably), explicitly not a gambling site — all tokens/XP are fictional. Two of five planned games are real and playable (Texas Hold'em, Blackjack: full engines, AI, private rooms, realtime sync, unit-tested). Three (Baccarat, Dou Dizhu, Old Maid) are registry entries only — zero implementation files exist for any of them.

## Ground truth as of the 2026-08-17 onboard sync — verify it hasn't drifted

- `git status`: clean working tree.
- `git log --oneline -10`: `4d1b6f7`, `99bbd24`, `5c3cc05`, `2756be4`, `a0cc29e`,
  `31cf1c5`, `f62b684`, `c0c9f11`, `34233f1`, `a371b40`, `fba322f` (10 commits total —
  5 more landed since the 2026-08-07 doc pass, all infra/polish, no new gameplay).
- `git fetch origin` + ahead/behind check: `main` and `origin/main` identical, **0 ahead
  / 0 behind — the repo is fully pushed**.
- Live URL `https://deckhouse-three.vercel.app` returned HTTP 200 (re-checked 2026-08-17).
- `npx tsc --noEmit`, `npx eslint .` (0 errors/6 pre-existing warnings, up from 4 — see
  `CLAUDE.md`), `npx vitest run` (40/40 passing), and a local `next build` (with a
  placeholder `DATABASE_URL`) all succeeded, re-verified 2026-08-17.
- `package.json` version: `0.3.2` (was `0.3.1` as of the last snapshot).

**Important**: prior external notes about this project claimed it was "committed locally but not pushed/deployed." That was **false as of the 2026-08-07 session** and is still false as of 2026-08-17 — it is pushed and it is live. Do not trust that old framing; re-verify with the commands above every time, since state can change between sessions and you have no way to know what happened in between.

## What needs a human decision (not something to unilaterally decide)

- Whether/how to more actively promote or share the now-confirmed-live deployment, versus continuing to build the remaining 3 games first. No repo evidence indicates this has been decided.
- Whether to begin migrating off `drizzle-kit push` to a real `generate`+`migrate` workflow (currently only prototyping-style push is used; `README.md` calls the migration "recommended" but it hasn't happened).

## Secrets

`.env.local` holds real credentials (Neon `DATABASE_URL`, Clerk secret key, Ably API key, Vercel Blob token) and is gitignored — never commit it, never paste its values into any doc, issue, or commit message. `.env.example` has placeholders only and is safe to reference/extend.

## Prompt for the next Claude Code account

```
You're picking up ~/Projects/deckhouse cold, with no memory of any prior session. This repo carries its own documentation as memory — start by reading HANDOFF.md, then PROJECT_STATE.md, then TASKS.md, then CLAUDE.md, then PROJECT_CONTEXT.md for the deepest architectural narrative.

Before doing anything else, re-verify the ground truth yourself — don't trust what any doc says without checking, including this prompt:
1. `git status` — should be clean; if not, figure out why before making changes.
2. `git log --oneline -5` and `git fetch origin` + `git rev-list --left-right --count main...origin/main` — confirm whether the repo is still fully pushed to origin/main. As of the last documented session it was (0 ahead/0 behind), but that can have changed.
3. Check whether https://deckhouse-three.vercel.app is still live (curl it, expect 200).
4. Run `npx tsc --noEmit`, `npx eslint .`, `npx vitest run`, and `DATABASE_URL="postgres://user:pass@localhost:5432/fake" npx next build` — confirm they still pass before assuming the codebase is in the clean state the docs describe.
5. Confirm which games are actually built: check that `src/app/{baccarat,doudizhu,old-maid}` and `src/lib/games/{baccarat,doudizhu,old-maid}` are still empty (only Poker and Blackjack should have real engines) — don't assume TASKS.md/FEATURES.md are still accurate without a quick `find`/`ls` check.

Then do the work you were asked to do. Before ending your session:
- Update PROJECT_STATE.md with the exact new stopping point (what changed, what's verified, what's not).
- Update TASKS.md (move completed items, add anything newly discovered).
- Add a dated entry to SESSION_LOG.md describing what you did and verified.
- If you touched anything version-relevant (new feature, bug fix), bump package.json's version and add a content/patch-notes/index.ts entry (never edit old entries).
- If you made an architectural decision, add it to DECISIONS.md with your reasoning.
- Never write real secret values into any doc. .env.local is gitignored and must stay that way.
- Leave the working tree in a state where `git status` is either clean (if you committed) or clearly reflects in-progress work — don't leave silent uncommitted changes without a note in PROJECT_STATE.md explaining what they are.
```
