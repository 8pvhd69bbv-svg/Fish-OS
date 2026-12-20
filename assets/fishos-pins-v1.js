/* Map pins: import KML/KMZ/GPX/CSV waypoint files into two toggleable
   map layers (Personal Pins / Wishlist Pins), plus an optional Tracks
   layer (off by default). Pins live in DATA.map_pins / DATA.map_tracks,
   which ride the existing account payload (index.html privatePayload /
   applyPrivate) and are cleared on logout/account switch like every
   other record. Nothing is seeded and no pin data ships in this file:
   the owner imports his own files in-app while signed in.
   Core parsing/dedupe/clustering logic is pure and unit-tested
   (scripts/test-pins-v1.mjs). */
(function (global) {
  'use strict';

  var SETS = { personal: 'Personal Pins', wishlist: 'Wishlist Pins' };

  function norm(s) {
    return String(s == null ? '' : s).toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
  }
  function asArray(x) { return Array.isArray(x) ? x : []; }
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
  function round5(n) { return Math.round(Number(n) * 1e5) / 1e5; }
  function validLatLon(lat, lon) {
    return Number.isFinite(lat) && Number.isFinite(lon) &&
      lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180 && !(lat === 0 && lon === 0);
  }
  function pinKey(pin) {
    return (pin.set || 'personal') + '|' + round5(pin.lat).toFixed(5) + '|' +
      round5(pin.lon).toFixed(5) + '|' + norm(pin.name);
  }
  function makePin(set, name, lat, lon, notes, source) {
    var pin = {
      id: '', set: SETS[set] ? set : 'personal',
      name: String(name || '').trim() || 'Unnamed pin',
      lat: round5(lat), lon: round5(lon),
      notes: String(notes || '').trim(), source: source || ''
    };
    pin.id = 'pin-' + hash(pinKey(pin));
    return pin;
  }

  function decodeEntities(s) {
    return String(s == null ? '' : s)
      .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
      .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
      .replace(/&#39;|&apos;/g, "'").replace(/&#(\d+);/g, function (m, n) {
        return String.fromCharCode(Number(n));
      }).replace(/&amp;/g, '&');
  }
  function stripHtml(s) {
    return decodeEntities(s).replace(/<br\s*\/?>/gi, '\n')
      .replace(/<[^>]+>/g, ' ').replace(/[ \t]+/g, ' ')
      .replace(/\n\s*\n+/g, '\n').trim();
  }
  function tagText(block, tag) {
    var m = new RegExp('<(?:[A-Za-z0-9_-]+:)?' + tag + '(?:\\s[^>]*)?>([\\s\\S]*?)</(?:[A-Za-z0-9_-]+:)?' + tag + '>', 'i').exec(block);
    return m ? m[1] : '';
  }

  /* KML: Placemarks. Point geometry wins; Polygon/LineString placemarks
     become a pin at the coordinate centroid (noted as an area/line).
     Placemarks with no usable coordinates are skipped and counted. */
  function parseKML(text, set) {
    var pins = [], skipped = 0;
    var blocks = String(text || '').match(/<Placemark(?:\s[^>]*)?>[\s\S]*?<\/Placemark>/gi) || [];
    blocks.forEach(function (block) {
      var name = stripHtml(tagText(block, 'name'));
      var notes = stripHtml(tagText(block, 'description'));
      var point = /<Point(?:\s[^>]*)?>[\s\S]*?<coordinates[^>]*>([\s\S]*?)<\/coordinates>/i.exec(block);
      var coordsText = point ? point[1] : (tagText(block, 'coordinates') || '');
      var tuples = coordsText.trim().split(/\s+/).map(function (t) {
        var p = t.split(','); return [Number(p[1]), Number(p[0])];
      }).filter(function (p) { return validLatLon(p[0], p[1]); });
      if (!tuples.length) { skipped++; return; }
      var lat, lon;
      if (point || tuples.length === 1) { lat = tuples[0][0]; lon = tuples[0][1]; }
      else {
        lat = tuples.reduce(function (a, p) { return a + p[0]; }, 0) / tuples.length;
        lon = tuples.reduce(function (a, p) { return a + p[1]; }, 0) / tuples.length;
        var kind = /<Polygon/i.test(block) ? 'Area' : 'Line';
        notes = (kind + ' in source file; pin at its center.' + (notes ? '\n' + notes : '')).trim();
      }
      pins.push(makePin(set, name, lat, lon, notes, 'kml'));
    });
    return { pins: pins, tracks: [], skipped: skipped, format: 'KML' };
  }

  function simplifyTrack(points, max) {
    var pts = asArray(points);
    if (pts.length <= max) return pts.slice();
    var stride = Math.ceil(pts.length / max), out = [];
    for (var i = 0; i < pts.length; i += stride) out.push(pts[i]);
    if (out[out.length - 1] !== pts[pts.length - 1]) out.push(pts[pts.length - 1]);
    return out;
  }

  /* GPX: wpt -> pins; trk/trkseg and rte -> tracks (simplified so the
     account payload stays small; original point count is kept). */
  function parseGPX(text, set) {
    var src = String(text || ''), pins = [], tracks = [], skipped = 0;
    var wpts = src.match(/<wpt\b[^>]*>[\s\S]*?<\/wpt>|<wpt\b[^>]*\/>/gi) || [];
    wpts.forEach(function (block) {
      var lat = Number((/\blat="([^"]+)"/.exec(block) || [])[1]);
      var lon = Number((/\blon="([^"]+)"/.exec(block) || [])[1]);
      if (!validLatLon(lat, lon)) { skipped++; return; }
      pins.push(makePin(set, stripHtml(tagText(block, 'name')), lat, lon,
        stripHtml(tagText(block, 'desc')), 'gpx'));
    });
    [['trk', 'trkpt'], ['rte', 'rtept']].forEach(function (pair) {
      var blocks = src.match(new RegExp('<' + pair[0] + '(?:\\s[^>]*)?>[\\s\\S]*?</' + pair[0] + '>', 'gi')) || [];
      blocks.forEach(function (block) {
        var pts = [];
        var re = new RegExp('<' + pair[1] + '\\b[^>]*?\\blat="([^"]+)"[^>]*?\\blon="([^"]+)"', 'gi'), m;
        while ((m = re.exec(block))) {
          var la = Number(m[1]), lo = Number(m[2]);
          if (validLatLon(la, lo)) pts.push([round5(la), round5(lo)]);
        }
        // Attribute order can be lon-first in some exporters.
        if (!pts.length) {
          re = new RegExp('<' + pair[1] + '\\b[^>]*?\\blon="([^"]+)"[^>]*?\\blat="([^"]+)"', 'gi');
          while ((m = re.exec(block))) {
            var la2 = Number(m[2]), lo2 = Number(m[1]);
            if (validLatLon(la2, lo2)) pts.push([round5(la2), round5(lo2)]);
          }
        }
        if (pts.length < 2) { skipped++; return; }
        var name = stripHtml(tagText(block, 'name')) || 'Track';
        tracks.push({
          id: 'track-' + hash(set + '|' + norm(name) + '|' + pts[0].join(',') + '|' + pts.length),
          set: SETS[set] ? set : 'personal', name: name,
          points: simplifyTrack(pts, 200), point_count: pts.length, source: 'gpx'
        });
      });
    });
    return { pins: pins, tracks: tracks, skipped: skipped, format: 'GPX' };
  }

  /* CSV: header row with name/lat/lon-ish columns (quoted fields ok). */
  function parseCSV(text, set) {
    var rows = String(text || '').split(/\r?\n/).filter(function (r) { return r.trim(); });
    if (!rows.length) return { pins: [], tracks: [], skipped: 0, format: 'CSV' };
    function splitRow(row) {
      var out = [], cur = '', q = false;
      for (var i = 0; i < row.length; i++) {
        var c = row[i];
        if (q) { if (c === '"') { if (row[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
        else if (c === '"') q = true;
        else if (c === ',') { out.push(cur); cur = ''; }
        else cur += c;
      }
      out.push(cur); return out.map(function (v) { return v.trim(); });
    }
    var header = splitRow(rows[0]).map(norm);
    function col(names) {
      for (var i = 0; i < header.length; i++) if (names.indexOf(header[i]) >= 0) return i;
      return -1;
    }
    var latI = col(['lat', 'latitude', 'y']), lonI = col(['lon', 'lng', 'long', 'longitude', 'x']);
    var nameI = col(['name', 'title', 'label']), notesI = col(['notes', 'note', 'description', 'desc', 'comment']);
    var pins = [], skipped = 0, start = 1;
    if (latI < 0 || lonI < 0) { latI = 1; lonI = 2; nameI = 0; start = 0; }
    for (var r = start; r < rows.length; r++) {
      var cells = splitRow(rows[r]);
      var lat = Number(cells[latI]), lon = Number(cells[lonI]);
      if (!validLatLon(lat, lon)) { skipped++; continue; }
      pins.push(makePin(set, nameI >= 0 ? cells[nameI] : '', lat, lon,
        notesI >= 0 ? cells[notesI] : '', 'csv'));
    }
    return { pins: pins, tracks: [], skipped: skipped, format: 'CSV' };
  }

  /* Sniff by content, not extension (exports often arrive as .txt). */
  function parsePinText(text, set) {
    var s = String(text || '');
    if (/<Placemark[\s>]/i.test(s) || /<kml[\s>]/i.test(s)) return parseKML(s, set);
    if (/<gpx[\s>]/i.test(s) || /<wpt[\s>]/i.test(s)) return parseGPX(s, set);
    return parseCSV(s, set);
  }

  /* Minimal KMZ (zip) reader: first .kml entry, stored or deflated. */
  function unzipKml(buffer) {
    var bytes = new Uint8Array(buffer), view = new DataView(buffer);
    var eocd = -1;
    for (var i = bytes.length - 22; i >= 0 && i >= bytes.length - 66000; i--) {
      if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) return Promise.reject(new Error('Not a KMZ/ZIP file.'));
    var count = view.getUint16(eocd + 10, true), off = view.getUint32(eocd + 16, true);
    var entry = null;
    for (var n = 0; n < count; n++) {
      if (view.getUint32(off, true) !== 0x02014b50) break;
      var method = view.getUint16(off + 10, true);
      var compSize = view.getUint32(off + 20, true);
      var nameLen = view.getUint16(off + 28, true);
      var extraLen = view.getUint16(off + 30, true);
      var commentLen = view.getUint16(off + 32, true);
      var localOff = view.getUint32(off + 42, true);
      var name = new TextDecoder().decode(bytes.subarray(off + 46, off + 46 + nameLen));
      if (/\.kml$/i.test(name) && !entry) entry = { method: method, compSize: compSize, localOff: localOff };
      off += 46 + nameLen + extraLen + commentLen;
    }
    if (!entry) return Promise.reject(new Error('No .kml inside that KMZ.'));
    var lo = entry.localOff;
    var dataStart = lo + 30 + view.getUint16(lo + 26, true) + view.getUint16(lo + 28, true);
    var comp = bytes.subarray(dataStart, dataStart + entry.compSize);
    if (entry.method === 0) return Promise.resolve(new TextDecoder().decode(comp));
    if (entry.method !== 8 || typeof DecompressionStream === 'undefined') {
      return Promise.reject(new Error('This browser cannot unzip that KMZ. Export it as KML instead.'));
    }
    var stream = new Blob([comp]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return new Response(stream).text();
  }

  /* Dedupe: same set + coords rounded to 5dp (~1 m) + normalized name.
     Existing pins always win; nothing already saved is overwritten. */
  function mergePins(existing, incoming) {
    var pins = asArray(existing).slice(), seen = {}, added = 0, duplicates = 0;
    pins.forEach(function (p) { seen[pinKey(p)] = true; });
    asArray(incoming).forEach(function (p) {
      var k = pinKey(p);
      if (seen[k]) { duplicates++; return; }
      seen[k] = true; pins.push(p); added++;
    });
    return { pins: pins, added: added, duplicates: duplicates };
  }
  function mergeTracks(existing, incoming) {
    var tracks = asArray(existing).slice(), seen = {}, added = 0, duplicates = 0;
    tracks.forEach(function (t) { seen[t.id] = true; });
    asArray(incoming).forEach(function (t) {
      if (seen[t.id]) { duplicates++; return; }
      seen[t.id] = true; tracks.push(t); added++;
    });
    return { tracks: tracks, added: added, duplicates: duplicates };
  }
  function countBySet(pins) {
    var c = { personal: 0, wishlist: 0 };
    asArray(pins).forEach(function (p) { if (c[p.set] != null) c[p.set]++; });
    return c;
  }
  function searchPins(pins, query, limit) {
    var q = norm(query);
    var hits = asArray(pins).filter(function (p) {
      return !q || norm(p.name).indexOf(q) >= 0 || norm(p.notes).indexOf(q) >= 0;
    });
    return hits.slice(0, limit || 50);
  }
  /* Viewport filter + grid clustering so ~1,400 pins stay smooth:
     markers only for the visible bounds, clustered when dense. */
  function clusterPins(pins, bounds, maxMarkers) {
    var max = maxMarkers || 500;
    var visible = asArray(pins).filter(function (p) {
      return !bounds || (p.lat >= bounds.south && p.lat <= bounds.north &&
        p.lon >= bounds.west && p.lon <= bounds.east);
    });
    if (visible.length <= max || !bounds) {
      return visible.map(function (p) { return { pin: p, count: 1, lat: p.lat, lon: p.lon }; });
    }
    var cellLat = (bounds.north - bounds.south) / 16 || 0.01;
    var cellLon = (bounds.east - bounds.west) / 16 || 0.01;
    var cells = {};
    visible.forEach(function (p) {
      var k = p.set + '|' + Math.floor(p.lat / cellLat) + '|' + Math.floor(p.lon / cellLon);
      if (!cells[k]) cells[k] = { pin: p, count: 0, lat: 0, lon: 0, set: p.set };
      cells[k].count++; cells[k].lat += p.lat; cells[k].lon += p.lon;
    });
    return Object.keys(cells).map(function (k) {
      var c = cells[k];
      return { pin: c.count === 1 ? c.pin : null, count: c.count, set: c.set,
        lat: c.lat / c.count, lon: c.lon / c.count };
    });
  }
  function directionsUrl(pin) {
    return 'https://www.google.com/maps/dir/?api=1&destination=' +
      encodeURIComponent(pin.lat + ',' + pin.lon);
  }

  var api = {
    SETS: SETS, norm: norm, pinKey: pinKey, makePin: makePin,
    parseKML: parseKML, parseGPX: parseGPX, parseCSV: parseCSV,
    parsePinText: parsePinText, unzipKml: unzipKml,
    mergePins: mergePins, mergeTracks: mergeTracks, countBySet: countBySet,
    searchPins: searchPins, clusterPins: clusterPins,
    simplifyTrack: simplifyTrack, directionsUrl: directionsUrl, fitAllPins: null
  };
  global.FishPins = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;

  /* ---- UI (browser only) ---- */
  if (typeof document === 'undefined') return;
  var E = function (v) {
    return String(v == null ? '' : v).replace(/[&<>\"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var COLORS = { personal: '#e8b64c', wishlist: '#4cc3e8' };
  var layerOn = { personal: true, wishlist: true, tracks: false };
  var pendingImport = null; // {parsed, set, fileName}
  var layerGroup = null, trackGroup = null, boundMap = null, drawTimer = null, didFitAll = false;
  function fitAllPins(map) {
    var pts = activePins();
    if (!map || !global.L || !pts.length) return false;
    map.fitBounds(global.L.latLngBounds(pts.map(function (p) { return [p.lat, p.lon]; })).pad(0.08), { maxZoom: 12 });
    return true;
  }
  function scheduleDraw(map) { clearTimeout(drawTimer); drawTimer = setTimeout(function () { drawLayers(map); }, 120); }

  function pins() {
    if (!Array.isArray(global.DATA.map_pins)) global.DATA.map_pins = [];
    return global.DATA.map_pins;
  }
  function tracks() {
    if (!Array.isArray(global.DATA.map_tracks)) global.DATA.map_tracks = [];
    return global.DATA.map_tracks;
  }
  function signedIn() { return !!(global.state && global.state.profile && global.state.profile.loggedIn); }

  function ensureStyles() {
    if (document.getElementById('fishos-pins-style')) return;
    var st = document.createElement('style');
    st.id = 'fishos-pins-style';
    st.textContent =
      '.pins-panel .pin-toggle{display:inline-flex;align-items:center;gap:7px;min-height:44px;' +
      'padding:6px 12px;margin:0 6px 6px 0;border:1px solid rgba(121,201,0,.45);border-radius:99px;' +
      'background:rgba(24,40,26,.98);color:#eef5e4;font-weight:700;cursor:pointer}' +
      '.pins-panel .pin-toggle[aria-pressed="false"]{opacity:.45}' +
      '.pin-dot{width:12px;height:12px;border-radius:50%;flex:none;border:2px solid #0b120c}' +
      '.pin-cluster{background:rgba(13,22,15,.92);color:#fff;border:2px solid #e8b64c;border-radius:50%;' +
      'display:flex;align-items:center;justify-content:center;font-weight:800;font-size:12px}' +
      '.pins-panel input[type="search"]{width:100%;min-height:44px;margin:6px 0}' +
      '.pin-result{display:flex;justify-content:space-between;gap:8px;width:100%;text-align:left;' +
      'min-height:44px;align-items:center}';
    document.head.appendChild(st);
  }

  function panelHtml() {
    var c = countBySet(pins());
    var t = tracks().length;
    function toggle(key, label, count, color) {
      return '<button type="button" class="pin-toggle" data-pin-layer="' + key +
        '" aria-pressed="' + (layerOn[key] ? 'true' : 'false') + '">' +
        (color ? '<span class="pin-dot" style="background:' + color + '"></span>' : '') +
        E(label) + ' (' + count + ')</button>';
    }
    var html = '<section class="card pins-panel" id="pins-panel" style="margin:12px 0">' +
      '<div class="toolbar"><h3 style="margin:0">My Pins</h3>' +
      '<button class="btn gold" id="pins-import-open" type="button">IMPORT PINS</button>' +
      '<button class="btn" id="pins-fit-all" type="button">FIT ALL PINS</button></div>' +
      '<div style="margin-top:8px">' +
      toggle('personal', 'Personal Pins', c.personal, COLORS.personal) +
      toggle('wishlist', 'Wishlist Pins', c.wishlist, COLORS.wishlist) +
      toggle('tracks', 'Tracks', t, '') + '</div>';
    if (!signedIn()) {
      html += '<p class="muted small">Sign in to import and see your pins. ' +
        'Pins are saved to your account and only load after sign-in.</p>';
    } else if (!c.personal && !c.wishlist) {
      html += '<p class="muted small">No pins yet. Tap IMPORT PINS and pick a ' +
        'KML, KMZ, GPX or CSV file — onX and Google Earth exports both work.</p>';
    }
    html += '<input type="search" id="pins-search" placeholder="Search pins by name or note…" ' +
      'aria-label="Search pins"><div id="pins-results"></div>' +
      '<div id="pins-detail"></div>' +
      '<p class="muted small" id="pins-save-status" role="status"></p>' +
      '<div id="pins-import"></div></section>';
    return html;
  }

  function importHtml() {
    if (!signedIn()) {
      return '<div class="notice" style="margin-top:10px">Sign in first — pins save to your account. ' +
        '<button class="btn gold" type="button" onclick="go(\'account\')">SIGN IN</button></div>';
    }
    var html = '<div style="margin-top:10px"><h4>Import pins</h4>' +
      '<p class="muted small">Pick the file, choose which layer it belongs to, check the counts, then save. ' +
      'Duplicates (same name + spot) are skipped automatically.</p>' +
      '<div class="form">' +
      '<label>Layer<select id="pins-set">' +
      '<option value="personal">Personal Pins</option>' +
      '<option value="wishlist">Wishlist Pins</option></select></label>' +
      '<label class="btn gold pins-file-btn" for="pins-file">CHOOSE FILE (KML / KMZ / GPX / CSV)</label>' +
      '<input id="pins-file" class="pins-file-input" type="file" accept="*/*" ' +
      'aria-label="Choose pins file">' +
      '<p class="muted small" id="pins-file-name">No file chosen yet.</p>' +
      '</div><p class="muted small" id="pins-import-status" role="status"></p>' +
      '<div id="pins-preview"></div></div>';
    return html;
  }

  function showDetail(pin) {
    var box = document.getElementById('pins-detail');
    if (!box || !pin) return;
    box.innerHTML = '<div class="card" style="margin-top:10px"><div class="toolbar">' +
      '<span class="pin-dot" style="background:' + COLORS[pin.set] + '"></span>' +
      '<b>' + E(pin.name) + '</b><span class="tag">' + E(SETS[pin.set]) + '</span></div>' +
      (pin.notes ? '<p style="white-space:pre-wrap">' + E(pin.notes) + '</p>' : '') +
      '<p class="muted small">' + pin.lat.toFixed(5) + ', ' + pin.lon.toFixed(5) + '</p>' +
      '<div class="toolbar"><a class="btn gold" target="_blank" rel="noopener" href="' +
      directionsUrl(pin) + '">DIRECTIONS</a>' +
      '<button class="btn" id="pins-detail-close" type="button">CLOSE</button></div></div>';
    var close = document.getElementById('pins-detail-close');
    if (close) close.onclick = function () { box.innerHTML = ''; };
    box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  function activePins() {
    return pins().filter(function (p) { return layerOn[p.set]; });
  }

  function drawLayers(map) {
    if (!map || !global.L) return;
    if (layerGroup) { layerGroup.remove(); }
    if (trackGroup) { trackGroup.remove(); }
    layerGroup = global.L.layerGroup().addTo(map);
    trackGroup = global.L.layerGroup().addTo(map);
    var b = map.getBounds();
    var bounds = { south: b.getSouth(), north: b.getNorth(), west: b.getWest(), east: b.getEast() };
    clusterPins(activePins(), bounds, 220).forEach(function (item) {
      if (item.count > 1) {
        var icon = global.L.divIcon({
          className: '', iconSize: [34, 34],
          html: '<div class="pin-cluster" style="width:34px;height:34px;border-color:' +
            COLORS[item.set] + '">' + item.count + '</div>'
        });
        global.L.marker([item.lat, item.lon], { icon: icon }).addTo(layerGroup)
          .on('click', function () { map.setView([item.lat, item.lon], Math.min(map.getZoom() + 2, 16)); });
      } else if (item.pin) {
        var pin = item.pin;
        global.L.circleMarker([pin.lat, pin.lon], {
          radius: 7, weight: 2, color: '#0b120c',
          fillColor: COLORS[pin.set], fillOpacity: 0.95
        }).addTo(layerGroup)
          .bindPopup('<b>' + E(pin.name) + '</b><br>' + E(SETS[pin.set]))
          .on('click', function () { showDetail(pin); });
      }
    });
    if (layerOn.tracks) {
      tracks().forEach(function (t) {
        if (!layerOn[t.set] || !t.points || t.points.length < 2) return;
        global.L.polyline(t.points, { color: COLORS[t.set], weight: 3, opacity: 0.8 })
          .addTo(trackGroup).bindPopup('<b>' + E(t.name) + '</b>');
      });
    }
  }

  function attachToMap() {
    var el = document.getElementById('fishMap');
    if (!el || !global.L) return;
    var map = global.fishMap;
    if (!map || map._container !== el) {
      // Legacy init found no location pins and left a notice: build the
      // map here so imported pins still show.
      el.innerHTML = ''; el.dataset.ready = '1';
      map = global.L.map(el, { scrollWheelZoom: true, zoomControl: true, worldCopyJump: true, preferCanvas: true, zoomSnap: 0.5, wheelPxPerZoomLevel: 90 })
        .setView([44, -110], 5);
      if (typeof global.fishosBaseMaps75 === 'function') global.fishosBaseMaps75(map);
      else global.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',
        { attribution: '&copy; OpenStreetMap contributors' }).addTo(map);
      global.fishMap = map;
      var pts = activePins();
      if (pts.length) {
        map.fitBounds(global.L.latLngBounds(pts.map(function (p) { return [p.lat, p.lon]; })).pad(0.1));
      }
    }
    if (boundMap !== map) {
      boundMap = map;
      map.on('moveend zoomend', function () {
        if (document.getElementById('pins-panel')) scheduleDraw(map);
      });
    }
    if (!didFitAll && fitAllPins(map)) didFitAll = true;
    drawLayers(map);
    setTimeout(function () { try { map.invalidateSize(); if (!didFitAll && fitAllPins(map)) didFitAll = true; } catch (e) {} }, 120);
  }

  function bindPanel() {
    var panel = document.getElementById('pins-panel');
    if (!panel) return;
    panel.querySelectorAll('[data-pin-layer]').forEach(function (btn) {
      btn.onclick = function () {
        var key = btn.getAttribute('data-pin-layer');
        layerOn[key] = !layerOn[key];
        btn.setAttribute('aria-pressed', layerOn[key] ? 'true' : 'false');
        if (global.fishMap) drawLayers(global.fishMap);
      };
    });
    var fit = document.getElementById('pins-fit-all');
    if (fit) fit.onclick = function () { if (global.fishMap) { fitAllPins(global.fishMap); scheduleDraw(global.fishMap); } };
    var open = document.getElementById('pins-import-open');
    if (open) open.onclick = function () {
      var box = document.getElementById('pins-import');
      box.innerHTML = box.innerHTML ? '' : importHtml();
      bindImport();
      if (box.innerHTML) box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    };
    var search = document.getElementById('pins-search');
    if (search) search.oninput = function () {
      var box = document.getElementById('pins-results');
      var q = search.value.trim();
      if (!q) { box.innerHTML = ''; return; }
      var hits = searchPins(pins(), q, 50);
      box.innerHTML = hits.length ? hits.map(function (p) {
        return '<button type="button" class="btn pin-result" data-pin-id="' + E(p.id) + '">' +
          '<span><span class="pin-dot" style="display:inline-block;background:' + COLORS[p.set] +
          '"></span> ' + E(p.name) + '</span><span class="muted small">' + E(SETS[p.set]) + '</span></button>';
      }).join('') : '<p class="muted small">No pins match.</p>';
      box.querySelectorAll('[data-pin-id]').forEach(function (btn) {
        btn.onclick = function () {
          var pin = pins().find(function (p) { return p.id === btn.getAttribute('data-pin-id'); });
          if (!pin) return;
          layerOn[pin.set] = true;
          if (global.fishMap) {
            global.fishMap.setView([pin.lat, pin.lon], Math.max(global.fishMap.getZoom(), 13));
            drawLayers(global.fishMap);
          }
          showDetail(pin);
        };
      });
    };
  }

  function bindImport() {
    var fileInput = document.getElementById('pins-file');
    var setSelect = document.getElementById('pins-set');
    if (!fileInput) return;
    function status(msg) {
      var el = document.getElementById('pins-import-status');
      if (el) el.textContent = msg;
    }
    function preview() {
      var box = document.getElementById('pins-preview');
      if (!box || !pendingImport) return;
      var parsed = pendingImport.parsed;
      var pm = mergePins(pins(), parsed.pins);
      var tm = mergeTracks(tracks(), parsed.tracks);
      box.innerHTML = '<div class="card" style="margin-top:10px"><h4>Ready to save — ' +
        E(SETS[pendingImport.set]) + '</h4>' +
        '<p>' + parsed.pins.length + ' pins found in ' + E(pendingImport.fileName) +
        ' (' + parsed.format + '): <b>' + pm.added + ' new</b>, ' + pm.duplicates +
        ' duplicates skipped' + (parsed.skipped ? ', ' + parsed.skipped + ' without coordinates skipped' : '') + '.' +
        (parsed.tracks.length
          ? '<br>' + parsed.tracks.length + ' tracks found: <b>' + tm.added + ' new</b>, ' +
            tm.duplicates + ' duplicates skipped. Tracks stay off until you toggle them on.'
          : '') + '</p>' +
        '<div class="toolbar"><button class="btn gold" id="pins-save" type="button">SAVE TO ' +
        E(SETS[pendingImport.set].toUpperCase()) + '</button>' +
        '<button class="btn" id="pins-cancel" type="button">CANCEL</button></div></div>';
      document.getElementById('pins-cancel').onclick = function () {
        pendingImport = null; box.innerHTML = ''; status('');
      };
      document.getElementById('pins-save').onclick = function () {
        if (!signedIn()) { status('Sign in first — nothing was saved.'); return; }
        var pinResult = mergePins(pins(), pendingImport.parsed.pins);
        var trackResult = mergeTracks(tracks(), pendingImport.parsed.tracks);
        global.DATA.map_pins = pinResult.pins;
        global.DATA.map_tracks = trackResult.tracks;
        if (typeof global.persistData === 'function') global.persistData();
        pendingImport = null;
        if (typeof global.render === 'function') global.render();
        // Cloud is authoritative on next load: await the actual sync
        // instead of claiming success while the debounced save is
        // still pending (or silently blocked pre-hydration), which
        // could reload back to 0 pins.
        var done = function (cloudOk) {
          // Status lives in the panel, not the import box: render()
          // above closes the import box, which used to swallow the
          // success message entirely.
          var el = document.getElementById('pins-save-status');
          if (el) el.textContent = cloudOk
            ? 'Saved ' + pinResult.added + ' pins' +
              (trackResult.added ? ' and ' + trackResult.added + ' tracks' : '') +
              ' to your account.'
            : 'Pins are on this device but cloud save did not confirm — ' +
              'stay signed in, keep the app open a few seconds, then ' +
              'check Account for a save error before closing.';
        };
        if (typeof global.syncCloud === 'function') {
          global.syncCloud().then(done, function () { done(false); });
        } else done(false);
      };
    }
    fileInput.onchange = function () {
      var file = fileInput.files && fileInput.files[0];
      var fn = document.getElementById('pins-file-name'); if (fn) fn.textContent = file ? ('Chosen: ' + file.name) : 'No file chosen yet.';
      if (!file) return;
      status('Reading ' + file.name + '…');
      var set = setSelect.value;
      var read = /\.kmz$/i.test(file.name)
        ? file.arrayBuffer().then(unzipKml)
        : file.text();
      read.then(function (text) {
        var parsed = parsePinText(text, set);
        if (!parsed.pins.length && !parsed.tracks.length) {
          status('No pins found in that file. KML, KMZ, GPX or CSV with coordinates works.');
          pendingImport = null;
          return;
        }
        // Sensible default layer by format; owner can flip it and the
        // preview re-labels before anything is saved.
        pendingImport = { parsed: parsed, set: set, fileName: file.name };
        status('');
        preview();
      }).catch(function (err) {
        status('Could not read that file: ' + (err && err.message ? err.message : err));
      });
    };
    setSelect.onchange = function () {
      if (!pendingImport) return;
      var set = setSelect.value;
      pendingImport.set = set;
      pendingImport.parsed.pins.forEach(function (p) {
        p.set = set; p.id = 'pin-' + hash(pinKey(p));
      });
      pendingImport.parsed.tracks.forEach(function (t) { t.set = set; });
      preview();
    };
  }

  function after() {
    if (!global.state) return;
    var page = global.state.page;
    if (page !== 'maps' && page !== 'locations') return;
    var main = document.getElementById('main');
    if (!main || document.getElementById('pins-panel')) return;
    ensureStyles();
    var mapCard = document.getElementById('fishMap');
    var wrap = document.createElement('div');
    wrap.innerHTML = panelHtml();
    if (mapCard && mapCard.parentElement) {
      mapCard.parentElement.insertAdjacentElement('beforebegin', wrap.firstChild);
    } else {
      main.appendChild(wrap.firstChild);
    }
    bindPanel();
    // Legacy map init runs ~80 ms after render; attach after it so its
    // location markers and base layers are already in place.
    setTimeout(attachToMap, 220);
    setTimeout(attachToMap, 700);
  }

  if (global.fishosRender725 && typeof global.fishosRender725.register === 'function') {
    global.fishosRender725.register({ after: after });
  } else if (typeof global.render === 'function') {
    var prior = global.render;
    global.render = function () { var r = prior.apply(this, arguments); after(); return r; };
  }
})(typeof window !== 'undefined' ? window : globalThis);
