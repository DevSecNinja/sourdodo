// GET    /api/recipes/:id — one recipe with ingredients.
// PATCH  /api/recipes/:id — replace recipe fields + ingredients.
// DELETE /api/recipes/:id — delete (bakes keep history via SET NULL).

import type { Env } from '../_lib';
import { json, badRequest, notFound, uuid, nowIso, isNonEmptyString, readJson } from '../_lib';
import type { RecipeCreate } from '../../../src/core/types';
import { validateFormula } from '../../../src/core/hydration';
import { loadRecipesWithIngredients } from './index';

const KINDS = ['flour', 'water', 'salt', 'levain', 'other'] as const;

async function recipeExists(env: Env, id: string): Promise<boolean> {
  const row = await env.DB.prepare('SELECT id FROM recipes WHERE id = ?').bind(id).first<{ id: string }>();
  return row !== null;
}

export const onRequestGet: PagesFunction<Env> = async ({ env, params }) => {
  const id = String(params.id);
  const [recipe] = await loadRecipesWithIngredients(env, id);
  if (!recipe) return notFound('Recipe not found');
  return json(recipe);
};

export const onRequestPatch: PagesFunction<Env> = async ({ request, env, params }) => {
  const id = String(params.id);
  if (!(await recipeExists(env, id))) return notFound('Recipe not found');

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

  const statements: D1PreparedStatement[] = [
    env.DB.prepare(
      `UPDATE recipes SET name = ?, description = ?, levain_hydration_percent = ?, updated_at = ?
       WHERE id = ?`,
    ).bind(body.name.trim(), body.description ?? null, levainHydrationPercent, nowIso(), id),
    env.DB.prepare('DELETE FROM recipe_ingredients WHERE recipe_id = ?').bind(id),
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
  return json(recipe);
};

export const onRequestDelete: PagesFunction<Env> = async ({ env, params }) => {
  const id = String(params.id);
  if (!(await recipeExists(env, id))) return notFound('Recipe not found');
  await env.DB.prepare('DELETE FROM recipes WHERE id = ?').bind(id).run();
  return new Response(null, { status: 204 });
};
