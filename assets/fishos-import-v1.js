/* Fish-OS V1.098: recipe + tying-inventory import builders.
   Audit (Dec 19, 2026) found NO recipe collection in the owner's
   files/sheets — only fragmentary named patterns. Nothing here is
   invented or seeded: these builders import what the owner supplies
   (CSV / JSON / paste), preview every row, and write only confirmed
   rows into the account payload (Supabase, signed-in only).
   Tying-inventory CSV import is sized for the owner's ~657-row sheet:
   header mapping + qty parsing are previewed before anything saves.
   Core logic pure + unit-tested (scripts/test-import-v1.mjs). */
(function (global) {
  'use strict';

  function asArray(x) { return Array.isArray(x) ? x : []; }
  function norm(s) {
    return String(s == null ? '' : s).toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
  }
  function uuid() {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      var r = Math.random() * 16 | 0;
      return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
    });
  }

  /* RFC-4180-ish CSV: quoted fields, embedded commas/newlines, CRLF. */
  function parseCSV(text) {
    var rows = [], row = [], field = '', inQuotes = false;
    var src = String(text || '');
    for (var i = 0; i < src.length; i++) {
      var ch = src[i];
      if (inQuotes) {
        if (ch === '"') {
          if (src[i + 1] === '"') { field += '"'; i++; }
          else inQuotes = false;
        } else field += ch;
      } else if (ch === '"') inQuotes = true;
      else if (ch === ',') { row.push(field); field = ''; }
      else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && src[i + 1] === '\n') i++;
        row.push(field); field = '';
        if (row.some(function (c) { return c.trim() !== ''; })) rows.push(row);
        row = [];
      } else field += ch;
    }
    row.push(field);
    if (row.some(function (c) { return c.trim() !== ''; })) rows.push(row);
    return rows;
  }
  function headerMap(headerRow, aliases) {
    var map = {};
    asArray(headerRow).forEach(function (h, idx) {
      var key = norm(h).replace(/ /g, '_');
      Object.keys(aliases).forEach(function (target) {
        if (map[target] == null && aliases[target].indexOf(key) >= 0) map[target] = idx;
      });
    });
    return map;
  }
  function cell(row, idx) {
    return idx == null || row[idx] == null ? '' : String(row[idx]).trim();
  }

  var RECIPE_ALIASES = {
    fly_name: ['fly_name', 'name', 'pattern', 'fly', 'pattern_name', 'title'],
    hook: ['hook', 'hook_size', 'hooks'],
    thread: ['thread'],
    materials: ['materials', 'material', 'ingredients'],
    steps: ['steps', 'instructions', 'tying_steps', 'directions'],
    notes: ['notes', 'note', 'comments']
  };
  function splitMaterials(text) {
    return String(text || '').split(/[;\n]+/).map(function (s) { return s.trim(); })
      .filter(Boolean).map(function (line) {
        var parts = line.split('|').map(function (p) { return p.trim(); });
        var m = { name: parts[0] };
        if (parts[1]) m.role = parts[1];
        if (parts[2]) m.substitute = parts[2];
        return m;
      }).filter(function (m) { return m.name; });
  }
  function cleanRecipe(r) {
    var name = String((r && (r.fly_name || r.name)) || '').trim();
    if (!name) return null;
    var materials = Array.isArray(r.materials)
      ? r.materials.map(function (m) {
          if (typeof m === 'string') return { name: m.trim() };
          if (!m || !String(m.name || '').trim()) return null;
          var out = { name: String(m.name).trim() };
          if (m.role) out.role = String(m.role);
          if (m.substitute) out.substitute = String(m.substitute);
          return out;
        }).filter(Boolean)
      : splitMaterials(r.materials);
    return {
      id: r.id ? String(r.id) : '', fly_name: name,
      hook: String(r.hook || ''), thread: String(r.thread || ''),
      materials: materials, steps: String(r.steps || ''),
      notes: String(r.notes || '')
    };
  }

  /* Paste format: blank-line separated blocks. First line = pattern
     name (or "Name: X"); "Hook:"/"Thread:"/"Notes:" lines map to
     fields; every other line is a material (name | role | substitute). */
  function parseRecipePaste(text) {
    return String(text || '').split(/\n\s*\n/).map(function (block) {
      var lines = block.split(/\n/).map(function (l) { return l.trim(); }).filter(Boolean);
      if (!lines.length) return null;
      var recipe = { fly_name: '', hook: '', thread: '', materials: [], steps: '', notes: '' };
      lines.forEach(function (line, i) {
        var m = /^(name|pattern|fly|hook|thread|notes?|steps?)\s*:\s*(.*)$/i.exec(line);
        if (m) {
          var key = m[1].toLowerCase();
          if (key === 'name' || key === 'pattern' || key === 'fly') recipe.fly_name = m[2];
          else if (key === 'hook') recipe.hook = m[2];
          else if (key === 'thread') recipe.thread = m[2];
          else if (key.indexOf('note') === 0) recipe.notes = m[2];
          else recipe.steps = m[2];
        } else if (i === 0 && !recipe.fly_name) recipe.fly_name = line;
        else recipe.materials.push.apply(recipe.materials, splitMaterials(line));
      });
      return cleanRecipe(recipe);
    }).filter(Boolean);
  }

  function detectRecipeFormat(text) {
    var t = String(text || '').trim();
    if (!t) return 'empty';
    if (t[0] === '[' || t[0] === '{') return 'json';
    var firstLine = t.split(/\n/)[0];
    if (firstLine.indexOf(',') >= 0) {
      var map = headerMap(parseCSV(firstLine)[0] || [], RECIPE_ALIASES);
      if (map.fly_name != null) return 'csv';
    }
    return 'paste';
  }

  /* Preview only — never mutates existing. status per row:
     new | duplicate (same name, same content) | update (same name,
     different content) | invalid. Dedupe within the file too. */
  function recipeImportPreview(text, existing) {
    var format = detectRecipeFormat(text);
    var parsed = [], error = null;
    if (format === 'empty') error = 'Nothing to import — paste CSV, JSON, or recipe blocks.';
    else if (format === 'json') {
      try {
        var data = JSON.parse(text);
        var list = Array.isArray(data) ? data : (data && data.recipes);
        if (!Array.isArray(list)) error = 'JSON must be an array of recipes (or {recipes:[...]}).';
        else parsed = list.map(cleanRecipe);
      } catch (e) { error = 'Not valid JSON: ' + e.message; }
    } else if (format === 'csv') {
      var rows = parseCSV(text);
      var map = headerMap(rows[0], RECIPE_ALIASES);
      parsed = rows.slice(1).map(function (row) {
        return cleanRecipe({
          fly_name: cell(row, map.fly_name), hook: cell(row, map.hook),
          thread: cell(row, map.thread), materials: cell(row, map.materials),
          steps: cell(row, map.steps), notes: cell(row, map.notes)
        });
      });
    } else parsed = parseRecipePaste(text);

    var existingByName = {};
    asArray(existing).forEach(function (r) {
      existingByName[norm(r && (r.fly_name || r.name))] = r;
    });
    var seenInFile = {};
    var previewRows = parsed.map(function (recipe, i) {
      if (!recipe) return { index: i, recipe: null, status: 'invalid', issues: ['No pattern name'] };
      var key = norm(recipe.fly_name);
      var issues = [];
      if (!recipe.materials.length) issues.push('No materials listed');
      if (seenInFile[key]) {
        return { index: i, recipe: recipe, status: 'duplicate', issues: issues.concat('Duplicate inside this import') };
      }
      seenInFile[key] = true;
      var prior = existingByName[key];
      if (!prior) return { index: i, recipe: recipe, status: 'new', issues: issues };
      var same = norm(prior.hook) === norm(recipe.hook) &&
        asArray(prior.materials).length === recipe.materials.length &&
        asArray(prior.materials).every(function (m, j) {
          return norm(typeof m === 'string' ? m : m.name) === norm(recipe.materials[j].name);
        });
      return { index: i, recipe: recipe, status: same ? 'duplicate' : 'update', issues: issues };
    });
    var counts = { new: 0, update: 0, duplicate: 0, invalid: 0 };
    previewRows.forEach(function (r) { counts[r.status]++; });
    return { format: format, error: error, rows: previewRows, counts: counts };
  }

  /* Apply confirmed rows only (by preview index). Updates replace the
     matching recipe's fields but keep its id; new rows get a UUID. */
  function applyRecipeImport(existing, preview, selectedIndexes, uuidFn) {
    var make = uuidFn || uuid;
    var selected = {};
    asArray(selectedIndexes).forEach(function (i) { selected[i] = true; });
    var recipes = asArray(existing).slice();
    var added = 0, updated = 0, skipped = 0;
    asArray(preview && preview.rows).forEach(function (row) {
      if (!selected[row.index] || !row.recipe ||
          row.status === 'duplicate' || row.status === 'invalid') { skipped++; return; }
      var idx = recipes.findIndex(function (r) {
        return norm(r && (r.fly_name || r.name)) === norm(row.recipe.fly_name);
      });
      if (idx >= 0) {
        recipes[idx] = Object.assign({}, recipes[idx], row.recipe,
          { id: recipes[idx].id || row.recipe.id || make() });
        updated++;
      } else {
        recipes.push(Object.assign({}, row.recipe, { id: row.recipe.id || make() }));
        added++;
      }
    });
    return { recipes: recipes, added: added, updated: updated, skipped: skipped };
  }

  /* Draft from an existing pattern (review before save; never saved
     by this function). Reuses FishRecipes when loaded. */
  function draftFromPattern(fly) {
    if (global.FishRecipes && global.FishRecipes.draftFromPattern) {
      return global.FishRecipes.draftFromPattern(fly);
    }
    var name = typeof fly === 'string' ? fly : String((fly && fly.name) || '');
    var text = (fly && typeof fly === 'object') ? String(fly.materials || '') : '';
    return { fly_name: name, hook: '', thread: '',
      materials: splitMaterials(text.replace(/,/g, ';')), steps: '', notes: '' };
  }

  /* ---- Tying inventory CSV ---- */
  var INVENTORY_ALIASES = {
    name: ['name', 'item', 'material', 'material_name', 'product', 'description'],
    qty: ['qty', 'quantity', 'count', 'on_hand', 'stock', 'amount', 'packs'],
    unit: ['unit', 'units', 'uom'],
    category: ['category', 'type', 'group'],
    color: ['color', 'colour'],
    size: ['size'],
    notes: ['notes', 'note', 'comments']
  };
  /* Qty mapping: "3" -> 3, "3 packs" -> 3, "" -> null (unknown,
     flagged), "lots"/"yes" -> null + issue. Never guesses a number. */
  function parseQty(raw) {
    var t = String(raw == null ? '' : raw).trim();
    if (!t) return { qty: null, issue: 'Qty blank — imported as unknown' };
    var m = /^-?\d+(?:\.\d+)?/.exec(t);
    if (!m) return { qty: null, issue: 'Qty "' + t + '" not a number — imported as unknown' };
    var n = Number(m[0]);
    if (n < 0) return { qty: null, issue: 'Qty negative — imported as unknown' };
    return { qty: n, issue: t.slice(m[0].length).trim() ? null : null };
  }
  function inventoryImportPreview(csvText, existing) {
    var rows = parseCSV(csvText);
    if (rows.length < 2) {
      return { error: 'CSV needs a header row plus at least one data row.',
        mapping: {}, rows: [], counts: { new: 0, update: 0, duplicate: 0, invalid: 0 } };
    }
    var map = headerMap(rows[0], INVENTORY_ALIASES);
    if (map.name == null) {
      return { error: 'No name/item/material column found in the header row.',
        mapping: map, rows: [], counts: { new: 0, update: 0, duplicate: 0, invalid: 0 } };
    }
    var existingByName = {};
    asArray(existing).forEach(function (m) {
      var n = typeof m === 'string' ? m : (m && m.name);
      if (n) existingByName[norm(n)] = m;
    });
    var seenInFile = {};
    var previewRows = rows.slice(1).map(function (row, i) {
      var name = cell(row, map.name);
      if (!name) return { index: i, item: null, status: 'invalid', issues: ['No material name'] };
      var q = parseQty(cell(row, map.qty));
      var issues = q.issue ? [q.issue] : [];
      var item = { name: name, qty: q.qty, unit: cell(row, map.unit),
        category: cell(row, map.category), color: cell(row, map.color),
        size: cell(row, map.size), notes: cell(row, map.notes) };
      Object.keys(item).forEach(function (k) { if (item[k] === '') delete item[k]; });
      if (q.qty == null) delete item.qty;
      var key = norm(name);
      if (seenInFile[key]) {
        return { index: i, item: item, status: 'duplicate', issues: issues.concat('Duplicate inside this import') };
      }
      seenInFile[key] = true;
      var prior = existingByName[key];
      if (!prior) return { index: i, item: item, status: 'new', issues: issues };
      var priorQty = (prior && typeof prior === 'object' && prior.qty != null)
        ? Number(prior.qty) : null;
      var same = priorQty === q.qty;
      return { index: i, item: item, status: same ? 'duplicate' : 'update',
        issues: issues, priorQty: priorQty };
    });
    var counts = { new: 0, update: 0, duplicate: 0, invalid: 0 };
    previewRows.forEach(function (r) { counts[r.status]++; });
    var mapping = {};
    Object.keys(map).forEach(function (k) { mapping[k] = rows[0][map[k]]; });
    return { error: null, mapping: mapping, rows: previewRows, counts: counts,
      totalRows: rows.length - 1 };
  }
  function applyInventoryImport(existing, preview, selectedIndexes) {
    var selected = {};
    asArray(selectedIndexes).forEach(function (i) { selected[i] = true; });
    var items = asArray(existing).slice();
    var added = 0, updated = 0, skipped = 0;
    asArray(preview && preview.rows).forEach(function (row) {
      if (!selected[row.index] || !row.item ||
          row.status === 'duplicate' || row.status === 'invalid') { skipped++; return; }
      var idx = items.findIndex(function (m) {
        return norm(typeof m === 'string' ? m : m && m.name) === norm(row.item.name);
      });
      if (idx >= 0) {
        var prior = typeof items[idx] === 'object' ? items[idx] : { name: items[idx] };
        items[idx] = Object.assign({}, prior, row.item);
        updated++;
      } else { items.push(Object.assign({}, row.item)); added++; }
    });
    return { items: items, added: added, updated: updated, skipped: skipped };
  }

  var api = {
    parseCSV: parseCSV, detectRecipeFormat: detectRecipeFormat,
    parseRecipePaste: parseRecipePaste, recipeImportPreview: recipeImportPreview,
    applyRecipeImport: applyRecipeImport, draftFromPattern: draftFromPattern,
    parseQty: parseQty, inventoryImportPreview: inventoryImportPreview,
    applyInventoryImport: applyInventoryImport, norm: norm
  };
  global.FishImport = api;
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
  function injectCss() {
    if (document.getElementById('fishos-import-css')) return;
    var s = document.createElement('style');
    s.id = 'fishos-import-css';
    s.textContent =
      '.fx-btn{min-height:44px;padding:10px 16px}' +
      '.fx-row{display:flex;gap:10px;align-items:flex-start;padding:8px 0;border-bottom:1px solid rgba(127,127,127,.25)}' +
      '.fx-row input[type=checkbox]{width:24px;height:24px;flex:none}' +
      '.fx-scroll{max-height:420px;overflow:auto}' +
      '@media (max-width:799px){.fx-btn{width:100%;min-height:48px}.fx-row{flex-wrap:wrap}}';
    document.head.appendChild(s);
  }
  var state = { recipePreview: null, inventoryPreview: null };

  function previewHtml(preview, kind) {
    if (!preview) return '';
    if (preview.error) return '<p class="notice">' + E(preview.error) + '</p>';
    var c = preview.counts;
    var head = '<p class="muted small">Preview: ' + c.new + ' new · ' + c.update +
      ' update · ' + c.duplicate + ' duplicate (skipped) · ' + c.invalid + ' invalid (skipped)' +
      (preview.mapping ? ' · columns: ' + Object.keys(preview.mapping).map(function (k) {
        return k + ' ← “' + E(preview.mapping[k]) + '”'; }).join(', ') : '') +
      '. Nothing saves until you confirm.</p>';
    var rows = preview.rows.slice(0, 200).map(function (r) {
      var label = kind === 'recipe'
        ? (r.recipe ? r.recipe.fly_name + ' (' + r.recipe.materials.length + ' materials)' : '(invalid)')
        : (r.item ? r.item.name + (r.item.qty != null ? ' × ' + r.item.qty : ' × ?') +
            (r.status === 'update' && r.priorQty != null ? ' (was ' + r.priorQty + ')' : '') : '(invalid)');
      var selectable = r.status === 'new' || r.status === 'update';
      return '<label class="fx-row"><input type="checkbox" data-fx-' + kind + '="' + r.index + '"' +
        (selectable ? ' checked' : ' disabled') + '><span><span class="tag">' +
        E(r.status.toUpperCase()) + '</span> ' + E(label) +
        (r.issues && r.issues.length
          ? '<br><span class="muted small">' + E(r.issues.join('; ')) + '</span>' : '') +
        '</span></label>';
    }).join('');
    if (preview.rows.length > 200) {
      rows += '<p class="muted small">Showing first 200 of ' + preview.rows.length +
        ' rows; confirm applies every checked row, including ones below the fold.</p>';
    }
    return head + '<div class="fx-scroll">' + rows + '</div>' +
      '<div class="toolbar"><button class="btn gold fx-btn" id="fx-' + kind +
      '-confirm" type="button">CONFIRM IMPORT (CHECKED ROWS)</button></div>' +
      '<p class="muted small" id="fx-' + kind + '-status" role="status"></p>';
  }

  function after() {
    if (!global.state) return;
    injectCss();
    var main = document.getElementById('main');
    if (!main) return;
    var page = global.state.page;
    if (page === 'fly-recipes' && !document.getElementById('fx-recipe-card')) {
      var card = document.createElement('section');
      card.id = 'fx-recipe-card';
      card.className = 'card';
      card.style.cssText = 'margin:14px 0;border:1px solid rgba(232,182,76,.65)';
      card.innerHTML = '<h3>Import recipes — CSV / JSON / paste</h3>' +
        '<p class="muted small"><b>Content blocker, stated plainly:</b> no recipe ' +
        'collection was found in your files or sheets (only fragmentary named patterns), ' +
        'so Fish-OS has nothing to seed and invents nothing. Import your own recipes here, ' +
        'or draft from a pattern above. Preview first; only checked rows save, to your ' +
        'account only.</p>' +
        '<textarea id="fx-recipe-text" rows="6" style="width:100%" placeholder="' +
        'CSV with header fly_name,hook,thread,materials,steps,notes — or a JSON array — ' +
        'or paste blocks: pattern name, Hook: …, then one material per line"></textarea>' +
        '<div class="toolbar"><button class="btn fx-btn" id="fx-recipe-preview" type="button">' +
        'PREVIEW IMPORT</button>' +
        '<label class="btn fx-btn">LOAD FILE<input id="fx-recipe-file" type="file" ' +
        'accept=".csv,.json,.txt" hidden></label></div><div id="fx-recipe-out"></div>';
      main.appendChild(card);
      bindImport('recipe');
    }
    if (['fly-inventory', 'fly-tying', 'fly-materials', 'fly-tying-materials']
        .indexOf(page) >= 0 && !document.getElementById('fx-inventory-card')) {
      var inv = document.createElement('section');
      inv.id = 'fx-inventory-card';
      inv.className = 'card';
      inv.style.cssText = 'margin:14px 0;border:1px solid rgba(232,182,76,.65)';
      inv.innerHTML = '<h3>Import tying inventory — sheet CSV</h3>' +
        '<p class="muted small">Export your tying-inventory sheet as CSV and load it here ' +
        '(built for ~657 rows). Column mapping and quantity parsing are previewed row by ' +
        'row; duplicates are skipped, qty changes show as updates, blank/unreadable qty ' +
        'imports as unknown — never guessed. Only checked rows save, to your account only.</p>' +
        '<textarea id="fx-inventory-text" rows="6" style="width:100%" placeholder="' +
        'name,qty,unit,category,notes&#10;…"></textarea>' +
        '<div class="toolbar"><button class="btn fx-btn" id="fx-inventory-preview" type="button">' +
        'PREVIEW IMPORT</button>' +
        '<label class="btn fx-btn">LOAD CSV FILE<input id="fx-inventory-file" type="file" ' +
        'accept=".csv,.txt" hidden></label></div><div id="fx-inventory-out"></div>';
      main.appendChild(inv);
      bindImport('inventory');
    }
  }
  function bindImport(kind) {
    var textEl = document.getElementById('fx-' + kind + '-text');
    var fileEl = document.getElementById('fx-' + kind + '-file');
    if (fileEl) fileEl.onchange = function () {
      var f = fileEl.files && fileEl.files[0];
      if (f) f.text().then(function (t) { textEl.value = t; });
    };
    var btn = document.getElementById('fx-' + kind + '-preview');
    if (!btn) return;
    btn.onclick = function () {
      var out = document.getElementById('fx-' + kind + '-out');
      if (kind === 'recipe') {
        state.recipePreview = recipeImportPreview(textEl.value, global.DATA.fly_recipes);
        out.innerHTML = previewHtml(state.recipePreview, 'recipe');
      } else {
        state.inventoryPreview = inventoryImportPreview(textEl.value, global.DATA.fly_tying_inventory);
        out.innerHTML = previewHtml(state.inventoryPreview, 'inventory');
      }
      var confirmBtn = document.getElementById('fx-' + kind + '-confirm');
      if (confirmBtn) confirmBtn.onclick = function () { confirmImport(kind); };
    };
  }
  function confirmImport(kind) {
    var status = document.getElementById('fx-' + kind + '-status');
    if (!signedIn()) {
      if (status) status.textContent = 'Sign in first — imports save to your account only.';
      return;
    }
    var checked = Array.prototype.map.call(
      document.querySelectorAll('[data-fx-' + kind + ']:checked'),
      function (el) { return Number(el.getAttribute('data-fx-' + kind)); });
    /* Rows past the 200-row display cap default to selected when
       new/update, matching the preview note. */
    var preview = kind === 'recipe' ? state.recipePreview : state.inventoryPreview;
    if (preview && preview.rows.length > 200) {
      preview.rows.slice(200).forEach(function (r) {
        if (r.status === 'new' || r.status === 'update') checked.push(r.index);
      });
    }
    var result;
    if (kind === 'recipe') {
      result = applyRecipeImport(global.DATA.fly_recipes, preview, checked);
      global.DATA.fly_recipes = result.recipes;
    } else {
      result = applyInventoryImport(global.DATA.fly_tying_inventory, preview, checked);
      global.DATA.fly_tying_inventory = result.items;
    }
    if (typeof global.persistData === 'function') global.persistData();
    if (status) {
      status.textContent = 'Imported: ' + result.added + ' added, ' + result.updated +
        ' updated, ' + result.skipped + ' skipped.';
    }
    setTimeout(function () { if (typeof global.render === 'function') global.render(); }, 700);
  }
  if (global.fishosRender725 && typeof global.fishosRender725.register === 'function') {
    global.fishosRender725.register({ after: after });
  }
})(typeof window !== 'undefined' ? window : globalThis);
