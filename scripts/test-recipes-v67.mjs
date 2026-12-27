import { archiveName } from './release-info.mjs';
// FISH-067 synthetic checks: recipe/material availability logic.
// Synthetic fixtures only; no owner data, no seeded recipes.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const c = vm.createContext({ console });
c.window = c; c.globalThis = c;
vm.runInContext(fs.readFileSync(new URL('../assets/fishos-recipes-v1.js', import.meta.url), 'utf8'), c);
const R = c.FishRecipes;
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const versioned = fs.readFileSync(new URL('../' + archiveName, import.meta.url), 'utf8');
const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');

const pool = R.inventoryPool({
  fly_tying_inventory: [
    { name: 'Black marabou', qty: 3, unit: 'packs' },
    { name: 'Olive rabbit strip', qty: 0 },
    'Copper wire',
    { name: '', qty: 1 }
  ],
  material_inventory: [{ name: 'Hareline dubbing, black', qty: 1 }]
});

test('inventory pool merges both existing inventories, skips blanks', () => {
  assert.equal(pool.length, 4);
  assert.equal(R.findInPool('copper wire', pool).name, 'Copper wire');
  assert.equal(R.findInPool('black marabou', pool).qty, 3);
  assert.equal(R.findInPool('chartreuse bucktail', pool), null);
});

test('availability: have / out / substitute / missing', () => {
  const avail = R.recipeAvailability({
    fly_name: 'Test Leech',
    materials: [
      { name: 'Black marabou', role: 'tail' },
      { name: 'Olive rabbit strip', role: 'body' },
      { name: 'Antron dubbing', substitute: 'Hareline dubbing, black' },
      { name: 'Chartreuse bucktail' }
    ]
  }, pool);
  assert.equal(avail.rows.map(r => r.status).join(','), 'have,out,substitute,missing');
  assert.equal(avail.tieable, false);
  const ok = R.recipeAvailability({ materials: [{ name: 'Black marabou' }, { name: 'Copper wire' }] }, pool);
  assert.equal(ok.tieable, true); // string inventory row = on hand
});

test('gap list aggregates missing/out across recipes once', () => {
  const gaps = R.gapList([
    { fly_name: 'A', materials: [{ name: 'Chartreuse bucktail' }, { name: 'Olive rabbit strip' }] },
    { fly_name: 'B', materials: [{ name: 'chartreuse bucktail' }, { name: 'Black marabou' }] }
  ], pool);
  assert.equal(gaps.length, 2);
  const buck = gaps.find(g => g.name === 'Chartreuse bucktail');
  assert.equal(buck.neededFor.join(','), 'A,B');
  assert.equal(gaps.find(g => g.name === 'Olive rabbit strip').status, 'out');
});

test('gaps to buy list dedupes open items and never invents price', () => {
  const gaps = R.gapList([{ fly_name: 'A', materials: [{ name: 'Chartreuse bucktail' }, { name: 'Pink foam' }] }], pool);
  const { items, added } = R.gapsToBuyItems(gaps, [{ id: 'x', name: 'Pink foam', done: false, price: 5 }], 123);
  assert.equal(added.length, 1);
  assert.equal(added[0].name, 'Chartreuse bucktail');
  assert.equal(added[0].price, 0);
  assert.equal(added[0].category, 'Fly tying materials');
  assert.equal(items.length, 2);
  const again = R.gapsToBuyItems(gaps, items, 124);
  assert.equal(again.added.length, 0);
});

test('materials text round-trips; draft parses pattern text without saving', () => {
  const mats = R.parseMaterialsText('Black marabou | tail\nCopper wire | rib | gold wire\n\n');
  assert.equal(mats.length, 2);
  assert.equal(mats[1].substitute, 'gold wire');
  assert.match(R.materialsToText(mats), /Black marabou \| tail/);
  const draft = R.draftFromPattern({ name: 'Woolly Bugger', materials: 'marabou, chenille, hackle' });
  assert.equal(draft.fly_name, 'Woolly Bugger');
  assert.equal(draft.materials.length, 3);
});

test('import merges by name, validates, seeds nothing', () => {
  const bad = R.importRecipes([], 'not json');
  assert.equal(bad.ok, false);
  const first = R.importRecipes([], JSON.stringify([
    { fly_name: 'Test Leech', materials: ['Black marabou', { name: 'Copper wire', role: 'rib' }] },
    { materials: [] },
    'junk'
  ]));
  assert.equal(first.added, 1); assert.equal(first.skipped, 2);
  const second = R.importRecipes(first.recipes, JSON.stringify([
    { fly_name: 'test leech', hook: 'size 6 streamer', materials: [{ name: 'Black marabou' }] }
  ]));
  assert.equal(second.updated, 1);
  assert.equal(second.recipes.length, 1);
  assert.equal(second.recipes[0].hook, 'size 6 streamer');
});

test('wiring: script loaded, payload keys sync, SW precaches, files identical', () => {
  assert.match(html, /assets\/fishos-recipes-v1\.js/);
  assert.match(html, /fly_recipes:DATA\.fly_recipes\|\|\[\]/);
  assert.match(html, /'fly_recipes'/);
  assert.match(sw, /assets\/fishos-recipes-v1\.js/);
  assert.equal(html, versioned);
});
