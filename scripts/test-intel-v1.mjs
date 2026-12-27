// hatch/weather intel: synthetic fixtures only.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const c = vm.createContext({ console });
c.window = c; c.globalThis = c;
vm.runInContext(fs.readFileSync(new URL('../assets/fishos-intel-v1.js', import.meta.url), 'utf8'), c);
const I = c.FishIntel;
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
const src = fs.readFileSync(new URL('../assets/fishos-intel-v1.js', import.meta.url), 'utf8');

test('hatch reference: region/species/month filter, labeled general', () => {
  const june = I.hatchFor({ region: 'Pacific Northwest', species: 'trout', month: 6 });
  assert.ok(june.length >= 2);
  assert.ok(june.every(h => h.source === 'general-reference'));
  assert.ok(june.some(h => /salmonfly/i.test(h.insect)));
  assert.equal(I.hatchFor({ region: 'Nowhere', month: 6 }).length, 0);
  assert.ok(I.REGIONS.includes('Rockies'));
});

test('journal intel: derived only from own entries, month-scoped', () => {
  const journal = [
    { date: '2025-06-03', species: 'Rainbow trout', fly: 'Elk Hair Caddis', location: 'Alpha River' },
    { date: '2026-06-20', species: 'Rainbow trout', fly: 'Elk Hair Caddis', location: 'Alpha River' },
    { date: '2026-01-05', species: 'Steelhead', fly: 'Intruder', location: 'Beta River' },
    { notes: 'undated' }
  ];
  const june = I.journalIntel(journal, { month: 6 });
  assert.equal(june.entries, 2);
  assert.equal(june.topFlies[0].name, 'Elk Hair Caddis');
  assert.equal(june.topFlies[0].count, 2);
  assert.equal(I.journalIntel([], { month: 6 }).entries, 0); // nothing invented
});

test('NWS + USGS parsers', () => {
  const periods = I.parseNwsPeriods({ properties: { periods: [
    { name: 'Tonight', startTime: '2026-06-10T18:00:00-07:00', temperature: 62,
      windSpeed: '5 mph', shortForecast: 'Partly Cloudy', isDaytime: false,
      probabilityOfPrecipitation: { value: 40 } }
  ] } });
  assert.equal(periods[0].tempF, 62);
  assert.equal(periods[0].precipChance, 40);
  const flow = I.parseUsgsIv({ value: { timeSeries: [
    { variable: { variableCode: [{ value: '00060' }] },
      values: [{ value: [{ value: '1000', dateTime: 't1' }, { value: '900', dateTime: 't2' }] }] },
    { variable: { variableCode: [{ value: '00010' }] },
      values: [{ value: [{ value: '12.5', dateTime: 't2' }] }] }
  ] } });
  assert.equal(flow.flowCfs, 900);
  assert.equal(flow.tempC, 12.5);
  assert.equal(flow.flowTrend, 'falling');
});

test('bite windows: scored with reasons, flow/temp notes, thunder penalized', () => {
  const bite = I.biteWindows({
    periods: [
      { name: 'Evening', start: '2026-06-10T18:00:00', tempF: 65, precipChance: 40, short: 'Chance showers' },
      { name: 'Storm', start: '2026-06-11T13:00:00', tempF: 95, precipChance: 90, short: 'Thunderstorms' }
    ],
    flow: { flowCfs: 900, flowTrend: 'falling', flowChangePct: -10, tempC: 12.5 }
  });
  assert.equal(bite.windows[0].name, 'Evening');
  assert.ok(bite.windows[0].reasons.length >= 2);
  assert.ok(bite.windows[1].score < bite.windows[0].score);
  assert.match(bite.flowNote, /900 cfs/);
  assert.match(bite.tempNote, /prime trout range/);
});

test('cache: timestamps, staleness, offline fallback', async () => {
  const store = { data: {}, getItem(k) { return this.data[k] || null; },
    setItem(k, v) { this.data[k] = v; } };
  const entry = I.saveCache(store, { periods: [] }, 1000000);
  assert.equal(entry.fetchedAt, 1000000);
  assert.equal(I.isStale(entry, 3600000, 1000000 + 1000), false);
  assert.equal(I.isStale(entry, 3600000, 1000000 + 7200000), true);
  // failing fetch -> cached copy flagged stale/offline
  const offline = await I.fetchIntel({ store, lat: 45, lon: -121,
    fetchFn: () => Promise.reject(new Error('offline')) });
  assert.equal(offline.stale, true);
  assert.equal(offline.offline, true);
  assert.equal(offline.fetchedAt, 1000000);
  // successful fetch -> fresh, cache updated; only existing CSP hosts used
  const urls = [];
  const fresh = await I.fetchIntel({ store, lat: 45, lon: -121, usgs: '00000000', now: 2000000,
    fetchFn: url => { urls.push(url); return Promise.resolve(
      url.includes('/points/') ? { properties: { forecast: 'https://api.weather.gov/gridpoints/x' } }
      : url.includes('waterdata') ? { value: { timeSeries: [] } }
      : { properties: { periods: [] } }); } });
  assert.equal(fresh.stale, false);
  assert.ok(urls.every(u => u.startsWith('https://api.weather.gov') ||
    u.startsWith('https://api.waterdata.usgs.gov')));
  assert.equal(I.readCache(store).fetchedAt, 2000000);
});

test('retired intel stays out of current shell while USGS charts remain', () => {
  assert.ok(!html.includes('assets/fishos-intel-v1.js'));
  assert.ok(html.includes('assets/fishos-flows-v1-0795.js'));
  assert.ok(!sw.includes('fishos-intel-v1.js'));
  const csp = /Content-Security-Policy" content="([^"]+)"/.exec(html)[1];
  assert.ok(csp.includes('https://api.weather.gov'));
  assert.ok(csp.includes('https://waterservices.usgs.gov'));
  assert.ok(src.includes('max-width:799px') && src.includes('min-height:44px'));
  assert.ok(src.includes('GENERAL') && src.includes('STALE'));
});
