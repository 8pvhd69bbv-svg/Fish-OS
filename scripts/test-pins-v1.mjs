import { archiveName } from './release-info.mjs';
// Map pins + shell drawer + wording: synthetic fixtures only.
// No owner pin data, names or coordinates in this file.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const c = vm.createContext({ console });
c.window = c; c.globalThis = c;
vm.runInContext(fs.readFileSync(new URL('../assets/fishos-pins-v1.js', import.meta.url), 'utf8'), c);
vm.runInContext(fs.readFileSync(new URL('../assets/fishos-shell-v1.js', import.meta.url), 'utf8'), c);
const P = c.FishPins, S = c.FishShell;
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const versioned = fs.readFileSync(new URL('../' + archiveName, import.meta.url), 'utf8');
const pinsJs = fs.readFileSync(new URL('../assets/fishos-pins-v1.js', import.meta.url), 'utf8');
const appCss = fs.readFileSync(new URL('../assets/fishos-app-feel-v1.css', import.meta.url), 'utf8');
const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');

const KML = `<?xml version="1.0"?><kml><Document>
<Placemark><name>Alpha &amp; One</name><description><![CDATA[<b>Note</b> here]]></description>
<Point><coordinates>-121.500001,45.500001,0</coordinates></Point></Placemark>
<Placemark><Point><coordinates>-122.1,46.2,0</coordinates></Point></Placemark>
<Placemark><name>Area spot</name><Polygon><outerBoundaryIs><LinearRing>
<coordinates>-120,44 -120.2,44 -120.1,44.2 -120,44</coordinates>
</LinearRing></outerBoundaryIs></Polygon></Placemark>
<Placemark><name>No coords</name></Placemark>
</Document></kml>`;

const GPX = `<?xml version="1.0"?><gpx version="1.1">
<wpt lat="45.1" lon="-121.1"><name>Beta</name><desc>first</desc></wpt>
<wpt lat="45.100001" lon="-121.100001"><name>Beta</name></wpt>
<wpt lat="bad" lon="-121"><name>Broken</name></wpt>
<trk><name>Walk in</name><trkseg>
<trkpt lat="45.0" lon="-121.0"></trkpt><trkpt lat="45.01" lon="-121.01"></trkpt>
<trkpt lat="45.02" lon="-121.02"></trkpt></trkseg></trk>
<rte><name>Route</name><rtept lat="44.0" lon="-120.0"></rtept>
<rtept lat="44.1" lon="-120.1"></rtept></rte></gpx>`;

test('KML: points, unnamed, area centroid, skipped counted', () => {
  const r = P.parsePinText(KML, 'wishlist');
  assert.equal(r.format, 'KML');
  assert.equal(r.pins.length, 3);
  assert.equal(r.skipped, 1);
  assert.equal(r.pins[0].name, 'Alpha & One');
  assert.match(r.pins[0].notes, /Note here/);
  assert.equal(r.pins[1].name, 'Unnamed pin');
  assert.match(r.pins[2].notes, /Area in source file/);
  assert.ok(r.pins.every(p => p.set === 'wishlist' && p.id.startsWith('pin-')));
});

test('GPX: waypoints, tracks + routes, bad coords skipped', () => {
  const r = P.parsePinText(GPX, 'personal');
  assert.equal(r.format, 'GPX');
  assert.equal(r.pins.length, 2);
  assert.equal(r.skipped, 1);
  assert.equal(r.tracks.length, 2);
  assert.equal(r.tracks[0].point_count, 3);
});

test('dedupe: same set + rounded coords + name; re-import adds nothing', () => {
  const r = P.parsePinText(GPX, 'personal');
  const m = P.mergePins([], r.pins);
  assert.equal(m.added, 1);
  assert.equal(m.duplicates, 1);
  const again = P.mergePins(m.pins, r.pins);
  assert.equal(again.added, 0);
  // Same spot+name in the other layer is a different pin.
  const other = P.parsePinText(GPX, 'wishlist');
  assert.equal(P.mergePins(m.pins, other.pins).added, 1);
  const tm = P.mergeTracks([], r.tracks);
  assert.equal(P.mergeTracks(tm.tracks, r.tracks).added, 0);
});

