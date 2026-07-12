// GET  /api/recipes — list recipes with their ingredients.
// POST /api/recipes — create a recipe with baker's-percentage ingredients.

import type { Env } from '../_lib';
import { json, badRequest, uuid, nowIso, isNonEmptyString, mapRecipe, mapRecipeIngredient, readJson } from '../_lib';
import type {
  RecipeRow,
  RecipeIngredientRow,
  RecipeCreate,
  RecipeDTO,
} from '../../../src/core/types';
import { validateFormula } from '../../../src/core/hydration';

const KINDS = ['flour', 'water', 'salt', 'levain', 'other'] as const;

export async function loadRecipesWithIngredients(
  env: Env,
  recipeId?: string,
): Promise<RecipeDTO[]> {
  const recipeRows = recipeId
    ? await env.DB.prepare('SELECT * FROM recipes WHERE id = ?').bind(recipeId).all<RecipeRow>()
    : await env.DB.prepare('SELECT * FROM recipes ORDER BY created_at DESC').all<RecipeRow>();

  const recipes = recipeRows.results ?? [];
  if (recipes.length === 0) return [];

  const ingredientRows = await env.DB.prepare(
    'SELECT * FROM recipe_ingredients ORDER BY sort_order ASC',
  ).all<RecipeIngredientRow>();

  const byRecipe = new Map<string, RecipeIngredientRow[]>();
  for (const row of ingredientRows.results ?? []) {
    const list = byRecipe.get(row.recipe_id) ?? [];
    list.push(row);
    byRecipe.set(row.recipe_id, list);
  }

  return recipes.map((row) =>
    mapRecipe(row, (byRecipe.get(row.id) ?? []).map(mapRecipeIngredient)),
  );
}

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  return json(await loadRecipesWithIngredients(env));
};

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const body = await readJson<RecipeCreate>(request);
  if (!body) return badRequest('Request body must be valid JSON');
  if (!isNonEmptyString(body.name)) return badRequest('name is required');
  if (!Array.isArray(body.ingredients) || body.ingredients.length === 0) {
    return badRequest('At least one ingredient is required');
  }

  for (const ing of body.ingredients) {
    if (!isNonEmptyString(ing.name)) return badRequest('Each ingredient needs a name');
    if (!KINDS.includes(ing.kind)) return badRequest(`Invalid ingredient kind: ${ing.kind}`);
    if (typeof ing.bakerPercent !== 'number' || !Number.isFinite(ing.bakerPercent) || ing.bakerPercent < 0) {
      return badRequest('bakerPercent must be a number ≥ 0');
    }
  }

  const levainHydrationPercent = body.levainHydrationPercent ?? 100;

  // Reuse the pure core validator (flour base must sum to 100, etc.).
  try {
    validateFormula({
      ingredients: body.ingredients.map((i) => ({
        name: i.name,
        kind: i.kind,
        bakerPercent: i.bakerPercent,
      })),
      levainHydrationPercent,
    });
  } catch (err) {
    return badRequest(err instanceof Error ? err.message : 'Invalid recipe formula');
  }

  const id = uuid();
  const now = nowIso();

  const statements: D1PreparedStatement[] = [
    env.DB.prepare(
      `INSERT INTO recipes (id, name, description, levain_hydration_percent, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    ).bind(id, body.name.trim(), body.description ?? null, levainHydrationPercent, now, now),
  ];

  body.ingredients.forEach((ing, index) => {
    statements.push(
      env.DB.prepare(
        `INSERT INTO recipe_ingredients (id, recipe_id, name, kind, baker_percent, sort_order)
         VALUES (?, ?, ?, ?, ?, ?)`,
      ).bind(uuid(), id, ing.name.trim(), ing.kind, ing.bakerPercent, ing.sortOrder ?? index),
    );
  });

  await env.DB.batch(statements);

  const [recipe] = await loadRecipesWithIngredients(env, id);
  return json(recipe, 201);
};
