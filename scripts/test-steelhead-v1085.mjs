// V1.090 Steelhead: lexical-globals root cause + drawer/chip/trips.
import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
const read = (p) => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const index = read('index.html');

test('window.state/DATA/fishStorage exposed before external modules', () => {
  assert.match(index, /window\.state=state;window\.DATA=DATA;window\.fishStorage=fishStorage;/);
  assert.ok(index.indexOf('window.state=state') < index.indexOf('assets/fishos-dedupe-v1.js'));
});

test('supabase config seeded deterministically, panel hidden when configured', () => {
  assert.match(index, /fishos-supabase-configured/);
  assert.match(read('assets/fishos-app-feel-v1.css'), /fishos-supabase-configured #main :is\(#sburl,#sbkey\)\{display:none!important\}/);
});

test('drawer above scrim; scrim physically cannot cover drawer', () => {
  const shell = read('assets/fishos-shell-v1.js');
  const sideZ = Number(/body #side\{[^}]*z-index:(\d+)!important/.exec(shell)?.[1] ||
    /z-index:(\d+)!important;display:block/.exec(shell)[1]);
  const scrimZ = Number(/#side-scrim\{display:block;position:fixed;[^}]*z-index:(\d+)/.exec(shell)[1]);
  assert.ok(sideZ > scrimZ, `side ${sideZ} > scrim ${scrimZ}`);
  assert.match(shell, /#side-scrim\{display:block;position:fixed;top:0;right:0;bottom:0;left:min\(300px,86vw\)/);
});

test('chip visible on sign-in via state or hash, version V1.090', () => {
  const diag = read('assets/fishos-diag-v1.js');
  assert.match(diag, /BUILD = 'V1\.090'/);
  assert.match(diag, /location\.hash === '#account'/);
});

test('trips renders: safe() defined, same-page go() re-renders', () => {
  assert.match(index, /window\.safe=x=>/);
  assert.match(index, /if\(p===state\.page\)\{render\(\);window\.scrollTo\(0,0\);return\}/);
});

test('version + SW bumped', () => {
  assert.match(read('sw.js'), /fishos-pwa-v32/);
  assert.match(index, /FISH OS V1\.090/);
});
