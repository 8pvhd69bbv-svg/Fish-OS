// Fish OS service worker (FISH-038).
// Safety contract: NEVER cache authenticated/data. Only same-origin
// GET requests for the public app shell and static assets are cached.
// Supabase (auth, database, storage) and every other cross-origin request
// go straight to the network, untouched. Non-GET requests are never handled.
const CACHE = 'fishos-pwa-v54';
const SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/fish.svg',
  './assets/fishos-design-pass-v1.css',
  './assets/fishos-design-pass-v1.js',
  './assets/fishos-app-feel-v1.css',
  './assets/fishos-dedupe-v1.js',
  './assets/fish-art/registry.js',
  './assets/fishos-fish-art-v1.js',
  './assets/fishos-fish-art-v1.css',
  './assets/fishos-recipes-v1.js',
  './assets/fishos-warranty-v1.js',
  './assets/fishos-shell-v1.js',
  './assets/fishos-pins-v1.js', './assets/fishos-auth-persist-v1.js',
  './assets/fishos-backend-v1.js',
  './assets/fishos-diag-v1.js',
  './assets/fishos-icons-a-v1.css',
  './assets/fishos-icons-a-v1.js',
  './assets/fishos-markup-v1102.css',
  './assets/fishos-wyatt-v1.css',
  './assets/fishos-wyatt-v1.js',
  './assets/fishos-header-refresh-v1.css',
  './assets/fishos-pull-refresh-v1.js',
  './assets/fishos-links-v1.js',
  './assets/fishos-intel-v1.js',
  './assets/fishos-import-v1.js',
  './assets/fishos-system-v1.css',
  './assets/fishos-system-v1.js',
  './assets/fishos-evidence-v112.js',
  './assets/fishos-media-v112.js',
  './assets/fishos-sources-v112.js',
  './assets/stillwater-game.html',
  './assets/stillwater-game.css',
  './assets/stillwater-game.js',
  './assets/stillwater-pixi.js',
  './assets/vendor/pixi.min.mjs'
];

self.addEventListener('install', (event) => {
  // Cache shell files individually: a missing optional asset (e.g. a PNG
  // icon not yet uploaded) must never fail service-worker installation.
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => Promise.allSettled(SHELL.map((path) => cache.add(path))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => /^fishos-pwa-v\d+$/.test(k) && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return; // writes always hit the network
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // Supabase/CDN/tiles: network only, never cached
  if (/auth|token|session/i.test(url.pathname)) return; // belt and braces

  // Page navigations: network-first so updates land immediately,
  // cached shell only as an offline fallback.
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok && res.type === 'basic' && !res.redirected &&
              (url.pathname === new URL('./', self.registration.scope).pathname ||
               url.pathname === new URL('index.html', self.registration.scope).pathname)) {
            const copy = res.clone();
            caches.open(CACHE).then((cache) => cache.put('./index.html', copy));
          }
          return res;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // Same-origin static assets: NETWORK-FIRST (v19). Cache-first with
  // unversioned filenames served stale shell/auth code for launches
  // after a fix shipped — owner kept hitting fixed bugs. Network-first
  // with cache fallback: fixes land on relaunch, offline still works.
  if (/\/(assets|icons)\//.test(url.pathname) || url.pathname.endsWith('.webmanifest')) {
    event.respondWith(
      fetch(req).then((res) => {
        if (res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy));
        }
        return res;
      }).catch(() => caches.match(req, { ignoreSearch: true }))
    );
    return;
  }

  // Anything else same-origin: default network behavior.
});
