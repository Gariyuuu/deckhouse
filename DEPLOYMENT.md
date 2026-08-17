# DEPLOYMENT.md

How to deploy, and current deploy status. Verified this session.

## Current status: LIVE and pushed

- **Live URL**: `https://deckhouse-three.vercel.app` — re-verified responding HTTP 200
  on 2026-08-17 (`curl -s -o /dev/null -w "%{http_code}" https://deckhouse-three.vercel.app`).
  Independently corroborated by the new `src/app/robots.ts`/`src/app/sitemap.ts` (commit
  `2756be4`), which both hardcode this exact URL as their `NEXT_PUBLIC_SITE_URL` fallback.
- **Git**: `main` is identical to `origin/main` (re-verified 2026-08-17 via `git fetch origin` + `git rev-list --left-right --count main...origin/main` → `0	0`). **The repo is fully pushed to GitHub** (`github.com/Gariyuuu/deckhouse`, public).
- This directly contradicts older external notes describing this project as "committed locally but not pushed/deployed" — that description was already stale as of 2026-08-07 and remains stale as of 2026-08-17. Re-verify at the start of any new session (`git status`, `git fetch origin`, and re-check the live URL) since state can change between sessions.
- Backing services are real, not dev/keyless placeholders: a real Neon Postgres database, a real Clerk application, a real Ably application, and a Vercel Blob store.
- **New (2026-08-13, commit `2756be4`)**: `NEXT_PUBLIC_SITE_URL` — client-exposed, not
  secret, used only by the new OG-image/`src/app/robots.ts`/`src/app/sitemap.ts` routes. Optional; falls
  back to the live URL above if unset. Added to `.env.example` in the 2026-08-17 doc sync
  (the code shipped it without a matching `.env.example` entry — now caught up).

## Vercel project

- Linked locally via `.vercel/project.json` (present, gitignored): `projectName: "deckhouse"`, under Vercel org `team_gofGt63nGGecSpDl9hBbsFWm`.
- Deploy command used historically: `vercel deploy --prod`.

## How each backing service was provisioned (per `PROJECT_CONTEXT.md`, not independently re-verified against live dashboards this session — trust but re-check if debugging)

- **Neon**: provisioned via Vercel's marketplace integration (`vercel integration add neon`), *not* `neonctl` directly — `neonctl projects create` reportedly fails on this Vercel org with "organization is managed by Vercel." The integration wrote `DATABASE_URL` and various `POSTGRES_*`/`PG*` aliases directly into Vercel env vars for all three environments (preview/production/development).
- **Clerk**: provisioned via `clerk apps create` + `clerk link` + `clerk env pull` (writes to `.env.local`), then keys pushed to Vercel by hand via `vercel env add` (`clerk env pull` does not push to Vercel itself).
- **Ably**: no Vercel marketplace integration exists for Ably. Provisioned via `npx @ably/cli` (`accounts login --no-browser` → device-code approval in browser → `apps create` → `auth keys list`), then `vercel env add ABLY_API_KEY` by hand. Landed on the same Ably account already used by the separate `sound-clash` project (`garywangsmes@gmail.com`), as its own distinct Ably "app" (id `lyyKsA` per `PROJECT_CONTEXT.md`).
- **Vercel Blob** (custom background uploads): `vercel blob create-store STORE_NAME --access public --yes` — auto-links to the project, writes `BLOB_READ_WRITE_TOKEN` into Vercel env (all three environments) and `.env.local` locally. Public access is intentional — uploaded backgrounds are used directly as CSS `background-image` URLs client-side.

## Schema / seed deployment

- Schema push: `npx drizzle-kit push` against the live `DATABASE_URL`.
- Seed: `npx tsx src/lib/db/seed.ts` (needs `DATABASE_URL` in the environment; `dotenv/config` at the top of the file auto-loads `.env.local` when run locally). Seeds achievements/cosmetics; **`challenges` has no seed data** (per `README.md`).
- Note: `README.md` flags that `drizzle-kit push` (schema-diff-and-apply) rather than a `generate`+`migrate` workflow is in use, and calls a proper migration workflow "recommended once this ships past prototyping" — that transition has not happened yet (only one migration file exists: `drizzle/0000_romantic_ezekiel_stane.sql`).

## Deploying your own instance (per `README.md`, steps 1–7)

1. Create a Neon project, run `npx drizzle-kit push` against it (or use `vercel integration add neon`).
2. Create a Clerk application, add its keys as env vars.
3. Create an Ably application (free tier sufficient), add `ABLY_API_KEY`.
4. Create a Vercel Blob store (`vercel blob create-store STORE_NAME --access public --yes`).
5. `vercel deploy --prod` (or connect the repo via the Vercel dashboard).
6. `npx tsx src/lib/db/seed.ts` (with `DATABASE_URL` set) to seed achievements/cosmetics.
7. `node scripts/generate-backgrounds.mjs` regenerates the 12 theme backdrop PNGs if palettes/patterns ever change — already committed, so this step is optional for a fresh deploy.

## Known deployment gotcha (already fixed, keep it fixed)

- `pnpm-workspace.yaml`'s `allowBuilds` section previously had literal placeholder text (`"set this to true or false"`) instead of real booleans for `bufferutil`/`core-js`/`utf-8-validate` (transitive deps of `ably`/`ws`). Invalid under strict/CI mode — broke `pnpm install` on Vercel specifically (worked fine locally). Fixed in commit `a371b40`. If `pnpm install` ever hard-fails on Vercel again with a similar message, check this file first.

## Build requirement for local verification

- `next build` locally requires *a* `DATABASE_URL` value (doesn't need to be reachable) because Next statically evaluates route modules that import the DB client at build time. Verified this session: `DATABASE_URL="postgres://user:pass@localhost:5432/fake" npx next build` completes successfully.

## Environments

Only production (`deckhouse-three.vercel.app`) is confirmed live. Whether preview deployments are actively used per-PR/per-branch is **Unknown** — no CI workflow files (`.github/workflows/`) exist in the repo to confirm an automated preview pipeline.
