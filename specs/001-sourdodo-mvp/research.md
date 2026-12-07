# Phase 0 Research: Sourdodo MVP

All Technical Context items were resolvable from the constitution (which locks
the Cloudflare stack) and the feature spec. The one item the couple explicitly
left open — the authentication approach — is decided below. No open
NEEDS CLARIFICATION items remain.

---

## Decision 1 — Hosting & deploy: Cloudflare Pages + Pages Functions

- **Decision**: Host the SPA on Cloudflare Pages with git-push deploys; implement the API as Cloudflare Pages Functions (file-based routing under `/functions/api`).
- **Rationale**: Mandated by Constitution v1.1.0 (Technical Constraints & Stack). Pages Functions run in the same project/deploy as the static site, so there is one repo, one deploy, one platform — satisfying Principle III (fewest moving parts) and Principle I (simplicity). Git-push deploys mean the couple never operates a server.
- **Alternatives considered**: A standalone Cloudflare Worker + separate static host (rejected: two deploy targets, more config); self-hosted Node server (rejected: violates the constitution's "never host or operate a server" constraint).

## Decision 2 — Datastore: Cloudflare D1 (serverless SQLite)

- **Decision**: Use a single D1 database bound as `DB` for all entities. Schema managed with plain SQL migration files in `/migrations`; access with parameterized `env.DB.prepare(...).bind(...)` queries — no ORM.
- **Rationale**: Mandated by the constitution. SQLite semantics are familiar and portable; being SQLite is the anti-lock-in backstop for Principle IV (a `.sql`/`.sqlite` dump can be taken elsewhere). Avoiding an ORM keeps dependencies minimal (Principle I) for a schema this small.
- **Alternatives considered**: Drizzle/Prisma ORM (rejected for MVP: extra dependency, build complexity, and codegen a two-person team does not need for ~7 tables); Cloudflare KV (rejected: no relational queries for feeding history / recipe ingredients); Durable Objects (rejected: overkill for two users).
- **Export/no-lock-in note**: `GET /api/export` returns the full dataset as JSON (default) and CSV (per table, zipped or concatenated) — both open, human-readable formats (FR-025, Principle IV). Additionally, D1 supports a native SQL export (`wrangler d1 export`) that produces a portable SQLite dump; this is documented in quickstart as the ultimate backup path so the data is recoverable without proprietary tooling.

## Decision 3 — Frontend stack: React + TypeScript + Vite

- **Decision**: A single-page app built with React 18 + TypeScript, bundled by Vite. Routing via React Router 6; server state via TanStack Query. Styling via a small hand-written CSS file with design tokens (no CSS framework, no component library).
- **Rationale**: Mainstream and well-supported so a two-person hobby team can maintain it without specialist knowledge (Principle III). Vite yields a small, fast bundle; TypeScript lets the pure `src/core` modules share types with both the UI and the API. TanStack Query gives cache/refetch/loading/error handling for the shared-data experience (Principle V, graceful failure on poor connectivity) with little code. Skipping a UI kit keeps the bundle small and the one-handed mobile layout fully under our control (Principle II).
- **Alternatives considered**: Next.js (rejected: SSR/routing machinery unneeeded; Pages Functions already cover the API — extra complexity vs. Principle I); SvelteKit/Solid (viable and lean but less mainstream for a two-person team than React); Preact (smaller, but React ecosystem familiarity wins for maintainability); a UI component library like MUI (rejected: bundle bloat, fights custom mobile layout). Plain vanilla JS (rejected: loses shared TS types and testable structure).
- **Bundle discipline**: Prefer native platform features (Intl for dates, CSS grid/flex) over libraries. Target initial JS < ~150 KB gzipped.

## Decision 4 — Correctness-critical logic as pure modules

- **Decision**: Implement hydration/baker's-percentage math (`src/core/hydration.ts`) and feeding-to-bake scheduling (`src/core/scheduling.ts`) as pure, dependency-free TypeScript functions with no imports from React or the Cloudflare runtime. Unit-test both with Vitest in `src/core/__tests__`.
- **Rationale**: Required by the constitution (Technical Constraints) and FR-015 / FR-020. Pure functions are deterministic and testable in isolation without spinning up Cloudflare, directly supporting SC-005 (timeline correctness) and SC-006 (weights/hydration correctness). The UI and (if ever needed) the API can both import them.
- **Alternatives considered**: Computing weights/timelines server-side in a Pages Function (rejected: adds a network round-trip and server code for math that is trivially client-side, and is harder to unit test than a pure module); embedding the math inside React components (rejected: not isolatable, violates the constitution's separation requirement).
- **Scheduling model**: A _process_ is an ordered list of steps, each with a duration; a _schedule_ pins a process to a target bake time. The pure scheduler computes each step's start time by summing durations backward from the target (`scheduledAt = target − sum(durations of this and later steps)`), flags the plan as _not achievable_ when the earliest start is before "now", and identifies the current/next step. Times are computed from stored durations, so persisted schedules stay reproducible (FR-012, FR-014).
- **Hydration model**: Ingredients are baker's percentages with flour as the 100% base. Given a target flour weight _or_ target total dough weight, per-ingredient weights are derived. Hydration = total water ÷ total flour × 100, **including** the flour and water contributed by the starter/levain (levain hydration defaults to 100%, i.e. half flour / half water, adjustable). Guards prevent zero/missing flour and negative weights (edge cases in spec).

## Decision 5 — Testing approach

- **Decision**: Vitest for unit tests, focused on `src/core` (hydration + scheduling) as the required, prioritized coverage. Keep everything else pragmatic: optional light component/render smoke tests; no e2e/browser automation for the MVP.
- **Rationale**: The constitution mandates automated tests specifically for the calculation and scheduling logic (Principle VII, Quality Gates) and is otherwise MVP-pragmatic (Principle I). Vitest shares Vite config, so there is no extra toolchain.
- **Alternatives considered**: Jest (rejected: separate config/transform vs. Vite reuse); Playwright e2e (rejected for MVP: heavy for two users; can be added later without rework).

## Decision 6 — Authentication: Cloudflare Access (Zero Trust)

- **Decision**: Authenticate at the edge with **Cloudflare Access (Zero Trust)** rather than any app-level login. Configure a self-hosted **Access application** covering the Pages domain, with an **Access policy** that allows **only the two partners** (by their identities/emails). Because Access sits in front of the Pages app, every request is authenticated _before_ it reaches the application: there is **no** login/registration UI, **no** passphrase secret, and **no** session-cookie logic in the app. As **defense-in-depth**, a Pages Functions `_middleware.ts` verifies the `Cf-Access-Jwt-Assertion` header on every `/api/*` request — validating the JWT signature against the team's public keys at `https://<team>.cloudflareaccess.com/cdn-cgi/access/certs` and checking the `aud` claim matches the Access application — so the API rejects anything that did not pass through Access. If the certs are unreachable in local dev, a documented env flag (e.g. `ACCESS_DEV_BYPASS=1`) skips verification for local development only. This middleware is the **only** auth-related code in the app.
- **Cost / free tier**: Cloudflare Zero Trust's free tier covers up to 50 users — far more than the two partners — so Access itself is **$0**.
- **Identity provider**: Access abstracts the IdP, so the design works with any of the options below; the recommended primary is **Email One-Time PIN**.
  - **Email One-Time PIN (primary, recommended)**: Access emails a one-time code to allow-listed addresses. It works directly with the partners' **iCloud/Apple email** addresses at **zero cost and zero setup** — no IdP registration, no paid developer account. This is the chosen default for a two-person household.
  - **Google (alternative)**: Google can be configured as an OIDC IdP at no cost if the partners prefer a one-tap Google identity.
  - **Sign in with Apple (optional)**: Cloudflare Access integrates Apple as an **OIDC identity provider**. Honest note: configuring it requires an **Apple Developer Program account ($99/year)** to create a **Services ID + key**. This is the one paid dependency and is **not** recommended just for two people — Email OTP to an iCloud address achieves the same practical result for free.
- **Identity bonus (out of scope for MVP)**: Access forwards the authenticated user's email (via the JWT and the `Cf-Access-Authenticated-User-Email` header). This _optionally_ enables per-partner attribution of entries later, but attribution is deliberately **out of scope** for the MVP (still a single shared dataset) — no schema complexity is added for it now, since it is not free to include (it would require an `author` column and write-path changes).
- **Rationale**: The spec's model is _one shared household for exactly two trusted people_ (Assumptions; FR-001), and multi-user auth/registration is explicitly out of scope. Delegating auth to Access removes **all** app auth code (least code — Principle I) while making the data private by construction: nothing reaches the app un-authenticated (Principle VI). It works identically on phone and desktop, needs no password management, and the edge-JWT check adds strong defense-in-depth for a few lines of middleware.
- **Trade-off**: Access introduces a Cloudflare Zero-Trust configuration step and ties access to the partners' email identities via an external IdP (documented third party per Principle VI). This is acceptable and, unlike a shared secret, gives per-identity access that can be revoked individually. Per-partner attribution remains available for free later via the forwarded email if ever wanted.
- **Alternative considered — shared household passphrase + signed cookie**: A single shared passphrase compared server-side, exchanged for an HMAC-signed session cookie verified by middleware. Rejected: it requires app-level login/session code and two secrets (`HOUSEHOLD_PASSPHRASE`, `SESSION_SECRET`), offers no per-identity access or revocation, and still leaves the app reachable (returning 401) rather than blocking unauthenticated traffic at the edge. Access is both simpler (no app auth code) and stronger (edge termination) for two people.
- **Security notes**: authentication is terminated at the edge by Access; the app trusts a request only after verifying the `Cf-Access-Jwt-Assertion` JWT signature (against the team certs) and `aud`. No secrets for auth live in the app (Access holds the IdP config); the only auth-related config are the team domain and application `aud` (non-secret) plus the documented local-dev bypass flag. All API routes are same-origin behind Access.

---

## Resolved unknowns summary

| Technical Context item | Resolution                                                                    |
| ---------------------- | ----------------------------------------------------------------------------- |
| Language/Version       | TypeScript 5.x strict, ES2022, Node 20 tooling                                |
| Primary Dependencies   | React 18, Vite 5, React Router 6, TanStack Query; no ORM                      |
| Storage                | Cloudflare D1 (SQLite), single `DB` binding, SQL migrations                   |
| Testing                | Vitest, focused on `src/core` calc + scheduling                               |
| Target Platform        | Evergreen mobile/desktop browsers via Cloudflare Pages                        |
| Project Type           | Single-repo web app: SPA + Pages Functions + D1                               |
| Auth (spec-open item)  | Cloudflare Access (Zero Trust) at the edge + edge JWT verification middleware |
