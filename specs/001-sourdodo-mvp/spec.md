# Feature Specification: Sourdodo MVP

**Feature Branch**: `001-sourdodo-mvp`

**Created**: 2026-07-11

**Status**: Draft

**Input**: User description: "A small, shared web app for a couple to manage their sourdough journey — combining starter care tracking, a bake logbook, a feeding-to-bake schedule/timeline, and a recipe & hydration calculator into one coherent, mobile-first, shared experience."

## User Scenarios & Testing _(mandatory)_

Sourdodo is used by **two people (a couple) sharing one household account**, mostly on phones in the kitchen and occasionally on a desktop browser. All data is shared between the two partners: anything one person records is immediately visible to the other. The stories below are prioritized as independently shippable slices; each delivers real value on its own.

### User Story 1 - Track starter care and know when to feed (Priority: P1)

The couple keeps one or more living sourdough starters healthy. They register a starter, log each feeding as it happens, review the feeding history, and see at a glance whether a starter is due to be fed.

**Why this priority**: A living starter is the irreplaceable heart of sourdough baking; forgetting to feed it is the most common way to lose it. Keeping the starter alive is the single most valuable thing the app can do, and it is usable entirely on its own.

**Independent Test**: Can be fully tested by creating a starter, logging several feedings over time, and confirming the app shows the feeding history, the time since last feeding, and a clear "due to be fed" indicator when the configured interval has elapsed — with both partners seeing the same starter and feedings.

**Acceptance Scenarios**:

1. **Given** no starters exist, **When** a partner creates a starter with a name, flour type, and creation date, **Then** the starter appears in the shared starter list for both partners.
2. **Given** an existing starter, **When** a partner logs a feeding with a timestamp, flour amount, water amount, and optional notes, **Then** the feeding is added to that starter's history and the starter's "last fed" time updates.
3. **Given** a starter with a configured feeding interval and a last feeding older than that interval, **When** either partner views the starter, **Then** the app shows a clear "due" indicator.
4. **Given** a starter fed within its feeding interval, **When** either partner views the starter, **Then** the app shows it is not yet due and indicates when it will next be due.
5. **Given** a starter with several logged feedings, **When** a partner opens its history, **Then** they see the feedings in chronological order with their recorded amounts and notes.

---

### User Story 2 - Plan a feeding-to-bake timeline toward a target time (Priority: P2)

The couple wants a loaf ready at a specific time. They choose a target bake time and a baking process, and the app produces a timeline telling them when to do each step (feed the starter, wait for the levain to be ready, mix, bulk ferment, shape, proof, bake), and highlights what to do next.

**Why this priority**: Timing is what turns a healthy starter into a good loaf; getting the schedule wrong wastes a whole bake and a day of effort. This is the correctness-critical scheduling capability and delivers strong standalone value once starters exist.

**Independent Test**: Can be fully tested by selecting a target bake time and a process with defined step durations, then confirming the app generates a correctly ordered, correctly timed sequence of steps working backward from the target, shows the upcoming step(s), and reflects the same plan for both partners.

**Acceptance Scenarios**:

1. **Given** a chosen process with step durations and a target bake time, **When** a partner generates a timeline, **Then** the app shows each step (feed → levain ready → mix → bulk → shape → proof → bake) with a scheduled time, ordered so the loaf is ready at the target time.
2. **Given** a generated timeline and the current time, **When** either partner views it, **Then** the app highlights the next step to perform and when it is due.
3. **Given** a target bake time that would require starting a step in the past, **When** the timeline is generated, **Then** the app makes clear that the schedule is not achievable as requested (e.g., the start time has already passed).
4. **Given** a generated timeline, **When** one partner creates it, **Then** the other partner sees the same timeline and upcoming steps.

---

### User Story 3 - Use recipes with correct scaled weights and hydration (Priority: P2)