test('CSV with header and quoted fields; content sniffing beats extension', () => {
  const csv = 'name,lat,lon,notes\n"Gamma, west",43.5,-119.5,"deep, slow"\nBad,,\n';
  const r = P.parsePinText(csv, 'personal');
  assert.equal(r.format, 'CSV');
  assert.equal(r.pins.length, 1);
  assert.equal(r.pins[0].name, 'Gamma, west');
  assert.equal(r.skipped, 1);
});

test('stable IDs: same input, same id; search + counts + directions', () => {
  const a = P.parsePinText(KML, 'wishlist').pins;
  const b = P.parsePinText(KML, 'wishlist').pins;
  assert.deepEqual(a.map(p => p.id), b.map(p => p.id));
  assert.equal(P.countBySet(a).wishlist, 3);
  assert.equal(P.searchPins(a, 'alpha').length, 1);
  assert.match(P.directionsUrl(a[0]), /google\.com\/maps\/dir/);
});

test('clustering: viewport filter and dense-cell collapse', () => {
  const pins = [];
  for (let i = 0; i < 900; i++) {
    pins.push(P.makePin('personal', 'P' + i, 45 + (i % 30) * 0.001, -121 + Math.floor(i / 30) * 0.001, '', 'test'));
  }
  pins.push(P.makePin('wishlist', 'Far', 30, -90, '', 'test'));
  const bounds = { south: 44.9, north: 45.1, west: -121.1, east: -120.9 };
  const items = P.clusterPins(pins, bounds, 500);
  assert.ok(items.length < 500, 'clustered below marker cap');
  assert.equal(items.reduce((n, x) => n + x.count, 0), 900, 'far pin filtered out');
  const few = P.clusterPins(pins.slice(0, 3), bounds, 500);
  assert.equal(few.length, 3);
  assert.ok(few.every(x => x.pin && x.count === 1));
});

test('track simplification caps stored points, keeps endpoints', () => {
  const pts = Array.from({ length: 5000 }, (_, i) => [45 + i * 0.0001, -121]);
  const out = P.simplifyTrack(pts, 200);
  assert.ok(out.length <= 201);
  assert.deepEqual(out[0], pts[0]);
  assert.deepEqual(out[out.length - 1], pts[pts.length - 1]);
});

test('drawer: width gate and swipe-close thresholds', () => {
  assert.equal(S.isDrawerWidth(390), true);
  assert.equal(S.isDrawerWidth(799), true);
  assert.equal(S.isDrawerWidth(800), false);
  assert.equal(S.shouldCloseOnSwipe(-80, 10), true);
  assert.equal(S.shouldCloseOnSwipe(-30, 5), false);
  assert.equal(S.shouldCloseOnSwipe(-80, 90), false);
  assert.equal(S.shouldCloseOnSwipe(80, 0), false);
});

test('wiring: assets loaded, payload keys sync, SW precaches, files identical', () => {
  assert.match(html, /assets\/fishos-pins-v1\.js/);
  assert.match(html, /assets\/fishos-shell-v1\.js/);
  assert.match(html, /map_pins:DATA\.map_pins\|\|\[\],map_tracks:DATA\.map_tracks\|\|\[\]/);
  assert.match(html, /'map_pins','map_tracks'\]/);
  assert.match(sw, /fishos-pins-v1\.js/);
  assert.match(sw, /fishos-shell-v1\.js/);
  assert.equal(html, versioned);
});

test('wording: no private/secret UI labels (identifiers + security warnings kept)', () => {
  const ui = html.replace(/fishos-private/g, '');
  assert.doesNotMatch(ui, /\bPRIVATE\b/);
  assert.doesNotMatch(ui, /\bPrivate (fishing|journal|location|species|tying|records|data|cloud|storage|files|notes|imported|research|destination|pattern|account)/);
  assert.match(html, /service-role\/secret key/, 'security warning stays accurate');
  assert.match(html, /fishos-private/, 'storage bucket identifier unchanged');
});

test('one import entry: single IMPORT PINS, layer choice inside, native input hidden', () => {
  assert.equal((pinsJs.match(/IMPORT PINS/g) || []).length >= 1, true);
  assert.equal((pinsJs.match(/id="pins-import-open"/g) || []).length, 1);
  assert.match(pinsJs, /id="pins-set"/);
  assert.match(pinsJs, /class="pins-file-input"/);
  assert.match(appCss, /\.pins-file-input\{[^}]*opacity:0/);
});
