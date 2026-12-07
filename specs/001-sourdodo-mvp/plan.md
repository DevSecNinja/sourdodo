# Implementation Plan: Sourdodo MVP

**Branch**: `001-sourdodo-mvp` | **Date**: 2026-07-11 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/001-sourdodo-mvp/spec.md`

## Summary

Sourdodo is a single shared web app for a couple to keep their sourdough starter
alive, plan feeding-to-bake timelines, calculate baker's-percentage weights and
hydration, and keep a bake logbook — mobile-first and shared between two
partners. The technical approach is a lean Cloudflare-native stack: a
React + TypeScript (Vite) single-page app hosted on **Cloudflare Pages**, a
minimal API implemented as **Cloudflare Pages Functions**, and **Cloudflare D1**
(serverless SQLite) as the single persistent datastore. The two
correctness-critical domains — hydration/baker's-percentage math and
feeding-to-bake scheduling — are implemented as pure, framework- and
platform-agnostic TypeScript modules under `src/core/` with Vitest unit tests,
so they are verifiable without any Cloudflare infrastructure. Authentication is
delegated entirely to the edge: **Cloudflare Access (Zero Trust)** sits in front
of the Pages application with a policy that admits only the two partners, so the
app contains no login, registration, or session code. As defense-in-depth, a
Pages Functions `_middleware.ts` verifies the `Cf-Access-Jwt-Assertion` JWT
(signature against the team's public certs plus the application `aud`) so the
API rejects any request that did not pass through Access.

## Technical Context

**Language/Version**: TypeScript 5.x (strict), targeting ES2022. Node 20 for tooling/build.

**Primary Dependencies**:

- Frontend: React 18, Vite 5, React Router 6 (minimal routing), TanStack Query (server-state fetching/caching). No heavy UI framework — hand-rolled CSS with a small design-token stylesheet to keep the bundle small.
- API: Cloudflare Pages Functions runtime (Workers), D1 client binding (no ORM; parameterized SQL).
- Shared core: zero runtime dependencies (pure TypeScript).

**Storage**: Cloudflare D1 (serverless SQLite), single database bound as `DB`. Schema via SQL migration files in `/migrations`.

**Testing**: Vitest for unit tests (core calculation + scheduling modules are the required, prioritized tests). Lightweight component smoke tests optional; no e2e harness for the MVP.

**Target Platform**: Modern mobile + desktop browsers (evergreen Chrome/Safari/Firefox). Served from Cloudflare Pages; API on the Workers runtime.

**Project Type**: Web application — SPA frontend + serverless Pages Functions API + D1, all in one deployable repository.

**Performance Goals**: Small JS bundle (target initial JS < ~150 KB gzipped). Interactions feel instant on a mid-range phone; API reads/writes for a two-user dataset return in well under a second. No high-throughput requirement (two concurrent users).

**Constraints**: Mobile-first, one-handed use, WCAG AA contrast (≥ 4.5:1). Data private to two users. Full open-format export (JSON/CSV) with no lock-in. Fail gracefully on poor connectivity (no silent data loss). Correctness-critical logic must be pure and unit-tested independent of Cloudflare and the UI.

**Scale/Scope**: Exactly two users, one shared household dataset. Entities: starters, feedings, recipes, recipe ingredients (baker's percentages), bakes, schedules (bake timelines) and schedule steps. ~6–8 screens.

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-checked after Phase 1 design._

| #   | Principle                               | How this plan complies                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| --- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| I   | Simplicity & Ship Fast (NON-NEGOTIABLE) | One deployable repo; no ORM, no extra services, no queues. Authentication is delegated entirely to Cloudflare Access at the edge — the app has no login/registration/session code, only a lightweight JWT-verifying middleware. Calculations run client-side in a shared module — no server-side calc service. Vertical slices map 1:1 to the spec's prioritized user stories.                                                                                                                                                             |
| II  | Mobile-First & Accessible               | Design is phone-first; primary actions (log feeding, plan bake, view schedule) are thumb-reachable; design tokens enforce WCAG AA contrast. No horizontal scroll/zoom.                                                                                                                                                                                                                                                                                                                                                                     |
| III | Lean Modern Stack                       | Exactly the constitution's locked stack: Cloudflare Pages + Pages Functions + D1. Mainstream, well-supported tools (React/TS/Vite) a two-person team can maintain. Single datastore.                                                                                                                                                                                                                                                                                                                                                       |
| IV  | Data Ownership & Durability             | D1 (SQLite) persists across refresh/redeploy. `GET /api/export` produces full JSON **and** CSV; D1's SQL/SQLite export path documented as the no-lock-in backstop.                                                                                                                                                                                                                                                                                                                                                                         |
| V   | Shared & Collaborative by Design        | Single shared household dataset in D1; no per-user partitioning. Both partners read/write the same rows; writes are last-write-wins per row but never silently discard a _different_ entry (each create is its own row).                                                                                                                                                                                                                                                                                                                   |
| VI  | Privacy by Default                      | Cloudflare Access (Zero Trust) sits in front of the Pages app and admits only the two partners' identities, so no request reaches the app unauthenticated; a Pages Functions `_middleware.ts` additionally verifies the Access JWT (`Cf-Access-Jwt-Assertion`) on every `/api/*` request as defense-in-depth. No public data paths, no analytics. Identity is provided by an external IdP configured in Access (Sign in with Apple, or the email one-time-PIN fallback) — the only third party involved, documented here per Principle VI. |
| VII | Iterative & Testable Increments         | Core hydration and scheduling modules have Vitest unit tests (FR-015, FR-020). Work is sliced by the spec's independently shippable user stories.                                                                                                                                                                                                                                                                                                                                                                                          |

**Result**: PASS (initial). No principle violations; Complexity Tracking left empty.

## Project Structure

### Documentation (this feature)

```text
specs/001-sourdodo-mvp/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output
│   ├── README.md
│   ├── openapi.yaml
│   └── core-contracts.md
└── tasks.md             # Created later by /speckit.tasks (NOT here)
```

### Source Code (repository root)

```text
sourdodo/
├── functions/                     # Cloudflare Pages Functions = the API
│   └── api/
│       ├── _middleware.ts         # Verifies the Cloudflare Access JWT (Cf-Access-Jwt-Assertion) on all /api/* routes
│       ├── starters/
│       │   ├── index.ts           # GET/POST /api/starters
│       │   └── [id]/
│       │       ├── index.ts       # GET/PATCH/DELETE /api/starters/:id
│       │       └── feedings.ts    # GET/POST /api/starters/:id/feedings
│       ├── feedings/[id].ts       # DELETE /api/feedings/:id
│       ├── recipes/
│       │   ├── index.ts           # GET/POST /api/recipes
│       │   └── [id].ts            # GET/PATCH/DELETE /api/recipes/:id
│       ├── bakes/
│       │   ├── index.ts           # GET/POST /api/bakes
│       │   └── [id].ts            # GET/PATCH/DELETE /api/bakes/:id
│       ├── schedules/
│       │   ├── index.ts           # GET/POST /api/schedules
│       │   └── [id].ts            # GET/DELETE /api/schedules/:id
│       └── export.ts              # GET  /api/export?format=json|csv
│
├── src/                           # React SPA (Vite)
│   ├── core/                      # PURE, framework- & Cloudflare-agnostic logic
│   │   ├── hydration.ts           # baker's % → weights + hydration (FR-016..020)
│   │   ├── scheduling.ts          # target time + process → step timeline (FR-011..015)
│   │   ├── types.ts               # shared domain types
│   │   └── __tests__/
│   │       ├── hydration.test.ts
│   │       └── scheduling.test.ts
│   ├── lib/
│   │   └── apiClient.ts           # typed fetch wrapper around /api
│   ├── components/                # reusable mobile-first UI
│   ├── pages/                     # Starters, PlanBake, Recipes, Logbook, Settings
│   ├── styles/tokens.css          # WCAG-AA color/spacing/typography tokens
│   ├── App.tsx
│   └── main.tsx
│
├── migrations/
│   └── 0001_init.sql              # D1 schema for all entities
│
├── public/                        # static assets served by Pages
├── wrangler.toml                  # Pages + D1 binding config
├── vite.config.ts
├── tsconfig.json
├── package.json
└── README.md
```

**Structure Decision**: A single deployable web application (Pages Functions API + D1 + Vite SPA) in one repository, satisfying Principle III (one deployable app, single datastore). The two correctness-critical domains live in `src/core/` with **no** React or Cloudflare imports, so Vitest can exercise them in isolation (Principle VII, Technical Constraints). No backend/frontend split projects and no monorepo packages — that added structure is unnecessary for a two-person MVP (Principle I / YAGNI). There is no auth endpoint code: Cloudflare Access terminates authentication at the edge, and the sole auth-related app code is the Access-JWT-verifying `_middleware.ts`.

## Complexity Tracking

> No constitution violations. Section intentionally empty.
