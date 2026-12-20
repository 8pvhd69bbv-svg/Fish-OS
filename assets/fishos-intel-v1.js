/* Fish-OS V1.101: hatch / weather intel.
   Three clearly-labeled sources, never blended:
   1) GENERAL seasonal hatch reference by region + species group —
      textbook timing, labeled general, not local intel.
   2) YOUR journal — derived only from your own catch entries.
   3) LIVE weather/flow — NWS (api.weather.gov) + USGS
      (waterservices.usgs.gov), both already in the CSP connect-src;
      no new host added. Responses cache with a timestamp; offline or
      failed refresh shows the cached copy marked STALE.
   Core logic pure + unit-tested (scripts/test-intel-v1.mjs). */
(function (global) {
  'use strict';

  function asArray(x) { return Array.isArray(x) ? x : []; }
  function norm(s) {
    return String(s == null ? '' : s).toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
  }

  /* General reference only. Months are typical windows, not promises;
     elevation, water temperature and year shift everything. */
  var HATCH_REFERENCE = [
    { region: 'Pacific Northwest', species: 'trout', insect: 'Blue-winged olive', months: [2, 3, 4, 9, 10, 11], note: 'Overcast afternoons; small dries and emergers.' },
    { region: 'Pacific Northwest', species: 'trout', insect: 'March brown', months: [3, 4, 5], note: 'Midday emergence on freestone rivers.' },
    { region: 'Pacific Northwest', species: 'trout', insect: 'Salmonfly / golden stone', months: [5, 6], note: 'Big dries tight to banks as runoff drops.' },
    { region: 'Pacific Northwest', species: 'trout', insect: 'Caddis (evening)', months: [5, 6, 7, 8, 9], note: 'Last-light dry and soft-hackle swing.' },
    { region: 'Pacific Northwest', species: 'steelhead', insect: 'Winter swing (no hatch)', months: [12, 1, 2, 3], note: 'Intruders/leech patterns on the swing; water temp drives activity.' },
    { region: 'Pacific Northwest', species: 'steelhead', insect: 'Summer dry-fly window', months: [7, 8, 9, 10], note: 'Skated dries early/late when water is warm enough.' },
    { region: 'Rockies', species: 'trout', insect: 'Midge', months: [1, 2, 3, 11, 12], note: 'Tailwater winter staple; tiny dries midday.' },
    { region: 'Rockies', species: 'trout', insect: 'Blue-winged olive', months: [3, 4, 5, 9, 10], note: 'Spring and fall; cloudy days best.' },
    { region: 'Rockies', species: 'trout', insect: 'Salmonfly', months: [5, 6, 7], note: 'Moves upstream as water warms; banks and seams.' },
    { region: 'Rockies', species: 'trout', insect: 'PMD', months: [6, 7, 8], note: 'Late-morning emergence; spinner fall evenings.' },
    { region: 'Rockies', species: 'trout', insect: 'Trico', months: [7, 8, 9], note: 'Early morning spinner falls on smooth water.' },
    { region: 'Rockies', species: 'trout', insect: 'Terrestrials (hopper/ant/beetle)', months: [7, 8, 9], note: 'Windy afternoons, grassy banks.' },
    { region: 'Midwest / Great Lakes', species: 'trout', insect: 'Hendrickson', months: [4, 5], note: 'Afternoon emergence; spinner fall at dusk.' },
    { region: 'Midwest / Great Lakes', species: 'trout', insect: 'Hexagenia', months: [6, 7], note: 'After-dark big dry on silt-bottom rivers.' },
    { region: 'Midwest / Great Lakes', species: 'steelhead', insect: 'Fall/winter swing', months: [10, 11, 12, 1, 2, 3, 4], note: 'Egg and nymph rigs; flow bumps move fish.' },
    { region: 'Northeast', species: 'trout', insect: 'Hendrickson', months: [4, 5], note: 'First major dry-fly hatch of spring.' },
    { region: 'Northeast', species: 'trout', insect: 'Green drake', months: [5, 6], note: 'Evening emergence; big dries.' },
    { region: 'Northeast', species: 'trout', insect: 'Isonychia', months: [6, 7, 8, 9], note: 'Evening duns and spinners.' },
    { region: 'Southeast', species: 'trout', insect: 'Blue quill / quill gordon', months: [2, 3, 4], note: 'Early spring mountain streams.' },
    { region: 'Southeast', species: 'bass', insect: 'Topwater window', months: [4, 5, 6, 7, 8, 9], note: 'Dawn/dusk poppers as water warms.' },
    { region: 'Alaska', species: 'salmon', insect: 'Sockeye / king window', months: [6, 7], note: 'Run timing varies by river and year — check local counts.' },
    { region: 'Alaska', species: 'trout', insect: 'Egg / flesh window', months: [8, 9, 10], note: 'Rainbows behind spawning salmon.' },
    { region: 'Southwest', species: 'trout', insect: 'Midge + BWO (tailwaters)', months: [1, 2, 3, 4, 10, 11, 12], note: 'Winter tailwater dry-fly fishing.' },
    { region: 'Southwest', species: 'bass', insect: 'Topwater window', months: [3, 4, 5, 6, 9, 10], note: 'Avoid midday heat; dawn/dusk.' }
  ];
  var REGIONS = [];
  HATCH_REFERENCE.forEach(function (h) {
    if (REGIONS.indexOf(h.region) < 0) REGIONS.push(h.region);
  });

  function hatchFor(opts) {
    opts = opts || {};
    var month = Number(opts.month) || (new Date().getMonth() + 1);
    return HATCH_REFERENCE.filter(function (h) {
      if (opts.region && norm(h.region) !== norm(opts.region)) return false;
      if (opts.species && norm(h.species) !== norm(opts.species)) return false;
      return h.months.indexOf(month) >= 0;
    }).map(function (h) {
      return Object.assign({}, h, { source: 'general-reference', month: month });
    });
  }

  /* Your journal only: counts by month/species/fly/place. No entries,
     no claims — returns empty tallies the UI labels as such. */
  function journalIntel(journal, opts) {
    opts = opts || {};
    var month = opts.month ? Number(opts.month) : null;
    var bySpecies = {}, byFly = {}, byPlace = {}, total = 0, dated = 0;
    asArray(journal).forEach(function (e) {
      if (!e || typeof e !== 'object') return;
      var t = Date.parse(e.date || e.caught_on || '');
      if (month) {
        if (!Number.isFinite(t) || new Date(t).getUTCMonth() + 1 !== month) return;
      }
      total++;
      if (Number.isFinite(t)) dated++;
      var sp = String(e.species || e.fish || '').trim();
      var fly = String(e.fly || e.fly_name || e.pattern || '').trim();
      var place = String(e.location || e.place || e.water || '').trim();
      if (sp) bySpecies[sp] = (bySpecies[sp] || 0) + 1;
      if (fly) byFly[fly] = (byFly[fly] || 0) + 1;
      if (place) byPlace[place] = (byPlace[place] || 0) + 1;
    });
    function top(map, n) {
      return Object.keys(map).map(function (k) { return { name: k, count: map[k] }; })
        .sort(function (a, b) { return b.count - a.count || a.name.localeCompare(b.name); })
        .slice(0, n || 5);
    }
    return {
      source: 'your-journal', month: month, entries: total, datedEntries: dated,
      topSpecies: top(bySpecies), topFlies: top(byFly), topPlaces: top(byPlace)
    };
  }

  function parseNwsPeriods(json) {
    var periods = json && json.properties && json.properties.periods;
    return asArray(periods).map(function (p) {
      return {
        name: String(p.name || ''), start: p.startTime || '', end: p.endTime || '',
        tempF: Number.isFinite(Number(p.temperature)) ? Number(p.temperature) : null,
        wind: String(p.windSpeed || ''), short: String(p.shortForecast || ''),
        precipChance: p.probabilityOfPrecipitation &&
          Number.isFinite(Number(p.probabilityOfPrecipitation.value))
          ? Number(p.probabilityOfPrecipitation.value) : null,
        isDaytime: !!p.isDaytime
      };
    });
  }
  /* USGS instantaneous values: parameterCd 00060 flow cfs, 00010 temp C. */
  function parseUsgsIv(json) {
    /* Modern Water Data API GeoJSON (legacy WaterServices degrading). */
    if (json && Array.isArray(json.features)) {
      var out2 = { flowCfs: null, tempC: null, flowTrend: null, at: null };
      json.features.forEach(function (f) {
        var pr = f.properties || {}, v = Number(pr.value);
        if (!Number.isFinite(v)) return;
        if (pr.parameter_code === '00060') { out2.flowCfs = v; out2.at = pr.time; }
        if (pr.parameter_code === '00010') { out2.tempC = v; out2.at = out2.at || pr.time; }
      });
      return out2;
    }
    var series = json && json.value && json.value.timeSeries;
    var out = { flowCfs: null, tempC: null, flowTrend: null, at: null };
    asArray(series).forEach(function (s) {
      var code = s.variable && s.variable.variableCode && s.variable.variableCode[0] &&
        s.variable.variableCode[0].value;
      var vals = asArray(s.values && s.values[0] && s.values[0].value)
        .map(function (v) { return { v: Number(v.value), at: v.dateTime }; })
        .filter(function (v) { return Number.isFinite(v.v) && v.v > -999999; });
      if (!vals.length) return;
      var last = vals[vals.length - 1];
      if (code === '00060') {
        out.flowCfs = last.v; out.at = last.at;
        if (vals.length > 1) {
          var prev = vals[Math.max(0, vals.length - 9)].v; // ~2h back at 15-min cadence
          var pct = prev ? (last.v - prev) / prev * 100 : 0;
          out.flowTrend = pct > 5 ? 'rising' : (pct < -5 ? 'falling' : 'stable');
          out.flowChangePct = Math.round(pct * 10) / 10;
        }
      }
      if (code === '00010') { out.tempC = last.v; out.at = out.at || last.at; }
    });
    return out;
  }

  /* Bite windows: transparent scoring, reasons always attached.
     Inputs are already-fetched/parsed data — this stays pure. */
  function biteWindows(input) {
    input = input || {};
    var periods = asArray(input.periods);
    var flow = input.flow || {};
    var windows = [];
    periods.slice(0, 8).forEach(function (p) {
      var score = 50, reasons = [];
      var hour = p.start ? new Date(p.start).getHours() : null;
      if (hour != null && ((hour >= 5 && hour <= 9) || (hour >= 17 && hour <= 21))) {
        score += 15; reasons.push('low-light hours');
      }
      if (p.tempF != null) {
        if (p.tempF >= 45 && p.tempF <= 75) { score += 10; reasons.push('comfortable air temp ' + p.tempF + '°F'); }
        else if (p.tempF < 32) { score -= 15; reasons.push('below freezing air'); }
        else if (p.tempF > 90) { score -= 15; reasons.push('hot air ' + p.tempF + '°F'); }
      }
      if (p.precipChance != null) {
        if (p.precipChance >= 70) { score -= 10; reasons.push('likely rain (' + p.precipChance + '%)'); }
        else if (p.precipChance >= 30 && p.precipChance <= 60) {
          score += 5; reasons.push('cloud/rain chance can spark hatches');
        }
      }
      if (/thunder/i.test(p.short)) { score -= 30; reasons.push('thunderstorms — stay off the water'); }
      windows.push({
        name: p.name, start: p.start, score: Math.max(0, Math.min(100, score)),
        reasons: reasons, short: p.short
      });
    });
    var flowNote = null;
    if (flow.flowCfs != null) {
      flowNote = 'Flow ' + flow.flowCfs + ' cfs' +
        (flow.flowTrend ? ', ' + flow.flowTrend +
          (flow.flowChangePct != null ? ' (' + flow.flowChangePct + '% recent)' : '') : '') +
        (flow.flowTrend === 'rising' ? ' — rising water usually fishes harder and dirtier'
          : flow.flowTrend === 'falling' ? ' — dropping water often turns fish on'
          : flow.flowTrend === 'stable' ? ' — stable flow, fish hold predictable lies' : '');
    }
    var tempNote = null;
    if (flow.tempC != null) {
      var f = Math.round(flow.tempC * 9 / 5 + 32);
      tempNote = 'Water ' + flow.tempC + '°C (' + f + '°F)' +
        (f < 42 ? ' — cold; slow, deep presentations' :
         f <= 62 ? ' — prime trout range' :
         f <= 68 ? ' — warm; fish early/late, handle fish fast' :
         ' — too warm for trout; fish elsewhere or at dawn');
    }
    windows.sort(function (a, b) { return b.score - a.score; });
    return { windows: windows, flowNote: flowNote, tempNote: tempNote };
  }

  /* Cache with timestamps. store is any {getItem,setItem} (scoped facade
     in browser, a stub in tests). Stale = older than ttl or refresh failed. */
  var CACHE_KEY = 'fishos_intel_cache_v1';
  function readCache(store) {
    try { return JSON.parse(store.getItem(CACHE_KEY) || 'null'); } catch (e) { return null; }
  }
  function cacheAgeMs(entry, now) {
    return entry && entry.fetchedAt ? (now || Date.now()) - entry.fetchedAt : Infinity;
  }
  function isStale(entry, ttlMs, now) {
    return !entry || cacheAgeMs(entry, now) > (ttlMs || 3600000);
  }
  function saveCache(store, payload, now) {
    var entry = { fetchedAt: now || Date.now(), payload: payload };
    try { store.setItem(CACHE_KEY, JSON.stringify(entry)); } catch (e) { /* full/blocked: live data still shows */ }
    return entry;
  }
  /* fetchFn(url)->Promise<json>. On any failure returns cached copy
     flagged stale instead of throwing, so offline still shows intel. */
  function fetchIntel(opts) {
    var store = opts.store, fetchFn = opts.fetchFn, now = opts.now || Date.now();
    var cached = readCache(store);
    var jobs = [];
    if (opts.lat != null && opts.lon != null) {
      jobs.push(fetchFn('https://api.weather.gov/points/' + opts.lat + ',' + opts.lon)
        .then(function (p) {
          var url = p && p.properties && p.properties.forecast;
          if (!url) throw new Error('No NWS forecast for that point');
          return fetchFn(url);
        })
        .then(function (f) { return { periods: parseNwsPeriods(f) }; }));
    }
    if (opts.usgs) {
      jobs.push(fetchFn('https://api.waterdata.usgs.gov/ogcapi/v1/collections/latest-continuous/items?f=json&monitoring_location_id=USGS-' +
        encodeURIComponent(opts.usgs))
        .then(function (j) { return { flow: parseUsgsIv(j) }; }));
    }
    if (!jobs.length) {
      return Promise.resolve(cached
        ? { payload: cached.payload, fetchedAt: cached.fetchedAt, stale: true, offline: true }
        : { payload: null, fetchedAt: null, stale: true, offline: true });
    }
    return Promise.all(jobs).then(function (parts) {
      var payload = {};
      parts.forEach(function (p) { Object.assign(payload, p); });
      var entry = saveCache(store, payload, now);
      return { payload: payload, fetchedAt: entry.fetchedAt, stale: false, offline: false };
    }).catch(function () {
      return cached
        ? { payload: cached.payload, fetchedAt: cached.fetchedAt, stale: true, offline: true }
        : { payload: null, fetchedAt: null, stale: true, offline: true };
    });
  }

  var api = {
    HATCH_REFERENCE: HATCH_REFERENCE, REGIONS: REGIONS, hatchFor: hatchFor,
    journalIntel: journalIntel, parseNwsPeriods: parseNwsPeriods,
    parseUsgsIv: parseUsgsIv, biteWindows: biteWindows,
    readCache: readCache, saveCache: saveCache, isStale: isStale,
    cacheAgeMs: cacheAgeMs, fetchIntel: fetchIntel, CACHE_KEY: CACHE_KEY
  };
  global.FishIntel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;

  /* ---- UI (browser only) ---- */
  if (typeof document === 'undefined') return;
  var E = function (v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var ui = { region: 'Pacific Northwest', species: 'trout', live: null, busy: false };

  function injectCss() {
    if (document.getElementById('fishos-intel-css')) return;
    var s = document.createElement('style');
    s.id = 'fishos-intel-css';
    s.textContent =
      '.fi-btn{min-height:44px;padding:10px 16px}' +
      '.fi-controls{display:flex;gap:8px;flex-wrap:wrap}.fi-controls select{min-height:44px}' +
      '@media (max-width:799px){.fi-btn{width:100%;min-height:48px}' +
      '.fi-controls{flex-direction:column}.fi-controls select{width:100%}}';
    document.head.appendChild(s);
  }
  function store() {
    /* Scoped account facade only — never raw web storage. */
    if (global.fishStorage) return global.fishStorage;
    var mem = {};
    return { getItem: function (k) { return mem[k] || null; },
      setItem: function (k, v) { mem[k] = String(v); } };
  }
  function fieldCfg() {
    var fs = (global.DATA && global.DATA.field_settings) || {};
    var local = {};
    try { local = JSON.parse(store().getItem('fishos_field_settings') || '{}'); } catch (e) {}
    return {
      usgs: fs.usgs || local.usgs || '',
      lat: fs.lat || local.lat || '', lon: fs.lon || local.lon || ''
    };
  }
  function cardHtml() {
    var month = new Date().getMonth() + 1;
    var monthName = new Date().toLocaleString(undefined, { month: 'long' });
    var hatches = hatchFor({ region: ui.region, species: ui.species, month: month });
    var journal = journalIntel(global.DATA && global.DATA.journal, { month: month });
    var html = '<div class="toolbar"><h3 style="margin:0">Hatch &amp; Weather Intel</h3></div>' +
      '<p class="muted small">How this works: <b>general reference</b> is textbook seasonal ' +
      'timing by region — a starting guess, not local intel. <b>Your journal</b> is derived ' +
      'only from your own catch entries. <b>Live</b> weather/flow comes from NWS + USGS for ' +
      'your configured field-data spot, cached with a timestamp; offline it shows the last ' +
      'copy marked STALE.</p>' +
      '<div class="fi-controls">' +
      '<select id="fi-region" aria-label="Region">' + REGIONS.map(function (r) {
        return '<option' + (r === ui.region ? ' selected' : '') + '>' + E(r) + '</option>';
      }).join('') + '</select>' +
      '<select id="fi-species" aria-label="Species group">' +
      ['trout', 'steelhead', 'salmon', 'bass'].map(function (sp) {
        return '<option' + (sp === ui.species ? ' selected' : '') + '>' + E(sp) + '</option>';
      }).join('') + '</select>' +
      '<button class="btn gold fi-btn" id="fi-refresh" type="button">' +
      (ui.busy ? 'LOADING…' : 'REFRESH LIVE WEATHER / FLOW') + '</button></div>' +
      '<h4>General reference — ' + E(ui.region) + ' ' + E(ui.species) + ', ' + E(monthName) + '</h4>' +
      (hatches.length ? hatches.map(function (h) {
        return '<div class="row"><div><b>' + E(h.insect) + '</b> <span class="muted small">' +
          E(h.note) + '</span></div><span class="tag">GENERAL</span></div>';
      }).join('') : '<p class="muted">No general-reference entries for this combo this month.</p>') +
      '<h4>Your journal — ' + E(monthName) + ' entries</h4>' +
      (journal.entries
        ? '<p class="muted small">' + journal.entries + ' entr(ies) this month across all years.' +
          (journal.topFlies.length ? ' Top flies: ' + journal.topFlies.map(function (f) {
            return E(f.name) + ' ×' + f.count; }).join(', ') + '.' : '') +
          (journal.topSpecies.length ? ' Species: ' + journal.topSpecies.map(function (f) {
            return E(f.name) + ' ×' + f.count; }).join(', ') + '.' : '') +
          (journal.topPlaces.length ? ' Places: ' + journal.topPlaces.map(function (f) {
            return E(f.name) + ' ×' + f.count; }).join(', ') + '.' : '') + '</p>'
        : '<p class="muted">No journal entries dated in ' + E(monthName) +
          ' yet — this section fills in from your own catches, nothing is invented.</p>');
    if (ui.live && ui.live.payload) {
      var bite = biteWindows(ui.live.payload);
      var when = ui.live.fetchedAt ? new Date(ui.live.fetchedAt).toLocaleString() : 'unknown';
      html += '<h4>Live bite windows</h4><p class="muted small">Fetched ' + E(when) +
        (ui.live.stale ? ' <span class="tag">STALE — offline or refresh failed</span>' : '') + '</p>' +
        (bite.flowNote ? '<p>' + E(bite.flowNote) + '</p>' : '') +
        (bite.tempNote ? '<p>' + E(bite.tempNote) + '</p>' : '') +
        bite.windows.slice(0, 4).map(function (w) {
          return '<div class="row"><div><b>' + E(w.name) + '</b> <span class="muted small">' +
            E(w.short) + (w.reasons.length ? ' — ' + E(w.reasons.join('; ')) : '') +
            '</span></div><span class="tag">' + w.score + '/100</span></div>';
        }).join('');
    } else {
      var cfg = fieldCfg();
      html += '<p class="muted small">' + ((cfg.lat && cfg.lon) || cfg.usgs
        ? 'Tap REFRESH LIVE for NWS forecast + USGS flow/temp bite windows.'
        : 'Set a latitude/longitude or USGS gauge in Field Data settings to enable live intel.') + '</p>';
    }
    return html;
  }
  function paint() {
    var card = document.getElementById('fi-card');
    if (!card) return;
    card.innerHTML = cardHtml();
    var region = document.getElementById('fi-region');
    var species = document.getElementById('fi-species');
    if (region) region.onchange = function () { ui.region = region.value; paint(); };
    if (species) species.onchange = function () { ui.species = species.value; paint(); };
    var btn = document.getElementById('fi-refresh');
    if (btn) btn.onclick = function () {
      var cfg = fieldCfg();
      ui.busy = true; paint();
      fetchIntel({
        store: store(), lat: cfg.lat || null, lon: cfg.lon || null,
        usgs: cfg.usgs || null,
        fetchFn: function (url) {
          return fetch(url).then(function (r) {
            if (!r.ok) throw new Error('HTTP ' + r.status);
            return r.json();
          });
        }
      }).then(function (result) {
        ui.live = result; ui.busy = false; paint();
      });
    };
  }
  function after() {
    if (!global.state) return;
    injectCss();
    var main = document.getElementById('main');
    if (!main || document.getElementById('fi-card')) return;
    /* Water profile / pre-trip / trip / locations surfaces. */
    if (['locations', 'trips', 'maps', 'home', 'journal'].indexOf(global.state.page) < 0) return;
    var card = document.createElement('section');
    card.id = 'fi-card';
    card.className = 'card';
    card.style.cssText = 'margin:14px 0;border:1px solid rgba(82,126,153,.65)';
    main.appendChild(card);
    var cached = readCache(store());
    if (cached && !ui.live) {
      ui.live = { payload: cached.payload, fetchedAt: cached.fetchedAt,
        stale: isStale(cached), offline: false };
    }
    paint();
  }
  if (global.fishosRender725 && typeof global.fishosRender725.register === 'function') {
    global.fishosRender725.register({ after: after });
  }
})(typeof window !== 'undefined' ? window : globalThis);
