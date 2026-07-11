# Core Logic Contracts (pure, testable)

These are the two correctness-critical domains. They live in `src/core/`, import
**nothing** from React or the Cloudflare runtime, and are the primary Vitest
targets (FR-015, FR-020; SC-005, SC-006). Signatures below are the contract; the
implementation lives in `src/core/hydration.ts` and `src/core/scheduling.ts`.

---

## `src/core/hydration.ts` — baker's percentages, weights & hydration

```ts
export type IngredientKind = 'flour' | 'water' | 'salt' | 'levain' | 'other';

export interface RecipeIngredientInput {
  name: string;
  kind: IngredientKind;
  bakerPercent: number; // relative to total flour = 100%
}

export interface RecipeFormula {
  ingredients: RecipeIngredientInput[];
  levainHydrationPercent?: number; // default 100 (half flour / half water)
}

export type CalcBasis =
  | { kind: 'flourWeight'; grams: number }   // total flour weight target
  | { kind: 'doughWeight'; grams: number };  // total dough weight target

export interface IngredientWeight {
  name: string;
  kind: IngredientKind;
  bakerPercent: number;
  grams: number;
}

export interface RecipeCalculation {
  ingredients: IngredientWeight[];
  totalFlourGrams: number;  // includes flour contributed by levain
  totalWaterGrams: number;  // includes water contributed by levain
  totalDoughGrams: number;
  hydrationPercent: number; // totalWater / totalFlour * 100
}

/**
 * Validate that a formula has a usable flour base.
 * Throws / returns error when there is no flour or flour percentages do not
 * sum to 100 (guards the "zero or missing flour" edge case, FR-017).
 */
export function validateFormula(formula: RecipeFormula): void;

/**
 * Compute per-ingredient weights, totals and overall hydration from a formula
 * and a chosen basis (flour weight OR dough weight). Deterministic and pure.
 * (FR-017, FR-018)
 */
export function calculateRecipe(
  formula: RecipeFormula,
  basis: CalcBasis,
): RecipeCalculation;

/**
 * Scale an existing calculation by a factor (>0). All weights change
 * proportionally; percentages and hydration are unchanged. (FR-019)
 */
export function scaleCalculation(
  calc: RecipeCalculation,
  factor: number,
): RecipeCalculation;
```

### Behavioral rules (unit-tested)

- **Flour base**: the sum of `bakerPercent` for `kind === 'flour'` must equal 100 (within a small epsilon). `validateFormula` rejects otherwise. `calculateRecipe` on an invalid formula throws.
- **`flourWeight` basis**: `grams` is the total flour weight; every ingredient weight = `flourGrams * bakerPercent / 100`.
- **`doughWeight` basis**: solve `flourGrams` such that the sum of all ingredient weights equals the target dough weight, then compute as above. (Sum of all percentages ÷ 100 gives the dough-to-flour ratio.)
- **Levain split**: a `levain` ingredient of weight *L* at hydration *h*% contributes `L * 100/(100+h)` flour and `L * h/(100+h)` water to the hydration totals. With the default `h = 100`, that is half and half.
- **Hydration**: `totalWaterGrams / totalFlourGrams * 100`, counting levain-contributed flour/water. Salt/other do not affect hydration.
- **Weights are non-negative**; extreme small/large scale factors stay proportional (edge case: extreme scaling).
- **Determinism**: identical inputs always yield identical outputs (FR-020, SC-006).

### Example (unit-test anchor)

Formula: Flour 100%, Water 70%, Salt 2%, Levain 20% (levain hydration 100%).
Basis: `flourWeight = 500 g` (flour ingredient only).

- Water = 350 g, Salt = 10 g, Levain = 100 g → dough = 960 g.
- Levain contributes 50 g flour + 50 g water.
- Total flour = 550 g, total water = 400 g → hydration = 400/550 ≈ **72.7%**.

---

## `src/core/scheduling.ts` — feeding-to-bake timeline

```ts
export interface ProcessStepInput {
  name: string;            // e.g. "Feed", "Levain ready", "Mix", "Bulk", ...
  durationMinutes: number; // length of the step
  sortOrder: number;       // 0 = first (Feed) ... n = last (Bake)
}

export interface ScheduledStep {
  name: string;
  durationMinutes: number;
  sortOrder: number;
  startAt: Date; // computed backward from the target
  endAt: Date;   // startAt + durationMinutes
  status: 'past' | 'current' | 'upcoming';
}

export interface ScheduleResult {
  targetBakeAt: Date;
  steps: ScheduledStep[];  // ordered by sortOrder
  earliestStartAt: Date;   // startAt of the first step
  achievable: boolean;     // false if earliestStartAt < now (FR-014)
  currentStepIndex: number | null; // step in progress, or null
  nextStep: ScheduledStep | null;  // next step to perform (FR-013)
}

/**
 * Build a schedule by placing each step so the last step ends exactly at
 * targetBakeAt, computing times backward from the target. Pure & deterministic.
 * `now` is injected so tests are hermetic (no reliance on the real clock).
 * (FR-011, FR-012, FR-013, FR-014, FR-015)
 */
export function buildSchedule(
  steps: ProcessStepInput[],
  targetBakeAt: Date,
  now: Date,
): ScheduleResult;

/** Sensible standard sourdough default process (spec Assumptions). */
export function defaultProcess(): ProcessStepInput[];
```

### Behavioral rules (unit-tested)

- **Backward layout**: steps are ordered by `sortOrder`; the last step's `endAt === targetBakeAt`. Each step's `startAt = endAt − durationMinutes`, and the previous step's `endAt = this step's startAt` (contiguous). So `startAt(step) = targetBakeAt − sum(durations of this step and all later steps)`.
- **Ordering**: output steps are strictly ordered by `sortOrder` (SC-005: 100% correctly ordered).
- **Achievability**: `achievable = earliestStartAt >= now`. When false, the result still returns computed (past) times but is flagged unachievable so the UI can say "start time has already passed" rather than showing bogus values (FR-014, edge case "timeline target too soon").
- **Status & next step**: a step whose `[startAt, endAt)` contains `now` is `current`; steps fully before `now` are `past`; the rest are `upcoming`. `nextStep` is the current step if one is in progress, else the earliest `upcoming` step; `null` if all steps are past (FR-013).
- **Determinism**: same `(steps, targetBakeAt, now)` → same result every time (FR-015, SC-005).

### Example (unit-test anchor)

Process: Feed 0m, Levain ready 300m, Mix 15m, Bulk 240m, Shape 15m, Proof 120m,
Bake 45m (total 735 m = 12h15m). Target bake ready at `2026-07-12T09:00Z`.

- Bake ends 09:00, starts 08:15; Proof 06:15–08:15; Shape 06:00–06:15; Bulk 02:00–06:00; Mix 01:45–02:00; Levain ready ends 01:45 starting the prior evening 20:45; Feed at 20:45 (0-length marker).
- Earliest start = **2026-07-11T20:45Z**. If `now` is before that → `achievable = true`; if after → `achievable = false`.
