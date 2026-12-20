// FISH-091 synthetic checks: signed-out read-only gate, stable IDs,
// dedupe-on-save/import merges, source_id resolution, local-copy
// no-silent-merge, report generation, app-feel wiring. No network,
// no live data, no production records.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function load() {
  const c = vm.createContext({ console, URL });
  c.window = undefined;
  c.globalThis = c;
  c.module = { exports: {} };
  vm.runInContext(fs.readFileSync(new URL('../assets/fishos-dedupe-v1.js', import.meta.url), 'utf8'), c);
  return c.module.exports;
}
const D = load();
const plain = (v) => JSON.parse(JSON.stringify(v));

test('signed-out write is blocked and never invoked; signed-in write runs', () => {
  let calls = 0;
  const blocked = D.guardWrite({ loggedIn: false }, () => { calls++; });
  assert.equal(blocked.ok, false);
  assert.equal(blocked.reason, 'signed-out-read-only');
  assert.equal(calls, 0);
  assert.equal(D.canWrite(null), false);
  assert.equal(D.canWrite({}), false);
  const ok = D.guardWrite({ loggedIn: true }, () => { calls++; return 7; });
  assert.deepEqual(plain(ok), { ok: true, value: 7 });
  assert.equal(calls, 1);
});

test('URL normalization strips tracking, www, case, trailing slash, hash', () => {
  assert.equal(
    D.normalizeUrl('HTTPS://www.Example.com/Path/?utm_source=x&b=2&a=1&fbclid=z#frag'),
    'https://example.com/Path?a=1&b=2');
  assert.equal(D.normalizeUrl('https://example.com/'), 'https://example.com/');
  assert.equal(D.normalizeUrl(''), '');
});

test('duplicate URL merges into existing: union fields, richest kept, unique notes preserved', () => {
  const list = [{ title: 'ODFW regs', url: 'https://www.odfw.example/regs/?utm_campaign=a', notes: 'first note', tags: ['regs'] }];
  const r = D.upsert(list, { title: 'ODFW Regulations (full)', url: 'https://odfw.example/regs', notes: 'second note\nfirst note', tags: ['oregon'], category: 'Regulations' });
  assert.equal(r.items.length, 1);
  assert.equal(r.merged, true);
  const m = r.items[0];
  assert.equal(m.title, 'ODFW Regulations (full)');
  assert.equal(m.category, 'Regulations');
  assert.match(m.notes, /first note/);
  assert.match(m.notes, /second note/);
  assert.deepEqual(plain(m.tags).sort(), ['oregon', 'regs']);
  assert.ok(m.id.startsWith('src-'));
});

test('duplicate title merges and is flagged verify when no URL proves identity', () => {
  const r = D.dedupeList([
    { title: 'Pyramid Lake Guide!', url: '', notes: 'a' },
    { title: 'pyramid lake guide', url: '', notes: 'b' },
    { title: 'Different', url: '', notes: 'c' },
  ]);
  assert.equal(r.items.length, 2);
  assert.equal(r.report.merged, 1);
  assert.equal(r.items[0].verify, true);
  assert.match(r.items[0].notes, /a/);
  assert.match(r.items[0].notes, /b/);
});

test('stable IDs are deterministic and idempotent across imports', () => {
  const a = D.stableId({ title: 'X', url: 'https://www.example.com/a/?utm_source=1' });
  const b = D.stableId({ title: 'Other title', url: 'https://example.com/a' });
  assert.equal(a, b);
  const once = D.dedupeList([{ title: 'X', url: 'https://example.com/a' }, { title: 'Y', url: 'https://example.com/b' }]);
  const twice = D.dedupeList(once.items);
  assert.deepEqual(plain(twice.items), plain(once.items));
  assert.equal(twice.report.merged, 0);
  // Existing permanent ID is never reassigned.
  assert.equal(D.ensureId({ id: 'keep-me', url: 'https://example.com/a' }).id, 'keep-me');
});

test('merge preserves merged_from and never destroys fields', () => {
  const m = D.mergeRecords(
    { id: 'src-aaa', title: 'A', url: 'https://example.com/a', notes: 'keep', custom: 1 },
    { id: 'src-bbb', title: 'A longer title', url: 'https://example.com/a/', extra: 'new' });
  assert.equal(m.id, 'src-aaa');
  assert.deepEqual(plain(m.merged_from), ['src-bbb']);
  assert.equal(m.custom, 1);
  assert.equal(m.extra, 'new');
  assert.equal(m.notes, 'keep');
});

