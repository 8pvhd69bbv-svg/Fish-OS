import test from 'node:test'; import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const L = require('../assets/fishos-links-v1.js');
test('proposeLinks at owner scale stays under budget (V1.100 hang)', () => {
  const pins = Array.from({length:1397},(_,i)=>({id:'p'+i,name:'Pin spot number '+i+' river access',lat:45+i/1000,lon:-122-i/1000}));
  const journal = Array.from({length:300},(_,i)=>({id:'j'+i,title:'Catch '+i,location:'Deschutes River spot '+i,notes:'caught near pin spot number '+i+' river access with long notes about water',fly:'Pheasant Tail',species:'Rainbow trout',date:'2026-06-01'}));
  const locations = Array.from({length:221},(_,i)=>({id:'l'+i,name:'Location water '+i,lat:45+i/500,lon:-122-i/500}));
  const flies = Array.from({length:200},(_,i)=>({id:'f'+i,name:'Fly pattern '+i}));
  const t = Date.now();
  const p = L.proposeLinks({journal,map_pins:pins,locations,flies,rods:[],trips:[],fly_recipes:[],fish:[]});
  const ms = Date.now()-t;
  assert.ok(p.length > 0);
  assert.ok(ms < 1500, 'proposeLinks took '+ms+'ms (was ~3600ms pre-fix)');
});
test('entry card scan deferred off render path', () => {
  const s = readFileSync(new URL('../assets/fishos-links-v1.js', import.meta.url),'utf8');
  assert.match(s, /requestIdleCallback/);
  assert.doesNotMatch(s, /var proposals = proposeLinks\(global\.DATA \|\| \{\}\);\s*\n\s*var counts/);
});
test('observers scoped / no-op writes guarded', () => {
  const art = readFileSync(new URL('../assets/fishos-fish-art-v1.js', import.meta.url),'utf8');
  assert.match(art, /getElementById\('main'\)/);
  const diag = readFileSync(new URL('../assets/fishos-diag-v1.js', import.meta.url),'utf8');
  assert.match(diag, /el\.textContent !== label/);
  const game = readFileSync(new URL('../assets/stillwater-game.js', import.meta.url),'utf8');
  assert.match(game, /document\.hidden/);
});
