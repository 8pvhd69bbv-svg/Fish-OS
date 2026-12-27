/* FISH-092 fish artwork asset library v1 — resolver + decoration.
   Additive layer loaded last. Reads window.FISH_ART_REGISTRY
   (assets/fish-art/registry.js). When a surface names a species with
   ready artwork, that species' asset shows on its card/detail.
   Unknown or planned species resolve to null and keep existing
   imagery/placeholder — never a broken image. No data/auth touched. */
(function () {
  'use strict';
  var ALIASES = {
    'brown': 'brown-trout', 'german brown': 'brown-trout',
    'rio': 'brown-trout', 'salmo trutta': 'brown-trout',
    'rainbow': 'rainbow-trout', 'redband': 'redband-trout',
    'bull': 'bull-trout', 'brookie': 'brook-trout',
    'mackinaw': 'lake-trout', 'laker': 'lake-trout',
    'king': 'chinook-salmon', 'king salmon': 'chinook-salmon',
    'silver': 'coho-salmon', 'silver salmon': 'coho-salmon',
    'dog salmon': 'chum-salmon', 'humpback': 'pink-salmon',
    'red salmon': 'sockeye-salmon', 'dolly': 'dolly-varden',
    'grayling': 'arctic-grayling', 'gt': 'giant-trevally',
    'dorado': 'golden-dorado', 'smallie': 'smallmouth-bass',
    'largemouth': 'largemouth-bass', 'carp': 'common-carp',
    'pike': 'northern-pike', 'musky': 'muskellunge'
  };
  function keyOf(name) {
    return String(name || '').trim().toLowerCase()
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  }
  function entries() {
    var reg = (typeof window !== 'undefined' && window.FISH_ART_REGISTRY) || {};
    return Array.isArray(reg.species) ? reg.species : [];
  }
  var byKey = null;
  function index() {
    if (byKey) return byKey;
    byKey = {};
    entries().forEach(function (e) { if (e && e.key) byKey[e.key] = e; });
    return byKey;
  }
  /* resolve(name) -> registry entry with ready artwork, or null.
     Accepts display name, species key, or known alias. */
  function resolve(name) {
    var raw = String(name || '').trim().toLowerCase();
    if (!raw) return null;
    var key = ALIASES[raw] || keyOf(raw);
    var entry = index()[key] || null;
    if (!entry || entry.status !== 'ready' || !(entry.asset || entry.thumb)) return null;
    return entry;
  }
  function imgFor(name, size) {
    var entry = resolve(name);
    if (!entry) return null;
    var src = size === 'thumb' ? (entry.thumb || entry.asset) : (entry.asset || entry.thumb);
    if (!src) return null;
    var img = document.createElement('img');
    if (entry.key === 'brown-trout') img.style.objectFit = 'contain';
    img.src = src;
    img.alt = entry.name + ' artwork';
    img.loading = 'lazy';
    img.onerror = function () { img.remove(); };
    return img;
  }
  function decorate(root) {
    if (typeof document === 'undefined') return 0;
    var scope = root && root.querySelectorAll ? root : document;
    var added = 0;
    /* Species Tracker rows: .fishrow with a button naming the species. */
    scope.querySelectorAll('.fishrow').forEach(function (row) {
      if (row.querySelector('.fish-art-thumb')) return;
      var btn = row.querySelector('button');
      var name = btn ? btn.textContent.trim() : '';
      var img = imgFor(name, 'thumb');
      if (!img) return;
      img.className = 'fish-art-thumb';
      img.width = 44; img.height = 44;
      row.insertBefore(img, btn);
      added++;
    });
    /* Species detail modal hero. */
    var detail = scope.querySelector ? scope.querySelector('#species79-detail') : null;
    if (detail && !detail.querySelector('.fish-art-hero')) {
      var title = document.querySelector('.modal h2, .modal-title, #modalTitle');
      var name2 = detail.getAttribute('data-species') ||
        (title ? title.textContent.replace(/^SPECIES\s*[—-]\s*/i, '').trim() : '');
      var hero = imgFor(name2, 'card');
      if (hero) {
        hero.className = 'fish-art-hero';
        detail.insertBefore(hero, detail.firstChild);
        added++;
      }
    }
    /* Generic opt-in surfaces: <div data-fish-art="Brown Trout">. */
    scope.querySelectorAll('[data-fish-art]').forEach(function (host) {
      if (host.querySelector('.fish-art-img')) return;
      var img = imgFor(host.getAttribute('data-fish-art'),
        host.getAttribute('data-fish-art-size') === 'thumb' ? 'thumb' : 'card');
      if (!img) return;
      img.className = 'fish-art-img';
      host.appendChild(img);
      added++;
    });
    return added;
  }
  var api = { resolve: resolve, keyOf: keyOf, decorate: decorate,
    registry: function () { return entries(); } };
  if (typeof window !== 'undefined') window.FishArt = api;
  if (typeof document !== 'undefined' && document.addEventListener) {
    var queued = false;
    var run = function () { queued = false; decorate(document); };
    var schedule = function () {
      if (queued) return; queued = true;
      if (window.requestAnimationFrame) window.requestAnimationFrame(run);
      else setTimeout(run, 50);
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', schedule);
    } else schedule();
    if (window.MutationObserver && document.body) {
      /* Perf (V1.101): scope to #main, ignore our own img inserts. */
      var root = document.getElementById('main') || document.body;
      new MutationObserver(function (muts) {
        var relevant = muts.some(function (m) {
          return Array.prototype.some.call(m.addedNodes, function (n) {
            return !(n.classList && (n.classList.contains('fish-art-thumb') ||
              n.classList.contains('fish-art-hero') ||
              n.classList.contains('fish-art-img')));
          });
        });
        if (relevant) schedule();
      }).observe(root, { childList: true, subtree: true });
    }
  }
})();
