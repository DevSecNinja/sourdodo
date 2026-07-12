// GET  /api/bakes — list bakes, newest first.
// POST /api/bakes — record a bake.

import type { Env } from '../_lib';
import {
  json,
  badRequest,
  uuid,
  nowIso,
  isNonEmptyString,
  mapBake,
  readJson,
  getCurrentPerson,
} from '../_lib';
import type { BakeRow, BakeCreate } from '../../../src/core/types';

function validateRating(rating: unknown): boolean {
  return rating === undefined || rating === null || (Number.isInteger(rating) && (rating as number) >= 1 && (rating as number) <= 5);
}

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  const bakes = await env.DB.prepare(
    'SELECT * FROM bakes ORDER BY bake_date DESC, created_at DESC',
  ).all<BakeRow>();
  return json((bakes.results ?? []).map(mapBake));
};

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const body = await readJson<BakeCreate>(request);
  if (!body) return badRequest('Request body must be valid JSON');
  if (!isNonEmptyString(body.bakeDate)) return badRequest('bakeDate is required');
  if (!validateRating(body.rating)) return badRequest('rating must be an integer between 1 and 5');

  const id = uuid();
  const bakedBy = getCurrentPerson(request, env);
  await env.DB.prepare(
    `INSERT INTO bakes
       (id, bake_date, recipe_id, starter_id, rating, notes, crumb, crust, rise, baked_by, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      id,
      body.bakeDate,
      body.recipeId ?? null,
      body.starterId ?? null,
      body.rating ?? null,
      body.notes ?? null,
      body.crumb ?? null,
      body.crust ?? null,
      body.rise ?? null,
      bakedBy,
      nowIso(),
    )
    .run();

  const row = await env.DB.prepare('SELECT * FROM bakes WHERE id = ?').bind(id).first<BakeRow>();
  return json(mapBake(row!), 201);
};
