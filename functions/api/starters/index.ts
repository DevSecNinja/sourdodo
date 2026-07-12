// GET  /api/starters — list all starters with derived feeding status.
// POST /api/starters — create a starter.

import type { Env } from '../_lib';
import {
  json,
  badRequest,
  uuid,
  nowIso,
  isNonEmptyString,
  mapStarter,
  readJson,
} from '../_lib';
import type { StarterRow, StarterCreate, StarterWithStatusDTO } from '../../../src/core/types';
import { computeStarterStatus } from '../../../src/core/starterStatus';

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  const starters = await env.DB.prepare(
    'SELECT * FROM starters ORDER BY created_at DESC',
  ).all<StarterRow>();

  const feedings = await env.DB.prepare(
    'SELECT starter_id, fed_at FROM feedings',
  ).all<{ starter_id: string; fed_at: string }>();

  const byStarter = new Map<string, { fedAt: string }[]>();
  for (const f of feedings.results ?? []) {
    const list = byStarter.get(f.starter_id) ?? [];
    list.push({ fedAt: f.fed_at });
    byStarter.set(f.starter_id, list);
  }

  const now = new Date();
  const result: StarterWithStatusDTO[] = (starters.results ?? []).map((row) => {
    const dto = mapStarter(row);
    const status = computeStarterStatus(
      byStarter.get(row.id) ?? [],
      row.feeding_interval_minutes,
      now,
    );
    return { ...dto, ...status };
  });

  return json(result);
};

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const body = await readJson<StarterCreate>(request);
  if (!body) return badRequest('Request body must be valid JSON');
  if (!isNonEmptyString(body.name)) return badRequest('name is required');
  if (!isNonEmptyString(body.flourType)) return badRequest('flourType is required');

  const interval = body.feedingIntervalMinutes ?? 1440;
  if (!Number.isInteger(interval) || interval <= 0) {
    return badRequest('feedingIntervalMinutes must be a positive integer');
  }

  const id = uuid();
  const now = nowIso();
  const createdAt = isNonEmptyString(body.createdAt) ? body.createdAt : now;
  const methodId = isNonEmptyString(body.methodId) ? body.methodId : null;

  await env.DB.prepare(
    `INSERT INTO starters
       (id, name, flour_type, created_at, feeding_interval_minutes, notes, method_id, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      id,
      body.name.trim(),
      body.flourType.trim(),
      createdAt,
      interval,
      body.notes ?? null,
      methodId,
      now,
    )
    .run();

  const row = await env.DB.prepare('SELECT * FROM starters WHERE id = ?')
    .bind(id)
    .first<StarterRow>();

  return json(mapStarter(row!), 201);
};
