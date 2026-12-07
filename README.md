# 🥖 Sourdodo

A shared, mobile-first sourdough companion for two partners. Keep your starter
alive, plan bakes on a feeding-to-bake timeline, calculate hydration and baker's
percentages, and keep a bake logbook — all on your phones, sharing the same data.

Built to run entirely on **Cloudflare** with nothing to self-host:

- **Cloudflare Pages** — hosts the app, deploys on git push
- **Cloudflare Pages Functions** — the small API layer (`functions/api/`)
- **Cloudflare D1** — serverless SQLite, the single shared datastore
- **Cloudflare Access** (Zero Trust) — logs the two of you in _in front of_ the
  app, so there is no login code to maintain

## Features

- **Starter care** — track starters, log feedings, and see a clear
  "due to feed" indicator based on each starter's feeding interval.
- **Bake timeline** — pick a target bake time and process steps; the app works
  backwards to tell you when to feed, mix, bulk, shape, proof, and bake, and
  flags targets that aren't achievable in time.
- **Recipe & hydration calculator** — store recipes as baker's percentages and
  compute exact per-ingredient weights, overall hydration, and scaling.
- **Bake logbook** — record how each loaf turned out (rating, notes, crumb,
  crust, rise) and browse past bakes.
- **Export / backup** — download the full dataset as JSON or CSV; no lock-in.
- **Installable PWA** — add it to your home screen for an app-like, offline-
  capable experience; it auto-updates on every deploy.

## Tech stack

React 18 + TypeScript (strict) + Vite · Cloudflare Pages Functions · Cloudflare
D1 (plain SQL migrations, no ORM) · Vitest for the correctness-critical
hydration and scheduling modules (`src/core/`).

---

## Quick start (local demo — no login required)

You can run the whole thing locally with seeded demo data and **no Cloudflare
Access login**, thanks to a local-dev bypass flag.

```bash
# 1. Install dependencies
npm install

# 2. Local dev env (enables the no-login demo bypass + seed-friendly defaults)
cp .dev.vars.example .dev.vars      # ACCESS_DEV_BYPASS=1 is set here

# 3. Create the local D1 database and apply the schema
npm run d1:migrate                   # wrangler d1 migrations apply sourdodo --local

# 4. Load demo data (2 starters incl. one overdue, recipes, a schedule, bakes)
npm run d1:seed                      # or `npm run db:reset` to re-migrate + reseed

# 5. Run the app
npm run dev
```

Then open **http://localhost:8788**. The API is under `/api/*` on the same
origin. Because `ACCESS_DEV_BYPASS=1` is set in `.dev.vars`, the Access-JWT
middleware is skipped locally — perfect for testing together without any login.

> ⚠️ **Never** set `ACCESS_DEV_BYPASS` in production. It only affects local
> `wrangler pages dev` and is read from the gitignored `.dev.vars` file.

### Useful scripts

| Script              | What it does                                              |
| ------------------- | --------------------------------------------------------- |
| `npm run dev`       | Cloudflare Pages dev (Functions + D1) with the Vite SPA   |
| `npm run test`      | Vitest unit tests for `src/core` (hydration + scheduling) |
| `npm run typecheck` | `tsc --noEmit` (strict)                                   |
| `npm run lint`      | ESLint                                                    |
| `npm run build`     | Type-check + production build to `dist/`                  |
| `npm run db:reset`  | Re-apply local migrations and reseed demo data            |
| `npm run deploy`    | Build and deploy to Cloudflare Pages                      |

### Using mise (optional)

