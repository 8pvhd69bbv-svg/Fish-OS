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
    compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/><circle cx="12" cy="12" r=".6" fill="currentColor" stroke="none"/>',
    fish: '<path d="M2.5 12c3.2-4.6 7.4-7 12-6.2L21 12l-6.5 6.2c-4.6.8-8.8-1.6-12-6.2Z"/><path d="M2.5 12 5 7.5v9Z"/><path d="M14.5 6.4c1.2 1.7 1.2 9.5 0 11.2"/><circle cx="17.6" cy="10.6" r="1" fill="currentColor" stroke="none"/>',
    pin: '<path d="M12 21.5S5 15.6 5 9.8A7 7 0 0 1 19 9.8c0 5.8-7 11.7-7 11.7Z"/><circle cx="12" cy="9.8" r="2.6"/>',
    wizard: '<path d="M13.5 2.5c.4 3.4-.6 5.4-2.4 7.4l-3.6 4h9l-2.8-3.1c1.9-.6 3.3-2 3.8-4.3"/><path d="M3.5 15.8c5.7-1.6 11.3-1.6 17 0"/><path d="M8 20.8c1.2-1 2.6-1.5 4-1.5s2.8.5 4 1.5"/><path d="m18.6 3.4.5 1.4 1.4.5-1.4.5-.5 1.4-.5-1.4-1.4-.5 1.4-.5z"/>',
    weather: '<circle cx="8" cy="8" r="3.2"/><path d="M8 2.5v1.6M2.5 8h1.6M4.1 4.1l1.1 1.1M11.9 4.1l-1.1 1.1"/><path d="M10 20.5h7.2a3.8 3.8 0 0 0 .6-7.5 5.2 5.2 0 0 0-9.9 1.4A3.4 3.4 0 0 0 10 20.5Z"/>',
    log: '<path d="M6 3.5h12a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H6z"/><path d="M6 3.5v17M9.5 8h6M9.5 12h6M9.5 16h4"/>',
    /* Rod: one continuous line — grip, blank, drooping fly line to the fly. */
    rod: '<path d="M3.5 20.5 6 18M6 18 18.6 4.2c2.6 3.4 3.2 7.6 1.8 12.2"/><circle cx="8.6" cy="15.4" r="2.3"/><circle cx="20.4" cy="18.6" r=".9" fill="currentColor" stroke="none"/>',
    /* Fly: hook, segmented body, swept wing, hackle, tail fibers. */
    fly: '<path d="M15.5 3.5c-3.8 1-6.6 3.4-8.2 7.2L5 15.5"/><path d="M5 15.5c-.8 2.4.6 4.6 3 5 2 .3 3.6-1 3.7-3"/><path d="M15.5 3.5c1.8-.8 3.6-.6 5 .6-1.6 1.8-3.8 2.6-6.2 2.4"/><path d="M10.8 7.6 8 5.4M9.4 10.2 6.2 8.8M8.2 12.8l-3.4-.6"/><path d="M12.6 5.8l1.8 2M10.9 8.4l2.2 1.6M9.2 11l2.4 1.2"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="16" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4M7.5 14.5h3M13.5 14.5h3M7.5 17.8h3"/>',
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
    camera: '<path d="M3.5 7.5h3l2-3h7l2 3h3v12h-17z"/><circle cx="12" cy="13" r="3.8"/>'
  };

  /* Sidebar / mobile-bar label -> set A icon (+ legacy custom-icon key). */
  var LABELS = {
    'Dashboard': ['compass', 'home'], 'HOME': ['compass', 'home'],
    'Trips': ['pin', 'trip'], 'TRIPS': ['pin', 'trip'],
    'Journal': ['log', 'fish'], 'JOURNAL': ['log', 'book'],
    'Locations': ['pin', 'map'], 'Maps': ['map', 'map'], 'Map': ['map', 'map'],
    'Calendar': ['calendar', 'map'],
    'Tracking': ['trophy', 'gear'],
    'Fish Tracker': ['fish', 'fish'], 'Species Tracker': ['fish', 'fish'],
    'Species tracker': ['fish', 'fish'], 'Fish List': ['fish', 'fish'],
    'FISH': ['fish', 'fish'],
    'Fly Tying': ['fly', 'fly'], 'FLIES': ['fly', 'fly'],
    'Fly Pattern Index': ['fly', 'fly'], 'Fly Patterns': ['fly', 'fly'],
    'Gear': ['rod', 'gear'], 'Gear Health': ['pulse', 'gear'],
    'Inventory': ['box', 'box'],
    'Research': ['book', 'book'], 'Resources': ['book', 'book'],
    'Destinations': ['globe', 'globe'],
    'Knots': ['knot', 'fly'], 'Casting': ['rod', 'trip'],
    'Packing': ['backpack', 'box'],
    'Stillwater Game': ['fish', null],
    'Wyatt the Wizard': ['wizard', null], 'FishOS AI': ['wizard', null],
    'Water Profile': ['weather', null],
    'Season Recap': ['log', null], 'Year Recap': ['log', null],
    'Pre-trip Check': ['check', null],
    'Owner Tools': ['gear', null],
    'Account': ['user', 'gear'], 'ACCOUNT': ['user', 'gear'],
    'Upload': ['upload', 'box'],
    'Custom Icons': ['gear', 'gear'],
    'Custom Icons + Upload Guide': ['gear', 'gear'],
    'Upload Guide': ['book', 'book']
  };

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

  var api = { ICONS: ICONS, LABELS: LABELS, iconForLabel: iconForLabel,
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
    var label = button.textContent.trim();
    var hit = iconForLabel(label);
    if (!hit) return;
    var slot = button.querySelector('.ico');
    if (!slot) {
      slot = document.createElement('span');
      slot.className = 'ico';
      button.prepend(slot);
    }
    var custom = customIcon(hit.customKey);
    var want = custom ? 'custom:' + hit.customKey : 'a:' + hit.icon;
    if (slot.dataset.iconA === want && slot.firstElementChild) return;
    slot.dataset.iconA = want;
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

  function paint() {
    document.querySelectorAll('#side button.nav, #mobilebar button')
      .forEach(paintButton);
    /* Any in-page slot that opts in with data-icon-a. */
    document.querySelectorAll('[data-icon-a]').forEach(function (slot) {
      var name = slot.getAttribute('data-icon-a');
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
      /* Perf (V1.099): ignore mutations inside our own .ico slots. */
      var relevant = muts.some(function (m) {
        return !(m.target.closest && m.target.closest('.ico'));
      });
      if (relevant) paint();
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
  setTimeout(wire, 250);
  api.paint = paint;
  api.scrollTopNow = scrollTopNow;
})(typeof window !== 'undefined' ? window : globalThis);