test('source_id resolution: direct, URL match, title fallback verify, unknown verify', () => {
  const sources = [{ title: 'USGS Gauge', url: 'https://usgs.example/g/1' }];
  const sid = D.stableId(sources[0]);
  assert.deepEqual(plain(D.resolveSourceId({ source_id: sid }, sources)),
    { source_id: sid, verify: false, matchedBy: 'source_id' });
  const byUrl = D.resolveSourceId({ source_url: 'https://www.usgs.example/g/1/?gclid=x' }, sources);
  assert.equal(byUrl.source_id, sid);
  assert.equal(byUrl.verify, false);
  const byTitle = D.resolveSourceId({ source: 'usgs gauge' }, sources);
  assert.equal(byTitle.source_id, sid);
  assert.equal(byTitle.verify, true);
  const unknown = D.resolveSourceId({ source: 'Nowhere' }, sources);
  assert.equal(unknown.source_id, null);
  assert.equal(unknown.verify, true);
  assert.equal(D.resolveSourceId({ name: 'River' }, sources).source_id, null);
});

test('applySourceIds links fishing-info records and assigns link IDs', () => {
  const data = {
    links: [{ title: 'USGS Gauge', url: 'https://usgs.example/g/1' }],
    rivers: [{ name: 'Synthetic River', source_url: 'https://usgs.example/g/1' },
             { name: 'Other River', source: 'usgs gauge' },
             { name: 'No Source River' }],
  };
  const r = D.applySourceIds(data);
  assert.ok(data.links[0].id.startsWith('src-'));
  assert.equal(data.rivers[0].source_id, data.links[0].id);
  assert.equal(data.rivers[1].source_id, data.links[0].id);
  assert.equal(data.rivers[1].source_verify, true);
  assert.equal(data.rivers[2].source_id, undefined);
  assert.equal(r.linked, 2);
});

test('existing local copy: surfaced export-only, never merged or deleted', () => {
  const store = { fishos_data: '{"links":[]}', fishos_supabase: '{}' };
  const storage = { getItem: (k) => (k in store ? store[k] : null) };
  const n = D.localCopyNotice(storage);
  assert.equal(n.present, true);
  assert.deepEqual(plain(n.keys), ['fishos_data']);
  assert.equal(n.action, 'export-only');
  assert.match(n.message, /NOT been merged or deleted/);
  assert.equal(store.fishos_data, '{"links":[]}');
  assert.equal(D.localCopyNotice({ getItem: () => null }).present, false);
});

test('report generation counts groups without mutating input', () => {
  const data = {
    links: [
      { title: 'A', url: 'https://example.com/a?utm_source=x', notes: '1' },
      { title: 'A copy', url: 'https://www.example.com/a/', notes: '2' },
      { title: 'B', url: 'https://example.com/b' },
    ],
    rivers: [{ name: 'R', source: 'A' }],
  };
  const before = JSON.stringify(data);
  const report = D.dedupeReport(data);
  assert.equal(JSON.stringify(data), before);
  assert.equal(report.links.total, 3);
  assert.equal(report.links.kept, 2);
  assert.equal(report.links.merged, 1);
  assert.equal(report.links.groups.length, 1);
  assert.equal(report.links.groups[0].copies, 2);
  assert.equal(report.collections.rivers.textOnlySource, 1);
  assert.match(report.note, /No records were changed/);
});

test('backup verified before transform; input list not mutated', () => {
  const list = [{ title: 'A', url: 'https://example.com/a' }, { title: 'A2', url: 'https://example.com/a/' }];
  const r = D.dedupeList(list);
  assert.ok(r.backup);
  assert.equal(JSON.parse(r.backup).length, 2);
  assert.equal(list.length, 2);
  assert.equal(list[0].id, undefined);
});

