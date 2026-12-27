/* Icon set A (owner pick, Dec 19, 2026): clean single-weight line icons,
   lime on dark, sitewide. Replaces the raster sprite pack (mobile) and
   the desktop-only vector backgrounds with ONE set at every width.
   Keepers per owner: fish, pin, wizard, weather, compass, log.
   Rod is a single line; fly is a proper tied-fly silhouette.
   Owner custom icons (state.customIcons) still win over set A.
   Also owns the scroll fix: left column scrolls on its own and every
   route change (incl. Dashboard) lands at the top of #main instantly.
   Presentation/navigation only; no data or handlers changed. */
(function (global) {
  'use strict';

  /* 24x24, stroke=currentColor (lime via CSS), fill none, round caps. */
  var ICONS = {
    trip: '<path d="M2 19 9 6l7 13H2Zm11-6 4-6 5 12h-6M6 12l3 2 3-2M9 6V2h5l-1 1.5L14 5H9"/>',
    patterns: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M9 3v18M13 8h4m-4 4h4m-4 4h2M2 8h4m-4 8h4"/>',
    cast: '<path d="m3 21 9-13C17 1 22 5 21 9c-1 5-8 4-9 9M9 18l3 3 3-3M3 16l4 3"/>',
    game: '<path d="M8 6h8c3 0 4 2 5 7l1 4c0 3-3 4-5 1l-2-2H9l-2 2c-2 3-5 2-5-1l1-4c1-5 2-7 5-7Z M6 11h4M8 9v4m7-1h.2m2-2h.2"/>',
    recap: '<path d="M4 3v17h17M8 16v-4m5 4V7m5 9V4"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="M12 5v1.4M12 17.6V19M5 12h1.4M17.6 12H19M7 7l1 1M16 16l1 1M17 7l-1 1M8 16l-1 1"/><path d="m16.2 7.8-2.5 5.7-5.9 2.7 2.7-5.9z"/><circle cx="12" cy="12" r=".8" fill="currentColor" stroke="none"/>',
    fish: '<path d="M2.6 11.2C5 8 8.4 6.2 12.4 6.4l7.4-1.8-1.4 6.6 1.4 6.6-7.4-1.8c-4 .2-7.4-1.6-9.8-4.8Z"/><path d="M8.4 6.6 11 4.2l2.4 2.2M7 9c.9 1.5.9 3 0 4.5M10.2 15l1.9 2.2 2-1.8"/><circle cx="5.8" cy="10.4" r=".9" fill="currentColor" stroke="none"/><path d="M3 20.4c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0"/>',
    pin: '<path d="M12 21.6C12 21.6 5.2 15.8 5.2 10 5.2 6.2 8.2 3.2 12 3.2s6.8 3 6.8 6.8c0 5.8-6.8 11.6-6.8 11.6Z"/><circle cx="12" cy="10" r="4.3"/><circle cx="12" cy="8.4" r="1.1" fill="currentColor" stroke="none"/><path d="M8.8 12.8c1-1.7 2-2.4 3.2-2.4s2.2.7 3.2 2.4M9.2 6.6c.7 1.5.7 3.2 0 4.8M14.8 6.6c-.7 1.5-.7 3.2 0 4.8"/>',
    wizard: '<path d="M15.2 2.4c.4 3.6-.8 6-3.2 8.2l-3.4 3.1h8l-3.1-3.2c2.2-.9 3.6-2.7 4-5.3l-2.3-2.8Z"/><path d="M3 16.6c6-1.9 12-1.9 18 0-1.3 2.1-4.7 3.4-9 3.4s-7.7-1.3-9-3.4Z"/><path d="M8.2 13.7c2.5.7 5.1.7 7.6 0"/><path d="m11.4 7.4.4 1.1 1.1.4-1.1.4-.4 1.1-.4-1.1-1.1-.4 1.1-.4z"/>',
    weather: '<circle cx="7.4" cy="7.4" r="2.7"/><path d="M7.4 1.8v1.5M1.8 7.4h1.5M3.5 3.5l1 1M11.3 3.5l-1 1"/><path d="M9.2 16.4h8.3c2 0 3.5-1.5 3.5-3.4 0-1.7-1.2-3.1-2.9-3.4-.7-2.3-2.8-3.8-5.2-3.8-2.7 0-5 1.9-5.5 4.5-1.4.3-2.4 1.5-2.4 3 0 1.7 1.4 3.1 3.1 3.1h1.1Z"/><path d="m8.6 18.8-1 2.4M12.6 18.8l-1 2.4M16.6 18.8l-1 2.4"/>',
    log: '<path d="M6.2 3.4h12.3v17.2H6.2z"/><path d="M6.2 3.4c-1.5 0-2.7 1.1-2.7 2.6v12c0 1.5 1.2 2.6 2.7 2.6M9.2 8h5.2M9.2 11.2h5.2"/><path d="m16.6 7.4 1.3 1.3 2.3-2.7"/><path d="M9.4 17.4c1.3-1.7 3.1-2.4 4.9-2l2.1-1-.5 2.1.5 2.1-2.1-1c-1.8.4-3.6-.3-4.9-2Z"/><circle cx="11.2" cy="16.8" r=".6" fill="currentColor" stroke="none"/>',
    /* Rod: one continuous line — grip, blank, drooping fly line to the fly. */
    rod: '<path d="M3.8 20.8 20.2 3.8"/><path d="M3.8 20.8l3.4-3.4M5.4 17.4l1.8 1.8M9 15.8l1.5 1.5M12.3 12.5l1.3 1.3M15.4 9.4l1.1 1.1M18 6.8l.9.9"/><circle cx="9.2" cy="18.2" r="2.2"/><circle cx="9.2" cy="18.2" r=".6" fill="currentColor" stroke="none"/><path d="M20.2 3.8c1.8 4.8.2 10.4-4 14.2M20.2 3.8C17.5 1.8 13.8 2 11.5 4.2c-1.5 1.5-3.8 1.7-5.5.5"/>',
    /* Fly: hook, segmented body, swept wing, hackle, tail fibers. */
    fly: '<path d="M15.8 9.8C13.6 5.6 9.8 3.4 5.4 4.2c.4 4.4 3 7.8 7.2 9.4"/><path d="M15.8 9.8c-3.4-.6-6.6.5-9.2 3M14.2 12.2l-5.4 4.2c-1.7 1.7-1.4 4.4.5 5.6 1.7 1.1 3.9.2 4.6-1.7"/><path d="M15.8 9.8l4.2-1.4M18.8 6.8l2 1.6-2 1.6"/><path d="M12.4 8 9.2 4.8M11.2 10.8 7.2 8.6M10.4 13.4 6.2 12.6M8.8 16.4l-4.2 3.2M10.6 17.8l-2.8 3.8M12.6 15.8l-1 4.4"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="16" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4M7 14h2M11 14h2M15 14h2M7 17.5h2"/><rect x="13.8" y="15.8" width="3" height="3" rx=".6"/>',
    backpack: '<path d="M6 21v-9a6 6 0 0 1 12 0v9z"/><path d="M9.5 6.5V5a2.5 2.5 0 0 1 5 0v1.5M9 21v-5.5h6V21M6 14H3.8v5H6M18 14h2.2v5H18"/>',
    box: '<path d="m3.5 7.5 8.5-4 8.5 4v9l-8.5 4-8.5-4z"/><path d="m3.5 7.5 8.5 4 8.5-4M12 11.5v9"/>',
    book: '<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z"/><path d="M5 19.5V4.5M19 18H6.5"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.7 2.6 2.7 15.4 0 18M12 3c-2.7 2.6-2.7 15.4 0 18"/>',
    map: '<path d="m3.5 6 5.5-2.5L15 6l5.5-2.5v14L15 20l-6-2.5L3.5 20z"/><path d="M9 3.5v14M15 6v14"/>',
    trophy: '<path d="M7.5 3.5h9V9a4.5 4.5 0 0 1-9 0z"/><path d="M7.5 5.5H4v2.5A3.5 3.5 0 0 0 7.5 11.5M16.5 5.5H20V8a3.5 3.5 0 0 1-3.5 3.5M12 13.5V17M8.5 20.5h7M12 17l-1.5 3.5h3z"/>',
    gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1"/>',
    user: '<circle cx="12" cy="8" r="3.8"/><path d="M4.5 20.5c1.4-3.4 4.1-5 7.5-5s6.1 1.6 7.5 5"/>',
    upload: '<path d="M12 16V4M7 8.5 12 3.5l5 5"/><path d="M4 16v3.5A1.5 1.5 0 0 0 5.5 21h13A1.5 1.5 0 0 0 20 19.5V16"/>',
    check: '<circle cx="12" cy="12" r="9"/><path d="m8.5 12.5 2.5 2.5 4.5-5.5"/>',
    knot: '<path d="M7 5c3 0 7 7 10 7M17 5c-3 0-7 7-10 7"/><path d="M7 12c0 3.5 2.2 6 5 6s5-2.5 5-6"/><circle cx="7" cy="5" r="1.6"/><circle cx="17" cy="5" r="1.6"/>',
    pulse: '<path d="M3 12h4l2.5-6 4 11 2.5-5H21"/>',
    portfolio: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="9" r="1.5"/><path d="m4 18 5-5 3 3 4-5 5 6"/>',
    camera: '<path d="M3.5 7.5h3l2-3h7l2 3h3v12h-17z"/><circle cx="12" cy="13" r="3.8"/>',
    /* Recipe card: tying recipe sheet with a small fly. */
    recipe: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8.5 7.5h7M8.5 20.5v-3h7v3"/><path d="M15.5 11c-1.8-2-4-2.8-6.2-2.4.5 2.2 1.9 3.8 4 4.7M15.5 11l2.6-.5M13.8 13.6l-2.4 1.8c-.8.8-.7 2 .2 2.6.8.5 1.8.1 2.1-.8"/>',
    /* Link Review: chain links. */
    link: '<path d="M10.5 13.5a4 4 0 0 0 5.7 0l2.8-2.8a4 4 0 1 0-5.7-5.7L11.8 6.5"/><path d="M13.5 10.5a4 4 0 0 0-5.7 0L5 13.3a4 4 0 1 0 5.7 5.7l1.5-1.5"/>',
    /* Research: magnifier (was same book as Resources). */
    search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5M8 10.5h5M10.5 8v5"/>',
    /* Resources: library shelf of saved references. */
    library: '<path d="M4 21h16M5.5 21V5.5h3.5V21M10.5 21V5.5H14V21M15.5 21l1.8-13.8 3.4.9L18.9 21"/>'
  };

  /* Sidebar / mobile-bar label -> set A icon (+ legacy custom-icon key). */
  var LABELS = {
    'Dashboard': ['compass', 'home'], 'HOME': ['compass', 'home'],
    'Trips': ['trip', 'trip'], 'TRIPS': ['trip', 'trip'],
    'Journal': ['log', 'fish'], 'JOURNAL': ['log', 'book'],
    'Locations': ['pin', 'map'], 'Maps': ['map', 'map'], 'Map': ['map', 'map'],
    'Calendar': ['calendar', 'map'],
    'Tracking': ['trophy', 'gear'],
    'Fish Tracker': ['fish', 'fish'], 'Species Tracker': ['fish', 'fish'],
    'Species tracker': ['fish', 'fish'], 'Fish List': ['fish', 'fish'],
    'FISH': ['fish', 'fish'],
    'Fly Tying': ['fly', 'fly'], 'FLIES': ['fly', 'fly'], 'Flies': ['fly', 'fly'], 'Fish': ['fish', 'fish'],
    'Fly Pattern Index': ['patterns', 'fly'], 'Fly Patterns': ['patterns', 'fly'],
    'Gear': ['rod', 'gear'], 'Gear Health': ['pulse', 'gear'],
    'Inventory': ['box', 'box'],
    'Research': ['search', 'book'], 'Portfolio': ['portfolio', null], 'Media Library': ['camera', null], 'Resources': ['library', 'book'],
    'Fly Recipes': ['recipe', 'fly'], 'Link Review': ['link', null],
    'Destinations': ['globe', 'globe'],
    'Knots': ['knot', 'fly'], 'Casting': ['cast', 'trip'],
    'Packing': ['backpack', 'box'],
    'Stillwater Game': ['game', null],
    'Wyatt the Wizard': ['wizard', null], 'FishOS AI': ['wizard', null],
    'Water Profile': ['weather', null],
    'Season Recap': ['recap', null], 'Year Recap': ['recap', null],
    'Pre-trip Check': ['check', null],
    'Owner Tools': ['gear', null],
    'Account': ['user', 'gear'], 'ACCOUNT': ['user', 'gear'],
    'Upload': ['upload', 'box'],
    'Custom Icons': ['gear', 'gear'],
    'Custom Icons + Upload Guide': ['gear', 'gear'],
    'Upload Guide': ['book', 'book']
  };

  /* Route (onclick go('...') / data-route) is the stable key: legacy
     label markup varies and label matching painted compass everywhere
     live (V1.113). Route first, label fallback. */
  var ROUTES = {
    'home': 'compass', 'dashboard': 'compass', 'trip': 'trip', 'trips': 'trip',
    'portfolio': 'portfolio', 'journal': 'log', 'fish-tracker': 'fish', 'fish-list': 'fish',
    'species-tracker': 'fish', 'fly-patterns': 'patterns', 'fly-pattern-index': 'patterns', 'fly-tying': 'fly',
    'gear': 'rod', 'account': 'user', 'locations': 'pin', 'maps': 'map',
    'calendar': 'calendar', 'tracking': 'trophy', 'inventory': 'box',
    'research': 'search', 'destinations': 'globe', 'resources': 'library',
    'fly-recipes': 'recipe', 'link-review': 'link',
    'knots': 'knot', 'casting': 'cast', 'packing': 'backpack',
    'fishing-game': 'game', 'fishos-ai': 'wizard', 'upload': 'upload',
    'custom-icons': 'gear', 'gear-health': 'pulse'
  };
  function iconForRoute(route) {
    return ROUTES[String(route || '').trim()] || null;
  }
  function iconForLabel(label) {
    var hit = LABELS[String(label || '').trim()];
    return hit ? { icon: hit[0], customKey: hit[1] } : null;
  }
  function svg(name) {
    var body = ICONS[name] || ICONS.compass;
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" ' +
      'aria-hidden="true" focusable="false">' + body + '</svg>';
  }
  /* Route changes scroll to top; in-page re-renders never do. */
  function shouldScrollTop(prevPage, nextPage, viaNav) {
    return !!viaNav || prevPage !== nextPage;
  }

  var api = { ICONS: ICONS, LABELS: LABELS, ROUTES: ROUTES, iconForRoute: iconForRoute, iconForLabel: iconForLabel,
    svg: svg, shouldScrollTop: shouldScrollTop };
  global.FishIconsA = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof document === 'undefined') return;

  function customIcon(key) {
    try {
      return key && typeof state !== 'undefined' && state.customIcons
        ? state.customIcons[key] : null;
    } catch (e) { return null; }
  }

  function paintButton(button) {
    var labelEl = button.querySelector('span:not(.ico)');
    var label = (labelEl ? labelEl.textContent : button.textContent).trim();
    var route = button.dataset && (button.dataset.route || button.dataset.f53route || button.dataset.ui68Route);
    if (!route) {
      var oc = button.getAttribute && button.getAttribute('onclick');
      var m = oc && oc.match(/go\(['"]([^'"]+)['"]\)/);
      if (m) route = m[1];
    }
    var byRoute = iconForRoute(route);
    var hit = byRoute ? { icon: byRoute, customKey: null } : iconForLabel(label);
    if (!hit) { /* V1.113: legacy markup varies; match known label in text */
      var text = (button.textContent || '').replace(/\s+/g, ' ').trim();
      var keys = Object.keys(LABELS).sort(function(a,b){return b.length-a.length;});
      for (var i = 0; i < keys.length; i++) {
        if (text === keys[i] || text.indexOf(keys[i]) !== -1) { hit = iconForLabel(keys[i]); break; }
      }
    }
    if (!hit) return;
    var slot = button.querySelector('.ico');
    if (!slot) {
      slot = document.createElement('span');
      slot.className = 'ico';
      button.prepend(slot);
    }
    var custom = null; /* V1.102: set A pictured icons win nav; custom pack kept on Custom Icons page */
    var want = custom ? 'custom:' + hit.customKey : 'a:' + hit.icon;
    if (slot.dataset.iconA === want && slot.firstElementChild) return;
    slot.dataset.iconA = want; slot.dataset.iconName = hit.icon;
    slot.classList.add('ico-a');
    slot.classList.remove('nav-art74', 'nav-art72', 'nav-vector79');
    slot.style.removeProperty('--nav-vector79');
    slot.setAttribute('aria-hidden', 'true');
    if (custom) {
      var img = document.createElement('img');
      img.src = custom; img.alt = '';
      slot.innerHTML=''; slot.appendChild(img);
    } else {
      slot.innerHTML = svg(hit.icon);
    }
  }

  function paintMenu() {
    var b = document.getElementById('menuBtn');
    if (!b || b.dataset.iconA === 'a:menu') return;
    b.dataset.iconA = 'a:menu';
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
  }
  function paint() {
    paintMenu();
    if(global.FishOS?.organizeNav) global.FishOS.organizeNav();
    document.querySelectorAll('#side button.nav, #mobilebar button')
      .forEach(paintButton);
    /* Any in-page slot that opts in with data-icon-a. */
    document.querySelectorAll('[data-icon-a]').forEach(function (slot) {
      var name = slot.getAttribute('data-icon-a');
      /* ROOT CAUSE V1.113 compass-everywhere: dataset.iconA writes the
         data-icon-a attribute, so this loop re-matched every painted nav
         slot, read name='a:pin', svg() fell back to compass and overwrote
         the correct icon. Opt-in slots carry a bare icon name only. */
      if (!name || name.indexOf('a:') === 0 || !ICONS[name]) return;
      if (slot.dataset.iconA === 'a:' + name && slot.firstElementChild) return;
      slot.dataset.iconA = 'a:' + name;
      slot.classList.add('ico-a');
      slot.innerHTML = svg(name);
    });
  }

  /* --- scroll: #main is the page scroller, #side scrolls itself --- */
  function scrollTopNow() {
    var main = document.getElementById('main');
    if (main) main.scrollTop = 0;
    if (global.scrollY) global.scrollTo(0, 0);
    keepActiveNavVisible();
  }
  function keepActiveNavVisible() {
    var side = document.getElementById('side');
    if (!side) return;
    var active = side.querySelector('button.nav.active');
    if (!active) return;
    var top = active.offsetTop, bottom = top + active.offsetHeight;
    if (top < side.scrollTop) side.scrollTop = Math.max(0, top - 8);
    else if (bottom > side.scrollTop + side.clientHeight) {
      side.scrollTop = bottom - side.clientHeight + 8;
    }
  }
  function afterNav() {
    /* Instant, twice: render may finish async (hydration, maps). */
    scrollTopNow();
    if (global.requestAnimationFrame) {
      global.requestAnimationFrame(scrollTopNow);
    }
    setTimeout(scrollTopNow, 60);
  }
  function wrapNav(name) {
    var orig = global[name];
    if (typeof orig !== 'function' || orig.__iconAWrapped) return;
    var wrapped = function () {
      var prev = (typeof state !== 'undefined' && state.page) || null;
      var result = orig.apply(this, arguments);
      var next = (typeof state !== 'undefined' && state.page) || null;
      if (shouldScrollTop(prev, next, true)) afterNav();
      paint();
      return result;
    };
    wrapped.__iconAWrapped = true;
    global[name] = wrapped;
  }

  function wire() {
    wrapNav('go');
    wrapNav('back');
    paint();
  }

  if (global.fishosRender725 && typeof global.fishosRender725.register === 'function') {
    global.fishosRender725.register({ after: paint });
  }
  /* Sidebar/mobile bar are rebuilt by legacy renderers; repaint set A.
     paintButton no-ops when already correct, so this cannot loop. */
  if (typeof MutationObserver !== 'undefined') {
    var observer = new MutationObserver(function (muts) {
      /* Perf (V1.101): ignore mutations inside our own .ico slots. */
      var relevant = muts.some(function (m) {
        return !(m.target.closest && m.target.closest('.ico'));
      });
      if (relevant && !observer.queued) {
        observer.queued = true;
        Promise.resolve().then(function(){observer.queued = false; paint();});
      }
    });
    ['side', 'mobilebar'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) observer.observe(el, { childList: true, subtree: true });
    });
  }
  global.addEventListener('popstate', afterNav);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', wire, { once: true });
  } else wire();
  setTimeout(wire, 250); setTimeout(paint, 800); setTimeout(paint, 1800);
  // Observe late sidebar rebuilds without polling modern browsers.
  global.addEventListener('pageshow', paint);
  if (typeof MutationObserver === 'undefined') setInterval(paint, 1000);
  api.paint = paint;
  api.scrollTopNow = scrollTopNow;
})(typeof window !== 'undefined' ? window : globalThis);
