/* FISH-036: personal gear warranty wizard (owner scope Dec 18, 2026:
   Austin's PERSONAL gear only -- separate from the Echo work warranty
   tool). Track product life, and when an issue arises: consult the
   stored policy, work the claim checklist, log the outcome.
   Additive layer; items in private DATA.warranty_items (account-scoped
   via privatePayload/applyPrivate). NOTHING seeded: no invented gear,
   policies, terms or dates. Candidates can be drafted from existing
   inventory (DATA.rods / DATA.component_gear) for owner confirmation.
   Core logic pure + unit-tested (scripts/test-warranty-v36.mjs). */
(function (global) {
  'use strict';

  var DAY = 86400000;
  var CLAIM_STATUSES = ['open', 'submitted', 'waiting-on-brand', 'shipped', 'approved', 'repaired', 'replaced', 'refunded', 'denied', 'closed'];
  /* Generic claim-process steps (workflow, not any brand's policy). */
  var CHECKLIST = [
    ['proof', 'Proof of purchase ready'],
    ['photos', 'Photos of the issue taken'],
    ['policy', 'Stored policy / brand warranty page consulted'],
    ['contacted', 'Brand or retailer contacted'],
    ['shipped', 'Item shipped (if required) with tracking noted'],
    ['outcome', 'Outcome received and logged']
  ];

  function asArray(x) { return Array.isArray(x) ? x : []; }
  function parseDate(s) {
    if (!s) return null;
    var m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return null;
    var d = Date.UTC(+m[1], +m[2] - 1, +m[3]);
    return Number.isFinite(d) ? d : null;
  }
  function iso(ms) { return new Date(ms).toISOString().slice(0, 10); }

  /* Warranty end: explicit warranty_end wins; else purchase_date +
     warranty_years (fractional allowed); lifetime flag; else unknown. */
  function warrantyEnd(item) {
    if (!item) return null;
    if (item.lifetime) return 'lifetime';
    var explicit = parseDate(item.warranty_end);
    if (explicit) return explicit;
    var bought = parseDate(item.purchase_date);
    var years = Number(item.warranty_years);
    if (bought && Number.isFinite(years) && years > 0) {
      return bought + Math.round(years * 365.25 * DAY);
    }
    return null;
  }

  function itemStatus(item, now) {
    now = now || Date.now();
    var end = warrantyEnd(item);
    var bought = parseDate(item && item.purchase_date);
    var ageDays = bought ? Math.max(0, Math.floor((now - bought) / DAY)) : null;
    if (end === 'lifetime') return { state: 'lifetime', end: null, daysLeft: null, ageDays: ageDays };
    if (!end) return { state: 'unknown', end: null, daysLeft: null, ageDays: ageDays };
    var daysLeft = Math.ceil((end - now) / DAY);
    var state = daysLeft < 0 ? 'expired' : daysLeft <= 90 ? 'expiring' : 'active';
    return { state: state, end: iso(end), daysLeft: daysLeft, ageDays: ageDays };
  }

  function openClaims(item) {
    return asArray(item && item.claims).filter(function (cl) {
      return cl && ['denied', 'closed', 'repaired', 'replaced', 'refunded'].indexOf(cl.status) < 0;
    });
  }

  /* Deadline alerts: expiring soonest first, then expired with open
     claims, then unknown-term items with open claims. */
  function alerts(items, now) {
    now = now || Date.now();
    var out = [];
    asArray(items).forEach(function (item, i) {
      var st = itemStatus(item, now);
      var open = openClaims(item).length;
      if (st.state === 'expiring') out.push({ index: i, name: item.name, kind: 'expiring', daysLeft: st.daysLeft, end: st.end, openClaims: open });
      else if (st.state === 'expired' && open) out.push({ index: i, name: item.name, kind: 'expired-open-claim', daysLeft: st.daysLeft, end: st.end, openClaims: open });
      else if (st.state === 'unknown' && open) out.push({ index: i, name: item.name, kind: 'unknown-term-open-claim', daysLeft: null, end: null, openClaims: open });
    });
    return out.sort(function (a, b) {
      var rank = { 'expiring': 0, 'expired-open-claim': 1, 'unknown-term-open-claim': 2 };
      return rank[a.kind] - rank[b.kind] || (a.daysLeft || 0) - (b.daysLeft || 0);
    });
  }

  function newClaim(issue, now) {
    var checklist = {};
    CHECKLIST.forEach(function (step) { checklist[step[0]] = false; });
    return {
      id: 'claim-' + (now || Date.now()).toString(36),
      opened: iso(now || Date.now()),
      issue: String(issue || '').trim(),
      status: 'open',
      checklist: checklist,
      outcome: '',
      closed: ''
    };
  }
  function claimProgress(claim) {
    var done = CHECKLIST.filter(function (s) { return claim && claim.checklist && claim.checklist[s[0]]; }).length;
    return { done: done, total: CHECKLIST.length };
  }

  /* Draft candidates from existing inventory only. Rod rows may be
     arrays ([name, ?, brand, model...]) or objects; component_gear is
     category -> rows. Only fields actually present are carried over. */
  function gearCandidates(data) {
    var out = [];
    asArray(data && data.rods).forEach(function (x) {
      if (Array.isArray(x)) {
        var name = [x[0], x[3]].filter(Boolean).join(' / ');
        if (name) out.push({ name: name, brand: String(x[2] || ''), category: 'Rod', purchase_date: '' });
      } else if (x && typeof x === 'object' && (x.name || x.model)) {
        out.push({ name: String(x.name || x.model), brand: String(x.brand || ''), category: 'Rod', purchase_date: String(x.purchase_date || '') });
      }
    });
    var gear = (data && data.component_gear) || {};
    Object.keys(gear).forEach(function (cat) {
      asArray(gear[cat]).forEach(function (x) {
        if (typeof x === 'string') { if (x.trim()) out.push({ name: x.trim(), brand: '', category: cat, purchase_date: '' }); }
        else if (x && typeof x === 'object' && (x.name || x.title || x.model)) {
          out.push({
            name: String(x.name || x.title || x.model), brand: String(x.brand || ''),
            category: cat, purchase_date: String(x.purchase_date || '')
          });
        }
      });
    });
    return out;
  }

  function importItems(existing, jsonText) {
    var parsed;
    try { parsed = JSON.parse(jsonText); } catch (e) { return { ok: false, error: 'Not valid JSON.', items: asArray(existing), added: 0, updated: 0 }; }
    if (!Array.isArray(parsed)) return { ok: false, error: 'Expected a JSON array of warranty items.', items: asArray(existing), added: 0, updated: 0 };
    var items = asArray(existing).slice();
    var added = 0, updated = 0, skipped = 0;
    parsed.forEach(function (r) {
      if (!r || typeof r !== 'object' || !String(r.name || '').trim()) { skipped++; return; }
      var clean = {
        id: r.id ? String(r.id) : '', name: String(r.name).trim(),
        brand: String(r.brand || ''), category: String(r.category || ''),
        purchase_date: String(r.purchase_date || ''), retailer: String(r.retailer || ''),
        serial: String(r.serial || ''),
        warranty_years: (r.warranty_years === '' || r.warranty_years == null) ? '' : Number(r.warranty_years),
        warranty_end: String(r.warranty_end || ''), lifetime: !!r.lifetime,
        policy_url: String(r.policy_url || ''), policy_notes: String(r.policy_notes || ''),
        claims: asArray(r.claims)
      };
      var idx = items.findIndex(function (x) {
        return (clean.id && x.id === clean.id) ||
          (String(x.name).toLowerCase() === clean.name.toLowerCase() && String(x.serial || '') === clean.serial);
      });
      if (idx >= 0) { clean.id = clean.id || items[idx].id || ''; clean.claims = clean.claims.length ? clean.claims : asArray(items[idx].claims); items[idx] = Object.assign({}, items[idx], clean); updated++; }
      else { items.push(clean); added++; }
    });
    return { ok: true, items: items, added: added, updated: updated, skipped: skipped };
  }

  var api = {
    CLAIM_STATUSES: CLAIM_STATUSES, CHECKLIST: CHECKLIST,
    parseDate: parseDate, warrantyEnd: warrantyEnd, itemStatus: itemStatus,
    openClaims: openClaims, alerts: alerts, newClaim: newClaim,
    claimProgress: claimProgress, gearCandidates: gearCandidates, importItems: importItems
  };
  global.FishWarranty = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;

  /* ---- UI (browser only) ---- */
  if (typeof document === 'undefined') return;
  var E = function (v) {
    return String(v == null ? '' : v).replace(/[&<>\"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var editing = -1;

  function items() {
    if (!Array.isArray(global.DATA.warranty_items)) global.DATA.warranty_items = [];
    return global.DATA.warranty_items;
  }
  function safeUrl(u) { return /^https:\/\//i.test(String(u || '')) ? String(u) : ''; }
  function statusLine(item) {
    var st = itemStatus(item);
    var bits = [];
    if (item.purchase_date) bits.push('Purchased ' + E(item.purchase_date) + (st.ageDays != null ? ' (' + Math.floor(st.ageDays / 365.25 * 10) / 10 + ' yrs old)' : ''));
    if (st.state === 'lifetime') bits.push('Lifetime warranty');
    else if (st.state === 'unknown') bits.push('Warranty term not recorded yet');
    else bits.push('Warranty ' + (st.state === 'expired' ? 'expired ' : 'ends ') + E(st.end) +
      ' (' + (st.daysLeft < 0 ? Math.abs(st.daysLeft) + ' days ago' : st.daysLeft + ' days left') + ')');
    return '<span class="tag">' + st.state.toUpperCase() + '</span> ' + bits.join(' · ');
  }

  function editorHtml(draft) {
    var f = function (id, label, val, type) {
      return '<label>' + label + '<input id="' + id + '" type="' + (type || 'text') + '" value="' + E(val || '') + '"></label>';
    };
    return '<section class="card" style="margin-top:14px"><h3>' + (editing === -2 ? 'Add gear' : 'Edit gear') + '</h3><div class="form">' +
      f('wr-name', 'Item name', draft.name) + f('wr-brand', 'Brand', draft.brand) +
      f('wr-category', 'Category (rod, reel, waders…)', draft.category) +
      f('wr-purchase', 'Purchase date', draft.purchase_date, 'date') +
      f('wr-retailer', 'Retailer / where bought', draft.retailer) +
      f('wr-serial', 'Serial number', draft.serial) +
      f('wr-years', 'Warranty length (years, blank if unknown)', draft.warranty_years, 'number') +
      f('wr-end', '…or exact warranty end date', draft.warranty_end, 'date') +
      '<label><input id="wr-lifetime" type="checkbox"' + (draft.lifetime ? ' checked' : '') + '> Lifetime warranty</label>' +
      f('wr-policy-url', 'Brand warranty page URL (https)', draft.policy_url) +
      '<label>Policy notes / claim steps<textarea id="wr-policy-notes" rows="4">' + E(draft.policy_notes || '') + '</textarea></label>' +
      '<div class="toolbar"><button class="btn gold" id="wr-save" type="button">SAVE ITEM</button>' +
      '<button class="btn" id="wr-cancel" type="button">CANCEL</button></div>' +
      '<p class="muted small" id="wr-status" role="status"></p></div></section>';
  }

  function claimHtml(item, i, claim, ci) {
    var prog = claimProgress(claim);
    return '<div class="card" style="margin-top:10px"><div class="toolbar"><b>Claim — ' + E(claim.opened || '') + '</b>' +
      '<span class="tag">' + E(String(claim.status || 'open').toUpperCase()) + '</span>' +
      '<span class="muted small">checklist ' + prog.done + '/' + prog.total + '</span></div>' +
      '<p style="white-space:pre-wrap">' + E(claim.issue || '') + '</p>' +
      CHECKLIST.map(function (step) {
        return '<label style="display:block"><input type="checkbox" data-wr-check="' + i + ':' + ci + ':' + step[0] + '"' +
          (claim.checklist && claim.checklist[step[0]] ? ' checked' : '') + '> ' + E(step[1]) + '</label>';
      }).join('') +
      '<div class="form"><label>Status<select data-wr-status="' + i + ':' + ci + '">' +
      CLAIM_STATUSES.map(function (s) {
        return '<option value="' + s + '"' + (claim.status === s ? ' selected' : '') + '>' + s + '</option>';
      }).join('') + '</select></label>' +
      '<label>Outcome / follow-up log<textarea data-wr-outcome="' + i + ':' + ci + '" rows="3">' + E(claim.outcome || '') + '</textarea></label>' +
      '<div class="toolbar"><button class="btn" data-wr-claim-save="' + i + ':' + ci + '" type="button">SAVE CLAIM UPDATE</button></div></div></div>';
  }

  function renderPage() {
    if (!global.state || global.state.page !== 'warranty') return false;
    var main = document.getElementById('main');
    if (!main) return true;
    if (typeof global.side === 'function') global.side();
    if (typeof global.mobile === 'function') global.mobile();
    var list = items();
    var alertRows = alerts(list);
    var body = '<div class="toolbar">' +
      '<button class="btn gold" id="wr-new" type="button">+ ADD GEAR</button>' +
      '<button class="btn" onclick="go(\'gear-health\')">GEAR HEALTH</button>' +
      '<button class="btn" onclick="go(\'inventory\')">INVENTORY</button>' +
      '<button class="btn" id="wr-export" type="button">EXPORT WARRANTY JSON</button></div>' +
      '<p class="muted small">Personal gear only — separate from work warranty. ' + list.length +
      ' item(s) tracked. Nothing is pre-filled; terms come from your paperwork / the brand page you store here.</p>';

    if (alertRows.length) {
      body += '<section class="card" style="margin-top:14px"><h3>Deadline alerts (' + alertRows.length + ')</h3>' +
        alertRows.map(function (a) {
          return '<div class="row"><div><b>' + E(a.name) + '</b> <span class="muted small">' +
            (a.kind === 'expiring' ? 'warranty ends ' + E(a.end) + ' — ' + a.daysLeft + ' days left'
              : a.kind === 'expired-open-claim' ? 'warranty expired ' + E(a.end) + ' with ' + a.openClaims + ' open claim(s)'
              : 'open claim but warranty term not recorded') + '</span></div></div>';
        }).join('') + '</section>';
    }

    if (!list.length && editing < 0) {
      body += '<div class="card"><h3>No warranty items yet</h3><p class="muted">Add gear with its purchase date and warranty term, or draft from your inventory below. ' +
        'When something breaks: REPORT ISSUE → consult the stored policy → work the checklist → log the outcome.</p></div>';
    }

    body += list.map(function (item, i) {
      var url = safeUrl(item.policy_url);
      return '<section class="card" style="margin-top:14px"><div class="toolbar"><h3 style="margin:0">' +
        E(item.name) + '</h3>' + (item.brand ? '<span class="tag">' + E(item.brand) + '</span>' : '') +
        (item.category ? '<span class="tag">' + E(item.category) + '</span>' : '') +
        '<button class="btn" data-wr-edit="' + i + '" type="button">EDIT</button>' +
        '<button class="btn" data-wr-del="' + i + '" type="button">DELETE</button>' +
        '<button class="btn gold" data-wr-issue="' + i + '" type="button">REPORT ISSUE</button></div>' +
        '<p>' + statusLine(item) + '</p>' +
        ((item.retailer || item.serial) ? '<p class="muted small">' +
          [item.retailer ? 'Bought: ' + E(item.retailer) : '', item.serial ? 'Serial: ' + E(item.serial) : ''].filter(Boolean).join(' · ') + '</p>' : '') +
        (url ? '<p><a class="btn" rel="noopener" target="_blank" href="' + E(url) + '">BRAND WARRANTY PAGE</a></p>' : '') +
        (item.policy_notes ? '<details><summary>Stored policy / claim steps</summary><p style="white-space:pre-wrap">' + E(item.policy_notes) + '</p></details>' : '') +
        asArray(item.claims).map(function (claim, ci) { return claimHtml(item, i, claim, ci); }).join('') +
        '</section>';
    }).join('');

    if (editing === -2) body += editorHtml(global.__wrDraft || {});
    else if (editing >= 0 && list[editing]) body += editorHtml(list[editing]);

    var tracked = {};
    list.forEach(function (x) { tracked[String(x.name).toLowerCase()] = true; });
    var candidates = gearCandidates(global.DATA).filter(function (cand) {
      return !tracked[cand.name.toLowerCase()];
    });
    if (candidates.length) {
      body += '<section class="card" style="margin-top:14px"><h3>From your inventory (' + candidates.length + ')</h3>' +
        '<p class="muted small">Drafts carry only name/brand/category already in inventory — you add purchase date and warranty term.</p>' +
        candidates.slice(0, 60).map(function (cand, ci) {
          return '<div class="row"><div><b>' + E(cand.name) + '</b> <span class="muted small">' +
            E([cand.brand, cand.category].filter(Boolean).join(' · ')) + '</span></div>' +
            '<button class="btn" data-wr-draft="' + ci + '" type="button">TRACK WARRANTY</button></div>';
        }).join('') + '</section>';
      global.__wrCandidates = candidates;
    }

    body += '<section class="card" style="margin-top:14px"><h3>Import warranty items</h3>' +
      '<p class="muted small">Paste a JSON array of items. Merges by id, else name + serial. Existing claims are kept.</p>' +
      '<textarea id="wr-import" rows="4" style="width:100%"></textarea>' +
      '<div class="toolbar"><button class="btn" id="wr-import-btn" type="button">IMPORT ITEMS</button></div>' +
      '<p class="muted small" id="wr-import-status" role="status"></p></section>';

    main.innerHTML = (typeof global.shell === 'function'
      ? global.shell('Gear Warranty', 'Product life, warranty deadlines and claim tracking for your personal gear.', body)
      : body);

    var rerender = function () { if (typeof global.render === 'function') global.render(); };
    var persist = function () { if (typeof global.persistData === 'function') global.persistData(); };
    var bind = function (id, fn) { var el = document.getElementById(id); if (el) el.onclick = fn; };
    bind('wr-new', function () { editing = -2; global.__wrDraft = {}; rerender(); });
    bind('wr-cancel', function () { editing = -1; global.__wrDraft = null; rerender(); });
    bind('wr-save', function () {
      var val = function (id) { return document.getElementById(id).value.trim(); };
      if (!val('wr-name')) { document.getElementById('wr-status').textContent = 'Item name is required.'; return; }
      var years = val('wr-years');
      var row = {
        name: val('wr-name'), brand: val('wr-brand'), category: val('wr-category'),
        purchase_date: val('wr-purchase'), retailer: val('wr-retailer'), serial: val('wr-serial'),
        warranty_years: years === '' ? '' : Number(years), warranty_end: val('wr-end'),
        lifetime: document.getElementById('wr-lifetime').checked,
        policy_url: val('wr-policy-url'), policy_notes: document.getElementById('wr-policy-notes').value
      };
      if (editing === -2) { row.id = 'warranty-' + Date.now().toString(36); row.claims = []; list.push(row); }
      else if (list[editing]) { row.id = list[editing].id || ''; row.claims = asArray(list[editing].claims); list[editing] = Object.assign({}, list[editing], row); }
      editing = -1; global.__wrDraft = null; persist(); rerender();
    });
    bind('wr-export', function () {
      var blob = new Blob([JSON.stringify(items(), null, 2)], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'fishos-warranty-items.json'; a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    });
    bind('wr-import-btn', function () {
      var result = importItems(items(), document.getElementById('wr-import').value);
      var status = document.getElementById('wr-import-status');
      if (!result.ok) { status.textContent = result.error; return; }
      global.DATA.warranty_items = result.items; persist();
      status.textContent = 'Imported: ' + result.added + ' added, ' + result.updated + ' updated, ' + result.skipped + ' skipped.';
      setTimeout(rerender, 600);
    });
    main.querySelectorAll('[data-wr-edit]').forEach(function (b) {
      b.onclick = function () { editing = Number(b.getAttribute('data-wr-edit')); rerender(); };
    });
    main.querySelectorAll('[data-wr-del]').forEach(function (b) {
      b.onclick = function () {
        var i = Number(b.getAttribute('data-wr-del'));
        if (!confirm('Delete this warranty record and its claim history? Inventory gear stays untouched.')) return;
        items().splice(i, 1); editing = -1; persist(); rerender();
      };
    });
    main.querySelectorAll('[data-wr-issue]').forEach(function (b) {
      b.onclick = function () {
        var i = Number(b.getAttribute('data-wr-issue'));
        var issue = prompt('Describe the issue:');
        if (!issue || !issue.trim()) return;
        var item = items()[i];
        if (!Array.isArray(item.claims)) item.claims = [];
        item.claims.unshift(newClaim(issue));
        persist(); rerender();
      };
    });
    main.querySelectorAll('[data-wr-draft]').forEach(function (b) {
      b.onclick = function () {
        global.__wrDraft = (global.__wrCandidates || [])[Number(b.getAttribute('data-wr-draft'))] || {};
        editing = -2; rerender();
      };
    });
    main.querySelectorAll('[data-wr-claim-save]').forEach(function (b) {
      b.onclick = function () {
        var parts = b.getAttribute('data-wr-claim-save').split(':');
        var claim = items()[+parts[0]].claims[+parts[1]];
        main.querySelectorAll('[data-wr-check]').forEach(function (box) {
          var p = box.getAttribute('data-wr-check').split(':');
          if (p[0] === parts[0] && p[1] === parts[1]) claim.checklist[p[2]] = box.checked;
        });
        var sel = main.querySelector('[data-wr-status="' + parts[0] + ':' + parts[1] + '"]');
        var out = main.querySelector('[data-wr-outcome="' + parts[0] + ':' + parts[1] + '"]');
        if (sel) claim.status = sel.value;
        if (out) claim.outcome = out.value;
        if (['repaired', 'replaced', 'refunded', 'denied', 'closed'].indexOf(claim.status) >= 0 && !claim.closed) {
          claim.closed = new Date().toISOString().slice(0, 10);
          claim.checklist.outcome = true;
        }
        persist(); rerender();
      };
    });
    return true;
  }

  function after() {
    if (!global.state) return;
    var main = document.getElementById('main');
    if (!main) return;
    if (['gear-health', 'gear', 'inventory', 'rod-list'].indexOf(global.state.page) >= 0 &&
        !document.getElementById('wr-entry')) {
      var bar = main.querySelector('.toolbar');
      if (bar) {
        var n = alerts(items()).length;
        var b = document.createElement('button');
        b.id = 'wr-entry'; b.className = 'btn'; b.type = 'button';
        b.textContent = 'GEAR WARRANTY' + (n ? ' (' + n + ' ALERT' + (n > 1 ? 'S' : '') + ')' : '');
        b.onclick = function () { global.go('warranty'); };
        bar.appendChild(b);
      }
    }
  }

  if (global.fishosRender725 && typeof global.fishosRender725.register === 'function') {
    global.fishosRender725.register({ render: renderPage, after: after });
  }
})(typeof window !== 'undefined' ? window : globalThis);
