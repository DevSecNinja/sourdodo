// GET    /api/schedules/:id — one schedule with steps.
// DELETE /api/schedules/:id — delete (cascades steps).

import type { Env } from '../_lib';
import { json, notFound } from '../_lib';
import { loadSchedules } from './index';

export const onRequestGet: PagesFunction<Env> = async ({ env, params }) => {
  const id = String(params.id);
  const [schedule] = await loadSchedules(env, id);
  if (!schedule) return notFound('Schedule not found');
  return json(schedule);
};

export const onRequestDelete: PagesFunction<Env> = async ({ env, params }) => {
  const id = String(params.id);
  const existing = await env.DB.prepare('SELECT id FROM schedules WHERE id = ?')
    .bind(id)
    .first<{ id: string }>();
  if (!existing) return notFound('Schedule not found');
  await env.DB.prepare('DELETE FROM schedules WHERE id = ?').bind(id).run();
  return new Response(null, { status: 204 });
};
