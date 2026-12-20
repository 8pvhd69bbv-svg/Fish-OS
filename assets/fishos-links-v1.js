/* Fish-OS V1.101: auto-link catch <-> pins <-> flies <-> gear <->
   trips <-> journal <-> locations.
   Additive layer only: records gain a `links` array of
   {coll,id,kind,via,at}; nothing is merged, renamed or deleted.
   proposeLinks() is pure; links apply only when high-confidence or
   explicitly confirmed in the Link Review preview. Dismissals live in
   DATA.field_settings.link_review.dismissed (account payload).
   ID backfill adds UUIDs to flies/locations/fish/journal/fly_recipes
   rows that lack one; existing ids are never overwritten.
   Core logic unit-tested in scripts/test-links-v1.mjs. */
(function (global) {
  'use strict';

  var COLLECTIONS = {
    journal: 'Catch / journal', map_pins: 'Pin', flies: 'Fly',
    rods: 'Gear', trips: 'Trip', locations: 'Location',
    fly_recipes: 'Recipe', fish: 'Fish'
  };
  var ID_BACKFILL = ['flies', 'locations', 'fish', 'journal', 'fly_recipes'];

  function asArray(x) { return Array.isArray(x) ? x : []; }
  /* Perf (V1.101): norm() was re-run per pair in proposeLinks
     (journal x 1,397 pins) with regexes — seconds of main-thread
     block per render on iPhone, page never settled. Memoize. */
  var normCache = new Map();
  function norm(s) {
    var raw = String(s == null ? '' : s);
    var hit = normCache.get(raw);
    if (hit !== undefined) return hit;
    var out = raw.toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
    if (normCache.size > 8000) normCache.clear();
    normCache.set(raw, out);
    return out;
  }
  function uuid() {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      var r = Math.random() * 16 | 0;
      return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
    });
  }

  /* Additive ID backfill. Returns {added, skipped} counts per collection.
     String rows and rows with an id are left exactly as they are. */
  function ensureIds(data, uuidFn) {
    var make = uuidFn || uuid;
    var report = {};
    ID_BACKFILL.forEach(function (coll) {
      var added = 0, skipped = 0;
      asArray(data && data[coll]).forEach(function (row) {
        if (!row || typeof row !== 'object') { skipped++; return; }
        if (row.id == null || String(row.id).trim() === '') { row.id = make(); added++; }
      });
      report[coll] = { added: added, skipped: skipped };
    });
    return report;
  }

  function labelOf(coll, row) {
    if (typeof row === 'string') return row;
    if (!row || typeof row !== 'object') return '';
    return String(row.name || row.title || row.fly_name || row.species ||
      row.place || row.location || row.water || row.id || '').trim();
  }
  function textFields(row, fields) {
    if (!row || typeof row !== 'object') return '';
    return fields.map(function (f) { return row[f] == null ? '' : String(row[f]); })
      .join(' \n ');
  }
  /* Whole-phrase mention: normalized needle inside normalized haystack
     on word boundaries, needle at least 3 chars to avoid noise. */
  var hayCache = new Map();
  function mentions(haystack, needle) {
    var n = norm(needle);
    if (n.length < 3) return false;
    var hay = hayCache.get(haystack);
    if (hay === undefined) {
      hay = ' ' + norm(haystack) + ' ';
      if (hayCache.size > 4000) hayCache.clear();
      hayCache.set(haystack, hay);
    }
    return hay.indexOf(' ' + n + ' ') >= 0;
  }
  function dateOf(row) {
    var raw = row && (row.date || row.caught_on || row.start_date || row.start || row.day);
    var t = raw ? Date.parse(raw) : NaN;
    return Number.isFinite(t) ? t : null;
  }
  function haversineKm(aLat, aLon, bLat, bLon) {
    var R = 6371, dLat = (bLat - aLat) * Math.PI / 180, dLon = (bLon - aLon) * Math.PI / 180;
    var s = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(aLat * Math.PI / 180) * Math.cos(bLat * Math.PI / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * R * Math.asin(Math.sqrt(s));
  }
  function coordsOf(row) {
    if (!row || typeof row !== 'object') return null;
    var lat = Number(row.lat != null ? row.lat : row.latitude);
    var lon = Number(row.lon != null ? row.lon : (row.lng != null ? row.lng : row.longitude));
    return (Number.isFinite(lat) && Number.isFinite(lon) && !(lat === 0 && lon === 0))
      ? { lat: lat, lon: lon } : null;
  }
  function alreadyLinked(row, coll, id) {
    return asArray(row && row.links).some(function (l) {
      return l && l.coll === coll && String(l.id) === String(id);
    });
  }
  function dismissedKeys(data) {
    var lr = data && data.field_settings && data.field_settings.link_review;
    return asArray(lr && lr.dismissed);
  }

  /* Pure proposal engine. Never mutates data. */
  function proposeLinks(data) {
    data = data || {};
    var dismissed = {};
    dismissedKeys(data).forEach(function (k) { dismissed[k] = true; });
    var proposals = [], seen = {};
    function add(fromColl, fromRow, toColl, toRow, kind, confidence, reason) {
      if (!fromRow || !toRow || fromRow.id == null || toRow.id == null) return;
      if (fromColl === toColl && String(fromRow.id) === String(toRow.id)) return;
      var key = fromColl + ':' + fromRow.id + '->' + toColl + ':' + toRow.id + ':' + kind;
      var rev = toColl + ':' + toRow.id + '->' + fromColl + ':' + fromRow.id + ':' + kind;
      if (seen[key] || seen[rev] || dismissed[key] || dismissed[rev]) return;
      if (alreadyLinked(fromRow, toColl, toRow.id) || alreadyLinked(toRow, fromColl, fromRow.id)) return;
      seen[key] = true;
      proposals.push({
        key: key, kind: kind, confidence: confidence, reason: reason,
        from: { coll: fromColl, id: String(fromRow.id), label: labelOf(fromColl, fromRow) },
        to: { coll: toColl, id: String(toRow.id), label: labelOf(toColl, toRow) }
      });
    }
    var journal = asArray(data.journal), pins = asArray(data.map_pins),
      flies = asArray(data.flies), gear = asArray(data.rods),
      trips = asArray(data.trips), locations = asArray(data.locations),
      recipes = asArray(data.fly_recipes), fish = asArray(data.fish);

    journal.forEach(function (entry) {
      if (!entry || typeof entry !== 'object') return;
      var dedicated = {
        fly: textFields(entry, ['fly', 'fly_name', 'pattern']),
        place: textFields(entry, ['location', 'place', 'water', 'spot']),
        species: textFields(entry, ['species', 'fish']),
        gear: textFields(entry, ['rod', 'gear', 'setup', 'reel'])
      };
      var notes = textFields(entry, ['notes', 'note', 'description', 'title', 'name']);
      flies.forEach(function (fly) {
        var n = labelOf('flies', fly);
        if (mentions(dedicated.fly, n)) add('journal', entry, 'flies', fly, 'caught-on', 'high', 'Fly named in the catch entry fly field');
        else if (mentions(notes, n)) add('journal', entry, 'flies', fly, 'caught-on', 'medium', 'Fly named in catch notes');
      });
      locations.forEach(function (loc) {
        var n = labelOf('locations', loc);
        if (mentions(dedicated.place, n)) add('journal', entry, 'locations', loc, 'caught-at', 'high', 'Location named in the catch entry place field');
        else if (mentions(notes, n)) add('journal', entry, 'locations', loc, 'caught-at', 'medium', 'Location named in catch notes');
      });
      pins.forEach(function (pin) {
        var n = labelOf('map_pins', pin);
        if (n && norm(n) !== 'unnamed pin' && mentions(dedicated.place, n)) {
          add('journal', entry, 'map_pins', pin, 'caught-at-pin', 'high', 'Pin named in the catch entry place field');
        } else if (n && norm(n) !== 'unnamed pin' && mentions(notes, n)) {
          add('journal', entry, 'map_pins', pin, 'caught-at-pin', 'medium', 'Pin named in catch notes');
        }
      });
      gear.forEach(function (rod) {
        var n = labelOf('rods', rod);
        if (mentions(dedicated.gear, n)) add('journal', entry, 'rods', rod, 'caught-with', 'high', 'Gear named in the catch entry gear field');
        else if (mentions(notes, n)) add('journal', entry, 'rods', rod, 'caught-with', 'medium', 'Gear named in catch notes');
      });
      fish.forEach(function (sp) {
        var n = labelOf('fish', sp);
        if (mentions(dedicated.species, n)) add('journal', entry, 'fish', sp, 'species', 'high', 'Species named in the catch entry species field');
      });
      var when = dateOf(entry);
      if (when != null) {
        trips.forEach(function (trip) {
          var start = dateOf(trip);
          var endRaw = trip && (trip.end_date || trip.end);
          var end = endRaw ? Date.parse(endRaw) : start;
          if (start == null || !Number.isFinite(end)) return;
          var day = 86400000;
          if (when >= start - day && when <= end + day) {
            var placeHit = locations.some(function (loc) {
              return mentions(dedicated.place, labelOf('locations', loc)) &&
                mentions(textFields(trip, ['place', 'location', 'name', 'title', 'destination']), labelOf('locations', loc));
            });
            add('journal', entry, 'trips', trip, 'on-trip',
              placeHit ? 'high' : 'medium',
              placeHit ? 'Catch date inside trip dates and same location named'
                       : 'Catch date inside trip dates');
          }
        });
      }
    });

    recipes.forEach(function (recipe) {
      var n = labelOf('fly_recipes', recipe);
      flies.forEach(function (fly) {
        if (norm(labelOf('flies', fly)) && norm(labelOf('flies', fly)) === norm(n)) {
          add('fly_recipes', recipe, 'flies', fly, 'recipe-for', 'high', 'Recipe name matches pattern name exactly');
        }
      });
    });

    trips.forEach(function (trip) {
      var text = textFields(trip, ['place', 'location', 'name', 'title', 'destination', 'notes']);
      locations.forEach(function (loc) {
        if (mentions(text, labelOf('locations', loc))) {
          add('trips', trip, 'locations', loc, 'trip-to', 'high', 'Location named on the trip');
        }
      });
      pins.forEach(function (pin) {
        var n = labelOf('map_pins', pin);
        if (n && norm(n) !== 'unnamed pin' && mentions(text, n)) {
          add('trips', trip, 'map_pins', pin, 'trip-pin', 'medium', 'Pin named on the trip');
        }
      });
    });

    pins.forEach(function (pin) {
      var pc = coordsOf(pin);
      locations.forEach(function (loc) {
        var n = labelOf('locations', loc);
        if (n && norm(n) === norm(labelOf('map_pins', pin)) && norm(n) !== 'unnamed pin') {
          add('map_pins', pin, 'locations', loc, 'pin-at', 'high', 'Pin and location share a name');
          return;
        }
        var lc = coordsOf(loc);
        if (pc && lc && haversineKm(pc.lat, pc.lon, lc.lat, lc.lon) <= 2) {
          add('map_pins', pin, 'locations', loc, 'pin-at', 'medium', 'Pin within 2 km of the location');
        }
      });
    });

    var rank = { high: 0, medium: 1 };
    proposals.sort(function (a, b) {
      return rank[a.confidence] - rank[b.confidence] || a.key.localeCompare(b.key);
    });
    return proposals;
  }

  function findRow(data, coll, id) {
    return asArray(data && data[coll]).find(function (r) {
      return r && typeof r === 'object' && String(r.id) === String(id);
    }) || null;
  }

  /* Apply only high-confidence proposals or keys the owner confirmed.
     Additive `links` arrays both ways; no merges, no deletes. */
  function applyLinks(data, proposals, confirmedKeys, now) {
    var confirmed = {};
    asArray(confirmedKeys).forEach(function (k) { confirmed[k] = true; });
    var applied = [], skipped = [];
    asArray(proposals).forEach(function (p) {
      if (p.confidence !== 'high' && !confirmed[p.key]) { skipped.push(p.key); return; }
      var from = findRow(data, p.from.coll, p.from.id);
      var to = findRow(data, p.to.coll, p.to.id);
      if (!from || !to) { skipped.push(p.key); return; }
      var at = new Date(now || Date.now()).toISOString();
      if (!Array.isArray(from.links)) from.links = [];
      if (!Array.isArray(to.links)) to.links = [];
      if (!alreadyLinked(from, p.to.coll, p.to.id)) {
        from.links.push({ coll: p.to.coll, id: p.to.id, kind: p.kind, via: 'link-review', at: at });
      }
      if (!alreadyLinked(to, p.from.coll, p.from.id)) {
        to.links.push({ coll: p.from.coll, id: p.from.id, kind: p.kind, via: 'link-review', at: at });
      }
      applied.push(p.key);
    });
    return { applied: applied, skipped: skipped };
  }

  function dismissLinks(data, keys) {
    if (!data.field_settings || typeof data.field_settings !== 'object') data.field_settings = {};
    if (!data.field_settings.link_review || typeof data.field_settings.link_review !== 'object') {
      data.field_settings.link_review = { dismissed: [] };
    }
    var list = data.field_settings.link_review.dismissed;
    if (!Array.isArray(list)) list = data.field_settings.link_review.dismissed = [];
    asArray(keys).forEach(function (k) { if (list.indexOf(k) < 0) list.push(k); });
    return list.length;
  }

  /* Linked cards data: everything linked to one record, with labels. */
  function linkedFor(data, coll, id) {
    var row = findRow(data, coll, id);
    if (!row) return [];
    return asArray(row.links).map(function (l) {
      var target = findRow(data, l.coll, l.id);
      return {
        coll: l.coll, id: String(l.id), kind: l.kind || '',
        collectionLabel: COLLECTIONS[l.coll] || l.coll,
        label: target ? labelOf(l.coll, target) : '(record not found)'
      };
    });
  }
  function linkCounts(data) {
    var counts = { recordsWithLinks: 0, totalLinks: 0 };
    Object.keys(COLLECTIONS).forEach(function (coll) {
      asArray(data && data[coll]).forEach(function (row) {
        var n = asArray(row && row.links).length;
        if (n) { counts.recordsWithLinks++; counts.totalLinks += n; }
      });
    });
    counts.totalLinks = Math.round(counts.totalLinks / 2); // stored both ways
    return counts;
  }

  var api = {
    COLLECTIONS: COLLECTIONS, ID_BACKFILL: ID_BACKFILL, norm: norm,
    ensureIds: ensureIds, proposeLinks: proposeLinks, applyLinks: applyLinks,
    dismissLinks: dismissLinks, linkedFor: linkedFor, linkCounts: linkCounts,
    labelOf: labelOf, mentions: mentions, haversineKm: haversineKm
  };
  global.FishLinks = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;

  /* ---- UI (browser only) ---- */
  if (typeof document === 'undefined') return;
  var E = function (v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  function signedIn() {
    return !!(global.state && global.state.profile && global.state.profile.loggedIn);
  }
  function persist() { if (typeof global.persistData === 'function') global.persistData(); }
  function rerender() { if (typeof global.render === 'function') global.render(); }

  function injectCss() {
    if (document.getElementById('fishos-links-css')) return;
    var s = document.createElement('style');
    s.id = 'fishos-links-css';
    s.textContent =
      '.fl-row{display:flex;gap:10px;align-items:flex-start;padding:10px 0;border-bottom:1px solid rgba(127,127,127,.25)}' +
      '.fl-row input[type=checkbox]{width:24px;height:24px;flex:none;margin-top:2px}' +
      '.fl-btn{min-height:44px;padding:10px 16px}' +
      '@media (max-width:799px){.fl-row{flex-wrap:wrap}.fl-btn{width:100%;min-height:48px}' +
      '.fl-toolbar{display:flex;flex-direction:column;gap:8px}}';
    document.head.appendChild(s);
  }

  function renderPage() {
    if (!global.state || global.state.page !== 'link-review') return false;
    injectCss();
    var main = document.getElementById('main');
    if (!main) return true;
    if (typeof global.side === 'function') global.side();
    if (typeof global.mobile === 'function') global.mobile();
    var data = global.DATA || {};
    var proposals = proposeLinks(data);
    var counts = linkCounts(data);
    var high = proposals.filter(function (p) { return p.confidence === 'high'; }).length;
    var body =
      '<p class="muted">Fish-OS scans your catch journal, pins, flies, gear, trips, ' +
      'locations and recipes for matches — a fly named in a catch entry, a catch dated ' +
      'inside a trip, a pin sitting on a location. Nothing links itself silently: ' +
      'high-confidence matches come pre-checked, the rest wait for your tick. ' +
      'Applying only adds a link between records; nothing is merged or deleted. ' +
      'Dismissed suggestions stay dismissed.</p>' +
      (signedIn() ? '' : '<div class="notice"><b>Sign in to apply links.</b> ' +
        'Signed out this preview is read-only. <button class="btn gold fl-btn" type="button" ' +
        'onclick="go(\'account\')">SIGN IN</button></div>') +
      '<p class="muted small">' + proposals.length + ' suggested link(s) · ' + high +
      ' high-confidence · ' + counts.totalLinks + ' link(s) already applied across ' +
      counts.recordsWithLinks + ' record(s).</p>' +
      '<div class="toolbar fl-toolbar">' +
      '<button class="btn gold fl-btn" id="fl-apply" type="button">APPLY CHECKED LINKS</button>' +
      '<button class="btn fl-btn" id="fl-dismiss" type="button">DISMISS CHECKED</button>' +
      '<button class="btn fl-btn" id="fl-ids" type="button">BACKFILL MISSING IDS</button></div>' +
      '<p class="muted small" id="fl-status" role="status"></p>';
    if (!proposals.length) {
      body += '<div class="card"><h3>No suggested links right now</h3>' +
        '<p class="muted">Either everything matchable is already linked or dismissed, ' +
        'or records are missing ids/names to match on. Backfill missing ids, then check again.</p></div>';
    } else {
      body += '<section class="card"><h3>Link preview</h3>' + proposals.map(function (p) {
        return '<label class="fl-row"><input type="checkbox" data-fl-key="' + E(p.key) + '"' +
          (p.confidence === 'high' ? ' checked' : '') + '><span>' +
          '<span class="tag">' + E(p.confidence.toUpperCase()) + '</span> ' +
          '<b>' + E(COLLECTIONS[p.from.coll] || p.from.coll) + ':</b> ' + E(p.from.label || p.from.id) +
          ' &harr; <b>' + E(COLLECTIONS[p.to.coll] || p.to.coll) + ':</b> ' + E(p.to.label || p.to.id) +
          '<br><span class="muted small">' + E(p.kind) + ' — ' + E(p.reason) + '</span></span></label>';
      }).join('') + '</section>';
    }
    main.innerHTML = (typeof global.shell === 'function'
      ? global.shell('Link Review', 'Suggested links between your records — you approve every one.', body)
      : body);
    var checked = function () {
      return Array.prototype.map.call(
        main.querySelectorAll('[data-fl-key]:checked'),
        function (el) { return el.getAttribute('data-fl-key'); });
    };
    var status = function (t) {
      var el = document.getElementById('fl-status'); if (el) el.textContent = t;
    };
    var bind = function (id, fn) { var el = document.getElementById(id); if (el) el.onclick = fn; };
    bind('fl-apply', function () {
      if (!signedIn()) { status('Sign in first — links save to your account.'); return; }
      var keys = checked();
      var result = applyLinks(global.DATA, proposeLinks(global.DATA), keys);
      persist(); status('Applied ' + result.applied.length + ' link(s).');
      setTimeout(rerender, 500);
    });
    bind('fl-dismiss', function () {
      if (!signedIn()) { status('Sign in first — dismissals save to your account.'); return; }
      dismissLinks(global.DATA, checked());
      persist(); status('Dismissed. Those suggestions will not come back.');
      setTimeout(rerender, 500);
    });
    bind('fl-ids', function () {
      if (!signedIn()) { status('Sign in first — ids save to your account.'); return; }
      var report = ensureIds(global.DATA);
      persist();
      status('IDs added: ' + ID_BACKFILL.map(function (c) {
        return c + ' +' + report[c].added;
      }).join(', ') + '. Existing ids untouched.');
      setTimeout(rerender, 800);
    });
    return true;
  }

  function after() {
    if (!global.state) return;
    injectCss();
    var side = document.getElementById('side');
    if (side && !document.getElementById('fl-nav')) {
      var item = document.createElement('button');
      item.id = 'fl-nav';
      item.className = 'nav' + (global.state.page === 'link-review' ? ' active' : '');
      item.type = 'button';
      item.dataset.route = 'link-review';
      item.innerHTML = '<span>Link Review</span>';
      item.onclick = function () { global.go('link-review'); };
      side.appendChild(item);
    }
    var main = document.getElementById('main');
    if (!main || document.getElementById('fl-entry')) return;
    if (['journal', 'trips', 'locations', 'maps', 'fly-patterns', 'home']
        .indexOf(global.state.page) < 0) return;
    var counts = linkCounts(global.DATA || {});
    var card = document.createElement('section');
    card.id = 'fl-entry';
    card.className = 'card';
    card.style.cssText = 'margin:14px 0;border:1px solid rgba(232,182,76,.65)';
    card.innerHTML = '<div class="toolbar"><h3 style="margin:0">Linked Records</h3>' +
      '<button class="btn gold fl-btn" id="fl-entry-btn" type="button">OPEN LINK REVIEW</button></div>' +
      '<p class="muted small" id="fl-entry-counts">' + counts.totalLinks +
      ' link(s) applied · counting suggestions… ' +
      'Catch, pins, flies, gear, trips, journal and locations cross-link only when you confirm.</p>';
    main.appendChild(card);
    /* Perf (V1.101): proposal scan is O(journal x pins); never run it
       synchronously in render. Idle-defer + fingerprint cache. */
    var fp = ['journal','map_pins','flies','rods','trips','locations',
      'fly_recipes','fish'].map(function (c) {
        return asArray((global.DATA || {})[c]).length; }).join('/') +
      ':' + counts.totalLinks + ':' +
      dismissedKeys(global.DATA || {}).length;
    var fill = function () {
      var el = document.getElementById('fl-entry-counts');
      if (!el) return;
      var n;
      if (after._fp === fp && after._n != null) n = after._n;
      else { n = proposeLinks(global.DATA || {}).length;
        after._fp = fp; after._n = n; }
      el.textContent = counts.totalLinks + ' link(s) applied · ' + n +
        ' suggestion(s) waiting for your approval. Catch, pins, flies, ' +
        'gear, trips, journal and locations cross-link only when you confirm.';
    };
    if (typeof global.requestIdleCallback === 'function') {
      global.requestIdleCallback(fill, { timeout: 2000 });
    } else setTimeout(fill, 50);
    document.getElementById('fl-entry-btn').onclick = function () { global.go('link-review'); };
  }

  if (global.fishosRender725 && typeof global.fishosRender725.register === 'function') {
    global.fishosRender725.register({ render: renderPage, after: after });
  }
})(typeof window !== 'undefined' ? window : globalThis);
