// GET    /api/starters/:id — one starter with derived feeding status.
// PATCH  /api/starters/:id — update (name, flourType, interval, notes).
// DELETE /api/starters/:id — delete (cascades feedings).

import type { Env } from '../../_lib';
import { json, badRequest, notFound, nowIso, isNonEmptyString, mapStarter, readJson } from '../../_lib';
import type { StarterRow, StarterUpdate, StarterWithStatusDTO } from '../../../../src/core/types';
import { computeStarterStatus } from '../../../../src/core/starterStatus';

async function loadStarter(env: Env, id: string): Promise<StarterRow | null> {
  return env.DB.prepare('SELECT * FROM starters WHERE id = ?').bind(id).first<StarterRow>();
}

export const onRequestGet: PagesFunction<Env> = async ({ env, params }) => {
  const id = String(params.id);
  const row = await loadStarter(env, id);
  if (!row) return notFound('Starter not found');

  const feedings = await env.DB.prepare(
    'SELECT fed_at FROM feedings WHERE starter_id = ?',
  )
    .bind(id)
    .all<{ fed_at: string }>();

  const status = computeStarterStatus(
    (feedings.results ?? []).map((f) => ({ fedAt: f.fed_at })),
    row.feeding_interval_minutes,
    new Date(),
  );

  const dto: StarterWithStatusDTO = { ...mapStarter(row), ...status };
  return json(dto);
};

export const onRequestPatch: PagesFunction<Env> = async ({ request, env, params }) => {
  const id = String(params.id);
  const existing = await loadStarter(env, id);
  if (!existing) return notFound('Starter not found');

  const body = await readJson<StarterUpdate>(request);
  if (!body) return badRequest('Request body must be valid JSON');

  const name = body.name !== undefined ? body.name : existing.name;
  const flourType = body.flourType !== undefined ? body.flourType : existing.flour_type;
  const interval =
    body.feedingIntervalMinutes !== undefined
      ? body.feedingIntervalMinutes
      : existing.feeding_interval_minutes;
  const notes = body.notes !== undefined ? body.notes : existing.notes;
  const methodId = body.methodId !== undefined ? body.methodId : existing.method_id;

  if (!isNonEmptyString(name)) return badRequest('name cannot be empty');
  if (!isNonEmptyString(flourType)) return badRequest('flourType cannot be empty');
  if (!Number.isInteger(interval) || interval <= 0) {
    return badRequest('feedingIntervalMinutes must be a positive integer');
  }

  await env.DB.prepare(
    `UPDATE starters
       SET name = ?, flour_type = ?, feeding_interval_minutes = ?, notes = ?, method_id = ?, updated_at = ?
     WHERE id = ?`,
  )
    .bind(name.trim(), flourType.trim(), interval, notes ?? null, methodId ?? null, nowIso(), id)
    .run();

  const row = await loadStarter(env, id);
  return json(mapStarter(row!));
};

export const onRequestDelete: PagesFunction<Env> = async ({ env, params }) => {
  const id = String(params.id);
  const existing = await loadStarter(env, id);
  if (!existing) return notFound('Starter not found');

  await env.DB.prepare('DELETE FROM starters WHERE id = ?').bind(id).run();
  return new Response(null, { status: 204 });
};
