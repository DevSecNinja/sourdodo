# Quickstart & Validation: Sourdodo MVP

A run-and-verify guide proving the MVP works end-to-end. It references
[data-model.md](./data-model.md) and [contracts/](./contracts/) instead of
repeating schema or endpoint detail. No implementation code here.

## Prerequisites

- Node 20+ and npm.
- A Cloudflare account with **Pages** and **D1** enabled.
- Wrangler CLI (`npm i -D wrangler`), authenticated (`npx wrangler login`).

## One-time setup

```bash
# 1. Install dependencies
npm install

# 2. Create the D1 database and bind it in wrangler.toml as DB
npx wrangler d1 create sourdodo

# 3. Apply the schema (see migrations/0001_init.sql, authored per data-model.md)
npx wrangler d1 migrations apply sourdodo --local   # local dev DB
npx wrangler d1 migrations apply sourdodo --remote   # production D1
```

`wrangler.toml` must declare the D1 binding (`[[d1_databases]] binding = "DB"`).

## Protect the app with Cloudflare Access (authentication)

Authentication is handled entirely at the edge by **Cloudflare Access (Zero
Trust)** — there is no passphrase, no secret, and no login code in the app. Do
this once in the Cloudflare dashboard after the Pages project exists:

1. **Enable Zero Trust**: in the Cloudflare dashboard open **Zero Trust** and
   pick a **team name** (your team domain becomes
   `https://<team>.cloudflareaccess.com`). The **free plan** covers up to 50
   users — far more than the two partners — so this is **$0**.
2. **Create a self-hosted Access application** covering the Pages domain
   (e.g. `sourdodo.pages.dev` and any custom domain). Note the application
   **`aud`** (Application Audience) tag — the middleware checks it.
3. **Add an Access policy** with action **Allow** whose include rule is
   **Emails** = the two partners' addresses only. No one else can reach the app.
4. **Choose an identity provider** (Access abstracts the IdP, so any of these
   works):
   - **Email One-Time PIN (recommended primary)**: Access emails a one-time code
     to the allow-listed addresses — works directly with the partners'
     iCloud/Apple email addresses, with **no IdP setup and no cost**. This is the
     chosen default.
   - **Google (alternative)**: add Google as an OIDC IdP at no cost if preferred.
   - **Sign in with Apple (optional)**: add Apple as an OIDC IdP in Zero Trust.
     Honest note: this requires an **Apple Developer Program account ($99/year)**
     to create a **Services ID + key** — not worth it just for two people; Email
     OTP to an iCloud address gives the same result for free.
5. **Configure the middleware** with the two **non-secret** values it needs to
   verify the Access JWT: your team domain (for the certs URL
   `https://<team>.cloudflareaccess.com/cdn-cgi/access/certs`) and the
   application **`aud`**. Set these as Pages environment variables
   (e.g. `ACCESS_TEAM_DOMAIN`, `ACCESS_AUD`) — they are not secrets.

### Local development bypass

When running locally (`npm run dev`), the app is not behind Access and cannot
reach the team certs, so set a documented flag to skip JWT verification for
**local dev only** (never in production), e.g. `ACCESS_DEV_BYPASS=1` in
`.dev.vars`. The middleware treats requests as authenticated when this flag is
set.

## Run locally

```bash
# Vite dev server for the SPA + Pages Functions + local D1
npm run dev            # e.g. wrapping `wrangler pages dev` with the Vite build

# Run the correctness-critical unit tests (the required tests)
npm test               # vitest: src/core/hydration + scheduling
```

## Deploy (git-push)

Push to the connected branch; **Cloudflare Pages** builds and deploys the SPA and
the `functions/` API automatically. No server to operate (Principle III).

---

## End-to-end validation (maps to spec Success Criteria)

Run these against local dev or the deployed URL, on a phone-sized viewport.

### V0 — Access is private (FR-003, SC-009, Principle VI)

