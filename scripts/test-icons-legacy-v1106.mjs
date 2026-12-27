import { releaseVersion, archiveName } from './release-info.mjs';
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {createRequire} from 'node:module';const require=createRequire(import.meta.url);
const icons=require('../assets/fishos-icons-a-v1.js');
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('bottom bar routes distinct SVG paths',()=>{
 const routes=['home','trip','fish-tracker','fly-patterns','gear','account'];
 const svgs=routes.map(r=>icons.svg(icons.iconForRoute(r)));
 assert.equal(new Set(svgs).size,6,'all distinct');
 assert.deepEqual(routes.map(r=>icons.iconForRoute(r)),['compass','trip','fish','patterns','rod','user']);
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
test('legacy wrappers consolidated 21->9',()=>{
 const index=read('index.html');
 assert.equal((index.match(/window\.render=function/g)||[]).length,9);
 for(const n of ['registerV46','registerV47','registerV51'])assert.ok(index.includes(n),n);
});
test('archive parity',()=>{assert.ok(read('index.html').includes(releaseVersion));assert.equal(read('index.html'),read(archiveName))});

test('every default sidebar destination has a distinct registered icon and group',()=>{
 const system=require('../assets/fishos-system-v1.js');
 const labels=system.groups.flatMap(([,items])=>items).filter(label=>!['Maps','Owner Tools'].includes(label));
 const paths=labels.map(l=>{const name=icons.iconForLabel(l)?.icon;assert.ok(icons.ICONS[name],l);return icons.svg(name)});
 assert.equal(new Set(paths).size,labels.length);
});

test('phone drawer ends above shortcuts and captured clicks route once',()=>{
 assert.match(read('assets/fishos-system-v1.css'),/max-height:calc\(100dvh - var\(--fos-header-h\) - 68px - env\(safe-area-inset-bottom\)\)/);
 assert.match(read('assets/fishos-shell-v1.js'),/e\.stopPropagation\(\);\s*global\.go\(route\)/);
 assert.match(read('assets/fishos-gear-health-v63.js'),/toLowerCase\(\)==='review gear'/);
});
