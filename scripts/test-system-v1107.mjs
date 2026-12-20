import test from 'node:test'; import assert from 'node:assert';
import {readFileSync} from 'node:fs'; import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const icons=require('../assets/fishos-icons-a-v1.js');
const system=require('../assets/fishos-system-v1.js');
const index=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const css=readFileSync(new URL('../assets/fishos-system-v1.css',import.meta.url),'utf8');
const doc=readFileSync(new URL('../docs/UPDATE_SYSTEM.md',import.meta.url),'utf8');
test('system registry single painter + tokens',()=>{
  assert.deepEqual(system.painters,['FishIconsA']);
  assert.equal(system.tokens.limeBright,'#c6f542');
  assert.match(css,/--fos-lime-bright:#c6f542/);
  assert.ok(index.indexOf('fishos-system-v1.css')>index.indexOf('fishos-markup-v1102.css'),'system css last');
});
test('nav icons distinct by route',()=>{
  const routes=['home','trip','fish-tracker','fly-patterns','gear','account'];
  const paths=routes.map(r=>icons.ICONS[icons.iconForRoute(r)]);
  assert.equal(new Set(paths).size,routes.length);
});
test('generated svgs match registry',()=>{
  for(const n of ['fish','compass','pin','rod','fly']){
    const svg=readFileSync(new URL('../icons/'+n+'.svg',import.meta.url),'utf8');
    assert.ok(svg.includes(icons.ICONS[n].split('"')[1].slice(0,20)),n);
  }
});
test('update system documented + release script',()=>{
  assert.match(doc,/ONLY nav painter/); assert.match(doc,/QA gate/);
  assert.match(readFileSync(new URL('../scripts/release.mjs',import.meta.url),'utf8'),/cache-bust/);
});