test('app-feel wiring: viewport lock, CSS rules, login layout math, banner text', () => {
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /maximum-scale=1,user-scalable=no/);
  assert.match(html, /assets\/fishos-dedupe-v1\.js/);
  assert.match(html, /assets\/fishos-app-feel-v1\.css/);
  assert.ok(html.indexOf('fishos-design-pass-v1.css') < html.indexOf('fishos-app-feel-v1.css'),
    'app-feel CSS loads after design pass');
  const css = fs.readFileSync(new URL('../assets/fishos-app-feel-v1.css', import.meta.url), 'utf8');
  assert.match(css, /overscroll-behavior:none/);
  assert.match(css, /touch-action:manipulation/);
  assert.match(css, /rgba\(24,40,26,\.98\)/);
  // Layout math: bottom padding clears mobile bar (~64) + safe area at
  // both 390x844 and 375x667; top scroll padding clears header (60) + safe.
  const bottomPad = Number(css.match(/padding-bottom:calc\((\d+)px \+ env\(safe-area-inset-bottom/)[1]);
  const scrollPad = Number(css.match(/scroll-padding-top:calc\((\d+)px/)[1]);
  assert.ok(bottomPad >= 64 + 32, 'last login button scrolls above mobile bar');
  assert.ok(scrollPad >= 60 + 24, 'login card top clears header + notch');
  for (const h of [844, 667]) assert.ok(h - 60 - 64 > 400, 'usable viewport remains');
  const js = fs.readFileSync(new URL('../assets/fishos-dedupe-v1.js', import.meta.url), 'utf8');
  assert.match(js, /Signed out — read-only\. Sign in to edit\./);
  assert.match(js, /gesturestart/);
  const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.match(sw, /fishos-pwa-v\d+/);
  assert.match(sw, /fishos-dedupe-v1\.js/);
  assert.match(sw, /fishos-app-feel-v1\.css/);
});

test('cleanup preview: would-merge groups, verify flag, no mutation, no apply path', () => {
  const data = {
    links: [
      { title: 'Gauge', url: 'https://example.com/g?utm_source=x', notes: 'n1', tags: ['a'] },
      { title: 'Gauge copy', url: 'https://www.example.com/g/', notes: 'n2', category: 'Research' },
      { title: 'Title Only', url: '', notes: 't1' },
      { title: 'title only!', url: '', notes: 't2' },
      { title: 'Solo', url: 'https://example.com/solo' },
    ],
    rivers: [{ name: 'R', source: 'Gauge' }],
  };
  const before = JSON.stringify(data);
  const pv = D.dedupePreview(data);
  assert.equal(JSON.stringify(data), before, 'preview must not mutate input');
  assert.equal(pv.previewOnly, true);
  assert.equal(pv.deletes, 0);
  assert.equal(pv.applyAvailable, false);
  assert.deepEqual(plain(pv.requires), ['backup export', 'owner approval of exact cleanup']);
  assert.equal(pv.total, 5);
  assert.equal(pv.kept, 3);
  assert.equal(pv.wouldMerge, 2);
  assert.equal(pv.groups.length, 2);
  assert.equal(pv.verifyGroups, 1);
  const urlGroup = pv.groups.find((g) => !g.verify); // stable URL-derived ID matches first
  assert.equal(urlGroup.copies, 2);
  assert.equal(urlGroup.wouldMerge, 1);
  assert.equal(urlGroup.verify, false);
  assert.ok(urlGroup.keptFields.includes('category'));
  assert.ok(urlGroup.keptFields.includes('tags'));
  assert.equal(urlGroup.keptNotesLines, 2, 'both note lines preserved in preview');
  const titleGroup = pv.groups.find((g) => g.verify);
  assert.ok(titleGroup.matchedBy.includes('id') || titleGroup.matchedBy.includes('title'));
  assert.match(pv.note, /No records were changed, merged, or deleted/);
  assert.equal(D.dedupePreview({}).wouldMerge, 0);
  assert.equal(D.dedupePreview(null).groups.length, 0);
});

test('preview UI wiring: preview-only panel, backup export, no apply/delete control', () => {
  const js = fs.readFileSync(new URL('../assets/fishos-dedupe-v1.js', import.meta.url), 'utf8');
  assert.match(js, /DEDUPE PREVIEW/);
  assert.match(js, /Preview only — nothing has been merged or deleted/);
  assert.match(js, /EXPORT BACKUP/);
  assert.match(js, /fishos-dedupe-backup-v1/);
  assert.doesNotMatch(js, /APPLY CLEANUP|DELETE DUPLICATES|applyCleanup/);
  // Panel escapes record text (titles/urls are owner data, still untrusted HTML).
  assert.match(js, /esc\(g\.title \|\| g\.url \|\| g\.id\)/);
});
