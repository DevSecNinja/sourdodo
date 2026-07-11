# Contracts: Sourdodo MVP

This folder defines the interfaces the Sourdodo MVP exposes.

- [`openapi.yaml`](./openapi.yaml) — the HTTP API served by Cloudflare Pages Functions under `/api`. Covers starters, feedings, recipes, bakes, schedules, and export. There are no auth endpoints: authentication is handled at the edge by Cloudflare Access (see below).
- [`core-contracts.md`](./core-contracts.md) — the pure, framework-agnostic function contracts for the two correctness-critical domains (`src/core/hydration.ts` and `src/core/scheduling.ts`). These are what the Vitest unit tests target (FR-015, FR-020).

## Conventions

- All request/response bodies are JSON (`Content-Type: application/json`) unless noted (export CSV).
- Every route is protected at the edge by **Cloudflare Access** (Zero Trust), which authenticates the two partners before any request reaches the app. The API additionally verifies the Access JWT (`Cf-Access-Jwt-Assertion` header) in a Pages Functions `_middleware.ts`; a request that did not pass through Access gets `401 Unauthorized` (Principle VI). There are no login/session endpoints and no session cookie.
- IDs are UUID strings. Timestamps are ISO-8601 UTC strings. Weights are grams (number). Durations/intervals are minutes (integer).
- Errors use a consistent shape: `{ "error": { "code": string, "message": string } }` with an appropriate HTTP status (`400` validation, `401` auth, `404` not found).
