# ROADMAP.md

Future direction. Items are ordered per `PROJECT_CONTEXT.md`'s own "If you're picking this up next" list (the closest thing this project has to an official roadmap) unless marked otherwise. All items below are **speculative/not started** except where noted — none of this is committed or scheduled in any external sense; it's the maintainer's own stated priority order as of the last feature commit.

## Near-term (stated priority order)

1. **Blackjack multiplayer bet-sync window** — replace the current "first bet triggers the round for everyone" behavior with a short "everyone ready" window so real multi-human tables work properly, not just solo practice.
2. **Baccarat** — smallest remaining engine to build (no betting rounds, just Player/Banker/Tie bets and third-card draw rules). `src/lib/games/baccarat/` and `src/app/baccarat/` are currently empty; `src/lib/games/registry.ts` already has metadata (route `/baccarat`, difficulty "Easy") ready for a real engine to slot in.
3. **Career venues/challenges** — wire the already-provisioned `career_progress`/`career_matches`/`challenges`/`achievements` tables to real XP thresholds and UI; currently `/career` shows a progress header only.
4. **Dou Dizhu (斗地主)** — largest remaining engine: needs a combination parser/validator for the Chinese climbing card game's bidding + play rules. `src/lib/games/registry.ts` already lists it as 3-player, difficulty "Hard."
5. **Old Maid** — smallest/simplest remaining game overall (2-6 players, difficulty "Easy"); left last likely because it's the least differentiated feature relative to effort.
6. **Achievements/cosmetics unlock triggers beyond table themes** — card backs, profile frames, etc. are seeded rows with no grant/display logic; table themes are the only fully-working cosmetic loop today.
7. **Table chat / emoji reactions** — no schema or code found yet.
8. **"What's New" first-login modal** — referenced in old patch notes as shipped, was never actually built (see `DECISIONS.md`); `patch_notes_seen` table exists and anticipates this.
9. **Room-level (not per-viewer) custom backgrounds** — if a host's custom background should be visible to all players at their table rather than just themselves, `users.customBackgroundUrl` would need to move to (or be joined with) a room-level field.

## Longer-term / not yet prioritized anywhere in the docs (speculative, inferred from "Not yet built" list in `PROJECT_CONTEXT.md`)

- Tournament / Sit & Go poker mode.
- Spectator mode UI (schema field `room_members.isSpectator` already exists, unused).
- Reconnect-with-AI-takeover on disconnect.
- Sound design (volume/mute settings already exist in the `settings` table, no audio assets/playback found).
- True Elo/MMR (current `leaderboardRatings`/`playerGameStats.rating` is a simple ±10-16 nudge, explicitly not real Elo).
- PWA icons beyond the favicon.
- A proper Drizzle `generate`+`migrate` workflow to replace the current `drizzle-kit push` prototyping approach (flagged in `README.md` as "recommended once this ships past prototyping").
- CI automation (no `.github/workflows/` found) — typecheck/lint/test/build are currently run manually.

## Open question needing the maintainer's decision (not a technical roadmap item)

- Whether/how to promote the now-confirmed-live deployment (`deckhouse-three.vercel.app`) more broadly, versus continuing to build out the remaining 3 games before wider sharing. No evidence in the repo indicates a decision has been made either way — see `HANDOFF.md`.
