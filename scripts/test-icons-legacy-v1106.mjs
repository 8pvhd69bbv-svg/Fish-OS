import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {createRequire} from 'node:module';const require=createRequire(import.meta.url);
const icons=require('../assets/fishos-icons-a-v1.js');
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('bottom bar routes distinct SVG paths',()=>{
 const routes=['home','trip','fish-tracker','fly-patterns','gear','account'];
 const svgs=routes.map(r=>icons.svg(icons.iconForRoute(r)));
 assert.equal(new Set(svgs).size,6,'all distinct');
 assert.deepEqual(routes.map(r=>icons.iconForRoute(r)),['compass','pin','fish','fly','rod','user']);
});
test('sidebar labels distinct incl Flies',()=>{
 for(const l of ['Dashboard','Trips','Species Tracker','Flies','Gear','Account'])
  assert.ok(icons.iconForLabel(l),l);
 const paths=['Dashboard','Trips','Species Tracker','Flies','Gear','Account'].map(l=>icons.ICONS[icons.iconForLabel(l).icon]);
 assert.equal(new Set(paths).size,6);
});
test('legacy nav painters gone, route-first + guard repaint',()=>{
 const index=read('index.html');
 assert.ok(!index.includes('fishos-navigation-v1-074'));
 assert.ok(!index.includes('fishos-navigation-v1-075'));
 const js=read('assets/fishos-icons-a-v1.js');
 assert.match(js,/iconForRoute/);assert.match(js,/setInterval\(paint, 1000\)/);
 assert.match(read('assets/fishos-artwork-v1-072.js'),/legacy nav painter removed/);
});
test('legacy wrappers consolidated 21->18',()=>{
 const index=read('index.html');
 assert.equal((index.match(/window\.render=function/g)||[]).length,18);
 for(const n of ['registerV46','registerV47','registerV51'])assert.ok(index.includes(n),n);
});
test('V1.109 parity',()=>{assert.ok(read('index.html').includes('V1.109'));assert.equal(read('index.html'),read('Fish_OS_V1.109.html'))});
