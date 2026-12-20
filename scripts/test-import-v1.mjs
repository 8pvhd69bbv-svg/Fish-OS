// V1.104 recipe + tying-inventory import builders: synthetic only.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const c = vm.createContext({ console });
c.window = c; c.globalThis = c;
vm.runInContext(fs.readFileSync(new URL('../assets/fishos-recipes-v1.js', import.meta.url), 'utf8'), c);
vm.runInContext(fs.readFileSync(new URL('../assets/fishos-import-v1.js', import.meta.url), 'utf8'), c);
const F = c.FishImport;
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
const src = fs.readFileSync(new URL('../assets/fishos-import-v1.js', import.meta.url), 'utf8');
const gapDoc = fs.readFileSync(new URL('../docs/DATA_GAP_AUDIT_2026-12-19.md', import.meta.url), 'utf8');

let n = 0;
const fakeUuid = () => 'uuid-' + (++n);

test('CSV parser: quotes, embedded commas/newlines, CRLF', () => {
  const rows = F.parseCSV('name,notes\r\n"Alpha, Beta","line1\nline2"\r\nGamma,plain');
  assert.equal(rows.length, 3);
  assert.equal(rows[1][0], 'Alpha, Beta');
  assert.equal(rows[1][1], 'line1\nline2');
});

test('recipe preview: CSV, dedupe vs existing + within file, no mutation', () => {
  const existing = [{ id: 'r1', fly_name: 'Test Leech', hook: '#8',
    materials: [{ name: 'Black marabou' }] }];
  const csv = 'fly_name,hook,thread,materials,steps,notes\n' +
    'Test Leech,#8,black,Black marabou,Wrap it,\n' +
    'Test Leech,#6,black,Black marabou; Copper wire,,\n' +
    'New Pattern,#14,olive,"Olive dubbing | body; Hackle | collar",,\n' +
    ',#10,,Orphan material,,\n';
  const before = JSON.stringify(existing);
  const preview = F.recipeImportPreview(csv, existing);
  assert.equal(JSON.stringify(existing), before);
  assert.equal(preview.format, 'csv');
  assert.deepEqual({ ...preview.counts }, { new: 1, update: 0, duplicate: 2, invalid: 1 });
  assert.equal(preview.rows[2].recipe.materials.length, 2);
  assert.equal(preview.rows[2].recipe.materials[0].role, 'body');
});

test('recipe preview: JSON + paste formats; update detection', () => {
  const existing = [{ id: 'r1', fly_name: 'Test Leech', hook: '#8',
    materials: [{ name: 'Black marabou' }] }];
  const json = JSON.stringify([{ fly_name: 'Test Leech', hook: '#6',
    materials: ['Black marabou', 'Copper wire'] }]);
  const p1 = F.recipeImportPreview(json, existing);
  assert.equal(p1.format, 'json');
  assert.equal(p1.rows[0].status, 'update');
  const paste = 'Paste Pattern\nHook: #12\nThread: tan\nTan dubbing | body\nHackle | collar\n\n' +
    'Second Pattern\nFoam | body';
  const p2 = F.recipeImportPreview(paste, existing);
  assert.equal(p2.format, 'paste');
  assert.equal(p2.counts.new, 2);
  assert.equal(p2.rows[0].recipe.hook, '#12');
  assert.equal(p2.rows[0].recipe.materials.length, 2);
  assert.ok(F.recipeImportPreview('', existing).error);
  assert.ok(F.recipeImportPreview('[bad json', existing).error);
});

