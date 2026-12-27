import { releaseVersion, archiveName, cacheGeneration } from './release-info.mjs';
// SW21 Steelhead auth debug: single-flight recovery, refresh cooldown
// (anti refresh-token-reuse), sign-in->IN->hide/show->IN simulation,
// forgot-password wiring, diag panel no-secrets.
import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const read = (p) => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const auth = require('../assets/fishos-auth-persist-v1.js');
const diag = require('../assets/fishos-diag-v1.js');

test('refresh gate: never with live session / explicit out / no token / cooldown', () => {
  const base = { session: null, loggedIn: true, stored: true,
    explicitSignOut: false, now: 100000, lastRefreshAt: 0 };
  assert.equal(auth.shouldRefreshNow(base), true);
  assert.equal(auth.shouldRefreshNow({ ...base, session: { user: {} } }), false);
  assert.equal(auth.shouldRefreshNow({ ...base, explicitSignOut: true }), false);
  assert.equal(auth.shouldRefreshNow({ ...base, stored: false }), false);
  assert.equal(auth.shouldRefreshNow({ ...base, lastRefreshAt: 90000 }), false);
  assert.equal(auth.shouldRefreshNow({ ...base, lastRefreshAt: 60000 }), true);
});

test('simulation: sign-in -> IN -> hide/show triple-fire -> still IN, one refresh max', async () => {
  // Mock the state machine the app uses: profile.loggedIn + recover gate.
  let loggedIn = false, refreshCalls = 0, lastRefreshAt = 0;
  const session = { user: { id: 'u1' }, expires_at: 9999999999 };
  // sign-in succeeds, session verified
  loggedIn = true;
  assert.equal(diag.authLabel({ profile: { loggedIn } }), 'AUTH IN');
  // app-switch return: visibility+focus+pageshow all call recover;
  // getSession returns live session -> no refresh, stays IN.
  for (const src of ['visible', 'focus', 'pageshow']) {
    if (auth.shouldRefreshNow({ session, loggedIn, stored: true,
        explicitSignOut: false, now: Date.now(), lastRefreshAt })) refreshCalls++;
    if (auth.shouldRecover(loggedIn, session)) loggedIn = true;
  }
  assert.equal(refreshCalls, 0);
  assert.equal(loggedIn, true);
  // expired while away: session null, stored token, triple-fire ->
  // cooldown gate allows exactly one refresh in the window.
  const now = Date.now();
  for (let i = 0; i < 3; i++) {
    if (auth.shouldRefreshNow({ session: null, loggedIn, stored: true,
        explicitSignOut: false, now, lastRefreshAt })) {
      refreshCalls++; lastRefreshAt = now;
    }
  }
  assert.equal(refreshCalls, 1);
});

test('refresh failure path: no stored token -> no refresh, stays OUT', () => {
  assert.equal(auth.shouldRefreshNow({ session: null, loggedIn: false,
    stored: false, explicitSignOut: false, now: 1e9, lastRefreshAt: 0 }), false);
  assert.equal(diag.authLabel({ profile: { loggedIn: false } }), 'AUTH OUT');
});

test('forgot password + reset redirect + recovery prompt wired', () => {
  const html = read('index.html');
  assert.match(html, /FORGOT PASSWORD/);
  assert.match(html, /resetPasswordForEmail\(email,\{redirectTo\}\)/);
  assert.match(html, /redirectTo=location\.origin\+location\.pathname/);
  assert.match(html, /PASSWORD_RECOVERY/);
  assert.match(html, /sign-in-result/);
  assert.equal(html, read(archiveName));
});

test('diag SW21, stored-token check, no token values in panel code', () => {
  assert.equal(diag.BUILD, releaseVersion);
  const fake = { length: 1, key: () => 'sb-x-auth-token', getItem: () => '{"a":1}' };
  assert.equal(diag.storedTokenPresent(fake), true);
  assert.equal(diag.storedTokenPresent(null), false);
  const src = read('assets/fishos-diag-v1.js');
  assert.ok(!/access_token|refresh_token/.test(src), 'panel never reads tokens');
  const persist = read('assets/fishos-auth-persist-v1.js');
  assert.ok(!/\.stopAutoRefresh\s*\(/.test(persist),
    'no manual stopAutoRefresh');
  assert.match(persist, /inFlight/);
  assert.ok(read('assets/fishos-diag-v1.js').includes(`SW_BUILD = 'SW${cacheGeneration}'`));
});
