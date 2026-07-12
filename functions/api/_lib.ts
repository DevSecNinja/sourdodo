// Shared helpers for the Cloudflare Pages Functions API. Small, dependency-free
// utilities: JSON/error responses, UUID + timestamp generation, request-body
// parsing, and row → DTO mappers. No ORM — endpoints use parameterized D1
// queries directly.

import type {
  StarterRow,
  StarterDTO,
  FeedingRow,
  FeedingDTO,
  RecipeRow,
  RecipeDTO,
  RecipeIngredientRow,
  RecipeIngredientDTO,
  BakeRow,
  BakeDTO,
  ScheduleRow,
  ScheduleDTO,
  ScheduleStepRow,
  ScheduleStepDTO,
} from '../../src/core/types';

export interface Env {
  DB: D1Database;
  ACCESS_TEAM_DOMAIN: string;
  ACCESS_AUD: string;
  ACCESS_DEV_BYPASS?: string;
  // Household member names + their Access emails (comma-separated).
  PERSON_A?: string;
  PERSON_B?: string;
  PERSON_A_EMAILS?: string;
  PERSON_B_EMAILS?: string;
}

/** The two household member names (defaults: JP and Ly). */
export function getPeople(env: Env): [string, string] {
  return [env.PERSON_A?.trim() || 'JP', env.PERSON_B?.trim() || 'Ly'];
}

/**
 * Who is acting on this request. In the local demo (ACCESS_DEV_BYPASS) this
 * comes from the X-Sourdodo-User hint header; in production it is derived from
 * the Cloudflare Access email (the client hint is ignored for security).
 */
export function getCurrentPerson(request: Request, env: Env): string {
  const [a, b] = getPeople(env);

  if (env.ACCESS_DEV_BYPASS === '1') {
    const hinted = request.headers.get('X-Sourdodo-User')?.trim();
    if (hinted === a || hinted === b) return hinted;
    return a;
  }

  const email = (request.headers.get('Cf-Access-Authenticated-User-Email') || '')
    .trim()
    .toLowerCase();
  if (!email) return 'Someone';
  const emailsA = splitEmails(env.PERSON_A_EMAILS);
  const emailsB = splitEmails(env.PERSON_B_EMAILS);
  if (emailsA.includes(email)) return a;
  if (emailsB.includes(email)) return b;
  return email.split('@')[0] || 'Someone';
}

function splitEmails(value: string | undefined): string[] {
  return (value || '')
    .toLowerCase()
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

const JSON_HEADERS = { 'content-type': 'application/json; charset=utf-8' };

export function json(data: unknown, status = 200, extraHeaders?: HeadersInit): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...JSON_HEADERS, ...(extraHeaders ?? {}) },
  });
}

export function error(code: string, message: string, status: number): Response {
  return json({ error: { code, message } }, status);
}

export const badRequest = (message: string): Response => error('validation_error', message, 400);
export const notFound = (message = 'Not found'): Response => error('not_found', message, 404);

export function uuid(): string {
  return crypto.randomUUID();
}

export function nowIso(): string {
  return new Date().toISOString();
}

/** Parse a JSON request body, returning null on empty/invalid JSON. */
export async function readJson<T>(request: Request): Promise<T | null> {
  try {
    const text = await request.text();
    if (!text) return null;
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

/** True for a non-empty trimmed string. */
export function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

/** True for a finite number ≥ 0. */
export function isNonNegativeNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

// ---------------------------------------------------------------------------
// Row → DTO mappers.
// ---------------------------------------------------------------------------

export function mapStarter(row: StarterRow): StarterDTO {
  return {
    id: row.id,
    name: row.name,
    flourType: row.flour_type,
    createdAt: row.created_at,
    feedingIntervalMinutes: row.feeding_interval_minutes,
    notes: row.notes,
    methodId: row.method_id ?? null,
    updatedAt: row.updated_at,
  };
}

export function mapFeeding(row: FeedingRow): FeedingDTO {
  return {
    id: row.id,
    starterId: row.starter_id,
    fedAt: row.fed_at,
    flourGrams: row.flour_grams,
    waterGrams: row.water_grams,
    notes: row.notes,
    fedBy: row.fed_by ?? null,
    createdAt: row.created_at,
  };
}

export function mapRecipeIngredient(row: RecipeIngredientRow): RecipeIngredientDTO {
  return {
    id: row.id,
    name: row.name,
    kind: row.kind,
    bakerPercent: row.baker_percent,
    sortOrder: row.sort_order,
  };
}

export function mapRecipe(row: RecipeRow, ingredients: RecipeIngredientDTO[]): RecipeDTO {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    levainHydrationPercent: row.levain_hydration_percent,
    ingredients,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapBake(row: BakeRow): BakeDTO {
  return {
    id: row.id,
    bakeDate: row.bake_date,
    recipeId: row.recipe_id,
    starterId: row.starter_id,
    rating: row.rating,
    notes: row.notes,
    crumb: row.crumb,
    crust: row.crust,
    rise: row.rise,
    bakedBy: row.baked_by ?? null,
    createdAt: row.created_at,
  };
}

export function mapScheduleStep(row: ScheduleStepRow): ScheduleStepDTO {
  return {
    id: row.id,
    name: row.name,
    durationMinutes: row.duration_minutes,
    sortOrder: row.sort_order,
  };
}

export function mapSchedule(row: ScheduleRow, steps: ScheduleStepDTO[]): ScheduleDTO {
  return {
    id: row.id,
    name: row.name,
    targetBakeAt: row.target_bake_at,
    recipeId: row.recipe_id,
    steps,
    createdAt: row.created_at,
  };
}