The couple stores recipes as baker's percentages and, at bake time, gets exact ingredient weights for the batch size they want, plus the overall hydration, and can scale a recipe up or down.

**Why this priority**: Correct weights and hydration are what make a recipe repeatable; manual percentage math in a busy kitchen is error-prone. This calculator is independently valuable and directly supports following a recipe correctly.

**Independent Test**: Can be fully tested by storing a recipe in baker's percentages, entering a total dough weight (or flour weight), and confirming the app computes the correct per-ingredient weights and overall hydration, and that scaling the batch produces proportionally correct weights.

**Acceptance Scenarios**:

1. **Given** a recipe defined in baker's percentages (flour 100%, water, salt, starter/levain), **When** a partner enters a target total dough weight, **Then** the app calculates the weight of each ingredient so the totals match the requested dough weight.
2. **Given** the same recipe, **When** a partner instead enters a target flour weight, **Then** the app calculates each ingredient weight from the flour weight and the percentages.
3. **Given** a recipe with defined water and starter contributions, **When** weights are calculated, **Then** the app shows the overall hydration percentage.
4. **Given** a calculated recipe, **When** a partner scales it up or down, **Then** all ingredient weights change proportionally while percentages and hydration stay consistent.

---

### User Story 4 - Keep a bake logbook of what worked (Priority: P3)

After baking, the couple records how the loaf turned out so they can learn over time. They log the bake date, which recipe/starter was used, a rating, and notes (including optional crumb, crust, and rise observations), and browse past bakes.

**Why this priority**: Recording outcomes builds the shared knowledge that improves future bakes, but it is a reflective activity that adds value after the core alive-plan-bake loop works. It is fully usable on its own.

**Independent Test**: Can be fully tested by recording a bake with a date, recipe/starter reference, rating, and notes, then confirming it appears in a browsable list of past bakes visible to both partners.

**Acceptance Scenarios**:

1. **Given** a completed bake, **When** a partner records it with a date, the recipe/starter used, a rating, and notes, **Then** the bake is saved and appears in the shared bake logbook.
2. **Given** a bake being recorded, **When** a partner adds optional crumb, crust, and rise details as free text, **Then** those details are saved with the bake.
3. **Given** several recorded bakes, **When** either partner browses the logbook, **Then** they can review past bakes and their outcomes to see what worked.

---

### User Story 5 - Trust the shared data and back it up (Priority: P1)

Both partners rely on the app as the single source of truth. Data survives refreshes and redeployments, stays private to the two of them, and can be exported in an open format for backup.

**Why this priority**: The couple's starter history and bake records are irreplaceable; durability, privacy, and the ability to export are foundational trust requirements that every other story depends on. Without them the shared record cannot be relied upon.

**Independent Test**: Can be fully tested by entering data, refreshing/reloading the app (and after a redeploy), confirming the data is still present for both partners, confirming it is not publicly accessible, and exporting the full dataset in an open format.

**Acceptance Scenarios**:

1. **Given** data recorded by one partner, **When** the other partner opens the app, **Then** they see the same up-to-date data.
2. **Given** recorded starters, feedings, recipes, timelines, and bakes, **When** the app is refreshed or redeployed, **Then** none of the recorded data is lost.
3. **Given** the couple's data, **When** a partner requests an export, **Then** the app produces a file containing all of their data in an open, human-readable format (JSON or CSV).
4. **Given** a person who is not one of the two partners, **When** they attempt to access the data, **Then** access is denied; the data is not public.

---

### Edge Cases

