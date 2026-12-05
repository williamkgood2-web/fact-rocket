// Offline support. Registered as sw.js?v=<build id>, so each new build installs a fresh cache.
const VERSION = new URL(self.location.href).searchParams.get('v') || 'dev';
const CACHE = `fact-rocket-${VERSION}`;
const STATIC = ['./', './manifest.webmanifest', './icon.svg', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      let built = [];
      try {
        built = await (await fetch('./precache.json', { cache: 'no-store' })).json();
      } catch {
        /* dev or missing list: runtime caching still works */
      }
      await cache.addAll([...STATIC, ...built.map((f) => `./${f}`)]);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k.startsWith('fact-rocket-') && k !== CACHE).map((k) => caches.delete(k)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;

  // Pages: try the network for updates, fall back to the cached app when offline.
  // no-cache: always ask the server whether the page changed. Otherwise the browser may reuse the
  // old page for up to 10 minutes after an update (GitHub Pages lets it), and the update doesn't show.
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req, { cache: 'no-cache' })
        .catch(() => fetch(req))
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put('./', copy));
          }
          return res;
        })
        .catch(() => caches.match('./', { ignoreVary: true })),
    );
    return;
  }

  // Everything else: cache first.
  event.respondWith(
    // ignoreVary: module scripts are requested with an Origin header the precache request didn't have.
    caches.match(req, { ignoreVary: true }).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        }),
    ),
  );
});
