// The ONLY authentication code in the app. Cloudflare Access authenticates the
// two partners at the edge; this middleware verifies the Access JWT
// (`Cf-Access-Jwt-Assertion`) as defense-in-depth on every /api/* request.
//
// Local demo: when ACCESS_DEV_BYPASS === '1' (set in .dev.vars) verification is
// skipped so the app is usable without logging in. NEVER set that in production.
//
// There are no login/logout/session/passphrase endpoints — sign-in is handled
// entirely by Cloudflare Access outside the app.

import type { Env } from './_lib';
import { error } from './_lib';

interface AccessJwks {
  keys: JsonWebKey[];
}

interface JwtHeader {
  alg?: string;
  kid?: string;
}

interface JwtPayload {
  aud?: string | string[];
  exp?: number;
}

const textEncoder = new TextEncoder();

function base64UrlToBytes(input: string): Uint8Array {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  const base64 = padded + '==='.slice((padded.length + 3) % 4);
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function decodeJson<T>(segment: string): T {
  const bytes = base64UrlToBytes(segment);
  return JSON.parse(new TextDecoder().decode(bytes)) as T;
}

async function verifyAccessJwt(token: string, env: Env): Promise<boolean> {
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  const [headerB64, payloadB64, signatureB64] = parts as [string, string, string];

  let header: JwtHeader;
  let payload: JwtPayload;
  try {
    header = decodeJson<JwtHeader>(headerB64);
    payload = decodeJson<JwtPayload>(payloadB64);
  } catch {
    return false;
  }

  if (header.alg !== 'RS256' || !header.kid) return false;

  // exp check (seconds since epoch).
  if (typeof payload.exp !== 'number' || payload.exp * 1000 <= Date.now()) return false;

  // aud check.
  const auds = Array.isArray(payload.aud) ? payload.aud : payload.aud ? [payload.aud] : [];
  if (!auds.includes(env.ACCESS_AUD)) return false;

  // Fetch the team signing keys and find the one matching the token's kid.
  let jwks: AccessJwks;
  try {
    const certsUrl = `https://${env.ACCESS_TEAM_DOMAIN}/cdn-cgi/access/certs`;
    const res = await fetch(certsUrl, { cf: { cacheTtl: 3600, cacheEverything: true } });
    if (!res.ok) return false;
    jwks = (await res.json()) as AccessJwks;
  } catch {
    return false;
  }

  const jwk = jwks.keys.find((k) => (k as JsonWebKey & { kid?: string }).kid === header.kid);
  if (!jwk) return false;

  let key: CryptoKey;
  try {
    key = await crypto.subtle.importKey(
      'jwk',
      jwk,
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['verify'],
    );
  } catch {
    return false;
  }

  const signature = base64UrlToBytes(signatureB64);
  const data = textEncoder.encode(`${headerB64}.${payloadB64}`);
  try {
    // Casts: WebCrypto BufferSource expects an ArrayBuffer-backed view; the
    // TS 5.5 typed-array generics don't narrow these automatically.
    return await crypto.subtle.verify(
      'RSASSA-PKCS1-v1_5',
      key,
      signature as unknown as BufferSource,
      data as unknown as BufferSource,
    );
  } catch {
    return false;
  }
}

export const onRequest: PagesFunction<Env> = async (context) => {
  const { request, env, next } = context;

  // Local-dev / demo bypass — no Cloudflare Access required.
  if (env.ACCESS_DEV_BYPASS === '1') {
    return next();
  }

  const token = request.headers.get('Cf-Access-Jwt-Assertion');
  if (!token) {
    return error('forbidden', 'Missing Cloudflare Access token', 403);
  }

  const valid = await verifyAccessJwt(token, env);
  if (!valid) {
    return error('forbidden', 'Invalid Cloudflare Access token', 403);
  }

  return next();
};
