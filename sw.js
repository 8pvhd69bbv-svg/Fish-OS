// Fish OS service worker (FISH-038).
// Safety contract: NEVER cache authenticated/data. Only same-origin
// GET requests for the public app shell and static assets are cached.
// Supabase (auth, database, storage) and every other cross-origin request
// go straight to the network, untouched. Non-GET requests are never handled.
const CACHE = 'fishos-pwa-v54';
const SHELL = [
  './index.html',
  './manifest.webmanifest',
  './icons/apple-touch-icon.png',
  './icons/backpack.svg',
  './icons/book.svg',
  './icons/box.svg',
  './icons/brown-trout-favicon.svg',
  './icons/brown-trout.png',
  './icons/calendar.svg',
  './icons/camera.svg',
  './icons/cast.svg',
  './icons/check.svg',
  './icons/compass.svg',
  './icons/fish.svg',
  './icons/fly.svg',
  './icons/game.svg',
  './icons/gear.svg',
  './icons/globe.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/knot.svg',
  './icons/library.svg',
  './icons/link.svg',
  './icons/log.svg',
  './icons/map.svg',
  './icons/patterns.svg',
  './icons/pin.svg',
  './icons/pulse.svg',
  './icons/recap.svg',
  './icons/recipe.svg',
  './icons/rod.svg',
  './icons/search.svg',
  './icons/trip.svg',
  './icons/trophy.svg',
  './icons/upload.svg',
  './icons/user.svg',
  './icons/weather.svg',
  './icons/wizard.svg',
  './assets/fishos-maps-v1-075.js',
  './assets/stillwater-game.html',
  './assets/fishos-dashboard-v60.js',
  './assets/fishos-gear-health-v63.js',
  './assets/fishos-destination-import-v61.js',
  './assets/fishos-species-lock-v61.js',
  './assets/fishos-gear-value-v59.js',
  './assets/fishos-upload-merge-v59.js',
  './assets/fishos-map-lifecycle-v60.js',
  './assets/fishos-calendar-upcoming-v60.js',
  './assets/fishos-research-bridge-v62.js',
  './assets/fishos-geography-v62.js',
  './assets/fishos-collections-v62.js',
  './assets/fishos-workspace-v63.js',
  './assets/fishos-packing-v1-075.js',
  './assets/fishos-journal-catches-v64.js',
  './assets/fishos-maintenance-v64.js',
  './assets/fishos-cleanup-v1-065.js',
  './assets/fishos-records-v1-065.js',
  './assets/fishos-master-v1-065.js',
  './assets/fishos-workspace-v1-066.js',
  './assets/fishos-country-references-v1-067.js',
  './assets/fishos-design-models-v1-068.js',
  './assets/fishos-design-v1-0795.js',
  './assets/fishos-ui-v1-068.css',
  './assets/fishos-review-v1-069.css',
  './assets/fishos-review-v1-069.js',
  './assets/fishos-tickets-v1-0795.js',
  './assets/fishos-update-v1-071.css',
  './assets/fishos-upload-v1-071.js',
  './assets/fishos-pages-v1-071.js',
  './assets/fishos-update-v1-071.js',
  './assets/fishos-cleanup-v1-072.css',
  './assets/fishos-artwork-v1-072.css',
  './assets/fishos-cleanup-v1-072.js',
  './assets/fishos-artwork-v1-072.js',
  './assets/fishos-partial-v1-0725.css',
  './assets/fishos-partial-v1-0725.js',
  './assets/fishos-calendar-v1-0725.js',
  './assets/fishos-details-v1-0725.js',
  './assets/fishos-account-v1-0725.js',
  './assets/fishos-layout-v1-075.css',
  './assets/fishos-layout-v1-075.js',
  './assets/fishos-map-links-v1-076.js',
  './assets/fishos-navigation-v1-077.js',
  './assets/fishos-search-v1-078.js',
  './assets/fishos-flows-v1-0795.js',
  './assets/fishos-refinements-v1-079.css',
  './assets/fishos-species-v1-0795.js',
  './assets/fishos-knots-v1-079.js',
  './assets/fishos-pwa-v1-0795.js',
  './assets/fishos-design-pass-v1.css',
  './assets/fishos-design-pass-v1.js',
  './assets/fishos-app-feel-v1.css',
  './assets/fishos-fish-art-v1.css',
  './assets/fishos-dedupe-v1.js',
  './assets/fish-art/registry.js',
  './assets/fishos-fish-art-v1.js',
  './assets/fishos-recipes-v1.js',
  './assets/fishos-warranty-v1.js',
  './assets/fishos-shell-v1.js',
  './assets/fishos-pins-v1.js',
  './assets/fishos-auth-persist-v1.js',
  './assets/fishos-backend-v1.js',
  './assets/fishos-diag-v1.js',
  './assets/fishos-icons-a-v1.css',
  './assets/fishos-wyatt-v1.css',
  './assets/fishos-icons-a-v1.js',
  './assets/fishos-wyatt-v1.js',
  './assets/fishos-header-refresh-v1.css',
  './assets/fishos-pull-refresh-v1.js',
  './assets/fishos-links-v1.js',
  './assets/fishos-import-v1.js',
  './assets/fishos-markup-v1102.css',
  './assets/fishos-system-v1.css',
  './assets/fishos-system-v1.js',
  './assets/fishos-evidence-v112.js',
  './assets/fishos-media-v112.js',
  './assets/fishos-portfolio.js',
  './assets/fishos-portfolio.css',
  './assets/fishos-portfolio-share.js',
  './assets/fishos-sources-v112.js',
  './assets/stillwater-game.js',
  './assets/stillwater-game.css',
  './assets/stillwater-brown-trout.png',
  './assets/wyatt-wizard.png',
  './assets/wyatt-cutout-v1-072.png'
];
const publicFiles = new Set(SHELL.map(path => new URL(path, self.registration.scope).href));

self.addEventListener('install', (event) => {
  // Cache shell files individually: a missing optional asset (e.g. a PNG
  // icon not yet uploaded) must never fail service-worker installation.
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => Promise.allSettled(SHELL.map((path) => cache.add(new Request(new URL(path, self.registration.scope), {cache: 'reload', redirect: 'error'})))))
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
  if (req.headers.has('authorization') || /auth|token|session/i.test(url.search)) return;
  const navigation = req.mode === 'navigate';
  const entry = new URL('index.html', self.registration.scope);
  if (navigation && url.href === self.registration.scope) url.href = entry.href;
  if (url.search && url.search !== '?v=' + CACHE.split('-v').pop()) return;
  url.search = '';
  if (!publicFiles.has(url.href)) return;

  // NETWORK-FIRST (v19). Only this release's explicit public files can
  // share a key with their versioned requests, including auth-persist.js.
  event.respondWith((async () => {
    let res;
    try {
      res = await fetch(req, {cache: 'no-cache'});
    } catch (error) {
      const cached = await (await caches.open(CACHE)).match(url.href);
      if (cached) return cached;
      throw error;
    }
    if (res.status === 200 && res.type === 'basic' && !res.redirected) {
      try { await (await caches.open(CACHE)).put(url.href, res.clone()); }
      catch { /* A full cache must not break an online load. */ }
    }
    return res;
  })());
});
