# DATABASE.md

Schema and data model. Source of truth: `src/lib/db/schema.ts` (326 lines, read in full this session). Client: `src/lib/db/client.ts` (uses `drizzle-orm/neon-http`, requires `DATABASE_URL`). Migrations: Drizzle Kit, one migration so far (`drizzle/0000_romantic_ezekiel_stane.sql`).

**Added 2026-08-11 (commit `a0cc29e`)**: `src/lib/db/client.ts` also exports
`safeQuery<T>(fn, fallback)` — wraps a *read* query so a Neon hiccup (quota, dropped
connection) degrades to a caller-supplied fallback instead of throwing an uncaught 500,
logging the failure server-side. Explicitly documented in its own comment as read-only —
never wrap a write (insert/update/delete) with it, since a failed mutation must still
surface to the caller. [Verified via `grep -rn "safeQuery("`] Adopted fairly widely as
of 2026-08-17: `src/lib/auth/current-user.ts` (both profile-lookup functions — so a Neon
hiccup during auth now degrades gracefully instead of taking down every page),
`src/app/settings/page.tsx` + `src/app/api/user/settings/route.ts`, `src/app/collection/page.tsx`,
`profile/[username]/page.tsx` + its `src/app/opengraph-image.tsx`, `src/app/api/user/theme/favorite/route.ts`,
`src/app/api/notifications/route.ts`, `src/app/leaderboards/page.tsx`, `src/app/themes/page.tsx`. Writes
(room/game mutations, friend actions, etc.) are not wrapped, consistent with the helper's
read-only contract.

## Engine & tooling

- Neon Postgres (serverless), Drizzle ORM `0.45.2`, `@neondatabase/serverless` `1.1.0`.
- `npx drizzle-kit generate` / `npx drizzle-kit push` (config: `drizzle.config.ts`). Per `README.md`, the project currently uses `drizzle-kit push` directly against the live DB rather than a generate+migrate workflow — a proper migration workflow is noted as "recommended once this ships past prototyping."
- Seed script: `src/lib/db/seed.ts`, run via `npx tsx src/lib/db/seed.ts` (needs `DATABASE_URL`; loads `.env.local` automatically via `dotenv/config` when run locally). Per `README.md`, seeds achievements/cosmetics; **the `challenges` table has no seed data yet**.

## Tables (all verified present in `src/lib/db/schema.ts`)

