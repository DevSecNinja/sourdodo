// Shared domain + API DTO types used by both the SPA (src/**) and the
// Cloudflare Pages Functions (functions/**). DTOs are camelCase; the D1 row
// shapes (snake_case) mirror migrations/0001_init.sql for mapping.

export type IngredientKind = 'flour' | 'water' | 'salt' | 'levain' | 'other';

// ---------------------------------------------------------------------------
// API DTOs (camelCase) — the JSON shapes exchanged with the SPA.
// ---------------------------------------------------------------------------

export interface StarterDTO {
  id: string;
  name: string;
  flourType: string;
  createdAt: string;
  feedingIntervalMinutes: number;
  notes: string | null;
  methodId: string | null;
  updatedAt: string;
}

export interface StarterWithStatusDTO extends StarterDTO {
  lastFedAt: string | null;
  minutesSinceLastFeeding: number | null;
  isDue: boolean;
  nextDueAt: string | null;
}

export interface FeedingDTO {
  id: string;
  starterId: string;
  fedAt: string;
  flourGrams: number;
  waterGrams: number;
  notes: string | null;
  fedBy: string | null;
  createdAt: string;
}

export interface RecipeIngredientDTO {
  id: string;
  name: string;
  kind: IngredientKind;
  bakerPercent: number;
  sortOrder: number;
}

export interface RecipeDTO {
  id: string;
  name: string;
  description: string | null;
  levainHydrationPercent: number;
  ingredients: RecipeIngredientDTO[];
  createdAt: string;
  updatedAt: string;
}

export interface BakeDTO {
  id: string;
  bakeDate: string;
  recipeId: string | null;
  starterId: string | null;
  rating: number | null;
  notes: string | null;
  crumb: string | null;
  crust: string | null;
  rise: string | null;
  bakedBy: string | null;
  createdAt: string;
}

export interface ScheduleStepDTO {
  id: string;
  name: string;
  durationMinutes: number;
  sortOrder: number;
}

export interface ScheduleDTO {
  id: string;
  name: string | null;
  targetBakeAt: string;
  recipeId: string | null;
  steps: ScheduleStepDTO[];
  createdAt: string;
}

export interface ExportBundle {
  exportedAt: string;
  starters: StarterDTO[];
  feedings: FeedingDTO[];
  recipes: RecipeDTO[];
  recipeIngredients: (RecipeIngredientDTO & { recipeId: string })[];
  bakes: BakeDTO[];
  schedules: Omit<ScheduleDTO, 'steps'>[];
  scheduleSteps: (ScheduleStepDTO & { scheduleId: string })[];
}

// ---------------------------------------------------------------------------
// Request payloads (input DTOs).
// ---------------------------------------------------------------------------

export interface StarterCreate {
  name: string;
  flourType: string;
  createdAt?: string;
  feedingIntervalMinutes?: number;
  notes?: string | null;
  methodId?: string | null;
}

export interface StarterUpdate {
  name?: string;
  flourType?: string;
  feedingIntervalMinutes?: number;
  notes?: string | null;
  methodId?: string | null;
}

export interface FeedingCreate {
  fedAt: string;
  flourGrams: number;
  waterGrams: number;
  notes?: string | null;
}

export interface RecipeIngredientInputDTO {
  name: string;
  kind: IngredientKind;
  bakerPercent: number;
  sortOrder?: number;
}

export interface RecipeCreate {
  name: string;
  description?: string | null;
  levainHydrationPercent?: number;
  ingredients: RecipeIngredientInputDTO[];
}

export interface BakeCreate {
  bakeDate: string;
  recipeId?: string | null;
  starterId?: string | null;
  rating?: number | null;
  notes?: string | null;
  crumb?: string | null;
  crust?: string | null;
  rise?: string | null;
}

export interface ScheduleStepInputDTO {
  name: string;
  durationMinutes: number;
  sortOrder: number;
}

export interface ScheduleCreate {
  name?: string | null;
  targetBakeAt: string;
  recipeId?: string | null;
  steps: ScheduleStepInputDTO[];
}

// ---------------------------------------------------------------------------
// D1 row shapes (snake_case) — mirror the SQL schema for mapping in functions.
// ---------------------------------------------------------------------------

export interface StarterRow {
  id: string;
  name: string;
  flour_type: string;
  created_at: string;
  feeding_interval_minutes: number;
  notes: string | null;
  method_id: string | null;
  updated_at: string;
}

export interface FeedingRow {
  id: string;
  starter_id: string;
  fed_at: string;
  flour_grams: number;
  water_grams: number;
  notes: string | null;
  fed_by: string | null;
  created_at: string;
}

export interface RecipeRow {
  id: string;
  name: string;
  description: string | null;
  levain_hydration_percent: number;
  created_at: string;
  updated_at: string;
}

export interface RecipeIngredientRow {
  id: string;
  recipe_id: string;
  name: string;
  kind: IngredientKind;
  baker_percent: number;
  sort_order: number;
}

export interface BakeRow {
  id: string;
  bake_date: string;
  recipe_id: string | null;
  starter_id: string | null;
  rating: number | null;
  notes: string | null;
  crumb: string | null;
  crust: string | null;
  rise: string | null;
  baked_by: string | null;
  created_at: string;
}

export interface ScheduleRow {
  id: string;
  name: string | null;
  target_bake_at: string;
  recipe_id: string | null;
  created_at: string;
}

export interface ScheduleStepRow {
  id: string;
  schedule_id: string;
  name: string;
  duration_minutes: number;
  sort_order: number;
}
