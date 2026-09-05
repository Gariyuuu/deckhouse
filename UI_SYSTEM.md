# UI_SYSTEM.md

Design system/component conventions actually used, verified against `components.json`, `src/app/globals.css`, and `src/components/`.

## Foundation

- **shadcn/ui** (`components.json`): style `radix-nova`, base color `neutral`, RSC-enabled, TSX, CSS variables enabled, no Tailwind prefix, icon library **lucide-react**. Registries object is empty (no custom component registries configured).
- **Tailwind CSS v4** (`@import "tailwindcss"` at the top of `src/app/globals.css`, not a `tailwind.config.js` — v4's CSS-first config approach). `tw-animate-css` imported for animation utility classes. `src/app/globals.css` and `@clerk/ui/themes/shadcn.css` are also imported directly into `src/app/globals.css`, so Clerk's own components inherit the shadcn theme rather than looking visually distinct.
- **Framer Motion** (`framer-motion` v13) — used for interactive/animated UI (the theme wheel's drag-to-spin behavior is the flagship example, `src/app/themes/theme-wheel.tsx`).

## Color system

- Defined as CSS custom properties in `src/app/globals.css` under `:root` (light) and a `.dark` block (verified present at line 88), dark mode toggled via `@custom-variant dark (&:is(.dark *))`, using **OKLCH color space** (e.g. `--background: oklch(0.985 0.004 260)`, `--primary: oklch(0.52 0.21 293)`).
- Full semantic token set mapped through `@theme inline`: `background`/`foreground`, `card`, `popover`, `primary`, `secondary`, `muted`, `accent`, `destructive`, `border`, `input`, `ring`, plus `sidebar-*` and `chart-1..5` tokens (the sidebar/chart tokens appear to be shadcn boilerplate defaults — no sidebar or chart component was found actually in use in `src/components/`, so treat those specific tokens as currently unused scaffolding rather than an active design element).
- **Brand palette is deliberately not red/black/gold** — per `PROJECT_CONTEXT.md`, this is an explicit choice to avoid "the tacky-casino look" given the product's stance as a social game hub, not a casino. The primary brand gradient (referenced via `.text-brand-gradient`/`.bg-brand-gradient` utility classes in `src/app/globals.css`) is violet→cyan, matching the logo (`src/components/layout/logo.tsx`: white spade glyph on a violet→cyan gradient rounded square, also used as `public/favicon.svg`).
- Radius scale is a single `--radius` variable fanned out into `--radius-sm` through `--radius-4xl` via multipliers (`calc(var(--radius) * 0.6)` up to `* 2.6`), so the entire app's corner-rounding scales from one variable.

## Component library (`src/components/ui/`)

Verified present: `avatar`, `badge`, `button`, `card`, `dialog`, `dropdown-menu`, `input`, `label`, `progress`, `scroll-area`, `select`, `separator`, `sheet`, `skeleton`, `slider`, `sonner` (toast notifications), `switch`, `tabs`, `tooltip`. These are the standard shadcn primitives — assume any new UI work should compose from these rather than hand-rolling equivalents, per shadcn convention (copy-in, not npm-installed as a black box, so they're editable in place if a variant is needed).

## Feature-specific component groups

- `src/components/games/` — game-table UI (poker/blackjack table layouts, action controls, turn timer).
- `src/components/social/` — friends panel, notifications.
- `src/components/layout/` — navbar, logo, root chrome.
- `src/components/lobby/`, `src/components/career/`, `src/components/landing/`, `src/components/themes/` — page-specific groupings, one directory per feature area rather than a flat component dump.
- `src/components/cards/` — presumably playing-card rendering components (not individually enumerated this session).
- `src/components/theme-provider.tsx` — wraps `next-themes` for light/dark mode toggling (distinct from the 12 cosmetic *table* themes, which are a separate system — see below).

## Two separate "theme" concepts — don't conflate them

1. **Light/dark UI mode** — standard `next-themes` toggle, affects the whole shadcn/Tailwind color system via the `.dark` class.
2. **Cosmetic table themes** (12 of them: e.g. classic-green, midnight, sakura-night, cyber-blue — full list in `src/lib/themes/table-themes.ts`) — an unrelated in-product cosmetic system, selected via the `/themes` wheel/grid UI, persisted per-user in `player_cosmetics`/`users.equippedTableTheme`, rendered as a site-wide backdrop image (`public/backgrounds/{id}.png`) as of v0.3.1. These are a *product feature*, not a UI framework concept — don't confuse a request to "change the theme" between the two without clarifying which one.

## Icons

lucide-react, per `components.json`'s `iconLibrary` setting — use lucide icons for consistency rather than introducing another icon set.

## Toasts

`sonner` (both the npm package and the wrapped `src/components/ui/sonner.tsx`) is the toast/notification-popup library in use.

## Not verified this session

Exact typography scale, spacing scale beyond the radius tokens, and whether a Storybook or component-preview tool exists (none was found in `package.json` dependencies — Storybook is **not** part of this stack, confirmed absent).

## W4 game-loop layer (2026-09-05)

Vendored at `src/app/design-system/game-loop.css` — **never edit in place**;
re-vendor with `~/Projects/.design-system/tools/vendor_game_loop.sh . src/app/design-system`.
Its tokens are bound to *semantic* tokens (`--primary`, `--destructive`,
`--muted-foreground`, `--border`) in `:root`, so the `.dark` block re-tints the
whole layer without restating a single game value. Verified in a browser in
light **and** dark, at both motion settings.

Blackjack is the one game in the portfolio with a genuine three-way result, so
`--gl-draw` is load-bearing here: `push` maps to the draw grammar and takes the
neutral muted foreground, because a push must not read as either a win or a
loss at a glance.

| surface | before | after |
|---|---|---|
| Poker hand-complete | listed winner rows only — you had to find your own display name to learn whether you won | states the outcome first (`You win the hand` / `You lose the hand` / `Split pot`), winner rows kept below as spectator detail |
| Poker + Blackjack seat on turn | every seat got the same `ring-2 ring-primary`; your turn and an opponent's were identical | your turn takes the heavy ring + breathing badge, another seat's a flat neutral ring |
| Turn timer | rendered whenever *any* seat was on the clock, unattributed — a red countdown with no owner | preceded by a `.gl-turn` badge naming whose turn it is |
| Blackjack hand result | win / lose / push shared one `.fx-stamp` animation, and push and win shared a badge variant | three distinct motions; push takes the neutral outline |
| Waiting-room seat | only the avatar placeholder was dashed | the whole `.gl-seat` card is dashed, with a seat count and a `UserPlus` glyph |
| Start button | disabled below two players with no explanation | says "Need at least 2 players to start" |

`.fx-neon` ran `3.2s linear infinite` on the poker winner line. Its keyframes
drop the text to `opacity: .35` three times a cycle, and the hand-complete panel
stays up until somebody deals — so the line naming the winner of the hand was
unreadable about a third of the time, indefinitely. It now runs once on arrival
and holds (`1.4s ... 1 both`; the 100% keyframe is already full steady glow).

**Not verified live.** `/lobby` and `/poker/[code]` are Clerk-gated and a table
needs a room row in Neon, so the loop was not walked end to end. What *was*
verified in a browser: the layer's composition with this repo's tokens in both
themes and both motion modes, against the real production CSS bundle. Note that
deckhouse ships **two** CSS chunks and only one carries `globals.css` — a probe
that links just the first will report every `.gl-*` rule as missing.