- **`users`** — Clerk-linked profile: `clerkId` (unique), `username` (unique), `displayName`, `avatarUrl`, `bio`, `favoriteGame`, `level`, `xp`, `tokens` (default 500, fictional currency), `careerDivision`/`careerTier`, `equippedCardBack`/`equippedTableTheme`/`equippedProfileFrame`, `customBackgroundUrl`/`useCustomBackground`, `language`, `onboardedAt`, timestamps.
- **`friendships`** — symmetric-pair table (`userAId`, `userBId`), unique pair index.
- **`friendRequests`** — `fromUserId`/`toUserId`/`status` (`pending`/`accepted`/`declined`), unique pair index.
- **`gameRooms`** — `code` (unique), `name`, `game` (`GameId` enum), `hostUserId`, `isPublic`, `passwordHash` (nullable), `maxPlayers`, `turnTimerSeconds`, `aiSeatsAllowed`, `spectatorsAllowed`, `theme`, `status` (`waiting`/`in_progress`/`finished`).
- **`roomMembers`** — `roomId`, `userId` (nullable — AI seats have none), `seat`, `isAi`, `aiPersonaId`, `isSpectator`, unique `(roomId, seat)` index.
- **`liveGameStates`** — `roomId` (PK), `game`, `state` (jsonb), `version` (optimistic concurrency), `updatedAt`. One row per active in-progress game; not history.
- **`matches`** — permanent result rows: `roomId` (nullable, `set null` on room delete), `game`, `mode` (`casual`/`tournament`/`career`/`practice`), `startedAt`/`finishedAt`, `summary` (jsonb).
- **`matchPlayers`** — per-player match result: `matchId`, `userId` (nullable), `isAi`, `aiPersonaId`, `placement`, `xpEarned`, `tokensEarned`, `result` (`win`/`loss`/`push`/`eliminated`), `stats` (jsonb).
- **`playerGameStats`** — per-user-per-game aggregate: `gamesPlayed`, `wins`, `losses`, `currentStreak`, `longestStreak`, `rating` (default 1000 — see note below), `extra` (jsonb), unique `(userId, game)`.
- **`careerProgress`** — `userId` (unique), `currentVenue`, `starsEarned`.
- **`careerMatches`** — `userId`, `venueId`, `challengeId`, `completed`, `bestResult` (jsonb), unique `(userId, challengeId)`.
- **`achievements`** — slug PK, `name`, `description`, `game` (nullable), `icon`, `xpReward`, `tokenReward`.
- **`playerAchievements`** — `userId`, `achievementId`, `unlockedAt`, unique pair.
- **`cosmetics`** — slug PK, `name`, `type` (`card-back`/`table-theme`/`background`/`profile-frame`/`dealer-button`/`chip-style`/`reaction-pack`/`victory-animation`), `rarity`, `unlockMethod` (`tokens`/`achievement`/`career`/`starter`), `cost`, `previewUrl`.
- **`playerCosmetics`** — `userId`, `cosmeticId`, `unlockedAt`, `isFavorite`, unique pair. This is the table actually read/written by the theme wheel/grid/collection flow (the one end-to-end-working cosmetic loop).
- **`challenges`** — slug PK, `period` (`daily`/`weekly`), `title`, `description`, `game` (nullable), `targetCount`, `xpReward`, `tokenReward`, `activeFrom`/`activeTo`. No seed data (per `README.md`).
- **`challengeProgress`** — `userId`, `challengeId`, `progress`, `completed`, `completedAt`, unique pair.
- **`leaderboardRatings`** — `userId`, `game`, `rating` (default 1000), unique `(userId, game)`. Explicitly documented as **not true Elo/MMR** — a simple rating that nudges ±10-16 per hand/round.
- **`notifications`** — `userId`, `type` (`friend_request`/`room_invite`/`achievement`/`challenge`/`system`), `payload` (jsonb), `read`, `createdAt`.
- **`patchNotesSeen`** — composite PK `(userId, version)`, `seenAt`. Table exists but no "What's New" modal consumes it yet (see `FEATURES.md`).
- **`settings`** — `userId` (PK), UI/accessibility/audio preferences: `autoSortCards`, `pokerActionConfirmation`, `turnTimerWarning`, `animationSpeed`, `musicVolume`, `sfxVolume`, `muteAll`, `backgroundAnimation`, `reducedMotion`, `highContrast`, `largeCards`, `colorblindMode`.

## `GameId` enum

`["poker", "blackjack", "baccarat", "doudizhu", "old-maid"]` — exported from `src/lib/db/schema.ts` as `GAME_IDS`/`GameId`. Note this enum already includes the three unbuilt games; several tables (`gameRooms.game`, `matches.game`, `playerGameStats.game`, etc.) are typed against all five even though only two have working engines. This is intentional forward-provisioning, not a bug.

## Design notes worth knowing

- Nearly every table uses `uuid` primary keys with `defaultRandom()`, except slug-keyed reference tables (`achievements`, `cosmetics`, `challenges` use `text` slug PKs).
- Cascade deletes (`onDelete: "cascade"`) are used consistently for user-owned rows; `matches.roomId` and `matchPlayers.userId` use `"set null"` instead, since match history should survive room/user deletion.
- No row-level security / Postgres RLS policies found in the migration SQL — access control is entirely at the application layer (`requireProfile()` + query scoping by `userId`), not enforced by the database itself. Worth knowing if this schema is ever exposed via a more direct DB access path.
