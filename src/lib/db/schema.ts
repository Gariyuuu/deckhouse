import {
  pgTable,
  text,
  timestamp,
  integer,
  boolean,
  jsonb,
  uuid,
  primaryKey,
  index,
  uniqueIndex,
  smallint,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

export const GAME_IDS = [
  "poker",
  "blackjack",
  "baccarat",
  "doudizhu",
  "old-maid",
] as const;
export type GameId = (typeof GAME_IDS)[number];

// ---------- Users & Profiles ----------

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  clerkId: text("clerk_id").notNull().unique(),
  username: text("username").notNull().unique(),
  displayName: text("display_name").notNull(),
  avatarUrl: text("avatar_url"),
  bio: text("bio"),
  favoriteGame: text("favorite_game").$type<GameId>(),
  level: integer("level").notNull().default(1),
  xp: integer("xp").notNull().default(0),
  tokens: integer("tokens").notNull().default(500),
  careerDivision: text("career_division").notNull().default("Rookie"),
  careerTier: smallint("career_tier").notNull().default(3),
  equippedCardBack: text("equipped_card_back").notNull().default("classic"),
  equippedTableTheme: text("equipped_table_theme").notNull().default("classic-green"),
  equippedProfileFrame: text("equipped_profile_frame").notNull().default("none"),
  customBackgroundUrl: text("custom_background_url"),
  useCustomBackground: boolean("use_custom_background").notNull().default(false),
  language: text("language").notNull().default("en"),
  onboardedAt: timestamp("onboarded_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (t) => [
  index("users_username_idx").on(t.username),
]);

export const usersRelations = relations(users, ({ many }) => ({
  gameStats: many(playerGameStats),
  achievements: many(playerAchievements),
  cosmetics: many(playerCosmetics),
  friendshipsA: many(friendships, { relationName: "userA" }),
  friendshipsB: many(friendships, { relationName: "userB" }),
}));

// ---------- Friends ----------

