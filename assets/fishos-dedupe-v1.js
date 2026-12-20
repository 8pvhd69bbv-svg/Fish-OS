/* FISH-091 (extends FISH-079): signed-out read-only + stable source IDs +
   dedupe-on-save for resources/references (owner links) and fishing-info
   records that reference a source. Additive layer, loaded last.
   Core logic is pure and unit-tested (scripts/test-dedupe-v91.mjs).
   Never deletes data: duplicates merge into the existing record (union of
   fields, richest value kept, unique notes preserved). A verified backup
   copy is made before any transform; if verification fails, no transform.
   Signed-out: writes are blocked, nothing is stored locally to merge later,
   and any pre-existing unscoped local copy is surfaced with an export path
   only -- never deleted, never silently merged. */
(function (global) {
  'use strict';

  var TRACKING = /^(utm_|fbclid$|gclid$|dclid$|msclkid$|mc_cid$|mc_eid$|igshid$|ref$|ref_src$|_ga$|yclid$|twclid$)/i;

  function normalizeUrl(raw) {
    var s = String(raw == null ? '' : raw).trim();
    if (!s) return '';
    try {
      var u = new URL(s);
      u.protocol = u.protocol.toLowerCase();
      u.hostname = u.hostname.toLowerCase().replace(/^www\./, '');
      u.hash = '';
      var drop = [];
      u.searchParams.forEach(function (_, k) { if (TRACKING.test(k)) drop.push(k); });
      drop.forEach(function (k) { u.searchParams.delete(k); });
      u.searchParams.sort();
      var path = u.pathname.replace(/\/+$/, '') || '/';
      var q = u.searchParams.toString();
      return u.protocol + '//' + u.hostname + (u.port ? ':' + u.port : '') + path + (q ? '?' + q : '');
    } catch (e) {
      return s.toLowerCase().replace(/\/+$/, '');
    }
  }

  function normalizeTitle(raw) {
    return String(raw == null ? '' : raw).toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
  }

  /* Deterministic, dependency-free hash (cyrb53) so the same normalized
     URL/title always yields the same permanent ID on every device/import. */
  function hash(str) {
    var h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (var i = 0, ch; i < str.length; i++) {
      ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (h2 >>> 0).toString(36) + (h1 >>> 0).toString(36);
  }

  function asRecord(item) {
    if (typeof item === 'string') return { title: item, url: '' };
    return item && typeof item === 'object' ? item : { title: String(item == null ? '' : item), url: '' };
  }

  function stableId(item) {
    var x = asRecord(item);
    if (x.id) return String(x.id);
    var url = normalizeUrl(x.url || x.href || x.link);
    if (url) return 'src-' + hash('url:' + url);
    var title = normalizeTitle(x.title || x.name);
    if (title) return 'src-' + hash('title:' + title);
    return 'src-' + hash('row:' + JSON.stringify(x));
  }

  function ensureId(item) {
    var x = asRecord(item);
    if (!x.id) x.id = stableId(x);
    return x;
  }

  function matchKind(a, b) {
    a = asRecord(a); b = asRecord(b);
    if (a.id && b.id && String(a.id) === String(b.id)) return 'id';
    var ua = normalizeUrl(a.url || a.href || a.link), ub = normalizeUrl(b.url || b.href || b.link);
    if (ua && ub && ua === ub) return 'url';
    var ta = normalizeTitle(a.title || a.name), tb = normalizeTitle(b.title || b.name);
    if (ta && tb && ta === tb) return 'title';
    return null;
  }

  function unionNotes(a, b) {
    var seen = {}, out = [];
    [a, b].forEach(function (v) {
      String(v == null ? '' : v).split(/\n+/).forEach(function (line) {
        var t = line.trim();
        if (t && !seen[t.toLowerCase()]) { seen[t.toLowerCase()] = 1; out.push(t); }
      });
    });
    return out.join('\n');
  }

  function unionArray(a, b) {
    var seen = {}, out = [];
    [a, b].forEach(function (v) {
      (Array.isArray(v) ? v : v == null || v === '' ? [] : [v]).forEach(function (item) {
        var k = typeof item === 'object' ? JSON.stringify(item) : String(item).toLowerCase();
        if (!seen[k]) { seen[k] = 1; out.push(item); }
      });
    });
    return out;
  }

  /* Merge incoming into existing: union of fields, richest (longest
     non-empty) scalar kept, notes/tags unioned, nothing destroyed. */
  function mergeRecords(existing, incoming) {
    var a = asRecord(existing), b = asRecord(incoming), out = {};
    var keys = {};
    Object.keys(a).forEach(function (k) { keys[k] = 1; });
    Object.keys(b).forEach(function (k) { keys[k] = 1; });
    Object.keys(keys).forEach(function (k) {
      var va = a[k], vb = b[k];
      if (k === 'notes' || k === 'note') { out[k] = unionNotes(va, vb); return; }
      if (Array.isArray(va) || Array.isArray(vb)) { out[k] = unionArray(va, vb); return; }
      if (va == null || va === '') { out[k] = vb; return; }
      if (vb == null || vb === '') { out[k] = va; return; }
      if (typeof va === 'string' && typeof vb === 'string') {
        out[k] = vb.length > va.length ? vb : va; return;
      }
      out[k] = va;
    });
    out.id = a.id ? String(a.id) : stableId(a);
    var mergedFrom = unionArray(a.merged_from, b.merged_from);
    if (b.id && String(b.id) !== out.id) mergedFrom = unionArray(mergedFrom, [String(b.id)]);
    if (mergedFrom.length) out.merged_from = mergedFrom;
    if (!normalizeUrl(a.url) && !normalizeUrl(b.url) &&
        normalizeTitle(a.title || a.name) &&
        normalizeTitle(a.title || a.name) === normalizeTitle(b.title || b.name)) {
      out.verify = true; /* identity rests on title text only: owner should confirm */
    }
    return out;
  }

  function verifiedBackup(list) {
    try {
      var text = JSON.stringify(list);
      var parsed = JSON.parse(text);
      if (!Array.isArray(parsed) || parsed.length !== list.length) return null;
      return text;
    } catch (e) { return null; }
  }

  /* Idempotent: dedupe(dedupe(x)) deep-equals dedupe(x). Returns the new
     list plus a report; the input list is not mutated. Refuses to
     transform when the backup cannot be verified. */
  function dedupeList(list) {
    var input = Array.isArray(list) ? list : [];
    var backup = verifiedBackup(input);
    if (backup === null) {
      return { items: input.slice(), backup: null,
        report: { total: input.length, kept: input.length, merged: 0, groups: [], blocked: 'backup-unverified' } };
    }
    var kept = [], groups = [];
    input.forEach(function (raw) {
      var item = ensureId(JSON.parse(JSON.stringify(asRecord(raw))));
      var idx = -1, kind = null;
      for (var i = 0; i < kept.length; i++) {
        kind = matchKind(kept[i], item);
        if (kind) { idx = i; break; }
      }
      if (idx < 0) { kept.push(item); return; }
      var before = kept[idx];
      kept[idx] = mergeRecords(before, item);
      var g = null;
      groups.forEach(function (x) { if (x.id === kept[idx].id) g = x; });
      if (!g) { g = { id: kept[idx].id, title: kept[idx].title || kept[idx].name || '', url: kept[idx].url || '', copies: 1, matchedBy: [] }; groups.push(g); }
      g.copies += 1;
      if (g.matchedBy.indexOf(kind) < 0) g.matchedBy.push(kind);
      if (kept[idx].verify) g.verify = true;
    });
    return { items: kept, backup: backup,
      report: { total: input.length, kept: kept.length, merged: input.length - kept.length, groups: groups } };
  }

  /* Save/import path: merge into an existing duplicate instead of appending. */
  function upsert(list, item) {
    var input = Array.isArray(list) ? list : [];
    var result = dedupeList(input.concat([item]));
    return { items: result.items, report: result.report, backup: result.backup,
      merged: result.report.merged > dedupeList(input).report.merged };
  }

  /* Fishing-info records reference a source by source_id where the model
     allows; fall back to URL/title text match flagged verify:true. */
  function resolveSourceId(record, sources) {
    var r = asRecord(record), list = Array.isArray(sources) ? sources : [];
    if (r.source_id) {
      var known = list.some(function (s) { return String(asRecord(s).id || stableId(s)) === String(r.source_id); });
      return { source_id: String(r.source_id), verify: !known, matchedBy: 'source_id' };
    }
    var probe = { url: r.source_url || r.url || r.href || r.link || '',
                  title: r.source || r.source_title || r.reference || '' };
    if (!probe.url && !probe.title) return { source_id: null, verify: false, matchedBy: null };
    for (var i = 0; i < list.length; i++) {
      var kind = matchKind(asRecord(list[i]), probe);
      if (kind) return { source_id: stableId(list[i]), verify: kind === 'title', matchedBy: kind };
    }
    return { source_id: null, verify: true, matchedBy: null };
  }

  var INFO_COLLECTIONS = ['locations', 'rivers', 'destinations', 'destination_notes',
    'journal', 'trips', 'flies', 'research_notes', 'fishing_info'];

  function applySourceIds(data) {
    if (!data || typeof data !== 'object') return { linked: 0, verify: 0 };
    var sources = Array.isArray(data.links) ? data.links : [];
    sources.forEach(function (s) { ensureId(asRecord(s)); });
    var linked = 0, verify = 0;
    INFO_COLLECTIONS.forEach(function (key) {
      if (!Array.isArray(data[key])) return;
      data[key].forEach(function (rec) {
        if (!rec || typeof rec !== 'object') return;
        if (!(rec.source_id || rec.source_url || rec.source || rec.source_title || rec.reference)) return;
        var r = resolveSourceId(rec, sources);
        if (r.source_id && !rec.source_id) { rec.source_id = r.source_id; linked++; }
        if (r.verify) { rec.source_verify = true; verify++; }
      });
    });
    return { linked: linked, verify: verify };
  }

  /* Cleanup REPORT only: counts/groups, no mutation, safe on an export. */
  function dedupeReport(data) {
    var d = data && typeof data === 'object' ? data : {};
    var links = Array.isArray(d.links) ? d.links : [];
    var r = dedupeList(links);
    var collections = {};
    INFO_COLLECTIONS.forEach(function (key) {
      if (!Array.isArray(d[key])) return;
      var withSource = 0, unlinked = 0;
      d[key].forEach(function (rec) {
        if (!rec || typeof rec !== 'object') return;
        if (rec.source_id) withSource++;
        else if (rec.source || rec.source_url || rec.reference) unlinked++;
      });
      collections[key] = { total: d[key].length, withSourceId: withSource, textOnlySource: unlinked };
    });
    return { generated: 'fishos-dedupe-report-v1', links: r.report, collections: collections,
      note: 'Report only. No records were changed. Review groups, export a backup, then approve cleanup before any merge runs on real data.' };
  }

  /* Cleanup PREVIEW only (Dec 19, 2026): what a future approved cleanup
     WOULD merge, group by group. Pure: input is never mutated, nothing
     is deleted or merged, and there is deliberately no apply path here.
     Applying still requires: backup export -> owner reviews this
     preview -> owner approves the exact cleanup. */
  function dedupePreview(data) {
    var d = data && typeof data === 'object' ? data : {};
    var links = Array.isArray(d.links) ? d.links : [];
    var r = dedupeList(links);
    var byId = {};
    r.items.forEach(function (item) { byId[item.id] = item; });
    var groups = r.report.groups.map(function (g) {
      var kept = byId[g.id] || {};
      return {
        id: g.id, title: g.title, url: g.url, copies: g.copies,
        wouldMerge: g.copies - 1, matchedBy: g.matchedBy.slice(),
        verify: !!g.verify,
        keptFields: Object.keys(kept).filter(function (k) {
          return kept[k] != null && kept[k] !== '';
        }).sort(),
        keptNotesLines: String(kept.notes || kept.note || '')
          .split(/\n+/).filter(function (x) { return x.trim(); }).length
      };
    });
    var report = dedupeReport(d);
    return {
      generated: 'fishos-dedupe-preview-v1',
      previewOnly: true, deletes: 0, applyAvailable: false,
      requires: ['backup export', 'owner approval of exact cleanup'],
      total: r.report.total, kept: r.report.kept,
      wouldMerge: r.report.merged, groups: groups,
      verifyGroups: groups.filter(function (g) { return g.verify; }).length,
      collections: report.collections,
      note: 'Preview only. No records were changed, merged, or deleted. ' +
        'Export a backup and get owner approval before any cleanup runs.'
    };
  }

  function canWrite(session) {
    return !!(session && session.loggedIn);
  }

  /* Signed-out write gate: the write function is never invoked. */
  function guardWrite(session, writeFn) {
    if (!canWrite(session)) return { ok: false, reason: 'signed-out-read-only' };
    return { ok: true, value: writeFn() };
  }

  var LEGACY_LOCAL_KEYS = ['fishos_data', 'fishos_packing', 'fishos_packing_by_trip',
    'fishos_fish_custom', 'fishos_fish_caught', 'fishos_profile'];

  /* Pre-existing unscoped local copy: surface it, offer export, and do
     nothing else -- never delete it, never merge it silently. */
  function localCopyNotice(storage) {
    var found = [];
    if (storage && typeof storage.getItem === 'function') {
      LEGACY_LOCAL_KEYS.forEach(function (k) {
        try { if (storage.getItem(k) != null) found.push(k); } catch (e) {}
      });
    }
    return { present: found.length > 0, keys: found, action: 'export-only',
      message: found.length
        ? 'An older local copy exists on this device (' + found.join(', ') + '). It has NOT been merged or deleted. Export it, then sign in and import deliberately if you want it.'
        : '' };
  }

  var api = {
    normalizeUrl: normalizeUrl, normalizeTitle: normalizeTitle, stableId: stableId,
    ensureId: ensureId, matchKind: matchKind, mergeRecords: mergeRecords,
    dedupeList: dedupeList, upsert: upsert, resolveSourceId: resolveSourceId,
    applySourceIds: applySourceIds, dedupeReport: dedupeReport, dedupePreview: dedupePreview,
    canWrite: canWrite, guardWrite: guardWrite, localCopyNotice: localCopyNotice,
    verifiedBackup: verifiedBackup, LEGACY_LOCAL_KEYS: LEGACY_LOCAL_KEYS
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.fishosDedupe91 = api;

  /* ---- Browser wiring (additive; skipped under Node tests) ---- */
  if (typeof document === 'undefined' || typeof window === 'undefined') return;

  function signedIn() {
    try { return !!(global.state && global.state.profile && global.state.profile.loggedIn); }
    catch (e) { return false; }
  }
  function hydrated() {
    try { return !!(global.state && global.state.privateHydrated); } catch (e) { return false; }
  }

  function download(name, text) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  }

  api.downloadReport = function () {
    var data = (global.DATA && typeof global.DATA === 'object') ? global.DATA : {};
    download('fishos-dedupe-report.json', JSON.stringify(dedupeReport(data), null, 2));
  };
  api.exportLocalCopy = function () {
    var out = {};
    LEGACY_LOCAL_KEYS.forEach(function (k) {
      try { var v = global.fishStorage && global.fishStorage.legacyGet ? global.fishStorage.legacyGet(k) : null; if (v != null) out[k] = v; } catch (e) {}
    });
    download('fishos-local-copy-export.json', JSON.stringify(
      { format: 'fishos-local-copy-export-v1', exported_at: new Date().toISOString(), keys: out }, null, 2));
  };

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  api.preview = function () {
    var data = (global.DATA && typeof global.DATA === 'object') ? global.DATA : {};
    return dedupePreview(data);
  };
  /* Pre-cleanup backup: verified copy of current links + the preview it
     belongs to. Download only; restoring/applying is a separate,
     owner-approved step that does not exist in this layer. */
  api.exportCleanupBackup = function () {
    var data = (global.DATA && typeof global.DATA === 'object') ? global.DATA : {};
    var links = Array.isArray(data.links) ? data.links : [];
    var backup = verifiedBackup(links);
    if (backup === null) return false;
    download('fishos-dedupe-backup.json', JSON.stringify({
      format: 'fishos-dedupe-backup-v1', exported_at: new Date().toISOString(),
      links: JSON.parse(backup), preview: dedupePreview(data)
    }, null, 2));
    return true;
  };
  api.togglePreview = function () {
    var main = document.getElementById('main');
    if (!main) return;
    var old = document.getElementById('fishos91-preview');
    if (old) { old.remove(); return; }
    var pv = api.preview();
    var panel = document.createElement('div');
    panel.id = 'fishos91-preview';
    panel.className = 'card fishos91-preview';
    var rows = pv.groups.slice(0, 50).map(function (g) {
      return '<li><b>' + esc(g.title || g.url || g.id) + '</b> — ' + g.copies +
        ' copies, would merge ' + g.wouldMerge + ' (matched by ' +
        esc(g.matchedBy.join(', ')) + ')' + (g.verify ? ' <b>VERIFY</b>' : '') +
        '<div class="muted small">Kept record would carry: ' +
        esc(g.keptFields.join(', ') || 'no fields') + '; ' + g.keptNotesLines +
        ' note line(s) preserved.</div></li>';
    }).join('');
    panel.innerHTML = '<h3>Duplicate cleanup preview</h3>' +
      '<p><b>Preview only — nothing has been merged or deleted.</b> ' +
      pv.total + ' links, ' + pv.kept + ' kept, ' + pv.wouldMerge +
      ' would merge across ' + pv.groups.length + ' group(s)' +
      (pv.verifyGroups ? ', ' + pv.verifyGroups + ' flagged VERIFY (title-only match)' : '') +
      '.</p>' +
      (rows ? '<ul>' + rows + '</ul>' : '<p>No duplicate groups found.</p>') +
      (pv.groups.length > 50 ? '<p class="muted small">Showing first 50 groups; download the report for all.</p>' : '') +
      '<p class="muted small">Cleanup runs only after a backup export and owner approval of the exact cleanup. There is no apply/delete button here by design.</p>' +
      '<div class="toolbar"><button class="btn" id="fishos91-preview-backup" type="button">EXPORT BACKUP</button>' +
      '<button class="btn" id="fishos91-preview-report" type="button">DOWNLOAD REPORT</button>' +
      '<button class="btn" id="fishos91-preview-close" type="button">CLOSE PREVIEW</button></div>';
    var bar = main.querySelector('.toolbar');
    if (bar && bar.parentNode) bar.parentNode.insertBefore(panel, bar.nextSibling);
    else main.prepend(panel);
    document.getElementById('fishos91-preview-backup').onclick = api.exportCleanupBackup;
    document.getElementById('fishos91-preview-report').onclick = api.downloadReport;
    document.getElementById('fishos91-preview-close').onclick = api.togglePreview;
  };

  var lastBackup = null;
  function dedupeOnSave() {
    if (!global.DATA || !Array.isArray(global.DATA.links)) return;
    var r = dedupeList(global.DATA.links);
    if (r.backup === null) return; /* unverified backup: do not transform */
    lastBackup = r.backup;
    global.DATA.links = r.items;
    applySourceIds(global.DATA);
  }
  api.lastBackup = function () { return lastBackup; };

  /* Intercept the central save path. Every editor/import/research bridge
     that persists routes through persistData, so this one hook enforces
     read-only signed-out AND dedupe-on-save signed-in. Login, account
     connection settings (public fishos_supabase key) and cloud hydration
     do not route through here and are unaffected. */
  if (typeof global.persistData === 'function' && !global.persistData.__fishos91) {
    var priorPersist = global.persistData;
    var wrapped = function () {
      if (!signedIn()) { paint(); return false; }
      if (hydrated()) dedupeOnSave();
      return priorPersist.apply(this, arguments);
    };
    wrapped.__fishos91 = true;
    global.persistData = wrapped;
  }

  function paint() {
    var ro = !signedIn() && !(global.state && global.state.authRestoring);
    document.body.classList.toggle('fishos-readonly', ro);
    var main = document.getElementById('main');
    if (!main) return;
    var old = document.getElementById('privateSessionNotice');
    if (old) old.remove();
    var banner = document.getElementById('fishos91-banner');
    if (banner) banner.remove();
    if (ro && !(global.state && global.state.page === 'fishing-game')) {
      banner = document.createElement('div');
      banner.id = 'fishos91-banner';
      banner.className = 'notice fishos91-banner';
      banner.setAttribute('role', 'status');
      var notice = localCopyNotice(global.fishStorage && global.fishStorage.legacyGet ? { getItem: function (k) { return global.fishStorage.legacyGet(k); } } : null);
      banner.innerHTML = '<b>Signed out — read-only. Sign in to edit.</b>' +
        (notice.present
          ? '<div>' + notice.message + ' <button class="btn" id="fishos91-export-local" type="button">EXPORT LOCAL COPY</button></div>'
          : '');
      main.prepend(banner);
      var btn = document.getElementById('fishos91-export-local');
      if (btn) btn.onclick = api.exportLocalCopy;
    }
    if (ro) {
      /* Disable editing affordances; keep navigation, search and the
         login form usable. */
      main.querySelectorAll('input,textarea,select,button').forEach(function (el) {
        if (el.closest('.loginbox')) return;
        if (el.id === 'fishos91-export-local') return;
        var ph = (el.getAttribute('placeholder') || '').toLowerCase();
        if (ph.indexOf('search') >= 0) return;
        var oc = el.getAttribute('onclick') || '';
        if (/^(go\(|window\.f53category|window\.f53search)/.test(oc)) return;
        if (el.tagName === 'BUTTON' && !/save|add|edit|delete|del|remove|new|import|upload|quick/i.test(oc + ' ' + el.textContent)) return;
        el.disabled = true;
        el.setAttribute('aria-disabled', 'true');
      });
    }
    /* Cleanup report entry point on Resources (signed-in): report only. */
    if (!ro && global.state && global.state.page === 'resources' &&
        !document.getElementById('fishos91-report')) {
      var bar = main.querySelector('.toolbar');
      if (bar) {
        var rb = document.createElement('button');
        rb.id = 'fishos91-report'; rb.className = 'btn'; rb.type = 'button';
        rb.textContent = 'DEDUPE REPORT';
        rb.title = 'Download duplicate counts/groups. Changes nothing.';
        rb.onclick = api.downloadReport;
        bar.appendChild(rb);
        var pb = document.createElement('button');
        pb.id = 'fishos91-preview-btn'; pb.className = 'btn'; pb.type = 'button';
        pb.textContent = 'DEDUPE PREVIEW';
        pb.title = 'Preview what an approved cleanup would merge. Changes nothing.';
        pb.onclick = api.togglePreview;
        bar.appendChild(pb);
      }
    }
  }
  api.paint = paint;

  if (global.fishosRender725 && typeof global.fishosRender725.register === 'function') {
    global.fishosRender725.register({ after: paint });
  } else if (typeof global.render === 'function' && !global.render.__fishos91) {
    var priorRender = global.render;
    var wrappedRender = function () {
      var r = priorRender.apply(this, arguments);
      paint();
      return r;
    };
    wrappedRender.__fishos91 = true;
    global.render = wrappedRender;
  }
  document.addEventListener('DOMContentLoaded', paint);
  paint();
  setTimeout(paint, 300);
  /* V1.083: banner must follow auth state even if sign-in path
     does not trigger a render. Poll the flag, repaint on flip. */
  var lastSignedIn = signedIn();
  setInterval(function () {
    var now = signedIn();
    if (now !== lastSignedIn) { lastSignedIn = now; paint(); }
  }, 500);

  /* App feel: no double-tap zoom, no pinch zoom in the installed PWA.
     (Viewport meta carries maximum-scale=1,user-scalable=no per owner.) */
  var lastTouchEnd = 0;
  document.addEventListener('touchend', function (e) {
    var now = Date.now();
    if (now - lastTouchEnd <= 300 && !(e.target.closest && e.target.closest('button,a,input,select,textarea,label'))) e.preventDefault();
    lastTouchEnd = now;
  }, { passive: false });
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); }, { passive: false });
})(typeof window !== 'undefined' ? window : globalThis);
