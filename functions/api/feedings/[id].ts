// DELETE /api/feedings/:id — remove a single feeding.

import type { Env } from '../_lib';
import { notFound } from '../_lib';

export const onRequestDelete: PagesFunction<Env> = async ({ env, params }) => {
  const id = String(params.id);
  const existing = await env.DB.prepare('SELECT id FROM feedings WHERE id = ?')
    .bind(id)
    .first<{ id: string }>();
  if (!existing) return notFound('Feeding not found');

  await env.DB.prepare('DELETE FROM feedings WHERE id = ?').bind(id).run();
  return new Response(null, { status: 204 });
};
