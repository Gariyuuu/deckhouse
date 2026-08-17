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
