// Progressive Web App registration with reliable auto-update.
//
// Mirrors the approach proven in travel-prep: the service worker URL carries a
// build-id query string (`?v=<BUILD_ID>`) so a new deploy always registers a
// fresh SW, and the page reloads once the new worker takes control. This is the
// most dependable update signal on iOS standalone PWAs, where the
// updatefound/statechange path can be skipped after a hard close.
//
// Only runs in production builds; local dev (Vite) has no generated SW.
export function registerServiceWorker(): void {
  if (!import.meta.env.PROD) return;
  if (!('serviceWorker' in navigator)) return;

  window.addEventListener('load', () => {
    const hadController = Boolean(navigator.serviceWorker.controller);

    // Guard so both controllerchange and the statechange path can't double-reload.
    let reloading = false;
    const reloadOnce = (): void => {
      if (reloading) return;
      reloading = true;
      window.location.reload();
    };

    // Fires when a new SW takes control via clients.claim().
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (hadController) reloadOnce();
    });

    navigator.serviceWorker
      .register(`/service-worker.js?v=${__BUILD_ID__}`, { updateViaCache: 'none' })
      .then((reg) => {
        // Belt-and-suspenders for browsers that surface updatefound reliably.
        reg.addEventListener('updatefound', () => {
          const next = reg.installing;
          if (!next) return;
          next.addEventListener('statechange', () => {
            if (next.state === 'activated' && navigator.serviceWorker.controller) {
              reloadOnce();
            }
          });
        });

        // Poll for updates hourly while the page stays open...
        window.setInterval(() => void reg.update().catch(() => {}), 60 * 60 * 1000);
        // ...and whenever the PWA window is foregrounded (key for iOS resume).
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') void reg.update().catch(() => {});
        });
      })
      .catch((err) => console.warn('SW registration failed:', err));
  });
}
