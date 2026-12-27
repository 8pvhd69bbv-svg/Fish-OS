import { releaseVersion, archiveName } from './release-info.mjs';
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {createRequire} from 'node:module';const require=createRequire(import.meta.url);
const icons=require('../assets/fishos-icons-a-v1.js');
const intel=require('../assets/fishos-intel-v1.js');
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');

/* Real live markup fixture (index.html window.side/window.mobile builders,
   signed-in nav Austin screenshotted): route onclick + .ico + span. */
const LIVE_SIDEBAR=[['home','Dashboard'],['trips','Trips'],['journal','Journal'],
 ['locations','Locations'],['calendar','Calendar'],['maps','Maps'],
 ['tracking','Tracking'],['fish-tracker','Fish Tracker'],['fly-tying','Fly Tying'],
 ['fly-pattern-index','Fly Pattern Index'],['gear','Gear'],['account','Account']];
const LIVE_MOBILE=[['home','Dashboard'],['trip','Trips'],['fish-tracker','Species Tracker'],
 ['fly-patterns','Flies'],['gear','Gear'],['account','Account']];

test('live markup routes paint distinct non-compass icons (except Dashboard)',()=>{
 for(const [route,label] of [...LIVE_SIDEBAR,...LIVE_MOBILE]){
  const name=icons.iconForRoute(route)||icons.iconForLabel(label)?.icon;
  assert.ok(name,route+' '+label);
  if(route!=='home')assert.notEqual(name,'compass',label+' must not be compass');
 }
 const mobile=LIVE_MOBILE.map(([r])=>icons.svg(icons.iconForRoute(r)));
 assert.equal(new Set(mobile).size,6,'mobilebar all distinct');
});

test('ROOT CAUSE guard: data-icon-a painter cannot overwrite painted nav slots',()=>{
 const js=read('assets/fishos-icons-a-v1.js');
 /* dataset.iconA writes data-icon-a="a:pin"; generic loop must skip a: names */
 assert.match(js,/name\.indexOf\('a:'\) === 0/);
 assert.match(js,/!ICONS\[name\]/);
 /* Simulate the collision: painted slot attr value fed back as icon name */
 const paintedAttr='a:'+icons.iconForRoute('trips'); // "a:pin"
 assert.equal(icons.ICONS[paintedAttr],undefined,'would fall back to compass without guard');
});

test('desktop scroll panes stay within the available shell height',()=>{
 const css=read('assets/fishos-system-v1.css');
 const desktop=css.match(/@media\(min-width:800px\)\{([\s\S]*?)\n\}/)?.[1]||'';
 assert.match(desktop,/#shell\{grid-template-rows:minmax\(0,1fr\)/);
 assert.match(desktop,/#shell > :is\(#side,#main\)\{height:100%;min-height:0;overflow-y:auto/);
 assert.match(desktop,/#side\{overflow-anchor:none/);
});

test('drawer scrolls full list with safe-area spacer',()=>{
 const css=read('assets/fishos-system-v1.css');
 assert.match(css,/body #side::after/);
 assert.match(css,/env\(safe-area-inset-bottom/);
 assert.match(css,/overflow-y:auto!important/);
 assert.match(css,/height:100dvh!important/);
});

test('USGS gauge uses modern Water Data API, legacy only fallback',()=>{
 const js=read('assets/fishos-flows-v1-0795.js');
 assert.match(js,/api\.waterdata\.usgs\.gov\/ogcapi\/v1\/collections\/continuous\/items/);
 assert.match(js,/monitoring_location_id=USGS-/);
 assert.match(js,/attempt\?legacyUrl:url/);
 assert.match(js,/json\.features/);
 const intelJs=read('assets/fishos-intel-v1.js');
 assert.match(intelJs,/latest-continuous/);
});

test('intel parses modern GeoJSON gauge features',()=>{
 const out=intel.parseUsgsIv({features:[
  {properties:{parameter_code:'00060',value:'1234',time:'2026-12-19T12:00:00Z'}},
  {properties:{parameter_code:'00010',value:'8.5',time:'2026-12-19T12:00:00Z'}}]});
 assert.equal(out.flowCfs,1234);assert.equal(out.tempC,8.5);
});

test('no white cards / horizontal overflow iOS',()=>{
 const css=read('assets/fishos-system-v1.css');
 assert.match(css,/overflow-x:hidden!important/);
 assert.match(css,/body #main input,body #main select,body #main textarea/);
 assert.match(css,/font-size:16px/); /* stops iOS focus zoom */
});
test('archive parity',()=>{
 assert.ok(read('index.html').includes(releaseVersion));
 assert.equal(read('index.html'),read(archiveName));
});
