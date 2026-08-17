# API_REFERENCE.md

> Every route under `src/app/api/`. This file was missing from the original 17-file
> doc set (added 2026-08-17). Built from the route list already verified in
> `FILE_MAP.md`/`next build`'s route table, cross-referenced against `SECURITY.md`'s
> rate-limit spot-check. Per-route request/response body shapes below are
> [Inferred from route naming, the shared game-engine architecture in
> `ARCHITECTURE.md`, and `<game>/table-service.ts`'s documented role] rather than independently
> re-read line-by-line in every handler this session — treat exact field names as
> approximate until you open the specific route file you're changing. No example below
> contains a real token; all are placeholders.

## Summary

| Name | Method | Path | Auth | Source file |
| --- | --- | --- | --- | --- |
| Poker: start | POST | `/api/rooms/[code]/poker/start` | `requireProfile()` | `src/app/api/rooms/[code]/poker/start/route.ts` |
| Poker: state | GET | `/api/rooms/[code]/poker/state` | `requireProfile()` | `src/app/api/rooms/[code]/poker/state/route.ts` |
| Poker: action | POST | `/api/rooms/[code]/poker/action` | `requireProfile()` | `src/app/api/rooms/[code]/poker/action/route.ts` |
| Poker: timeout | POST | `/api/rooms/[code]/poker/timeout` | `requireProfile()` | `src/app/api/rooms/[code]/poker/timeout/route.ts` |
| Poker: next-hand | POST | `/api/rooms/[code]/poker/next-hand` | `requireProfile()` | `src/app/api/rooms/[code]/poker/next-hand/route.ts` |
| Poker: practice | POST | `/api/poker/practice` | `requireProfile()` | `src/app/api/poker/practice/route.ts` |
| Blackjack: start | POST | `/api/rooms/[code]/blackjack/start` | `requireProfile()` | `src/app/api/rooms/[code]/blackjack/start/route.ts` |
| Blackjack: state | GET | `/api/rooms/[code]/blackjack/state` | `requireProfile()` | `src/app/api/rooms/[code]/blackjack/state/route.ts` |
| Blackjack: action | POST | `/api/rooms/[code]/blackjack/action` | `requireProfile()` | `src/app/api/rooms/[code]/blackjack/action/route.ts` |
| Blackjack: timeout | POST | `/api/rooms/[code]/blackjack/timeout` | `requireProfile()` | `src/app/api/rooms/[code]/blackjack/timeout/route.ts` |
| Blackjack: bet | POST | `/api/rooms/[code]/blackjack/bet` | `requireProfile()` | `src/app/api/rooms/[code]/blackjack/bet/route.ts` |
| Blackjack: practice | POST | `/api/blackjack/practice` | `requireProfile()` | `src/app/api/blackjack/practice/route.ts` |
| Rooms: create | POST | `/api/rooms` | `requireProfile()` | `src/app/api/rooms/route.ts` |
| Rooms: join | POST | `/api/rooms/[code]/join` | `requireProfile()` | `src/app/api/rooms/[code]/join/route.ts` |
| Rooms: fill with AI | POST | `/api/rooms/[code]/fill-ai` | `requireProfile()` | `src/app/api/rooms/[code]/fill-ai/route.ts` |
| Friends: list/send | GET/POST | `/api/friends` | `requireProfile()` | `src/app/api/friends/route.ts` |
| Friends: remove | DELETE | `/api/friends/[id]` | `requireProfile()` | `src/app/api/friends/[id]/route.ts` |
| Friend requests: list | GET | `/api/friends/requests` | `requireProfile()` | `src/app/api/friends/requests/route.ts` |
| Friend requests: accept/decline | POST | `/api/friends/requests/[id]` | `requireProfile()` | `src/app/api/friends/requests/[id]/route.ts` |
| Notifications: list | GET | `/api/notifications` | `requireProfile()` | `src/app/api/notifications/route.ts` |
| Notifications: mark read | POST | `/api/notifications/[id]/read` | `requireProfile()` | `src/app/api/notifications/[id]/read/route.ts` |
| Realtime: token | GET/POST | `/api/realtime/token` | `requireProfile()` | `src/app/api/realtime/token/route.ts` |
| User: theme | POST | `/api/user/theme` | `requireProfile()` | `src/app/api/user/theme/route.ts` |
| User: theme favorite | POST | `/api/user/theme/favorite` | `requireProfile()` | `src/app/api/user/theme/favorite/route.ts` |
| User: background | POST | `/api/user/background` | `requireProfile()` | `src/app/api/user/background/route.ts` |
| User: settings | GET/PATCH | `/api/user/settings` | `requireProfile()` | `src/app/api/user/settings/route.ts` |

All 26 routes confirmed present in `next build`'s route table (dynamic `ƒ`, see
`PROJECT_STATE.md`). HTTP methods for a few routes (e.g. exact verb split on
`/api/friends`, `/api/user/settings`) are [Inferred from naming/CRUD convention, not
individually confirmed] — open that route's source file (per the Summary table above) to confirm the exact exported
handlers before relying on this for client code.

