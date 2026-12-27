import { archiveName } from './release-info.mjs';
// FISH-038 synthetic PWA checks: manifest validity, icon presence,
// service-worker safety contract, and index wiring. No network, no live data.
import { readFileSync, existsSync } from 'node:fs';
import assert from 'node:assert/strict';

const root = new URL('../', import.meta.url);
const read = (name) => readFileSync(new URL(name, root), 'utf8');

const manifest = JSON.parse(read('manifest.webmanifest'));
assert.equal(manifest.short_name, 'Fish OS');
assert.equal(manifest.display, 'standalone');
assert.equal(manifest.start_url, './');
assert.equal(manifest.scope, './');
assert.ok(manifest.icons.some((i) => i.sizes === '192x192'));
assert.ok(manifest.icons.some((i) => i.sizes === '512x512' && i.purpose === 'maskable'));
assert.ok(manifest.icons.some((i) => i.src === 'icons/brown-trout-favicon.svg' && i.purpose === 'any'), 'SVG fallback matches brown trout artwork');
for (const icon of manifest.icons) {
  assert.ok(existsSync(new URL(icon.src, root)), 'missing icon ' + icon.src);
}

const sw = read('sw.js');
assert.match(sw, /req\.method !== 'GET'/, 'non-GET must bypass cache');
assert.match(sw, /url\.origin !== self\.location\.origin/, 'cross-origin (Supabase) must bypass cache');
assert.doesNotMatch(sw, /supabase\.co/, 'service worker must not reference Supabase hosts');
assert.match(sw, /req\.mode === 'navigate'/, 'navigations network-first');
assert.match(sw, /Promise\.allSettled\(SHELL\.map/, 'precache must be resilient to missing assets');
assert.doesNotMatch(sw, /cache\.addAll/, 'addAll would fail install on a missing icon');
assert.match(sw, /skipWaiting/);
assert.match(sw, /clients\.claim/);

const html = read('index.html');
assert.match(html, /rel="manifest" href="manifest\.webmanifest"/);
assert.match(html, /rel="apple-touch-icon" href="icons\/apple-touch-icon\.png"/);
assert.match(html, /apple-mobile-web-app-capable/);
assert.match(html, /assets\/fishos-pwa-v1-0795\.js/);
assert.equal(html, read(archiveName), 'entry files stay identical');

const register = read('assets/fishos-pwa-v1-0795.js');
assert.match(register, /serviceWorker\.register\('sw\.js', \{ updateViaCache: 'none' \}\)/);
assert.match(register, /beforeinstallprompt/);

console.log('PWA checks passed.');
