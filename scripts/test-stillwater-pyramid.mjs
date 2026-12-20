import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createRequire} from 'node:module';
const req=createRequire(import.meta.url);const g=req('../assets/stillwater-game.js');
const html=readFileSync(new URL('../assets/stillwater-game.html',import.meta.url),'utf8');
const css=readFileSync(new URL('../assets/stillwater-game.css',import.meta.url),'utf8');
const js=readFileSync(new URL('../assets/stillwater-game.js',import.meta.url),'utf8');
test('pyramid species weighted to cutthroat, realistic sizes',()=>{const t=g.LOCATIONS[0].species;
 assert.equal(g.pickSpecies(t,.1).name,'Lahontan Cutthroat');assert.equal(g.pickSpecies(t,.9).name,'Smallmouth Bass');
 const z=g.fishSize(t[0],.5);assert.ok(z.lb>=2&&z.lb<=15&&z.inch>=16)});
test('release pays more than keep',()=>{const s=g.LOCATIONS[0].species[0];
 const k=g.rewards(s,6,true),r=g.rewards(s,6,false);assert.ok(r.xp>k.xp&&r.coins>k.coins)});
test('tension rises reeling, falls easing, clamped',()=>{assert.ok(g.tensionStep(50,true,0,1)>50);
 assert.ok(g.tensionStep(50,false,0,1)<50);assert.equal(g.tensionStep(119,true,50,1),120)});
test('no timer, touch + no text highlight',()=>{assert.doesNotMatch(html,/timer|countdown/i);
 assert.match(css,/user-select:none/);assert.match(css,/touch-action:none/);assert.match(css,/::selection/)});
test('empty Pyramid scene: procedural, no baked mega fish, no emoji',()=>{
 assert.doesNotMatch(html,/stillwater-pyramid-art/);
 assert.match(js,/the Pyramid \+ tufa shoreline/);
 assert.doesNotMatch(js,/drawImage\(sceneArt/);
 assert.doesNotMatch(js+html,/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u)});