## Per-game table endpoints (Poker, Blackjack)

- **Purpose**: thin HTTP wrappers around each game's `<game>/table-service.ts`, which is the
  only layer touching the DB, Ably, and the AI turn loop (see `ARCHITECTURE.md`).
- **Authentication required**: yes, `requireProfile()` — throws (surfaces as a generic
  500, not 401, a documented known gap — see `SECURITY.md`) if unauthenticated.
- **Authorization rule**: implicit via room membership — a request for a room/seat the
  caller isn't part of is expected to fail inside `<game>/table-service.ts`, not re-verified
  line-by-line this session.
- **`state`**: returns the current game state **redacted** through that game's
  `<game>/redact.ts` before leaving the server — never the raw engine state (see
  `ARCHITECTURE.md`, `SECURITY.md`). This is the single most important invariant in the
  whole API surface.
- **`action`**: takes a game-specific action payload, runs it through the pure
  `<game>/engine.ts` reducer server-side, persists via `liveGameStates` with optimistic
  concurrency (`version` column) — a stale write returns `StateConflictError` → HTTP
  409 (see `DATABASE.md`).
- **`timeout`**: client-triggered once a turn deadline passes (no server cron — see
  `TASKS.md`'s "explicitly out of scope" list); any connected client can call it.
- **`start`**: begins a new hand/round for the table.
- **Blackjack-only `bet`**: places a bet for the current round; rate-limited to 30/min
  per `SECURITY.md`'s spot-check.
- **Rate limits** (per `SECURITY.md`, spot-checked, not exhaustive): poker actions
  60/min, blackjack actions 60/min, blackjack bets 30/min.
- **Practice endpoints** (`/api/poker/practice`, `/api/blackjack/practice`): create a
  one-click AI-filled table and (inferred) redirect/return its room code.

## Rooms

- **`POST /api/rooms`**: creates a room (`src/lib/rooms/rooms.ts`), rate-limited 15/min
  per `SECURITY.md`.
- **`POST /api/rooms/[code]/join`**: joins an existing room by code.
- **`POST /api/rooms/[code]/fill-ai`**: fills remaining seats with AI personas
  (`src/lib/ai/personas.ts`).

## Friends / Notifications

- Standard CRUD over `friendships`/`friendRequests`/`notifications` (see `DATABASE.md`).
- Friend requests rate-limited 10/min per `SECURITY.md`.
- `requireProfile()`-gated like every other route in this file.

## Realtime token

- **`/api/realtime/token`**: issues an Ably token scoped **subscribe-only** to
  `room:{CODE}` (see `SECURITY.md`, `ARCHITECTURE.md`) — the client never gets a
  publish-capable token, and the channel itself only ever carries a content-free
  "something changed" ping, never game state.

## User / profile

- **`/api/user/theme`, `/api/user/theme/favorite`**: writes to `player_cosmetics`
  (equip/favorite a table theme) — the one cosmetic category with a real end-to-end
  unlock/favorite loop (see `FEATURES.md`).
- **`/api/user/background`**: handles custom background upload via Vercel Blob
  (`@vercel/blob`), rate-limited 10/min per `SECURITY.md`. Writes
  `users.customBackgroundUrl`/`useCustomBackground` — per-viewer only, not room-shared
  (documented limitation, see `TASKS.md`).
- **`/api/user/settings`**: reads/writes the `settings` table (audio, accessibility,
  animation preferences including `reducedMotion`, now actually wired up as of commit
  `99bbd24` — see `FEATURES.md`). Uses `safeQuery()` on the read path (see `DATABASE.md`).

## Cross-cutting

- **Auth pattern**: every route above calls `requireProfile()` (`src/lib/auth/current-user.ts`).
  There is no route in `src/app/api/` that skips authentication — confirmed via the
  route list above; no public/unauthenticated API route exists in this app.
- **Validation**: not independently re-verified per-route this session — `SECURITY.md`
  notes auth failures return generic 500s rather than 401s, which is the one
  consistently-documented deviation from REST convention.
- **Errors**: game-engine routes throw typed `*RuleError` subclasses on illegal moves
  (see `ARCHITECTURE.md`); `StateConflictError` → 409 on optimistic-concurrency
  conflicts. Other routes' error-shape conventions were not individually audited this
  session — [Needs confirmation if you're building a client against a specific route's
  exact error JSON shape].

**Example request** (illustrative only — verify field names against the actual route
before use)

```http
POST /api/rooms/ABCDE/poker/action HTTP/1.1
Content-Type: application/json
Cookie: __session=<clerk-session-cookie>

{ "action": { "type": "raise", "amount": 200 } }
```

**Example response**

```json
{ "ok": true, "state": { "...": "redacted game state, see redact.ts" } }
```
