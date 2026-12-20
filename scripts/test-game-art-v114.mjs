import test from 'node:test';import assert from 'node:assert';import fs from 'node:fs';
const g=fs.readFileSync(new URL('../assets/stillwater-game.js',import.meta.url),'utf8');
const art=fs.readFileSync(new URL('../assets/stillwater-art-v114.js',import.meta.url),'utf8');
test('V1.115 A/B art all locations fish shop tank, fight-only big fish line to mouth',()=>{
 for(const k of ['pyramid','lake','river','coast','flats','shop','tank'])assert.ok(art.includes('"'+k+'"'),k);
 for(const f of ['Lahontan Cutthroat','Rainbow Trout','Smallmouth Bass','Tui Chub','Kokanee','Brown Trout','Largemouth Bass','Mountain Whitefish','Steelhead','Coastal Cutthroat','Chinook Salmon','Bonefish','Permit','Tarpon'])assert.ok(art.includes(f),f);
 assert.match(g,/150\+Math\.cbrt\(fish\.lb\)\*88/);assert.match(g,/mouth:flyPos/);
 assert.match(g,/hero-art/);assert.match(g,/spot-art/);
 assert.ok(!g.includes("state==='aim'&&fish"))});
