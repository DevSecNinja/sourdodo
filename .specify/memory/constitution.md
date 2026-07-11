<!--
Sync Impact Report
==================
Version change: 1.0.0 → 1.1.0
Rationale: Adopt a concrete serverless hosting/datastore stack (Cloudflare
Pages + Workers + D1) under Technical Constraints & Stack, so the couple never
has to host or operate a database. MINOR: materially expanded guidance, no
principle removed or redefined.

Modified principles: N/A
Added sections: N/A (expanded "Technical Constraints & Stack")
Removed sections: None

Templates requiring updates:
  - .specify/templates/plan-template.md ✅ compatible (uses generic constitution-driven gate)
  - .specify/templates/spec-template.md ✅ compatible (no principle-specific edits required)
  - .specify/templates/tasks-template.md ✅ compatible (no principle-specific edits required)
  - .specify/templates/checklist-template.md ✅ compatible

Follow-up TODOs: None
-->

# Sourdodo Constitution

Sourdodo is a small, shared web app that helps a couple track their sourdough
starter, log bakes, follow a feeding-to-bake schedule, and calculate hydration
and baker's percentages. This constitution encodes the non-negotiable rules
that keep the project simple, durable, and pleasant to use.

## Core Principles

### I. Simplicity & Ship Fast (NON-NEGOTIABLE)

Sourdodo is a hobby MVP for two people, not an enterprise product. Every
feature MUST take the simplest path that delivers real user value.

- The team MUST apply YAGNI: build only what the couple needs now, not what a
  larger product might need later.
- New abstractions, services, configuration options, or dependencies MUST be
  justified by a concrete, present need; otherwise they are rejected.
- If a feature cannot be shipped in a small, usable slice, it MUST be split
  until it can.

Rationale: Optimizing for shipping something usable quickly prevents the
project from stalling under complexity it will never need.

### II. Mobile-First & Accessible

The UI MUST be designed for phones first and enhanced for desktop, and MUST be
comfortable to use one-handed in a kitchen.

- Layouts MUST be responsive and functional on small screens without horizontal
  scrolling or zooming.
- Primary actions (log a feeding, start a bake, view the schedule) MUST be
  reachable with one hand and large enough to tap reliably.
- Typography MUST be readable and text/background contrast MUST meet WCAG AA
  (4.5:1 for body text).

Rationale: The app is used in a messy, hands-busy kitchen; clarity and reach
are functional requirements, not polish.

### III. Lean Modern Stack

Sourdodo MUST be a single, modern web application with the fewest moving parts
that satisfy its goals.

- The system MUST avoid unnecessary services, microservices, queues, or
  external platforms; prefer one deployable app with a single datastore.
- Adding a new runtime service or third-party dependency MUST be an explicit,
  documented decision weighed against the Simplicity principle.
- Chosen technologies MUST be mainstream and well-supported so a two-person team
  can maintain them without specialist knowledge.

Rationale: Minimal moving parts keep hosting, debugging, and maintenance within
reach of a two-person hobby project.

### IV. Data Ownership & Durability

User data — starter feedings, bakes, recipes, and schedules — belongs to the
couple and MUST be safe and portable.

- Data MUST persist reliably; a browser refresh, crash, or redeploy MUST NOT
  lose recorded feedings or bakes.
- The app MUST provide a straightforward export/backup of all user data in an
  open, human-readable format (e.g., JSON or CSV).
- The design MUST avoid lock-in: data MUST be recoverable without proprietary
  tooling or access to a specific vendor account.

Rationale: This is irreplaceable personal history (a living starter's log);
losing it or being unable to take it elsewhere is unacceptable.

### V. Shared & Collaborative by Design

Both partners MUST be able to use the app together as a shared source of truth.

- Both partners MUST be able to view and add data (feedings, bakes, recipes).
- Data added by one partner MUST become visible to the other; the app MUST NOT
  fragment into disconnected per-person silos.
- Concurrent use MUST NOT silently discard one partner's entries.

Rationale: The whole point is a shared record; if changes aren't visible to
both, the app fails its core purpose.

### VI. Privacy by Default

Sourdodo holds personal data for two named people and MUST treat it as private.

- User data MUST NOT be publicly accessible; access MUST be limited to the
  couple.
- User data MUST NOT be shared with third parties or third-party services
  unless strictly required to run the app, and any such use MUST be documented.
- Analytics or telemetry, if ever added, MUST be minimal, privacy-preserving,
  and opt-in.

Rationale: Personal data for two people carries no justification for public
exposure or third-party sharing.

### VII. Iterative & Testable Increments

Work MUST progress in small, independently shippable increments.

- Each increment MUST deliver a coherent, usable slice of functionality that can
  be released on its own.
- Logic that is easy to get wrong — especially hydration and baker's percentage
  calculations and feeding/bake schedule timing — MUST have automated tests.
- A change MUST NOT be considered done if it breaks an existing shippable
  feature.

Rationale: Small, tested increments keep the project releasable at all times and
protect the calculations users trust.

## Technical Constraints & Stack

- Platform: a single responsive web app targeting modern mobile and desktop
  browsers. Native apps are out of scope for the MVP.
- Hosting & datastore: the app MUST run on a fully managed, serverless
  platform so the couple never hosts or operates a database or server. The
  chosen platform is **Cloudflare**:
  - **Cloudflare Pages** hosts the web app and deploys on git push.
  - **Cloudflare Pages Functions / Workers** provide the minimal API layer.
  - **Cloudflare D1** (serverless SQLite) is the single persistent datastore.
  Introducing any additional runtime service or a self-hosted database is
  prohibited unless justified under Principle III and this constitution is
  amended.
- Architecture: one deployable application backed by a single persistent
  datastore (Cloudflare D1). Additional services require justification under
  Principle III.
- Correctness-critical domains — hydration/baker's percentage math and
  feeding-to-bake scheduling — MUST be implemented as isolated, unit-tested
  logic separate from UI and platform concerns so they remain testable without
  Cloudflare infrastructure.
- Data export MUST cover the full user dataset and use an open format; because
  the datastore is SQLite (D1), a full SQL/JSON export MUST remain possible to
  honor Principle IV (no lock-in).
- Access control MUST restrict data to the two intended users (Principle VI).

## Development Workflow & Quality Gates

- Every change MUST be reviewed against these principles before merge; the
  Simplicity principle (I) is the default tie-breaker for design disagreements.
- Automated tests for calculation and scheduling logic MUST pass before a change
  is merged.
- Each merged increment SHOULD leave the app in a releasable state (Principle
  VII).
- Any deviation from a principle MUST be recorded with its justification (see
  Governance) rather than made silently.

## Governance

- This constitution supersedes ad-hoc practice; where guidance conflicts, the
  constitution wins.
- Amendments MUST be proposed with a rationale, agreed by both partners, and
  recorded by updating this document and its version.
- Versioning follows semantic versioning:
  - MAJOR: backward-incompatible removal or redefinition of a principle or
    governance rule.
  - MINOR: a new principle or section, or materially expanded guidance.
  - PATCH: clarifications, wording, or non-semantic refinements.
- Every substantive change MUST update the **Last Amended** date and, when
  principles change, verify that dependent templates and docs remain consistent.
- Complexity that appears to violate a principle MUST be justified in the
  relevant plan or PR, or else removed.

**Version**: 1.1.0 | **Ratified**: 2026-07-11 | **Last Amended**: 2026-07-11