- **Starter never fed / no feedings yet**: A newly created starter with no feedings shows its creation state and is treated according to its feeding interval from creation, without errors.
- **Feeding logged with a past or out-of-order timestamp**: History remains readable in chronological order and the "last fed" / due calculation reflects the most recent feeding time.
- **Feeding interval not configured**: The app uses a sensible default interval (see Assumptions) so the "due" indicator still works.
- **Timeline target time too soon**: When achieving the target would require starting in the past, the app clearly signals the schedule is not achievable rather than showing negative or past times as if valid.
- **Recipe with zero or missing flour**: Baker's percentage math requires flour as the 100% base; the app prevents or clearly handles a recipe that has no flour weight.
- **Extreme scaling**: Scaling to very small or very large batches still produces proportionally correct, non-negative weights.
- **Concurrent edits by both partners**: When both partners add entries around the same time, neither person's entry is silently discarded.
- **Offline / poor kitchen connectivity**: Attempting to record data with degraded connectivity gives clear feedback rather than silently losing an entry (graceful failure; full offline support is out of scope — see Assumptions).

## Requirements _(mandatory)_

### Functional Requirements

**Shared account & access**

- **FR-001**: The system MUST present a single shared household dataset that both partners can view and edit.
- **FR-002**: The system MUST make any entry created by one partner visible to the other partner.
- **FR-003**: The system MUST restrict access to the couple's data to the two intended users; the data MUST NOT be publicly accessible.
- **FR-004**: The system MUST NOT silently discard one partner's entry when both partners record data concurrently.

**Starter care tracking**

- **FR-005**: Users MUST be able to create one or more starters, each with a name, flour type, and creation date.
- **FR-006**: Users MUST be able to log a feeding for a starter with a timestamp, flour amount, water amount, and optional free-text notes/observations (e.g., rise level, smell, bubbles).
- **FR-007**: The system MUST display each starter's feeding history in chronological order.
- **FR-008**: The system MUST show, for each starter, when it was last fed and how long ago.
- **FR-009**: Users MUST be able to configure a feeding interval per starter.
- **FR-010**: The system MUST show an in-app "due to be fed" indicator when a starter's time since last feeding meets or exceeds its feeding interval, and indicate when it will next be due otherwise. (Push/email notifications are out of scope.)

**Feeding-to-bake timeline**

- **FR-011**: Users MUST be able to specify a target bake time and choose a baking process composed of ordered steps (feed → levain ready → mix → bulk → shape → proof → bake) with defined durations.
- **FR-012**: The system MUST generate a timeline that schedules each step so the bake completes at the target time, computing each step's time from the process step durations.
- **FR-013**: The system MUST present the upcoming step(s) and when each is due relative to the current time.
- **FR-014**: The system MUST clearly indicate when a requested target bake time is not achievable because a step would need to start in the past.
- **FR-015**: The scheduling calculation MUST be correct and deterministic for the same inputs (it is the correctness-critical logic of the feature).

**Recipe & hydration calculator**

- **FR-016**: Users MUST be able to store recipes expressed as baker's percentages (flour as 100%, plus water, salt, and starter/levain).
- **FR-017**: The system MUST calculate actual ingredient weights from either a chosen total dough weight or a chosen flour weight.
- **FR-018**: The system MUST compute the overall hydration percentage for a recipe from its water and flour contributions (including flour/water contributed by the starter/levain).
- **FR-019**: Users MUST be able to scale a recipe up or down, keeping ingredient proportions and hydration consistent.
- **FR-020**: The hydration and baker's percentage calculations MUST be correct for the same inputs (correctness-critical logic).

**Bake logbook**

- **FR-021**: Users MUST be able to record a bake with a date, the recipe and/or starter used, a simple rating, and free-text notes.
- **FR-022**: Users MUST be able to attach optional outcome details (crumb, crust, rise) as free text to a bake.
- **FR-023**: Users MUST be able to browse past bakes and review their outcomes.

**Data durability, export & privacy**

- **FR-024**: The system MUST persist all recorded data so that a browser refresh, crash, or redeploy does not lose any recorded starters, feedings, recipes, timelines, or bakes.
- **FR-025**: Users MUST be able to export all of their data in an open, human-readable format (JSON or CSV) for backup, without proprietary tooling.

**Experience & accessibility**

