import { archiveName } from './release-info.mjs';
// FISH-036 synthetic checks: personal warranty logic. No seeded gear.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const c = vm.createContext({ console });
c.window = c; c.globalThis = c;
vm.runInContext(fs.readFileSync(new URL('../assets/fishos-warranty-v1.js', import.meta.url), 'utf8'), c);
const W = c.FishWarranty;
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const versioned = fs.readFileSync(new URL('../' + archiveName, import.meta.url), 'utf8');
const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
const NOW = Date.UTC(2026, 11, 18);

test('expiry from purchase + years, explicit end wins, lifetime, unknown', () => {
  const a = W.itemStatus({ purchase_date: '2024-01-01', warranty_years: 5 }, NOW);
  assert.equal(a.state, 'active'); assert.ok(a.daysLeft > 700);
  const b = W.itemStatus({ purchase_date: '2024-01-01', warranty_years: 5, warranty_end: '2027-01-15' }, NOW);
  assert.equal(b.state, 'expiring'); assert.equal(b.end, '2027-01-15');
  assert.equal(W.itemStatus({ purchase_date: '2020-01-01', warranty_years: 2 }, NOW).state, 'expired');
  assert.equal(W.itemStatus({ lifetime: true }, NOW).state, 'lifetime');
  assert.equal(W.itemStatus({ name: 'x' }, NOW).state, 'unknown');
  assert.ok(W.itemStatus({ purchase_date: '2025-12-18' }, NOW).ageDays >= 364);
});

test('alerts rank expiring, expired-open-claim, unknown-term-open-claim', () => {
  const items = [
    { name: 'Unknown', claims: [{ status: 'open' }] },
    { name: 'Expired', warranty_end: '2025-01-01', claims: [{ status: 'submitted' }] },
    { name: 'Soon', warranty_end: '2027-01-01', claims: [] },
    { name: 'Fine', warranty_end: '2030-01-01', claims: [] },
    { name: 'ExpiredClosed', warranty_end: '2025-01-01', claims: [{ status: 'repaired' }] }
  ];
  const rows = W.alerts(items, NOW);
  assert.equal(rows.map(r => r.name).join(','), 'Soon,Expired,Unknown');
});

test('claim lifecycle helpers', () => {
  const claim = W.newClaim('tip broke', NOW);
  assert.equal(claim.status, 'open');
  assert.equal(W.claimProgress(claim).done, 0);
  claim.checklist.proof = true; claim.checklist.photos = true;
  assert.equal(W.claimProgress(claim).done, 2);
  assert.equal(W.openClaims({ claims: [claim, { status: 'denied' }] }).length, 1);
});

test('gear candidates carry only fields present in inventory', () => {
  const cands = W.gearCandidates({
    rods: [['Echo Boost', '9ft', 'Echo', '6wt'], { name: 'Test Rod', brand: 'B', purchase_date: '2025-05-01' }],
    component_gear: { reels: [{ name: 'Test Reel', brand: 'R' }, 'Loose reel'], waders: [{}] }
  });
  assert.equal(cands.length, 4);
  assert.equal(cands[0].brand, 'Echo');
  assert.equal(cands[0].purchase_date, '');
  assert.equal(cands[1].purchase_date, '2025-05-01');
});

test('import merges by name+serial, keeps claims, validates', () => {
  assert.equal(W.importItems([], 'nope').ok, false);
  const first = W.importItems([], JSON.stringify([{ name: 'Rod A', serial: '1', claims: [{ status: 'open' }] }, { brand: 'x' }]));
  assert.equal(first.added, 1); assert.equal(first.skipped, 1);
  const second = W.importItems(first.items, JSON.stringify([{ name: 'rod a', serial: '1', warranty_years: 25 }]));
  assert.equal(second.updated, 1);
  assert.equal(second.items[0].warranty_years, 25);
  assert.equal(second.items[0].claims.length, 1);
});

test('wiring: script loaded, payload keys sync, SW precaches, files identical', () => {
  assert.match(html, /assets\/fishos-warranty-v1\.js/);
  assert.match(html, /warranty_items:DATA\.warranty_items\|\|\[\]/);
  assert.match(sw, /assets\/fishos-warranty-v1\.js/);
  assert.equal(html, versioned);
});
