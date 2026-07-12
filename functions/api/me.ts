// GET /api/me — the current household member (JP or Ly) plus both names.
// In the local demo (ACCESS_DEV_BYPASS) the person comes from the X-Sourdodo-User
// hint header; in production it is derived from the Cloudflare Access email.

import type { Env } from './_lib';
import { json, getPeople, getCurrentPerson } from './_lib';

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  return json({ current: getCurrentPerson(request, env), people: getPeople(env) });
};
