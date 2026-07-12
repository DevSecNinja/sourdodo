/// <reference types="vitest/config" />
import { execSync } from 'node:child_process';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

// Stable build id: "<12-char commit sha>-<UTC timestamp>". Cloudflare Pages
// exposes CF_PAGES_COMMIT_SHA at build time; fall back to git, then 'dev'.
// It is baked into the service-worker cache key + registration URL so every
// deploy busts the cache and auto-updates open clients.
function resolveBuildId(): string {
  const sha =
    process.env.CF_PAGES_COMMIT_SHA ||
    process.env.GITHUB_SHA ||
    tryGitSha() ||
    'dev';
  const short = sha.slice(0, 12);
  const ts = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14);
  return `${short}-${ts}`;
}

function tryGitSha(): string | null {
  try {
    return execSync('git rev-parse HEAD', {
      stdio: ['ignore', 'pipe', 'ignore'],
    })
      .toString()
      .trim();
  } catch {
    return null;
  }
}

const BUILD_ID = resolveBuildId();

// Emits `service-worker.js` at the dist root with the real (content-hashed)
// app-shell file list baked in. HTML is network-first (so a new deploy's
// index.html — and thus the new hashed bundles — loads when online), hashed
// assets are cache-first (immutable), and /api/* is never cached.
function serviceWorkerPlugin(): Plugin {
  return {
    name: 'sourdodo-service-worker',
    apply: 'build',
    generateBundle(_options, bundle) {
      const assets = Object.values(bundle)
        .map((file) => `/${file.fileName}`)
        .filter((p) => /\.(?:js|css)$/.test(p) || p === '/index.html');
      // Public-dir files are copied verbatim (not part of the bundle).
      const publicShell = [
        '/',
        '/manifest.webmanifest',
        '/favicon.svg',
        '/icon-maskable.svg',
      ];
      const precache = Array.from(new Set([...publicShell, ...assets]));
      this.emitFile({
        type: 'asset',
        fileName: 'service-worker.js',
        source: renderServiceWorker(BUILD_ID, precache),
      });
    },
  };
}

function renderServiceWorker(buildId: string, precache: string[]): string {
  return `/* eslint-env serviceworker */
/* Generated at build time — do not edit. */
const BUILD_ID = ${JSON.stringify(buildId)};
const CACHE_NAME = 'sourdodo-' + BUILD_ID;
const APP_SHELL = ${JSON.stringify(precache)};

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await Promise.all(APP_SHELL.map(async (url) => {
      try {
        const res = await fetch(new Request(url, { cache: 'reload' }));
        if (res.ok) await cache.put(url, res);
      } catch (_) { /* best-effort precache */ }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;   // cross-origin: passthrough
  if (url.pathname.startsWith('/api/')) return;      // never cache API/auth data
  const accept = req.headers.get('accept') || '';
  const isHtml = req.mode === 'navigate' || accept.includes('text/html');
  event.respondWith(isHtml ? networkFirst(req) : cacheFirst(req));
});

async function networkFirst(req) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const fresh = await fetch(new Request(req, { cache: 'no-cache' }));
    if (fresh.ok) cache.put(req, fresh.clone());
    return fresh;
  } catch (_) {
    return (await cache.match(req))
      || (await cache.match('/index.html'))
      || (await cache.match('/'))
      || new Response('Offline', { status: 503, statusText: 'Offline' });
  }
}

async function cacheFirst(req) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(req);
  if (cached) return cached;
  try {
    const fresh = await fetch(req);
    if (fresh.ok) cache.put(req, fresh.clone());
    return fresh;
  } catch (_) {
    return new Response('', { status: 503, statusText: 'Offline' });
  }
}
`;
}

// Single Vite config for the SPA build plus the Vitest unit-test runner.
// The correctness-critical pure modules live in src/core/__tests__.
export default defineConfig({
  plugins: [react(), serviceWorkerPlugin()],
  define: {
    __BUILD_ID__: JSON.stringify(BUILD_ID),
  },
  build: {
    outDir: 'dist',
    // Keep the initial bundle lean (Constitution Principle I).
    target: 'es2022',
  },
  server: {
    port: 5173,
    strictPort: true,
  },
  test: {
    environment: 'node',
    globals: true,
    include: ['src/core/__tests__/**/*.test.ts'],
  },
});
