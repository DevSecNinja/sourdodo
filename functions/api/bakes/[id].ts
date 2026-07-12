// GET    /api/bakes/:id — one bake.
// PATCH  /api/bakes/:id — update a bake.
// DELETE /api/bakes/:id — delete a bake.

import type { Env } from '../_lib';
import { json, badRequest, notFound, isNonEmptyString, mapBake, readJson } from '../_lib';
import type { BakeRow, BakeCreate } from '../../../src/core/types';

async function loadBake(env: Env, id: string): Promise<BakeRow | null> {
  return env.DB.prepare('SELECT * FROM bakes WHERE id = ?').bind(id).first<BakeRow>();
}

function validateRating(rating: unknown): boolean {
  return (
    rating === undefined ||
    rating === null ||
    (Number.isInteger(rating) && (rating as number) >= 1 && (rating as number) <= 5)
  );
}

export const onRequestGet: PagesFunction<Env> = async ({ env, params }) => {
  const row = await loadBake(env, String(params.id));
  if (!row) return notFound('Bake not found');
  return json(mapBake(row));
};

export const onRequestPatch: PagesFunction<Env> = async ({ request, env, params }) => {
  const id = String(params.id);
  const existing = await loadBake(env, id);
  if (!existing) return notFound('Bake not found');

  const body = await readJson<BakeCreate>(request);
  if (!body) return badRequest('Request body must be valid JSON');

  const bakeDate = body.bakeDate !== undefined ? body.bakeDate : existing.bake_date;
  if (!isNonEmptyString(bakeDate)) return badRequest('bakeDate cannot be empty');

  const rating = body.rating !== undefined ? body.rating : existing.rating;
  if (!validateRating(rating)) return badRequest('rating must be an integer between 1 and 5');

  await env.DB.prepare(
    `UPDATE bakes
       SET bake_date = ?, recipe_id = ?, starter_id = ?, rating = ?, notes = ?, crumb = ?, crust = ?, rise = ?
     WHERE id = ?`,
  )
    .bind(
      bakeDate,
      body.recipeId !== undefined ? body.recipeId : existing.recipe_id,
      body.starterId !== undefined ? body.starterId : existing.starter_id,
      rating ?? null,
      body.notes !== undefined ? body.notes : existing.notes,
      body.crumb !== undefined ? body.crumb : existing.crumb,
      body.crust !== undefined ? body.crust : existing.crust,
      body.rise !== undefined ? body.rise : existing.rise,
      id,
    )
    .run();

  const row = await loadBake(env, id);
  return json(mapBake(row!));
};

export const onRequestDelete: PagesFunction<Env> = async ({ env, params }) => {
  const id = String(params.id);
  const existing = await loadBake(env, id);
  if (!existing) return notFound('Bake not found');
  await env.DB.prepare('DELETE FROM bakes WHERE id = ?').bind(id).run();
  return new Response(null, { status: 204 });
};