Tooling is pinned with [mise](https://mise.jdx.dev). The npm scripts are also
exposed as mise tasks, so you don't need a specific Node installed globally:

```bash
mise install        # installs the pinned Node (see mise.toml)
mise run dev        # same as `npm run dev`  (also: mise dev)
mise tasks          # list all wrapped tasks
```

Task names mirror the npm scripts with `:` replaced by `-` (e.g.
`mise run d1-migrate`, `mise run db-reset`).

### Install as an app (PWA)

Sourdodo is a Progressive Web App. On a phone, open the deployed site and choose
**Add to Home Screen** (iOS Safari) or **Install app** (Android Chrome) to run it
full-screen. A service worker caches the app shell for fast loads and offline
resilience (your data still needs connectivity to sync).

**Auto-update / cache busting:** each build stamps a `BUILD_ID` of
`<commit-sha>-<timestamp>` (from `CF_PAGES_COMMIT_SHA`, falling back to git). A
Vite plugin generates `service-worker.js` with that id as the cache key and the
real content-hashed asset list, and the SW is registered as
`/service-worker.js?v=<BUILD_ID>` with `updateViaCache: 'none'`. When a new
version deploys, open clients detect it (on load, hourly, and on window focus)
and reload once the new worker activates. The service worker is only active in
production builds — local `npm run dev` is unaffected.

---

## Production setup

### 1. Create the remote D1 database

```bash
npm run d1:create                    # wrangler d1 create sourdodo
```

Copy the returned `database_id` into `wrangler.toml` (`[[d1_databases]]`), then
apply the schema to the remote database:

```bash
npm run d1:migrate:remote            # wrangler d1 migrations apply sourdodo --remote
```

### 2. Deploy to Cloudflare Pages

Connect the GitHub repo to a Cloudflare Pages project (build output dir `dist`,
build command `npm run build`), or deploy directly:

```bash
npm run deploy                       # npm run build && wrangler pages deploy dist
```

### 3. Lock it down with Cloudflare Access (Zero Trust)

This is what keeps your data private to just the two of you. It's configured in
the Cloudflare dashboard — **no app code required**.

1. In **Zero Trust → Access → Applications**, add a **Self-hosted** application
   covering your Pages domain (e.g. `sourdodo.pages.dev` or your custom domain).
2. Add an **Allow** policy that includes **only the two partners' email
   addresses** (Include → Emails).
3. Add a login method:
   - **Email One-Time PIN (recommended)** — built into Access, **zero cost and
     zero setup**. It emails a 6-digit code to your allow-listed addresses and
     works with your **iCloud/Apple emails** (or any email). No third-party app
     registration required.
   - **Google** — a nice one-tap option if you both use Gmail (free OAuth app).
   - **Sign in with Apple** _(optional)_ — only if you specifically want the
     Apple button. It requires an **Apple Developer Program** membership
     (**$99/year**) to create a Services ID + key, so it's not worth it just for
     two people — Email OTP to your iCloud address gets you the same result for
     free.
4. Copy the application's **AUD** tag and your **team domain** into the Pages
   project's environment variables:
   - `ACCESS_AUD` = the Access application AUD
   - `ACCESS_TEAM_DOMAIN` = `your-team.cloudflareaccess.com`

The API's edge middleware (`functions/api/_middleware.ts`) additionally verifies
the `Cf-Access-Jwt-Assertion` token against these values as defense-in-depth, so
requests that didn't pass through Access are rejected.

Cloudflare Zero Trust's free plan covers well beyond two users.

---

## Backups & data ownership

- In-app: **Backup** tab → export everything as **JSON** or **CSV**.
- API: `GET /api/export` (JSON) or `GET /api/export?format=csv` (zip of CSVs).
- Full SQLite dump (ultimate backstop, no lock-in):

  ```bash
  npx wrangler d1 export sourdodo --remote --output sourdodo-backup.sql
  ```

---

## Project layout

```
functions/api/        Cloudflare Pages Functions (the API) + _middleware.ts
migrations/           D1 SQL migrations (0001_init.sql = authoritative schema)
scripts/seed.sql      Demo seed data (relative timestamps)
src/core/             Pure, unit-tested hydration + scheduling + starter status
src/lib/              Typed API client + formatting helpers
src/components/       Reusable UI (StarterCard, FeedingForm)
src/pages/            Starters, StarterDetail, PlanBake, Recipes, Logbook, Settings
src/styles/           Design tokens (WCAG AA) + app styles
specs/001-sourdodo-mvp/  Spec Kit spec, plan, data model, contracts, tasks
```

## License

Private project for personal use.
