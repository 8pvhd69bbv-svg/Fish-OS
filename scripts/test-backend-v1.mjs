import { cacheGeneration } from './release-info.mjs';
// Backend hardening v1: FISH-009 country sources, FISH-030 isolation
// harness, schema guard, backup round-trip, header Rio orientation.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const src = fs.readFileSync(new URL('../assets/fishos-backend-v1.js', import.meta.url), 'utf8');
const c = vm.createContext({ console });
c.window = c; c.globalThis = c;
vm.runInContext(src, c);
const B = c.FishOSBackend;
assert.ok(B);

test('schema guard: current/migrate/future', () => {
  assert.equal(B.schemaCheck({ _schemaVersion: 1 }).action, 'current');
  assert.equal(B.schemaCheck({}).action, 'migrate');
  const future = B.migrate({ _schemaVersion: 99, trips: [1] });
  assert.equal(future.ok, false);
  assert.equal(future.data.trips.length, 1); // untouched
  const m = B.migrate({ trips: [{ id: 1 }] });
  assert.equal(m.ok, true);
  assert.equal(m.data._schemaVersion, 1);
  assert.equal(m.data.trips.length, 1);
});

test('backup export -> validate -> reimport round-trip', () => {
  const data = { _schemaVersion: 1, trips: [{ name: 'Synthetic' }], links: [] };
  const rt = B.roundTrip(data, '2026-12-18T00:00:00Z');
  assert.equal(rt.ok, true);
  assert.equal(JSON.stringify(rt.restored.trips), JSON.stringify(data.trips));
  const tampered = JSON.parse(JSON.stringify(rt.payload));
  tampered.data.trips[0].name = 'Changed';
  assert.equal(B.validateExport(tampered).ok, false);
  assert.ok(B.validateExport(tampered).errors.includes('checksum-mismatch'));
});

test('FISH-030 mock isolation: accounts cannot see each other', () => {
  const store = B.mockStore();
  store.put('user-a', 'trips', [{ name: 'A trip' }]);
  store.put('user-b', 'trips', [{ name: 'B trip' }]);
  assert.equal(store.get('user-a', 'trips')[0].name, 'A trip');
  assert.equal(store.get('user-b', 'trips')[0].name, 'B trip');
  assert.equal(store.get('user-a', 'pins'), null);
  assert.equal(store.get(null, 'trips'), null);
  assert.throws(() => store.put(null, 'x', 1), /signed-out/);
  assert.ok(B.isolationChecklist().length >= 6);
});

test('FISH-009 country sources resolve by source_id, verify fallback', () => {
  const data = {
    links: [
      { id: 'src-abc', title: 'Belize guide', url: 'https://example.com/bz', country: 'Belize' },
      { id: 'src-def', title: 'Permit notes', url: 'https://example.com/permit' }
    ],
    destination_notes: [
      { country: 'Belize', source_id: 'src-def' },
      { country: 'Belize', source: 'Permit notes' },
      { country: 'Belize', source_id: 'src-missing' },
      { country: 'Chile', source_id: 'src-abc' }
    ]
  };
  const out = B.countrySources(data, 'belize');
  const ids = out.map((s) => s.id);
  assert.ok(ids.includes('src-abc'));
  assert.ok(ids.includes('src-def'));
  assert.equal(out.filter((s) => s.id === 'src-def').length, 1); // deduped
  const missing = out.find((s) => s.id === 'src-missing');
  assert.equal(missing.verify, true);
  assert.equal(B.countrySources(data, 'nowhere').length, 0);
  assert.equal(B.countrySources({}, 'belize').length, 0);
});

test('header Rio A head-left back-up, never rotated', () => {
  const css = fs.readFileSync(new URL('../assets/fishos-app-feel-v1.css', import.meta.url), 'utf8');
  assert.doesNotMatch(css, /rotate\(-90deg\)/);
  const js = fs.readFileSync(new URL('../assets/fishos-design-pass-v1.js', import.meta.url), 'utf8');
  assert.match(js, /RIO_A/);
  assert.doesNotMatch(js, /icons\/icon-192\.png/);
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.ok(html.includes('fishos-backend-v1.js?v=' + cacheGeneration));
  assert.match(html, /FISH-014 session 2/);
});