1. In an incognito browser (no Access session), open the deployed Pages URL →
   Cloudflare Access shows its **login screen**; the app is never served.
2. Sign in with an email that is **not** in the Access policy → **denied**; no
   app content or API is reachable.
3. Sign in as one of the two partners (email one-time PIN, or another configured
   IdP) → the app loads and `GET /api/starters` → **200**.
4. Send an API request that bypasses Access with a missing/invalid
   `Cf-Access-Jwt-Assertion` header → the middleware returns **401** (edge
   defense-in-depth). ✅ Data is not publicly accessible.

### V1 — Starter care & "due" indicator (User Story 1; FR-005..010; SC-004)

1. Create a starter (name, flour type, creation date) → appears in the list.
2. Log two feedings with timestamps → history shows them in chronological order; "last fed" reflects the most recent `fed_at`.
3. Set a short feeding interval and a last feeding older than it → starter shows **Due**.
4. Log a fresh feeding → shows **not due** and a **next due** time.
5. Timed check: logging a feeding is achievable one-handed in under 30 s (SC-004).

### V2 — Feeding-to-bake timeline (User Story 2; FR-011..015; SC-005)

1. Pick a target bake time and the default process; generate a timeline → each step (Feed → Levain ready → Mix → Bulk → Shape → Proof → Bake) has a scheduled time, ordered so the bake ends at the target.
2. Verify against `contracts/core-contracts.md` worked example (target 09:00 → earliest start 20:45 the previous day).
3. The **next step** and its due time are highlighted relative to now.
4. Choose a target too soon (earliest start in the past) → app clearly flags **not achievable** (FR-014), no bogus/negative times.
5. `npm test` covers these deterministically (SC-005).

### V3 — Recipe weights & hydration (User Story 3; FR-016..020; SC-006)

1. Store a recipe in baker's percentages (Flour 100%, Water 70%, Salt 2%, Levain 20%).
2. Enter target **flour weight 500 g** → Water 350, Salt 10, Levain 100; hydration ≈ **72.7%** (matches the core-contracts anchor).
3. Enter a target **dough weight** instead → weights recomputed so totals match the requested dough weight.
4. Scale up/down → all weights change proportionally; percentages and hydration unchanged (FR-019).
5. Attempt a recipe with no flour → rejected with a clear validation error (edge case; FR-017 guard).

### V4 — Bake logbook (User Story 4; FR-021..023)

1. Record a bake (date, recipe/starter used, rating, notes) → appears in the logbook.
2. Add optional crumb/crust/rise free text → saved with the bake.
3. Browse past bakes → outcomes are reviewable.

### V5 — Shared, durable, exportable (User Story 5; FR-001..004, 024, 025; SC-002, SC-003, SC-007)

1. **Shared**: create data as one partner; open the app as the other partner (their own Access identity) → the same data is visible (SC-002).
2. **Concurrent**: both sessions add entries at the same time → both rows persist; neither is discarded (FR-004).
3. **Durable**: refresh, then redeploy (re-push) → all data still present (FR-024, SC-003). D1 persists independently of deploys.
4. **Export**: `GET /api/export?format=json` → one JSON document containing all starters, feedings, recipes, ingredients, bakes, schedules, and steps (SC-007). `GET /api/export?format=csv` → per-table CSVs.
5. **No lock-in backstop**: `npx wrangler d1 export sourdodo --output backup.sql` produces a portable SQLite dump (Principle IV).

### V6 — Mobile & accessibility (FR-026, FR-027; SC-008)

1. On a phone viewport, primary actions (log feeding, plan bake, view schedule) are reachable one-handed; no horizontal scroll or zoom needed.
2. Body text and controls meet WCAG AA contrast (≥ 4.5:1) per the design tokens.

---

## Done when

- All V0–V6 checks pass, and
- `npm test` (core hydration + scheduling) is green — the constitution's required automated tests (Principle VII, Quality Gates).
