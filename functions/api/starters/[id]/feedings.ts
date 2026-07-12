// GET  /api/starters/:id/feedings — feedings ordered by fed_at (newest first).
// POST /api/starters/:id/feedings — log a feeding.

import type { Env } from '../../_lib';
import {
  json,
  badRequest,
  notFound,
  uuid,
  nowIso,
  isNonEmptyString,
  isNonNegativeNumber,
  mapFeeding,
  readJson,
  getCurrentPerson,
} from '../../_lib';
import type { FeedingRow, FeedingCreate } from '../../../../src/core/types';

async function starterExists(env: Env, id: string): Promise<boolean> {
  const row = await env.DB.prepare('SELECT id FROM starters WHERE id = ?').bind(id).first<{ id: string }>();
  return row !== null;
}

export const onRequestGet: PagesFunction<Env> = async ({ env, params }) => {
  const starterId = String(params.id);
  if (!(await starterExists(env, starterId))) return notFound('Starter not found');

  const feedings = await env.DB.prepare(
    'SELECT * FROM feedings WHERE starter_id = ? ORDER BY fed_at DESC',
  )
    .bind(starterId)
    .all<FeedingRow>();

  return json((feedings.results ?? []).map(mapFeeding));
};

export const onRequestPost: PagesFunction<Env> = async ({ request, env, params }) => {
  const starterId = String(params.id);
  if (!(await starterExists(env, starterId))) return notFound('Starter not found');

  const body = await readJson<FeedingCreate>(request);
  if (!body) return badRequest('Request body must be valid JSON');
  if (!isNonEmptyString(body.fedAt)) return badRequest('fedAt is required');
  if (!isNonNegativeNumber(body.flourGrams)) return badRequest('flourGrams must be a number ≥ 0');
  if (!isNonNegativeNumber(body.waterGrams)) return badRequest('waterGrams must be a number ≥ 0');

  const id = uuid();
  const fedBy = getCurrentPerson(request, env);
  await env.DB.prepare(
    `INSERT INTO feedings (id, starter_id, fed_at, flour_grams, water_grams, notes, fed_by, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      id,
      starterId,
      body.fedAt,
      body.flourGrams,
      body.waterGrams,
      body.notes ?? null,
      fedBy,
      nowIso(),
    )
    .run();

  const row = await env.DB.prepare('SELECT * FROM feedings WHERE id = ?').bind(id).first<FeedingRow>();
  return json(mapFeeding(row!), 201);
};