test('apply recipe import: confirmed only, ids additive, update keeps id', () => {
  const existing = [{ id: 'r1', fly_name: 'Test Leech', hook: '#8',
    materials: [{ name: 'Black marabou' }] }];
  const csv = 'fly_name,hook,materials\nTest Leech,#6,Black marabou; Copper wire\n' +
    'New Pattern,#14,Olive dubbing\nSkipped Pattern,#16,Foam\n';
  const preview = F.recipeImportPreview(csv, existing);
  const result = F.applyRecipeImport(existing, preview, [0, 1], fakeUuid);
  assert.equal(result.added, 1);
  assert.equal(result.updated, 1);
  assert.equal(result.recipes.length, 2); // Skipped Pattern not confirmed
  assert.equal(result.recipes[0].id, 'r1');
  assert.equal(result.recipes[0].hook, '#6');
  assert.ok(result.recipes[1].id.startsWith('uuid-'));
  const draft = F.draftFromPattern({ name: 'Woolly Bugger', materials: 'marabou, chenille' });
  assert.equal(draft.fly_name, 'Woolly Bugger');
  assert.equal(draft.materials.length, 2);
});

test('inventory preview: header + qty mapping, dedupe, 657-row scale', () => {
  const existing = [{ name: 'Black marabou', qty: 3 }, { name: 'Copper wire', qty: 1 }];
  const lines = ['Item,Quantity,Unit,Category,Notes',
    'Black marabou,3,packs,Feathers,',
    'Copper wire,5,spools,Wire,restocked',
    'Olive dubbing,2 packs,bags,Dubbing,',
    'Mystery foam,,sheets,Foam,qty unknown',
    'Weird stuff,lots,,Misc,',
    'Olive dubbing,9,bags,Dubbing,dupe in file',
    ',4,,,no name'];
  for (let i = 0; i < 650; i++) lines.push('Synthetic material ' + i + ',' + (i % 7) + ',packs,Test,');
  const preview = F.inventoryImportPreview(lines.join('\n'), existing);
  assert.equal(preview.error, null);
  assert.equal(preview.totalRows, 657);
  assert.equal(preview.mapping.name, 'Item');
  assert.equal(preview.mapping.qty, 'Quantity');
  assert.equal(preview.counts.duplicate, 2); // marabou same qty + in-file dupe
  assert.equal(preview.counts.update, 1); // copper wire 1 -> 5
  assert.equal(preview.counts.invalid, 1);
  assert.equal(preview.counts.new, 653);
  const mystery = preview.rows.find(r => r.item && r.item.name === 'Mystery foam');
  assert.equal(mystery.item.qty, undefined); // unknown, never guessed
  assert.ok(mystery.issues.some(i => /blank/i.test(i)));
  const weird = preview.rows.find(r => r.item && r.item.name === 'Weird stuff');
  assert.ok(weird.issues.some(i => /not a number/i.test(i)));
  assert.deepEqual({ ...F.parseQty('3 packs') }, { qty: 3, issue: null });
});

test('apply inventory import: confirmed only, qty update in place', () => {
  const existing = [{ name: 'Copper wire', qty: 1, unit: 'spools' }];
  const preview = F.inventoryImportPreview(
    'name,qty\nCopper wire,5\nNew foam,2\nSkipped item,1\n', existing);
  const result = F.applyInventoryImport(existing, preview, [0, 1]);
  assert.equal(result.updated, 1);
  assert.equal(result.added, 1);
  assert.equal(result.items.length, 2);
  assert.equal(result.items[0].qty, 5);
  assert.equal(result.items[0].unit, 'spools'); // prior fields preserved
  assert.ok(F.inventoryImportPreview('foo,bar\n1,2', []).error); // no name column
});

test('wiring + gap doc: script tag, SW shell, blocker stated, no private data', () => {
  assert.ok(html.includes('assets/fishos-import-v1.js'));
  assert.ok(sw.includes('fishos-import-v1.js'));
  assert.ok(src.includes('max-width:799px') && src.includes('min-height:44px'));
  assert.ok(src.includes('Content blocker'));
  assert.match(gapDoc, /221 rows/);
  assert.match(gapDoc, /435/);
  assert.match(gapDoc, /6 of 195/);
  assert.match(gapDoc, /657/);
});
