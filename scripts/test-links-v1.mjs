import { releaseVersion, archiveName } from './release-info.mjs';
// auto-link engine: synthetic fixtures only, no owner data.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const c = vm.createContext({ console });
c.window = c; c.globalThis = c;
vm.runInContext(fs.readFileSync(new URL('../assets/fishos-links-v1.js', import.meta.url), 'utf8'), c);
const L = c.FishLinks;
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const versioned = fs.readFileSync(new URL('../' + archiveName, import.meta.url), 'utf8');
const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
const src = fs.readFileSync(new URL('../assets/fishos-links-v1.js', import.meta.url), 'utf8');

let n = 0;
const fakeUuid = () => 'uuid-' + (++n);

function fixture() {
  return {
    journal: [
      { id: 'j1', date: '2026-06-10', species: 'Rainbow trout', fly: 'Elk Hair Caddis',
        location: 'Alpha River', rod: 'Test Rod 5wt', notes: 'Evening rise' },
      { date: '2026-06-11', notes: 'Saw fish near Beta Lake on a Woolly Bugger' }
    ],
    flies: [{ name: 'Elk Hair Caddis' }, { name: 'Woolly Bugger' }, 'String Fly'],
    locations: [{ name: 'Alpha River', lat: 45.0, lon: -121.0 }, { name: 'Beta Lake' }],
    fish: [{ name: 'Rainbow trout' }],
    rods: [{ id: 'r1', name: 'Test Rod 5wt' }],
    trips: [{ id: 't1', name: 'Alpha River weekend', place: 'Alpha River',
      start_date: '2026-06-09', end_date: '2026-06-12' }],
    map_pins: [
      { id: 'p1', name: 'Alpha River', lat: 45.001, lon: -121.001 },
      { id: 'p2', name: 'Unnamed pin', lat: 45.002, lon: -121.0 }
    ],
    fly_recipes: [{ fly_name: 'Elk Hair Caddis', materials: [{ name: 'Elk hair' }] }],
    field_settings: {}
  };
}

test('ID backfill: UUIDs additive, existing ids and string rows untouched', () => {
  const d = fixture();
  const report = L.ensureIds(d, fakeUuid);
  assert.equal(report.flies.added, 2);
  assert.equal(report.flies.skipped, 1); // string row
  assert.equal(report.journal.added, 1);
  assert.equal(d.journal[0].id, 'j1');
  assert.ok(d.journal[1].id.startsWith('uuid-'));
  assert.ok(d.fly_recipes[0].id);
  const again = L.ensureIds(d, fakeUuid);
  assert.equal(again.flies.added + again.journal.added, 0); // idempotent
});

test('proposeLinks: high from dedicated fields, medium from notes, pure', () => {
  const d = fixture();
  L.ensureIds(d, fakeUuid);
  const before = JSON.stringify(d);
  const p = L.proposeLinks(d);
  assert.equal(JSON.stringify(d), before); // no mutation
  const byKind = k => p.filter(x => x.kind === k);
  assert.ok(byKind('caught-on').some(x => x.confidence === 'high')); // fly field
  assert.ok(byKind('caught-on').some(x => x.confidence === 'medium')); // notes
  assert.ok(byKind('caught-at').some(x => x.confidence === 'high'));
  assert.ok(byKind('caught-with').some(x => x.confidence === 'high')); // gear
  assert.ok(byKind('species').some(x => x.confidence === 'high'));
  assert.ok(byKind('recipe-for').some(x => x.confidence === 'high'));
  assert.ok(byKind('trip-to').some(x => x.confidence === 'high'));
  assert.ok(byKind('on-trip').some(x => x.confidence === 'high')); // date + place
  assert.ok(byKind('pin-at').some(x => x.confidence === 'high')); // shared name
  assert.ok(byKind('pin-at').some(x => x.confidence === 'medium')); // within 2 km
  // unnamed pin never name-matches
  assert.ok(!p.some(x => x.reason.includes('Pin named') && x.to.id === 'p2'));
});

test('applyLinks: high auto-eligible, medium needs confirmation, no merges', () => {
  const d = fixture();
  L.ensureIds(d, fakeUuid);
  const p = L.proposeLinks(d);
  const countsBefore = Object.values(d).filter(Array.isArray).map(a => a.length).join(',');
  const result = L.applyLinks(d, p, []); // confirm nothing
  const highCount = p.filter(x => x.confidence === 'high').length;
  assert.equal(result.applied.length, highCount);
  assert.equal(result.skipped.length, p.length - highCount);
  assert.equal(Object.values(d).filter(Array.isArray).map(a => a.length).join(','), countsBefore);
  // reciprocal links + linked cards
  const linked = L.linkedFor(d, 'journal', 'j1');
  assert.ok(linked.some(x => x.coll === 'flies' && x.label === 'Elk Hair Caddis'));
  assert.ok(linked.some(x => x.coll === 'trips'));
  assert.ok(L.linkCounts(d).totalLinks >= highCount);
  // re-propose: applied links no longer suggested; medium still waiting
  const p2 = L.proposeLinks(d);
  assert.ok(p2.every(x => x.confidence === 'medium'));
  // confirm one medium explicitly
  const r2 = L.applyLinks(d, p2, [p2[0].key]);
  assert.equal(r2.applied.length, 1);
});

test('dismissals persist in field_settings.link_review and suppress proposals', () => {
  const d = fixture();
  L.ensureIds(d, fakeUuid);
  const p = L.proposeLinks(d);
  L.dismissLinks(d, p.map(x => x.key));
  assert.equal(d.field_settings.link_review.dismissed.length, p.length);
  assert.equal(L.proposeLinks(d).length, 0);
});

test('wiring: script tag, SW shell, version, index == versioned, touch targets', () => {
  assert.ok(html.includes('assets/fishos-links-v1.js'));
  assert.ok(sw.includes('fishos-links-v1.js'));
  assert.equal(html, versioned);
  assert.ok(html.includes(releaseVersion));
  assert.ok(!html.includes('V1.095'));
  assert.ok(src.includes('max-width:799px'));
  assert.ok(src.includes('min-height:44px'));
  assert.ok(src.includes('link_review'));
});
