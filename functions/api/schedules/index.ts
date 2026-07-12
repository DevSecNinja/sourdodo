// GET  /api/schedules — list saved timelines with steps.
// POST /api/schedules — save a target time + ordered step durations.

import type { Env } from '../_lib';
import { json, badRequest, uuid, nowIso, isNonEmptyString, mapSchedule, mapScheduleStep, readJson } from '../_lib';
import type {
  ScheduleRow,
  ScheduleStepRow,
  ScheduleCreate,
  ScheduleDTO,
} from '../../../src/core/types';

export async function loadSchedules(env: Env, scheduleId?: string): Promise<ScheduleDTO[]> {
  const scheduleRows = scheduleId
    ? await env.DB.prepare('SELECT * FROM schedules WHERE id = ?').bind(scheduleId).all<ScheduleRow>()
    : await env.DB.prepare('SELECT * FROM schedules ORDER BY created_at DESC').all<ScheduleRow>();

  const schedules = scheduleRows.results ?? [];
  if (schedules.length === 0) return [];

  const stepRows = await env.DB.prepare(
    'SELECT * FROM schedule_steps ORDER BY sort_order ASC',
  ).all<ScheduleStepRow>();

  const bySchedule = new Map<string, ScheduleStepRow[]>();
  for (const row of stepRows.results ?? []) {
    const list = bySchedule.get(row.schedule_id) ?? [];
    list.push(row);
    bySchedule.set(row.schedule_id, list);
  }

  return schedules.map((row) =>
    mapSchedule(row, (bySchedule.get(row.id) ?? []).map(mapScheduleStep)),
  );
}

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  return json(await loadSchedules(env));
};

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const body = await readJson<ScheduleCreate>(request);
  if (!body) return badRequest('Request body must be valid JSON');
  if (!isNonEmptyString(body.targetBakeAt)) return badRequest('targetBakeAt is required');
  if (!Array.isArray(body.steps) || body.steps.length === 0) {
    return badRequest('At least one step is required');
  }

  const seenOrders = new Set<number>();
  for (const step of body.steps) {
    if (!isNonEmptyString(step.name)) return badRequest('Each step needs a name');
    if (!Number.isInteger(step.durationMinutes) || step.durationMinutes < 0) {
      return badRequest('durationMinutes must be an integer ≥ 0');
    }
    if (!Number.isInteger(step.sortOrder)) return badRequest('sortOrder must be an integer');
    if (seenOrders.has(step.sortOrder)) return badRequest('sortOrder values must be unique');
    seenOrders.add(step.sortOrder);
  }

  const id = uuid();
  const statements: D1PreparedStatement[] = [
    env.DB.prepare(
      `INSERT INTO schedules (id, name, target_bake_at, recipe_id, created_at)
       VALUES (?, ?, ?, ?, ?)`,
    ).bind(id, body.name ?? null, body.targetBakeAt, body.recipeId ?? null, nowIso()),
  ];
  for (const step of body.steps) {
    statements.push(
      env.DB.prepare(
        `INSERT INTO schedule_steps (id, schedule_id, name, duration_minutes, sort_order)
         VALUES (?, ?, ?, ?, ?)`,
      ).bind(uuid(), id, step.name.trim(), step.durationMinutes, step.sortOrder),
    );
  }

  await env.DB.batch(statements);

  const [schedule] = await loadSchedules(env, id);
  return json(schedule, 201);
};
