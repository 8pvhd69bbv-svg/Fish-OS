import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=(p)=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const index=read('index.html');
test('atlas description is Austin copy, count dynamic',()=>{
  assert.ok(index.includes(
    "${all.length} countries / territories | Rate, research, plan. "+
    "Store pins and document information to plan your next destination and stay informed."));
  assert.ok(!index.includes('Personal notes remain'));
});
test('vision doc + handoff pointer exist',()=>{
  const vision=read('docs/VISION.md');
  for(const phrase of ['fishing operating','game is the show-off','data is the moat',
    'helps him write','Never remove','QA gate'])
    assert.ok(vision.toLowerCase().includes(phrase.toLowerCase()),phrase);
  assert.ok(read('PROJECT_STATE.md').includes('docs/VISION.md'));
});
test('version bumped V1.111 / SW52, entry parity',()=>{
  assert.ok(index.includes('V1.111'));
  assert.ok(!index.includes('V1.102'));
  assert.equal(index,read('Fish_OS_V1.111.html'));
  assert.ok(read('assets/fishos-diag-v1.js').includes("'V1.111'"));
  assert.ok(read('assets/fishos-diag-v1.js').includes("'SW52'"));
  assert.ok(read('sw.js').includes('fishos-pwa-v52'));
});
test('features preserved: wizard, pins import, game',()=>{
  assert.ok(index.includes('Ask Wyatt'));
  assert.ok(read('assets/fishos-pins-v1.js').includes('IMPORT PINS'));
});