export const friendships = pgTable("friendships", {
  id: uuid("id").primaryKey().defaultRandom(),
  userAId: uuid("user_a_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  userBId: uuid("user_b_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [
  uniqueIndex("friendships_pair_idx").on(t.userAId, t.userBId),
]);

export const friendshipsRelations = relations(friendships, ({ one }) => ({
  userA: one(users, { fields: [friendships.userAId], references: [users.id], relationName: "userA" }),
  userB: one(users, { fields: [friendships.userBId], references: [users.id], relationName: "userB" }),
}));

export const friendRequests = pgTable("friend_requests", {
  id: uuid("id").primaryKey().defaultRandom(),
  fromUserId: uuid("from_user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  toUserId: uuid("to_user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  status: text("status").notNull().default("pending"), // pending | accepted | declined
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [
  uniqueIndex("friend_requests_pair_idx").on(t.fromUserId, t.toUserId),
]);

// ---------- Rooms ----------

export const gameRooms = pgTable("game_rooms", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  game: text("game").notNull().$type<GameId>(),
  hostUserId: uuid("host_user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  isPublic: boolean("is_public").notNull().default(false),
  passwordHash: text("password_hash"),
  maxPlayers: integer("max_players").notNull().default(6),
  turnTimerSeconds: integer("turn_timer_seconds").notNull().default(30),
  aiSeatsAllowed: boolean("ai_seats_allowed").notNull().default(true),
  spectatorsAllowed: boolean("spectators_allowed").notNull().default(true),
  theme: text("theme").notNull().default("classic-green"),
  status: text("status").notNull().default("waiting"), // waiting | in_progress | finished
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [
  index("game_rooms_game_idx").on(t.game),
  index("game_rooms_status_idx").on(t.status),
]);

export const roomMembers = pgTable("room_members", {
  id: uuid("id").primaryKey().defaultRandom(),
  roomId: uuid("room_id").notNull().references(() => gameRooms.id, { onDelete: "cascade" }),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),
  seat: integer("seat").notNull(),
  isAi: boolean("is_ai").notNull().default(false),
  aiPersonaId: text("ai_persona_id"),
  isSpectator: boolean("is_spectator").notNull().default(false),
  joinedAt: timestamp("joined_at").notNull().defaultNow(),
}, (t) => [
  uniqueIndex("room_members_seat_idx").on(t.roomId, t.seat),
]);

// ---------- Live game state ----------
// Authoritative in-progress state for a room, one row per active game.
// Postgres is the source of truth; Ably only carries a "something changed" ping —
// clients always re-fetch their own redacted view via the API, so hidden cards
// never travel over the broadcast channel.

export const liveGameStates = pgTable("live_game_states", {
  roomId: uuid("room_id").primaryKey().references(() => gameRooms.id, { onDelete: "cascade" }),
  game: text("game").notNull().$type<GameId>(),
  state: jsonb("state").notNull().$type<Record<string, unknown>>(),
  version: integer("version").notNull().default(1),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// ---------- Matches (persisted results, not live state) ----------

export const matches = pgTable("matches", {
  id: uuid("id").primaryKey().defaultRandom(),
  roomId: uuid("room_id").references(() => gameRooms.id, { onDelete: "set null" }),
  game: text("game").notNull().$type<GameId>(),
  mode: text("mode").notNull().default("casual"), // casual | tournament | career | practice
  startedAt: timestamp("started_at").notNull().defaultNow(),
  finishedAt: timestamp("finished_at"),
  summary: jsonb("summary").$type<Record<string, unknown>>(),
}, (t) => [
  index("matches_game_idx").on(t.game),
]);

export const matchPlayers = pgTable("match_players", {
  id: uuid("id").primaryKey().defaultRandom(),
  matchId: uuid("match_id").notNull().references(() => matches.id, { onDelete: "cascade" }),
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  isAi: boolean("is_ai").notNull().default(false),
  aiPersonaId: text("ai_persona_id"),
  placement: integer("placement"),
  xpEarned: integer("xp_earned").notNull().default(0),
  tokensEarned: integer("tokens_earned").notNull().default(0),
  result: text("result"), // win | loss | push | eliminated
  stats: jsonb("stats").$type<Record<string, unknown>>(),
}, (t) => [
  index("match_players_user_idx").on(t.userId),
  index("match_players_match_idx").on(t.matchId),
]);

// ---------- Per-game persistent stats ----------

export const playerGameStats = pgTable("player_game_stats", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  game: text("game").notNull().$type<GameId>(),
  gamesPlayed: integer("games_played").notNull().default(0),
  wins: integer("wins").notNull().default(0),
  losses: integer("losses").notNull().default(0),
  currentStreak: integer("current_streak").notNull().default(0),
  longestStreak: integer("longest_streak").notNull().default(0),
  rating: integer("rating").notNull().default(1000),
  extra: jsonb("extra").$type<Record<string, number | string>>().notNull().default({}),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (t) => [
  uniqueIndex("player_game_stats_user_game_idx").on(t.userId, t.game),
]);

// ---------- Career ----------

export const careerProgress = pgTable("career_progress", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }).unique(),
  currentVenue: integer("current_venue").notNull().default(1),
  starsEarned: integer("stars_earned").notNull().default(0),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const careerMatches = pgTable("career_matches", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  venueId: integer("venue_id").notNull(),
  challengeId: text("challenge_id").notNull(),
  completed: boolean("completed").notNull().default(false),
  bestResult: jsonb("best_result").$type<Record<string, unknown>>(),
  completedAt: timestamp("completed_at"),
}, (t) => [
  uniqueIndex("career_matches_user_challenge_idx").on(t.userId, t.challengeId),
]);

// ---------- Achievements ----------

export const achievements = pgTable("achievements", {
  id: text("id").primaryKey(), // slug
  name: text("name").notNull(),
  description: text("description").notNull(),
  game: text("game").$type<GameId>(),
  icon: text("icon").notNull().default("trophy"),
  xpReward: integer("xp_reward").notNull().default(50),
  tokenReward: integer("token_reward").notNull().default(0),
});

export const playerAchievements = pgTable("player_achievements", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  achievementId: text("achievement_id").notNull().references(() => achievements.id, { onDelete: "cascade" }),
  unlockedAt: timestamp("unlocked_at").notNull().defaultNow(),
}, (t) => [
  uniqueIndex("player_achievements_idx").on(t.userId, t.achievementId),
]);

// ---------- Cosmetics ----------

export const cosmetics = pgTable("cosmetics", {
  id: text("id").primaryKey(), // slug
  name: text("name").notNull(),
  type: text("type").notNull(), // card-back | table-theme | background | profile-frame | dealer-button | chip-style | reaction-pack | victory-animation
  rarity: text("rarity").notNull().default("common"),
  unlockMethod: text("unlock_method").notNull().default("tokens"), // tokens | achievement | career | starter
  cost: integer("cost").notNull().default(0),
  previewUrl: text("preview_url"),
});

export const playerCosmetics = pgTable("player_cosmetics", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  cosmeticId: text("cosmetic_id").notNull().references(() => cosmetics.id, { onDelete: "cascade" }),
  unlockedAt: timestamp("unlocked_at").notNull().defaultNow(),
  isFavorite: boolean("is_favorite").notNull().default(false),
}, (t) => [
  uniqueIndex("player_cosmetics_idx").on(t.userId, t.cosmeticId),
]);

// ---------- Challenges ----------

export const challenges = pgTable("challenges", {
  id: text("id").primaryKey(), // slug, e.g. daily-2026-08-07-win-2-poker
  period: text("period").notNull(), // daily | weekly
  title: text("title").notNull(),
  description: text("description").notNull(),
  game: text("game").$type<GameId>(),
  targetCount: integer("target_count").notNull().default(1),
  xpReward: integer("xp_reward").notNull().default(25),
  tokenReward: integer("token_reward").notNull().default(10),
  activeFrom: timestamp("active_from").notNull(),
  activeTo: timestamp("active_to").notNull(),
});

export const challengeProgress = pgTable("challenge_progress", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  challengeId: text("challenge_id").notNull().references(() => challenges.id, { onDelete: "cascade" }),
  progress: integer("progress").notNull().default(0),
  completed: boolean("completed").notNull().default(false),
  completedAt: timestamp("completed_at"),
}, (t) => [
  uniqueIndex("challenge_progress_idx").on(t.userId, t.challengeId),
]);

// ---------- Ratings (per-game MMR, only for competitive PvP games) ----------

export const leaderboardRatings = pgTable("leaderboard_ratings", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  game: text("game").notNull().$type<GameId>(),
  rating: integer("rating").notNull().default(1000),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (t) => [
  uniqueIndex("leaderboard_ratings_idx").on(t.userId, t.game),
]);

// ---------- Notifications ----------

export const notifications = pgTable("notifications", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  type: text("type").notNull(), // friend_request | room_invite | achievement | challenge | system
  payload: jsonb("payload").$type<Record<string, unknown>>().notNull().default({}),
  read: boolean("read").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [
  index("notifications_user_idx").on(t.userId),
]);

// ---------- Patch notes seen ----------

export const patchNotesSeen = pgTable("patch_notes_seen", {
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  version: text("version").notNull(),
  seenAt: timestamp("seen_at").notNull().defaultNow(),
}, (t) => [
  primaryKey({ columns: [t.userId, t.version] }),
]);

// ---------- Settings ----------

export const settings = pgTable("settings", {
  userId: uuid("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  autoSortCards: boolean("auto_sort_cards").notNull().default(true),
  pokerActionConfirmation: boolean("poker_action_confirmation").notNull().default(false),
  turnTimerWarning: boolean("turn_timer_warning").notNull().default(true),
  animationSpeed: text("animation_speed").notNull().default("normal"), // slow | normal | fast
  musicVolume: integer("music_volume").notNull().default(50),
  sfxVolume: integer("sfx_volume").notNull().default(70),
  muteAll: boolean("mute_all").notNull().default(false),
  backgroundAnimation: boolean("background_animation").notNull().default(true),
  reducedMotion: boolean("reduced_motion").notNull().default(false),
  highContrast: boolean("high_contrast").notNull().default(false),
  largeCards: boolean("large_cards").notNull().default(false),
  colorblindMode: boolean("colorblind_mode").notNull().default(false),
});
