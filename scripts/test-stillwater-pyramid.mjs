import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createRequire} from 'node:module';
const req=createRequire(import.meta.url);const g=req('../assets/stillwater-game.js');
const html=readFileSync(new URL('../assets/stillwater-game.html',import.meta.url),'utf8');
const css=readFileSync(new URL('../assets/stillwater-game.css',import.meta.url),'utf8');
test('pyramid species weighted to cutthroat, realistic sizes',()=>{assert.equal(g.pickSpecies(.1).name,'Lahontan Cutthroat');assert.equal(g.pickSpecies(.9).name,'Rainbow Trout');const z=g.fishSize(g.SPECIES[0],.5);assert.ok(z.lb>=2&&z.lb<=14&&z.inch>=16)});
test('release pays more than keep',()=>{const k=g.rewards(g.SPECIES[0],6,true),r=g.rewards(g.SPECIES[0],6,false);assert.ok(r.xp>k.xp&&r.coins>k.coins)});
test('tension rises reeling, falls easing, clamped',()=>{assert.ok(g.tensionStep(50,true,0,1)>50);assert.ok(g.tensionStep(50,false,0,1)<50);assert.equal(g.tensionStep(119,true,50,1),120)});
test('no timer, touch + no-select',()=>{assert.doesNotMatch(html,/timer|countdown/i);assert.match(css,/user-select:none/);assert.match(css,/touch-action:none/)});
test('approved Pyramid art is the scene background',()=>{const art=readFileSync(new URL('../assets/stillwater-pyramid-art.js',import.meta.url),'utf8');const js=readFileSync(new URL('../assets/stillwater-game.js',import.meta.url),'utf8');assert.match(html,/stillwater-pyramid-art\.js/);assert.match(art,/data:image\/webp;base64,/);assert.ok(art.length>100000&&art.length<220000);assert.match(js,/drawImage\(sceneArt/);assert.match(css,/100dvh \* \.5625/)});
