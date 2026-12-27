import vm from 'node:vm';
import { releaseVersion, cacheGeneration } from './release-info.mjs';
// Steelhead: lexical-globals root cause + drawer/chip/trips.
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

test('chip visible on sign-in via state or hash, current version', () => {
  const diag = read('assets/fishos-diag-v1.js');
  assert.ok(diag.includes(`BUILD = '${releaseVersion}'`));
  assert.match(diag, /location\.hash === '#account'/);
});

test('trips renders: safe() defined, same-page go() re-renders', () => {
  assert.match(index, /window\.safe=x=>/);
  const html=index, drawer={style:{}};
  let renders=0;
  const c={state:{page:'trips'},render(){renders++},window:{scrollTo(){},innerWidth:390},document:{getElementById:()=>drawer}};
  vm.runInNewContext(html.match(/^function canonicalPage.*$/m)[0]+'\n'+html.match(/^function go\(p\)[\s\S]*?^\}/m)[0],c);
  c.go('trips');
  assert.equal(renders,1);
  assert.equal(drawer.style.display,'none');
});

test('version + SW bumped', () => {
  assert.ok(read('assets/fishos-diag-v1.js').includes(`SW_BUILD = 'SW${cacheGeneration}'`));
  assert.ok(index.includes('FISH OS ' + releaseVersion));
});
