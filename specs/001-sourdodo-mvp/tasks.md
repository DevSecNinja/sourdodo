---
description: "Dependency-ordered, story-sliced task list for the Sourdodo MVP"
---

# Tasks: Sourdodo MVP

**Input**: Design documents from `/specs/001-sourdodo-mvp/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/openapi.yaml, contracts/core-contracts.md, quickstart.md

**Tests**: Per the constitution (Principle VII) and FR-015 / FR-020, the two correctness-critical pure modules `src/core/scheduling.ts` and `src/core/hydration.ts` MUST have Vitest unit tests. Those test tasks are included and prioritized. Other test tasks are intentionally omitted to keep the MVP lean (Principle I / Simplicity).

**Stack**: React 18 + TypeScript (strict) + Vite SPA · Cloudflare Pages + Pages Functions API · Cloudflare D1 (SQLite), plain SQL migrations in `/migrations`, no ORM · Vitest. Authentication is Cloudflare Access at the edge — there is **no** app login/registration/session code; the only auth code is `functions/api/_middleware.ts` verifying the Access JWT.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on an incomplete task)
- **[Story]**: The user story this task belongs to (US1–US5)
- Every task lists an exact file path.

## Story → Priority map (from spec.md)

| Story | Priority | Theme                                                | Phase            |
| ----- | -------- | ---------------------------------------------------- | ---------------- |
| US1   | P1       | Track starter care & "due" indicator                 | Phase 3 (MVP 🎯) |
| US5   | P1       | Shared, durable, exportable data                     | Phase 4          |
| US2   | P2       | Feeding-to-bake timeline (correctness-critical)      | Phase 5          |
| US3   | P2       | Recipe & hydration calculator (correctness-critical) | Phase 6          |
| US4   | P3       | Bake logbook                                         | Phase 7          |

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Repository, tooling, and Cloudflare-native build configuration.

- [x] T001 Create the repository structure per plan.md: `functions/api/`, `src/core/__tests__/`, `src/lib/`, `src/components/`, `src/pages/`, `src/styles/`, `migrations/`, `public/`.
- [x] T002 Create `package.json` with dependencies (react, react-dom, react-router-dom, @tanstack/react-query) and devDependencies (typescript, vite, @vitejs/plugin-react, vitest, wrangler) and scripts (`dev`, `build`, `test`, `deploy`, `d1:migrate`).
- [x] T003 [P] Create `tsconfig.json` (strict, target ES2022, module ESNext, `src/**` + `functions/**` included).
- [x] T004 [P] Create `vite.config.ts` (React plugin) and the Vitest config (test environment, include `src/core/__tests__/**`).
- [x] T005 [P] Create `wrangler.toml` declaring the Cloudflare Pages project and the D1 binding `[[d1_databases]] binding = "DB"`, plus `[vars]` for `ACCESS_TEAM_DOMAIN` and `ACCESS_AUD`.
- [x] T006 [P] Create `.eslintrc.cjs` + `.prettierrc` (TypeScript + React rules) for consistent formatting.
- [x] T007 [P] Create `.dev.vars.example` documenting the local-dev env vars: `ACCESS_TEAM_DOMAIN`, `ACCESS_AUD`, and the local-dev bypass flag `ACCESS_DEV_BYPASS=1`.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Schema, edge auth middleware, shared API/UI plumbing that every user story depends on.

**⚠️ CRITICAL**: No user-story work can begin until this phase is complete.

- [x] T008 Author `migrations/0001_init.sql` — the full authoritative D1 schema (tables `starters`, `feedings`, `recipes`, `recipe_ingredients`, `bakes`, `schedules`, `schedule_steps`, all CHECK constraints, FKs, and indexes) exactly as specified in data-model.md.
- [x] T009 Create the D1 database and apply migration 0001 locally: `npx wrangler d1 create sourdodo` then `npx wrangler d1 migrations apply sourdodo --local` (verify all tables/indexes exist).
- [x] T010 [P] Create `src/core/types.ts` — shared domain types (Starter, Feeding, Recipe, RecipeIngredient, Bake, Schedule, ScheduleStep, and the API DTO shapes) imported by both the SPA and Pages Functions.
- [x] T011 [P] Create `functions/api/_lib.ts` — small shared helpers for Pages Functions: `json()`/`error()` response builders, `uuid()` (`crypto.randomUUID()`), and parameterized-query helpers over `env.DB` (no ORM).
- [x] T012 Create `functions/api/_middleware.ts` — verify the `Cf-Access-Jwt-Assertion` header on every `/api/*` request: validate the JWT signature against the team certs at `https://${ACCESS_TEAM_DOMAIN}/cdn-cgi/access/certs` and check the `aud` claim equals `ACCESS_AUD`; return 401 when missing/invalid; skip verification when `ACCESS_DEV_BYPASS=1` (local dev only). This is the ONLY auth code in the app (no login/logout/session/passphrase).
- [x] T013 [P] Create `src/lib/apiClient.ts` — typed `fetch` wrapper around `/api` using the shared types, with graceful error surfacing for poor connectivity (no silent data loss, FR-004).
- [x] T014 [P] Create `src/styles/tokens.css` — WCAG-AA (≥ 4.5:1) color/spacing/typography design tokens for the mobile-first, one-handed layout (FR-026, FR-027).
- [x] T015 Create `src/main.tsx`, `src/App.tsx`, and the React Router 6 routes + TanStack Query provider + mobile nav shell (routes for Starters, PlanBake, Recipes, Logbook, Settings).
- [ ] T016 [Ops] Configure Cloudflare Access (Zero Trust) in the dashboard (manual, not code): create a self-hosted Access application over the Pages domain, add an **Allow** policy limited to the **two partners' emails**, add **Email One-Time PIN** as the login method (zero-cost, no IdP setup; **Sign in with Apple** optional and needs an Apple Developer account, $99/yr), and record the application `aud` + team domain into the Pages env vars (`ACCESS_AUD`, `ACCESS_TEAM_DOMAIN`). Document this in `README.md` (see T042).

**Checkpoint**: Schema live, edge auth enforced, SPA shell + API plumbing ready — user stories can now proceed.

---

## Phase 3: User Story 1 - Track starter care & know when to feed (Priority: P1) 🎯 MVP

**Goal**: Register starters, log feedings, view chronological history, and see a clear "due to be fed" indicator — shared between both partners.

**Independent Test**: Create a starter, log several feedings over time, and confirm the app shows feeding history, time since last feeding, and a "due" indicator once the interval elapses; both partners see the same data.

- [x] T017 [P] [US1] Create `src/core/starterStatus.ts` — pure helper computing "last fed", "time ago", "due", and "next due" from the latest `fed_at` + `feeding_interval_minutes` + `now` (FR-008, FR-010; default 1440 min).
- [x] T018 [P] [US1] Create `src/core/__tests__/starterStatus.test.ts` — Vitest tests for the due/next-due helper (interval elapsed → due; within interval → not due + next-due time; back-dated feeding uses max `fed_at`).
- [x] T019 [P] [US1] Create `functions/api/starters/index.ts` — `GET /api/starters` (list, each with derived feeding status) and `POST /api/starters` (create; validate non-empty name/flour_type, interval > 0). Uses `starterStatus` for the derived status.
- [x] T020 [P] [US1] Create `functions/api/starters/[id]/index.ts` — `GET` (one starter with derived status), `PATCH` (update, incl. feeding interval FR-009), `DELETE` (cascades feedings).
- [x] T021 [P] [US1] Create `functions/api/starters/[id]/feedings.ts` — `GET` (feedings ordered by `fed_at`, FR-007) and `POST` (log feeding; validate `flour_grams ≥ 0`, `water_grams ≥ 0`, FR-006).
- [x] T022 [P] [US1] Create `functions/api/feedings/[id].ts` — `DELETE /api/feedings/:id`.
- [x] T023 [P] [US1] Create `src/components/StarterCard.tsx` and `src/components/FeedingForm.tsx` — reusable mobile-first, thumb-reachable UI (due badge, one-handed log-feeding form; SC-004).
- [x] T024 [US1] Create `src/pages/Starters.tsx` — shared starter list with create form and per-starter due indicators (depends on `apiClient`, `starterStatus`, `StarterCard`).
- [x] T025 [US1] Create `src/pages/StarterDetail.tsx` — feeding history (chronological), log-feeding form, and next-due display (depends on `FeedingForm`, feedings endpoints).

**Checkpoint**: US1 fully functional and independently testable — a shippable MVP slice.

---

## Phase 4: User Story 5 - Trust the shared data & back it up (Priority: P1)

**Goal**: Data is shared, durable across refresh/redeploy, private to the two partners, and fully exportable in an open format.

**Independent Test**: Enter data as one partner, view as the other, refresh/redeploy and confirm no loss, confirm non-partners are denied, and export the full dataset as JSON and CSV.

- [x] T026 [US5] Create `functions/api/export.ts` — `GET /api/export?format=json|csv`: JSON returns one document with all entities; CSV returns a zip of one CSV per table (`application/zip`). Covers all tables (starters, feedings, recipes, recipe_ingredients, bakes, schedules, schedule_steps) (FR-025, Principle IV).
- [x] T027 [US5] Create `src/pages/Settings.tsx` — export buttons that download the full dataset as JSON and CSV, plus a documented note on `wrangler d1 export` as the SQLite backstop.
- [x] T028 [US5] Verify durability + privacy per quickstart V0/V5: data survives refresh/redeploy (D1 persists), concurrent creates both persist (FR-004), unauthenticated `/api/*` returns 401, and non-policy identities are denied by Access.

**Checkpoint**: Shared dataset is durable, private, and portable — foundational trust requirements met.

---

## Phase 5: User Story 2 - Plan a feeding-to-bake timeline (Priority: P2)

**Goal**: From a target bake time + chosen process, produce a correctly ordered, correctly timed step timeline working backward from the target, highlighting the next step.

**Independent Test**: Pick a target time and a process with step durations; confirm the app generates correctly ordered/timed steps ending at the target, highlights the next step, and flags unachievable targets — matching the core-contracts worked example.

- [x] T029 [P] [US2] Create `src/core/scheduling.ts` — pure `buildSchedule(steps, targetBakeAt, now)` (backward layout, `achievable`, `currentStepIndex`, `nextStep`) and `defaultProcess()`, per contracts/core-contracts.md (FR-011..FR-015). No React/Cloudflare imports.
- [x] T030 [P] [US2] Create `src/core/__tests__/scheduling.test.ts` — **REQUIRED** Vitest tests: worked example (target 09:00 → earliest start 20:45 prior day), strict step ordering (SC-005), achievability false when earliest start < now (FR-014), current/next-step status, and determinism.
- [x] T031 [P] [US2] Create `functions/api/schedules/index.ts` — `GET /api/schedules` (with steps) and `POST /api/schedules` (persist `target_bake_at` + ordered step durations; validate `duration_minutes ≥ 0`, unique `sort_order`).
- [x] T032 [P] [US2] Create `functions/api/schedules/[id].ts` — `GET` (one schedule with steps) and `DELETE` (cascades steps).
- [x] T033 [US2] Create `src/pages/PlanBake.tsx` — target-time picker + process editor (seeded from `defaultProcess()`), renders the `buildSchedule` timeline, highlights the next step, flags unachievable targets, and saves via the schedules API (depends on `scheduling.ts`, `apiClient`).

**Checkpoint**: US1, US5, and US2 all independently functional.

---

## Phase 6: User Story 3 - Recipes with scaled weights & hydration (Priority: P2)

**Goal**: Store recipes as baker's percentages and compute exact per-ingredient weights, overall hydration, and proportional scaling.

**Independent Test**: Store a recipe in baker's percentages, enter a target flour or dough weight, and confirm correct per-ingredient weights + hydration; confirm scaling stays proportional and a flour-less recipe is rejected.

- [x] T034 [P] [US3] Create `src/core/hydration.ts` — pure `validateFormula`, `calculateRecipe(formula, basis)`, and `scaleCalculation(calc, factor)` with levain-split hydration, per contracts/core-contracts.md (FR-016..FR-020). No React/Cloudflare imports.
- [x] T035 [P] [US3] Create `src/core/__tests__/hydration.test.ts` — **REQUIRED** Vitest tests: flour-weight basis, dough-weight basis, levain flour/water split, hydration anchor (Flour 100/Water 70/Salt 2/Levain 20 → ≈ 72.7%), proportional scaling, zero/missing-flour rejection (FR-017 guard), and determinism (SC-006).
- [x] T036 [P] [US3] Create `functions/api/recipes/index.ts` — `GET /api/recipes` (with ingredients) and `POST /api/recipes` (create with ingredients; 400 on missing/zero flour base — flour percentages must sum to 100).
- [x] T037 [P] [US3] Create `functions/api/recipes/[id].ts` — `GET`, `PATCH` (update recipe + ingredients), `DELETE` (bakes keep history via SET NULL).
- [x] T038 [US3] Create `src/pages/Recipes.tsx` — recipe list/editor + calculator UI (enter flour or dough weight, show scaled weights + hydration, scale up/down) using `hydration.ts` (depends on `hydration.ts`, `apiClient`).

**Checkpoint**: All P1/P2 stories independently functional; core correctness modules covered by tests.

---

## Phase 7: User Story 4 - Bake logbook (Priority: P3)

**Goal**: Record bakes (date, recipe/starter, rating, notes, optional crumb/crust/rise) and browse past bakes.

**Independent Test**: Record a bake with date, recipe/starter reference, rating, and notes; add optional outcome details; confirm it appears in a browsable, shared logbook.

- [x] T039 [P] [US4] Create `functions/api/bakes/index.ts` — `GET /api/bakes` (newest first, FR-023) and `POST /api/bakes` (validate `rating` 1–5 when present, FR-021/FR-022).
- [x] T040 [P] [US4] Create `functions/api/bakes/[id].ts` — `GET`, `PATCH`, `DELETE`.
- [x] T041 [US4] Create `src/pages/Logbook.tsx` — record-a-bake form (date, recipe/starter select, rating, notes, optional crumb/crust/rise) and a browsable list of past bakes (depends on `apiClient`).

**Checkpoint**: All five user stories independently functional.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Documentation, accessibility, bundle discipline, and end-to-end validation.

- [x] T042 [P] Create `README.md` — setup (Wrangler, D1 create/migrate), Cloudflare Access configuration (two-partner policy, Apple IdP + email-OTP fallback, Apple Developer account note), local-dev bypass flag, git-push deploy, and `wrangler d1 export` backup path.
- [x] T043 [P] Accessibility + mobile audit: verify WCAG-AA contrast (≥ 4.5:1) and one-handed reachability of primary actions across all pages (FR-026, FR-027, SC-008).
- [x] T044 [P] Bundle-size check: confirm initial JS < ~150 KB gzipped; trim any unneeded deps (Principle I).
- [x] T045 Run the full quickstart.md validation (V0–V6) end-to-end and confirm `npm test` (core scheduling + hydration) is green.
- [ ] T046 Deploy: connect the repo to Cloudflare Pages, apply migration 0001 to remote D1 (`wrangler d1 migrations apply sourdodo --remote`), and verify the deployed app is gated by Access.

---

## Dependencies & Execution Order

### Phase dependencies

- **Setup (Phase 1)**: no dependencies — start immediately.
- **Foundational (Phase 2)**: depends on Setup — **blocks all user stories**.
- **User stories (Phases 3–7)**: all depend on Foundational. In priority order: US1 → US5 → US2 → US3 → US4. Once Foundational is done they can also proceed in parallel if staffed.
- **Polish (Phase 8)**: depends on the desired user stories being complete.

### Key within-story dependencies

- US1: `starterStatus.ts` (T017) before its test (T018) and before the starters endpoints/pages that use derived status (T019, T020, T024, T025). Endpoints before the pages that call them.
- US2: `scheduling.ts` (T029) before its test (T030) and before `PlanBake.tsx` (T033). Schedules endpoints before persistence in the page.
- US3: `hydration.ts` (T034) before its test (T035) and before `Recipes.tsx` (T038). Recipes endpoints before the page's persistence.
- US4: bakes endpoints (T039, T040) before `Logbook.tsx` (T041).
- US5: export endpoint (T026) before Settings export UI (T027).

### Story independence

- US1 and US5 (both P1) are independently shippable. US5's durability/privacy is largely delivered by the Foundational D1 + middleware work; only export (T026–T027) and validation (T028) are US5-specific.
- US2, US3, US4 are each independently testable and do not block one another.

---

## Parallel Opportunities

- **Setup**: T003, T004, T005, T006, T007 run in parallel (distinct config files).
- **Foundational**: T010, T011, T013, T014 run in parallel; T012 and T015 depend on their respective helpers.
- **US1**: T017/T018 (core + test) parallel with each other; the four endpoint files T019–T022 and the components T023 are all separate files → parallel; pages T024/T025 follow.
- **US2**: T029 (module) ‖ T031/T032 (endpoints); T030 (test) after T029; T033 (page) last.
- **US3**: T034 (module) ‖ T036/T037 (endpoints); T035 (test) after T034; T038 (page) last.
- **US4**: T039 ‖ T040; T041 last.
- **Polish**: T042, T043, T044 run in parallel.
- **Across stories**: once Phase 2 is done, the core modules `scheduling.ts` (US2) and `hydration.ts` (US3) can be built and tested in parallel — they are the prioritized correctness-critical work.

---

## Implementation Strategy

- **MVP first**: complete Phase 1 → Phase 2 → **Phase 3 (US1)** for the smallest shippable slice: a shared starter-care tracker with a "due" indicator behind Cloudflare Access.
- **Incremental delivery**: add **US5** (durable + exportable) to make the shared record trustworthy, then **US2** and **US3** (the correctness-critical scheduling and hydration slices, each with required Vitest coverage), then **US4** (logbook).
- **Constitution alignment**: no ORM, no auth app code beyond the JWT middleware, calculations client-side in pure `src/core` modules, single deployable repo (Principles I, III, VI, VII).