- **FR-026**: The system MUST be usable mobile-first and one-handed in a kitchen: primary actions (log a feeding, start/plan a bake, view the schedule) MUST be reachable and tappable on a phone without horizontal scrolling or zooming.
- **FR-027**: The system MUST meet WCAG AA contrast (at least 4.5:1 for body text) for readable use in a kitchen.

### Key Entities _(include if feature involves data)_

- **Household / Account**: The shared context owned by the two partners; scopes and secures all data to those two users.
- **Starter**: A living sourdough culture with a name, flour type, creation date, and configurable feeding interval; has many feedings.
- **Feeding**: A single feeding event for a starter, with a timestamp, flour amount, water amount, and optional notes/observations.
- **Recipe**: A formula expressed in baker's percentages (flour 100%, water, salt, starter/levain), from which weights and hydration are derived; may be scaled.
- **Process / Timeline**: A chosen sequence of ordered baking steps with durations, plus a target bake time, from which a schedule of step times is generated.
- **Bake**: A record of a baked loaf, with a date, references to the recipe/starter used, a rating, notes, and optional crumb/crust/rise outcome details.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Over one weekend, the couple can complete the full loop end-to-end — create a starter, log feedings, plan a bake timeline toward a target time, follow a recipe with correctly scaled weights and hydration, and record how the loaf turned out — entirely on their phones.
- **SC-002**: Both partners always see the same data: an entry made by one partner is visible to the other within moments of them opening or refreshing the app.
- **SC-003**: No recorded data is lost across refreshes or redeployments in normal use (zero data-loss incidents for recorded feedings and bakes).
- **SC-004**: A partner can log a starter feeding in under 30 seconds, one-handed on a phone.
- **SC-005**: For a given target bake time and chosen process, the generated timeline places every step at the correct time (verifiable against the process durations working back from the target), with 100% of steps correctly ordered.
- **SC-006**: For a recipe in baker's percentages, calculated ingredient weights and overall hydration match a manual calculation for the same inputs every time.
- **SC-007**: At any time the couple can export their complete dataset in an open format (JSON or CSV) and confirm it contains all their starters, feedings, recipes, timelines, and bakes.
- **SC-008**: Body text and primary controls meet WCAG AA contrast (≥ 4.5:1), and primary actions are reachable one-handed on a typical phone screen.
- **SC-009**: The couple's data is never accessible to anyone outside the two of them (no public access paths).

## Assumptions

- **Users**: Exactly two people share one household account; multi-user beyond the couple, multiple households, and multi-tenant support are out of scope.
- **Devices**: Primary use is modern mobile browsers, with occasional desktop browser use; native mobile apps are out of scope.
- **Notifications**: "Due to be fed" awareness is delivered as an in-app indicator only; push and email notifications are out of scope for the MVP.
- **Default feeding interval**: When a starter's feeding interval is not explicitly configured, the app applies a sensible default (e.g., 24 hours) so the due indicator still works; this default is adjustable per starter.
- **Timeline steps**: The process steps and their durations follow a standard sourdough flow (feed → levain ready → mix → bulk → shape → proof → bake); reasonable default durations may be provided and adjusted per bake.
- **Rating scale**: The bake rating is a simple scale (e.g., 1–5); the exact range is a small UI detail chosen during design.
- **Starter contribution in hydration**: Hydration is computed accounting for flour and water contributed by the starter/levain (commonly treated as ~100% hydration unless the recipe specifies otherwise).
- **Connectivity**: The app assumes generally available connectivity; full offline-first operation is out of scope, but the app should fail gracefully and avoid silently losing an entry when connectivity is poor.
- **Units**: Amounts and weights use a consistent weight unit (e.g., grams) suitable for baker's percentages.

## Out of Scope

- Native mobile apps (iOS/Android).
- Push notifications and email notifications.
- Social features or sharing with anyone beyond the two partners.
- Multi-household / multi-tenant support.
- AI-assisted features.
- Public recipe browsing or any public-facing content.
