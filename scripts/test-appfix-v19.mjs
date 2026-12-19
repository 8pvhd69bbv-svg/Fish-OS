// v19: stale-build fix — network-first assets, forced SW updates,
// diagnostic chip, stored-token auth recovery, scrim visibility.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const read = (p) => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');

const sw = read('sw.js');
assert.match(sw, /fishos-pwa-v23/);
assert.match(sw, /NETWORK-FIRST \(v19\)/);
assert.ok(!/return hit \|\| network/.test(sw), 'no cache-first asset return');
assert.match(sw, /fishos-diag-v1\.js/);
assert.match(sw, /skipWaiting/);
assert.match(sw, /clients\.claim/);

const pwa = read('assets/fishos-pwa-v1-0795.js');
assert.match(pwa, /updateViaCache: 'none'/);
assert.match(pwa, /reg\.update\(\)/);
assert.match(pwa, /controllerchange/);

const html = read('index.html');
for (const a of ['fishos-pwa-v1-0795.js', 'fishos-dedupe-v1.js',
  'fishos-shell-v1.js', 'fishos-auth-persist-v1.js', 'fishos-diag-v1.js']) {
  assert.ok(html.includes(`assets/${a}?v=23`), a + ' cache-busted');
}
assert.equal(html, read('Fish_OS_V1.081.html'), 'index identical to versioned');

const shell = read('assets/fishos-shell-v1.js');
assert.match(shell, /visibility:hidden/);
assert.match(shell, /body\.side-open #side-scrim\{[^}]*visibility:visible/);
assert.match(shell, /body \.top\{z-index:1400!important\}/);

const auth = require('../assets/fishos-auth-persist-v1.js');
const fakeStorage = (entries) => ({
  length: entries.length,
  key: (i) => entries[i][0],
  getItem: (k) => (entries.find((e) => e[0] === k) || [])[1] || null,
});
assert.equal(auth.hasStoredToken(fakeStorage([['sb-abc-auth-token', '{"x":1}']])), true);
assert.equal(auth.hasStoredToken(fakeStorage([['other', '1']])), false);
assert.equal(auth.hasStoredToken(null), false);
assert.equal(auth.shouldRefreshStored(false, null, true), true);
assert.equal(auth.shouldRefreshStored(true, null, true), false);
assert.equal(auth.shouldRefreshStored(false, { user: {} }, true), false);

const diag = require('../assets/fishos-diag-v1.js');
assert.equal(diag.BUILD, 'V1.081 SW23');
assert.equal(diag.authLabel({ profile: { loggedIn: true } }), 'AUTH IN');
assert.equal(diag.authLabel({ profile: { loggedIn: false } }), 'AUTH OUT');
assert.equal(diag.authLabel({ authRestoring: true }), 'AUTH RESTORING');
assert.equal(diag.modeLabel({ standalone: true }, {}), 'APP');
assert.equal(diag.modeLabel({}, { matchMedia: () => ({ matches: false }) }), 'BROWSER');

// CSP audit: auth origins must stay allowed.
assert.match(html, /connect-src[^"]*https:\/\/\*\.supabase\.co/);
assert.match(html, /connect-src[^"]*wss:\/\/\*\.supabase\.co/);
assert.match(html, /script-src[^"]*https:\/\/cdn\.jsdelivr\.net/);

console.log('test-appfix-v19: all assertions passed');
