/* Fish-OS backend hardening v1 (Dec 18, 2026, GT crew).
   FISH-009: country pages list the owner's sources resolved by stable
   source_id (FISH-091), text-match fallback flagged verify.
   FISH-030 prep: second-account isolation harness + checklist (live run
   still needs a tester; everything runnable locally lives here).
   Data layer: JSON-blob schema versioning + migration guard, and
   backup/export integrity (export -> validate -> reimport round-trip).
   Pure logic, unit-tested; no prod schema/data changes, nothing seeded. */
(function (global) {
  'use strict';

  var SCHEMA_CURRENT = 1;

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

  function clone(v) { return v == null ? v : JSON.parse(JSON.stringify(v)); }

  /* --- schema versioning + migration guard --- */
  function schemaCheck(data) {
    var d = data && typeof data === 'object' ? data : {};
    var v = Number(d._schemaVersion || 0);
    if (!Number.isFinite(v) || v < 0) return { ok: false, version: v, action: 'invalid', message: 'Schema version unreadable; data left untouched.' };
    if (v > SCHEMA_CURRENT) return { ok: false, version: v, action: 'future', message: 'Data was written by a newer Fish-OS (schema ' + v + ' > ' + SCHEMA_CURRENT + '). Refusing to migrate or overwrite; update the app first.' };
    if (v < SCHEMA_CURRENT) return { ok: true, version: v, action: 'migrate', message: 'Schema ' + v + ' can migrate to ' + SCHEMA_CURRENT + '.' };
    return { ok: true, version: v, action: 'current', message: 'Schema current.' };
  }
  function migrate(data) {
    var check = schemaCheck(data);
    if (!check.ok) return { ok: false, data: data, check: check };
    var out = clone(data) || {};
    /* v0 -> v1: stamp only. No field transforms, nothing dropped. */
    out._schemaVersion = SCHEMA_CURRENT;
    return { ok: true, data: out, check: check };
  }

  /* --- backup/export integrity --- */
  function exportPayload(data, exportedAt) {
    var body = clone(data) || {};
    var text = JSON.stringify(body);
    return { format: 'fishos-backup-v1', schemaVersion: Number(body._schemaVersion || 0),
      exportedAt: exportedAt || null, checksum: hash(text), bytes: text.length, data: body };
  }
  function validateExport(payload) {
    var errors = [];
    if (!payload || typeof payload !== 'object') errors.push('not-an-object');
    else {
      if (payload.format !== 'fishos-backup-v1') errors.push('bad-format');
      if (!payload.data || typeof payload.data !== 'object') errors.push('missing-data');
      else {
        var text = JSON.stringify(payload.data);
        if (payload.checksum !== hash(text)) errors.push('checksum-mismatch');
        if (payload.bytes !== text.length) errors.push('byte-count-mismatch');
        var check = schemaCheck(payload.data);
        if (!check.ok) errors.push('schema-' + check.action);
      }
    }
    return { ok: errors.length === 0, errors: errors };
  }
  function roundTrip(data, exportedAt) {
    var payload = exportPayload(data, exportedAt);
    var wire = JSON.parse(JSON.stringify(payload));
    var valid = validateExport(wire);
    var restored = valid.ok ? migrate(wire.data) : { ok: false };
    return { ok: valid.ok && restored.ok, payload: payload, valid: valid,
      restored: restored.ok ? restored.data : null };
  }

  /* --- FISH-030 isolation harness (mock of RLS partition) --- */
  function mockStore() {
    var rows = {};
    return {
      put: function (userId, key, value) {
        if (!userId) throw new Error('signed-out-write-blocked');
        rows[userId] = rows[userId] || {};
        rows[userId][key] = clone(value);
      },
      get: function (userId, key) {
        if (!userId || !rows[userId]) return null;
        return clone(rows[userId][key] == null ? null : rows[userId][key]);
      },
      keys: function (userId) { return userId && rows[userId] ? Object.keys(rows[userId]) : []; }
    };
  }
  function isolationChecklist() {
    return [
      'Tester creates second account, signs in on separate browser/profile',
      'Tester adds a trip, a pin set, and uploads one file',
      'Owner account: none of tester records visible (trips/pins/files/search)',
      'Tester account: none of owner records visible',
      'Tester signs out: signed-out view is read-only, no tester data remains',
      'Owner signs back in: owner data intact, counts unchanged',
      'Export from each account contains only that account records'
    ];
  }

  /* --- FISH-009 country sources by stable source_id --- */
  function slug(s) {
    return String(s == null ? '' : s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }
  function countrySources(data, country) {
    var d = data && typeof data === 'object' ? data : {};
    var links = Array.isArray(d.links) ? d.links : [];
    var byId = {};
    links.forEach(function (l) {
      if (l && typeof l === 'object' && l.id) byId[String(l.id)] = l;
    });
    var target = slug(country), out = [], seen = {};
    function add(link, verify, via) {
      if (!link || typeof link !== 'object') return;
      var key = String(link.id || link.url || link.title || '');
      if (!key || seen[key]) return;
      seen[key] = 1;
      out.push({ id: link.id || null, title: link.title || link.name || link.url || 'Source',
        url: link.url || link.href || '', verify: !!verify, via: via });
    }
    /* Direct: links tagged with this country. */
    links.forEach(function (l) {
      if (l && typeof l === 'object' && slug(l.country || l.destination || '') === target && target) {
        add(l, !l.id, 'country-tag');
      }
    });
    /* Indirect: destination notes for this country referencing a source. */
    var notes = Array.isArray(d.destination_notes) ? d.destination_notes : [];
    notes.forEach(function (n) {
      if (!n || typeof n !== 'object') return;
      if (slug(n.country || n.name || '') !== target || !target) return;
      if (n.source_id && byId[String(n.source_id)]) add(byId[String(n.source_id)], false, 'source_id');
      else if (n.source_id) out.push({ id: String(n.source_id), title: 'Unresolved source', url: '', verify: true, via: 'source_id-missing' });
      else if (n.source || n.source_url || n.reference) {
        var probe = String(n.source_url || n.source || n.reference).toLowerCase();
        var hit = links.filter(function (l) {
          return l && typeof l === 'object' &&
            (String(l.url || '').toLowerCase() === probe || String(l.title || '').toLowerCase() === probe);
        })[0];
        if (hit) add(hit, true, 'text-match');
        else out.push({ id: null, title: String(n.source || n.reference || n.source_url), url: String(n.source_url || ''), verify: true, via: 'text-only' });
      }
    });
    return out;
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function paintCountrySources() {
    try {
      var page = global.state && global.state.page;
      if (!page || page.indexOf('destination-') !== 0) return;
      if (page === 'destinations' || page === 'destination-location') return;
      var main = global.document && global.document.getElementById('main');
      if (!main || main.querySelector('#fishos-country-sources')) return;
      var country = page.slice('destination-'.length).replace(/-/g, ' ');
      var sources = countrySources(global.DATA || {}, country);
      if (!sources.length) return;
      var card = global.document.createElement('div');
      card.id = 'fishos-country-sources';
      card.className = 'card';
      card.innerHTML = '<h3>YOUR SOURCES</h3>' + sources.map(function (s) {
        var label = esc(s.title) + (s.verify ? ' <span class="tag">VERIFY</span>' : '');
        return '<div class="row"><div>' + (s.url
          ? '<a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' + label + '</a>'
          : label) + '<div class="meta">via ' + esc(s.via) + '</div></div></div>';
      }).join('');
      main.appendChild(card);
    } catch (e) { /* presentation only */ }
  }

  var api = { SCHEMA_CURRENT: SCHEMA_CURRENT, schemaCheck: schemaCheck, migrate: migrate,
    exportPayload: exportPayload, validateExport: validateExport, roundTrip: roundTrip,
    mockStore: mockStore, isolationChecklist: isolationChecklist,
    countrySources: countrySources, paintCountrySources: paintCountrySources };
  global.FishOSBackend = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;

  if (global.document && global.fishosRender725 && typeof global.fishosRender725.register === 'function') {
    global.fishosRender725.register({ after: paintCountrySources });
  }
})(typeof window !== 'undefined' ? window : globalThis);
