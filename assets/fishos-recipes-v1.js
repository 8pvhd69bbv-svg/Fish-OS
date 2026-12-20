/* FISH-067: fly recipes linked to material availability.
   Additive layer. Recipes live in DATA.fly_recipes (account-scoped
   via privatePayload/applyPrivate in index.html) and link to existing
   patterns (DATA.flies by name) and existing tying inventory
   (DATA.fly_tying_inventory + DATA.material_inventory). Nothing is seeded:
   no invented recipes, materials or prices. Missing materials aggregate
   into a gap list that can be added to the existing Buy List
   (DATA.buy_items, price left 0 for the owner to set).
   Core logic is pure and unit-tested (scripts/test-recipes-v67.mjs). */
(function (global) {
  'use strict';

  function norm(s) {
    return String(s == null ? '' : s).toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
  }
  function asArray(x) { return Array.isArray(x) ? x : []; }
  function matName(m) {
    if (typeof m === 'string') return m.trim();
    return String((m && (m.name || m.title)) || '').trim();
  }
  function matQty(m) {
    if (!m || typeof m !== 'object') return null; // unknown qty = listed, assume on hand
    if (m.qty === '' || m.qty == null) return null;
    var n = Number(m.qty);
    return Number.isFinite(n) ? n : null;
  }

  /* Inventory pool from the two existing inventory structures. */
  function inventoryPool(data) {
    var pool = [];
    ['fly_tying_inventory', 'material_inventory'].forEach(function (key) {
      asArray(data && data[key]).forEach(function (m) {
        var name = matName(m);
        if (name) pool.push({ name: name, qty: matQty(m), unit: (m && m.unit) || '', source: key });
      });
    });
    return pool;
  }

  /* Match one wanted material against the pool.
     exact normalized name, else token containment either way
     (e.g. wanted "black marabou" matches stocked "Marabou, black"
     only via shared significant tokens -- kept conservative:
     every wanted token must appear in the stocked name). */
  function findInPool(wanted, pool) {
    var w = norm(wanted);
    if (!w) return null;
    var exact = null, contains = null;
    var wTokens = w.split(' ').filter(function (t) { return t.length > 2; });
    for (var i = 0; i < pool.length; i++) {
      var p = norm(pool[i].name);
      if (p === w) { exact = pool[i]; break; }
      if (!contains && wTokens.length) {
        var pTokens = p.split(' ');
        if (wTokens.every(function (t) { return pTokens.indexOf(t) >= 0; })) contains = pool[i];
      }
    }
    return exact || contains;
  }

  /* Per-material availability for one recipe.
     status: have | out (listed, qty 0) | substitute | missing */
  function recipeAvailability(recipe, pool) {
    var rows = asArray(recipe && recipe.materials).map(function (m) {
      var name = matName(m);
      var sub = (m && typeof m === 'object' && m.substitute) ? String(m.substitute).trim() : '';
      var hit = findInPool(name, pool);
      if (hit && hit.qty !== 0) return { name: name, role: (m && m.role) || '', status: 'have', matched: hit.name, qty: hit.qty };
      if (hit && hit.qty === 0) return { name: name, role: (m && m.role) || '', status: 'out', matched: hit.name, qty: 0 };
      if (sub) {
        var subHit = findInPool(sub, pool);
        if (subHit && subHit.qty !== 0) return { name: name, role: (m && m.role) || '', status: 'substitute', matched: subHit.name, substitute: sub, qty: subHit.qty };
      }
      return { name: name, role: (m && m.role) || '', status: 'missing', substitute: sub || '' };
    }).filter(function (r) { return r.name; });
    var counts = { have: 0, out: 0, substitute: 0, missing: 0, total: rows.length };
    rows.forEach(function (r) { counts[r.status]++; });
    return { rows: rows, counts: counts, tieable: rows.length > 0 && counts.missing === 0 && counts.out === 0 };
  }

  /* Aggregate missing/out materials across recipes into a gap list. */
  function gapList(recipes, pool) {
    var byKey = {};
    asArray(recipes).forEach(function (recipe) {
      var avail = recipeAvailability(recipe, pool);
      avail.rows.forEach(function (r) {
        if (r.status !== 'missing' && r.status !== 'out') return;
        var k = norm(r.name);
        if (!byKey[k]) byKey[k] = { name: r.name, status: r.status, neededFor: [] };
        var label = String((recipe && (recipe.fly_name || recipe.name)) || 'Recipe');
        if (byKey[k].neededFor.indexOf(label) < 0) byKey[k].neededFor.push(label);
        if (r.status === 'out') byKey[k].status = 'out';
      });
    });
    return Object.keys(byKey).map(function (k) { return byKey[k]; })
      .sort(function (a, b) { return a.name.localeCompare(b.name); });
  }

  /* Add gaps to the existing Buy List model. Dedupes against open items
     by normalized name; never invents a price (0 = owner sets it). */
  function gapsToBuyItems(gaps, buyItems, now) {
    var items = asArray(buyItems).slice();
    var open = {};
    items.forEach(function (x) { if (x && !x.done) open[norm(x.name)] = true; });
    var added = [];
    asArray(gaps).forEach(function (g, i) {
      if (open[norm(g.name)]) return;
      var item = {
        id: 'buy-gap-' + (now || Date.now()) + '-' + i,
        name: g.name,
        category: 'Fly tying materials',
        qty: 1,
        price: 0,
        notes: 'Needed for: ' + g.neededFor.join(', ') + ' (FISH-067 gap list' + (g.status === 'out' ? ', listed in inventory at qty 0' : '') + ')',
        done: false
      };
      items.push(item); added.push(item); open[norm(g.name)] = true;
    });
    return { items: items, added: added };
  }

  /* Parse the editor's one-per-line material text:
     "name | role | substitute" (role/substitute optional). */
  function parseMaterialsText(text) {
    return String(text || '').split(/\n+/).map(function (line) {
      var parts = line.split('|').map(function (p) { return p.trim(); });
      if (!parts[0]) return null;
      var m = { name: parts[0] };
      if (parts[1]) m.role = parts[1];
      if (parts[2]) m.substitute = parts[2];
      return m;
    }).filter(Boolean);
  }
  function materialsToText(materials) {
    return asArray(materials).map(function (m) {
      if (typeof m === 'string') return m;
      return [m.name || '', m.role || '', m.substitute || ''].join(' | ').replace(/(\s*\|\s*)+$/, '');
    }).join('\n');
  }

  /* Draft a recipe from an existing pattern's free-text materials.
     Owner reviews/edits before saving; nothing is auto-saved. */
  function draftFromPattern(fly) {
    var name = typeof fly === 'string' ? fly : String((fly && fly.name) || '');
    var text = (fly && typeof fly === 'object') ? String(fly.materials || '') : '';
    var lines = text.split(/[\n;]+/).map(function (s) { return s.trim(); }).filter(Boolean);
    if (lines.length <= 1 && text.indexOf(',') >= 0) {
      lines = text.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
    }
    return { fly_name: name, hook: '', thread: '', materials: lines.map(function (n) { return { name: n }; }), steps: '', notes: '' };
  }

  /* Import hook: validate + merge owner-supplied recipe JSON.
     Merges by id, else by normalized fly_name. Rejects anything that
     is not an array of objects with a name; never fabricates fields. */
  function importRecipes(existing, jsonText) {
    var parsed;
    try { parsed = JSON.parse(jsonText); } catch (e) { return { ok: false, error: 'Not valid JSON.', recipes: asArray(existing), added: 0, updated: 0 }; }
    if (!Array.isArray(parsed)) return { ok: false, error: 'Expected a JSON array of recipes.', recipes: asArray(existing), added: 0, updated: 0 };
    var recipes = asArray(existing).slice();
    var added = 0, updated = 0, skipped = 0;
    parsed.forEach(function (r) {
      if (!r || typeof r !== 'object') { skipped++; return; }
      var name = String(r.fly_name || r.name || '').trim();
      if (!name) { skipped++; return; }
      var clean = {
        id: r.id ? String(r.id) : '',
        fly_name: name,
        hook: String(r.hook || ''), thread: String(r.thread || ''),
        materials: asArray(r.materials).map(function (m) {
          if (typeof m === 'string') return { name: m.trim() };
          if (!m || !matName(m)) return null;
          var out = { name: matName(m) };
          if (m.role) out.role = String(m.role);
          if (m.substitute) out.substitute = String(m.substitute);
          return out;
        }).filter(Boolean),
        steps: String(r.steps || ''), notes: String(r.notes || '')
      };
      var idx = recipes.findIndex(function (x) {
        return (clean.id && x.id === clean.id) || norm(x.fly_name || x.name) === norm(name);
      });
      if (idx >= 0) { clean.id = clean.id || recipes[idx].id || ''; recipes[idx] = Object.assign({}, recipes[idx], clean); updated++; }
      else { recipes.push(clean); added++; }
    });
    return { ok: true, recipes: recipes, added: added, updated: updated, skipped: skipped };
  }

  var api = {
    norm: norm, inventoryPool: inventoryPool, findInPool: findInPool,
    recipeAvailability: recipeAvailability, gapList: gapList,
    gapsToBuyItems: gapsToBuyItems, parseMaterialsText: parseMaterialsText,
    materialsToText: materialsToText, draftFromPattern: draftFromPattern,
    importRecipes: importRecipes
  };
  global.FishRecipes = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;

  /* ---- UI (browser only) ---- */
  if (typeof document === 'undefined') return;
  var E = function (v) {
    return String(v == null ? '' : v).replace(/[&<>\"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var editing = -1; // recipe index being edited, -2 = new draft

  function recipes() {
    if (!Array.isArray(global.DATA.fly_recipes)) global.DATA.fly_recipes = [];
    return global.DATA.fly_recipes;
  }
  function statusTag(r) {
    var label = { have: 'HAVE', out: 'OUT (qty 0)', substitute: 'SUBSTITUTE', missing: 'MISSING' }[r.status];
    var extra = r.status === 'substitute' ? ' — use ' + E(r.matched)
      : (r.matched && norm(r.matched) !== norm(r.name) ? ' — matched ' + E(r.matched) : '');
    return '<span class="tag">' + label + '</span> ' + E(r.name) +
      (r.role ? ' <span class="muted small">(' + E(r.role) + ')</span>' : '') + extra;
  }

  function editorHtml(draft) {
    return '<section class="card" style="margin-top:14px"><h3>' + (editing === -2 ? 'New recipe' : 'Edit recipe') + '</h3>' +
      '<div class="form">' +
      '<label>Pattern name (links to Fly Patterns by name)<input id="fr-name" value="' + E(draft.fly_name || '') + '"></label>' +
      '<label>Hook<input id="fr-hook" value="' + E(draft.hook || '') + '"></label>' +
      '<label>Thread<input id="fr-thread" value="' + E(draft.thread || '') + '"></label>' +
      '<label>Materials — one per line: name | role | substitute<textarea id="fr-materials" rows="8">' + E(materialsToText(draft.materials)) + '</textarea></label>' +
      '<label>Steps<textarea id="fr-steps" rows="5">' + E(draft.steps || '') + '</textarea></label>' +
      '<label>Notes<textarea id="fr-notes" rows="3">' + E(draft.notes || '') + '</textarea></label>' +
      '<div class="toolbar"><button class="btn gold" id="fr-save" type="button">SAVE RECIPE</button>' +
      '<button class="btn" id="fr-cancel" type="button">CANCEL</button></div>' +
      '<p class="muted small" id="fr-status" role="status"></p></div></section>';
  }

  function renderPage() {
    if (!global.state || global.state.page !== 'fly-recipes') return false;
    var main = document.getElementById('main');
    if (!main) return true;
    if (typeof global.side === 'function') global.side();
    if (typeof global.mobile === 'function') global.mobile();
    var list = recipes();
    var pool = inventoryPool(global.DATA);
    var gaps = gapList(list, pool);
    var signedIn = !!(global.state.profile && global.state.profile.loggedIn);
    var body = (signedIn ? '' :
      '<div class="notice" style="margin-bottom:12px"><b>Sign in to use recipes.</b> ' +
      'Your recipes and tying inventory load with your account; signed out this page is read-only. ' +
      '<button class="btn gold" type="button" onclick="go(\'account\')">SIGN IN</button></div>') +
      '<div class="toolbar">' +
      '<button class="btn gold" id="fr-new" type="button">+ ADD RECIPE</button>' +
      '<button class="btn" onclick="go(\'fly-patterns\')">FLY PATTERNS</button>' +
      '<button class="btn" onclick="go(\'fly-inventory\')">TYING MATERIALS</button>' +
      '<button class="btn" id="fr-export" type="button">EXPORT RECIPES JSON</button></div>' +
      '<p class="muted small">' + list.length + ' recipes · ' + pool.length +
      ' materials in tying inventory · availability checks your real inventory only. Nothing is pre-filled.</p>';

    if (!list.length && editing < 0) {
      body += '<div class="card"><h3>No recipes yet</h3><p class="muted">Add a recipe, draft one from a pattern below, or import recipe JSON. ' +
        'Each material is checked against Fly Tying Materials so you can see have / substitute / missing before you sit down at the vise.</p></div>';
    }
    body += list.map(function (recipe, i) {
      var avail = recipeAvailability(recipe, pool);
      var c = avail.counts;
      return '<section class="card" style="margin-top:14px"><div class="toolbar"><h3 style="margin:0">' +
        E(recipe.fly_name || recipe.name || 'Recipe') + '</h3>' +
        '<span class="tag">' + (avail.tieable ? 'TIEABLE NOW' : c.have + c.substitute + '/' + c.total + ' COVERED') + '</span>' +
        '<button class="btn" data-fr-edit="' + i + '" type="button">EDIT</button>' +
        '<button class="btn" data-fr-del="' + i + '" type="button">DELETE</button></div>' +
        ((recipe.hook || recipe.thread) ? '<p class="muted small">' +
          [recipe.hook ? 'Hook: ' + E(recipe.hook) : '', recipe.thread ? 'Thread: ' + E(recipe.thread) : ''].filter(Boolean).join(' · ') + '</p>' : '') +
        (avail.rows.length
          ? avail.rows.map(function (r) { return '<div class="row"><div>' + statusTag(r) + '</div></div>'; }).join('')
          : '<p class="muted">No materials listed yet — edit to add them.</p>') +
        (recipe.steps ? '<details><summary>Steps</summary><p style="white-space:pre-wrap">' + E(recipe.steps) + '</p></details>' : '') +
        (recipe.notes ? '<p class="muted small" style="white-space:pre-wrap">' + E(recipe.notes) + '</p>' : '') +
        '</section>';
    }).join('');

    if (editing === -2) body += editorHtml(global.__frDraft || { materials: [] });
    else if (editing >= 0 && list[editing]) body += editorHtml(list[editing]);

    body += '<section class="card" style="margin-top:14px"><h3>Material gaps (' + gaps.length + ')</h3>' +
      (gaps.length
        ? gaps.map(function (g) {
            return '<div class="row"><div><b>' + E(g.name) + '</b> <span class="muted small">' +
              (g.status === 'out' ? 'in inventory at qty 0 · ' : '') + 'needed for ' + E(g.neededFor.join(', ')) + '</span></div></div>';
          }).join('') +
          '<div class="toolbar"><button class="btn gold" id="fr-gaps-buy" type="button">ADD GAPS TO BUY LIST</button></div>' +
          '<p class="muted small">Added under “Fly tying materials” with price left at $0 for you to set. Open duplicates are skipped.</p>'
        : '<p class="muted">No gaps — every recipe material is on hand or covered by a substitute.</p>') +
      '</section>';

    var linked = {};
    list.forEach(function (r) { linked[norm(r.fly_name || r.name)] = true; });
    var candidates = asArray(global.DATA.flies).filter(function (f) {
      var n = typeof f === 'string' ? f : (f && f.name);
      return n && !linked[norm(n)];
    });
    if (candidates.length) {
      body += '<section class="card" style="margin-top:14px"><h3>Patterns without a recipe (' + candidates.length + ')</h3>' +
        '<p class="muted small">Drafts pre-fill from the pattern’s saved materials text — you review before saving.</p>' +
        candidates.slice(0, 60).map(function (f) {
          var n = typeof f === 'string' ? f : f.name;
          return '<div class="row"><div><b>' + E(n) + '</b></div>' +
            '<button class="btn" data-fr-draft="' + E(n) + '" type="button">DRAFT RECIPE</button></div>';
        }).join('') + '</section>';
    }

    body += '<section class="card" style="margin-top:14px"><h3>Import recipes</h3>' +
      '<p class="muted small">Paste a JSON array of recipes (fly_name, hook, thread, materials, steps, notes). Merges by pattern name; nothing is overwritten silently beyond matching recipes.</p>' +
      '<textarea id="fr-import" rows="4" style="width:100%" placeholder="[{&quot;fly_name&quot;:&quot;…&quot;,&quot;materials&quot;:[{&quot;name&quot;:&quot;…&quot;}]}]"></textarea>' +
      '<div class="toolbar"><button class="btn" id="fr-import-btn" type="button">IMPORT RECIPES</button></div>' +
      '<p class="muted small" id="fr-import-status" role="status"></p></section>';

    main.innerHTML = (typeof global.shell === 'function'
      ? global.shell('Fly Recipes', 'Recipes checked against your tying-material inventory: have, substitute, missing.', body)
      : body);

    var rerender = function () { if (typeof global.render === 'function') global.render(); };
    var save = function () {
      var name = document.getElementById('fr-name').value.trim();
      if (!name) { document.getElementById('fr-status').textContent = 'Pattern name is required.'; return; }
      var row = {
        fly_name: name,
        hook: document.getElementById('fr-hook').value.trim(),
        thread: document.getElementById('fr-thread').value.trim(),
        materials: parseMaterialsText(document.getElementById('fr-materials').value),
        steps: document.getElementById('fr-steps').value,
        notes: document.getElementById('fr-notes').value
      };
      if (editing === -2) { row.id = 'recipe-' + Date.now().toString(36); list.push(row); }
      else if (list[editing]) { row.id = list[editing].id || ''; list[editing] = Object.assign({}, list[editing], row); }
      editing = -1; global.__frDraft = null;
      if (typeof global.persistData === 'function') global.persistData();
      rerender();
    };
    var bind = function (id, fn) { var el = document.getElementById(id); if (el) el.onclick = fn; };
    bind('fr-new', function () { editing = -2; global.__frDraft = { materials: [] }; rerender(); });
    bind('fr-save', save);
    bind('fr-cancel', function () { editing = -1; global.__frDraft = null; rerender(); });
    bind('fr-gaps-buy', function () {
      var result = gapsToBuyItems(gapList(recipes(), inventoryPool(global.DATA)), global.DATA.buy_items);
      global.DATA.buy_items = result.items;
      if (typeof global.persistData === 'function') global.persistData();
      alert(result.added.length ? 'Added ' + result.added.length + ' gap item(s) to the Buy List.' : 'All gaps are already on the Buy List.');
      rerender();
    });
    bind('fr-export', function () {
      var blob = new Blob([JSON.stringify(recipes(), null, 2)], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'fishos-fly-recipes.json'; a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    });
    bind('fr-import-btn', function () {
      var result = importRecipes(recipes(), document.getElementById('fr-import').value);
      var status = document.getElementById('fr-import-status');
      if (!result.ok) { status.textContent = result.error; return; }
      global.DATA.fly_recipes = result.recipes;
      if (typeof global.persistData === 'function') global.persistData();
      status.textContent = 'Imported: ' + result.added + ' added, ' + result.updated + ' updated, ' + result.skipped + ' skipped.';
      setTimeout(rerender, 600);
    });
    main.querySelectorAll('[data-fr-edit]').forEach(function (b) {
      b.onclick = function () { editing = Number(b.getAttribute('data-fr-edit')); rerender(); };
    });
    main.querySelectorAll('[data-fr-del]').forEach(function (b) {
      b.onclick = function () {
        var i = Number(b.getAttribute('data-fr-del'));
        if (!confirm('Delete this recipe? The pattern and materials stay untouched.')) return;
        recipes().splice(i, 1); editing = -1;
        if (typeof global.persistData === 'function') global.persistData();
        rerender();
      };
    });
    main.querySelectorAll('[data-fr-draft]').forEach(function (b) {
      b.onclick = function () {
        var name = b.getAttribute('data-fr-draft');
        var fly = asArray(global.DATA.flies).find(function (f) {
          return norm(typeof f === 'string' ? f : f && f.name) === norm(name);
        });
        global.__frDraft = draftFromPattern(fly || name);
        editing = -2; rerender();
      };
    });
    return true;
  }

  /* Discoverability (owner Dec 18, 2026: "67 — I don't see any
     changes?"): the only entry was one small button appended to the
     end of the first toolbar on three pages, with no nav item. Now:
     a Fly Recipes item in the sidebar (menu -> Fly Recipes, 2 taps
     from anywhere) plus a banner card at the TOP of Fly Patterns /
     Fly Tying / Tying Materials (1 tap). Visible signed out too. */
  function after() {
    if (!global.state) return;
    var side = document.getElementById('side');
    if (side && !document.getElementById('fr-nav')) {
      var buttons = side.querySelectorAll('button.nav');
      var anchor = null;
      buttons.forEach(function (b) {
        var label = b.textContent.trim();
        if (label === 'Fly Tying' || label === 'Fly Pattern Index') anchor = b;
      });
      var item = document.createElement('button');
      item.id = 'fr-nav';
      item.className = 'nav' + (global.state.page === 'fly-recipes' ? ' active' : '');
      item.type = 'button';
      item.dataset.route = 'fly-recipes';
      item.innerHTML = '<span>Fly Recipes</span>';
      item.onclick = function () { global.go('fly-recipes'); };
      if (anchor && anchor.parentElement) anchor.parentElement.appendChild(item);
      else side.appendChild(item);
    }
    var main = document.getElementById('main');
    if (!main) return;
    if (['fly-patterns', 'fly-tying', 'fly-inventory', 'fly-materials',
         'fly-tying-materials', 'fly-pattern-index'].indexOf(global.state.page) >= 0 &&
        !document.getElementById('fr-entry')) {
      var list = recipes();
      var pool = inventoryPool(global.DATA);
      var tieable = list.filter(function (r) {
        return recipeAvailability(r, pool).tieable;
      }).length;
      var signedIn = !!(global.state.profile && global.state.profile.loggedIn);
      var banner = document.createElement('section');
      banner.id = 'fr-entry';
      banner.className = 'card';
      banner.style.cssText = 'margin:0 0 14px;border:1px solid rgba(232,182,76,.65)';
      banner.innerHTML = '<div class="toolbar"><h3 style="margin:0">Fly Recipes + Material Check</h3>' +
        '<button class="btn gold" id="fr-entry-btn" type="button" style="min-height:48px">' +
        'OPEN RECIPES</button></div>' +
        '<p class="muted small">' + (signedIn
          ? list.length + ' recipes · ' + tieable + ' tieable now · each recipe checked ' +
            'against your tying inventory (have / substitute / missing).'
          : 'Sign in to load your recipes and tying inventory — signed out this is read-only.') +
        '</p>';
      main.prepend(banner);
      document.getElementById('fr-entry-btn').onclick = function () { global.go('fly-recipes'); };
    }
  }

  if (global.fishosRender725 && typeof global.fishosRender725.register === 'function') {
    global.fishosRender725.register({ render: renderPage, after: after });
  }
})(typeof window !== 'undefined' ? window : globalThis);
