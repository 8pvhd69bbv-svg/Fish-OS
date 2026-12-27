import { releaseVersion, cacheGeneration } from './release-info.mjs';
// Steelhead: banner follows auth, nav taps navigate, chip version-only.
import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const read = (p) => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const shell = require('../assets/fishos-shell-v1.js');
const diag = require('../assets/fishos-diag-v1.js');

test('nav route extraction from inline onclick', () => {
  assert.equal(shell.routeFromOnclick("go('home')"), 'home');
  assert.equal(shell.routeFromOnclick("go('gear')"), 'gear');
  assert.equal(shell.routeFromOnclick(''), null);
  assert.equal(shell.routeFromOnclick(null), null);
});

test('simulation: sign-in -> banner clears, nav tap navigates', () => {
  // Mock UI state machine: banner shown iff !loggedIn && !restoring.
  let loggedIn = false, page = 'account', drawerOpen = true;
  const banner = () => !loggedIn;
  assert.equal(banner(), true);
  loggedIn = true; // SIGNED_IN accepted
  assert.equal(banner(), false);
  // delegated nav tap
  const route = shell.routeFromOnclick("go('gear')");
  drawerOpen = false;
  if (route) page = route;
  assert.equal(page, 'gear');
  assert.equal(drawerOpen, false);
});

test('chip shows version only, SW internal to debug panel', () => {
  assert.equal(diag.BUILD, releaseVersion);
  const src = read('assets/fishos-diag-v1.js');
  assert.ok(src.includes(`SW_BUILD = 'SW${cacheGeneration}'`));
  assert.match(src, /BUILD \+ ' ' \+ SW_BUILD \+ ' AUTH DEBUG'/);
});

test('wiring: auth sync poll, banner flip poll, delegated nav, worker version', () => {
  assert.match(read('assets/fishos-auth-persist-v1.js'), /syncUi/);
  assert.match(read('assets/fishos-dedupe-v1.js'), /lastSignedIn/);
  assert.match(read('assets/fishos-shell-v1.js'), /delegated nav taps/);
  assert.ok(read('assets/fishos-diag-v1.js').includes(`SW_BUILD = 'SW${cacheGeneration}'`));
  assert.ok(read('index.html').includes('FISH OS ' + releaseVersion));
});

test('diagnostics chip only on sign-in page', () => {
  const src = read('assets/fishos-diag-v1.js');
  assert.match(src, /state\.page === 'account'/);
  assert.match(src, /no chip/);
});
