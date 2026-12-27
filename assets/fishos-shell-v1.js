/* Shell fixes (owner report Dec 18, 2026): "I can't click out of the
   left side window (icons window/tab)".
   Cause: on mobile the sidebar was an in-flow block toggled by inline
   display — no overlay, no scrim, so tapping outside it did nothing
   and only the hamburger could close it.
   Fix: on narrow screens the sidebar becomes a proper drawer over a
   scrim. Tap the scrim, swipe it left, press Escape, or pick a
   destination — all close it (owner Dec 18: no close-menu button).
   Desktop collapse
   behavior is unchanged. Presentation/navigation only. */
(function (global) {
  'use strict';

  function isDrawerWidth(width) { return Number(width) < 800; }
  function shouldCloseOnSwipe(dx, dy) {
    return dx < -48 && Math.abs(dx) > Math.abs(dy) * 1.4;
  }
  function routeFromOnclick(oc) {
    var m = /go\('([^']+)'\)/.exec(String(oc || ''));
    return m ? m[1] : null;
  }
  var api = { isDrawerWidth: isDrawerWidth, shouldCloseOnSwipe: shouldCloseOnSwipe,
    routeFromOnclick: routeFromOnclick };
  global.FishShell = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof document === 'undefined') return;

  function ensureStyles() {
    if (document.getElementById('fishos-shell-style')) return;
    var st = document.createElement('style');
    st.id = 'fishos-shell-style';
    st.textContent =
      '#side-scrim{display:none}' +
      '@media(max-width:799px){' +
      'body #side{position:fixed!important;top:0;left:0;bottom:0;' +
      'width:min(300px,86vw);height:100dvh;z-index:1300!important;display:block!important;isolation:isolate;background:#0a1510;' +
      'transform:translateX(-106%);transition:transform .22s ease;' +
      'overflow-y:auto;-webkit-overflow-scrolling:touch;' +
      'padding-top:calc(12px + env(safe-area-inset-top,0px))!important;' +
      'padding-bottom:calc(20px + env(safe-area-inset-bottom,0px))!important}' +
      'body.side-open #side{transform:translateX(0);' +
      'box-shadow:18px 0 44px rgba(0,0,0,.55)}' +
      '#side-scrim{display:block;position:fixed;top:0;right:0;bottom:0;left:min(300px,86vw);z-index:1290;' +
      'background:rgba(0,0,0,.55);opacity:0;pointer-events:none;visibility:hidden;' +
      'transition:opacity .22s ease}' +
      'body.side-open #side-scrim{opacity:1;pointer-events:auto;visibility:visible}' +
      'body .top{z-index:1400!important}' +
      'body.side-open{overflow:hidden}' +
      'body #side button.nav{min-height:48px;pointer-events:auto;touch-action:manipulation;position:relative;z-index:2}' +
      '}';
    document.head.appendChild(st);
  }

  function scrim() {
    var el = document.getElementById('side-scrim');
    var shell = document.getElementById('shell');
    if (el && shell && el.parentElement !== shell) shell.appendChild(el);
    if (!el) {
      el = document.createElement('div');
      el.id = 'side-scrim';
      el.setAttribute('aria-hidden', 'true');
      (document.getElementById('shell') || document.body).appendChild(el);
      el.addEventListener('click', closeDrawer);
      el.addEventListener('touchend', function (e) { e.preventDefault(); closeDrawer(); },
        { passive: false });
    }
    return el;
  }
  function menuBtn() { return document.getElementById('menuBtn'); }
  function isOpen() { return document.body.classList.contains('side-open'); }
  function openDrawer() {
    ensureStyles(); scrim();
    document.body.classList.add('side-open');
    var b = menuBtn(); if (b) b.setAttribute('aria-expanded', 'true');
  }
  api.closeDrawer = closeDrawer;
  function closeDrawer() {
    document.body.classList.remove('side-open');
    var b = menuBtn(); if (b) b.setAttribute('aria-expanded', 'false');
  }
  function wire() {
    ensureStyles(); scrim();
    if (!isOpen()) document.body.classList.remove('side-open');
    var btn = menuBtn();
    if (btn && !btn.__fishosShellWired) {
      btn.__fishosShellWired = true;
      btn.setAttribute('aria-label', 'Menu');
      btn.setAttribute('aria-expanded', 'false');
      // Loaded last, so this replaces the legacy inline-display toggle.
      btn.onclick = function () {
        if (isDrawerWidth(window.innerWidth)) {
          if (isOpen()) closeDrawer(); else openDrawer();
        } else {
          closeDrawer();
          var side = document.getElementById('side');
          var shell = document.getElementById('shell');
          if (side) side.classList.toggle('collapsed');
          if (shell) shell.classList.toggle('sidecollapsed');
          btn.setAttribute('aria-expanded',
            side && side.classList.contains('collapsed') ? 'false' : 'true');
        }
      };
    }
    var side = document.getElementById('side');
    if (side && !side.__fishosShellWired) {
      side.__fishosShellWired = true;
      /* V1.083: delegated nav taps. Inline onclick alone was not
         reliably firing in the drawer (owner: menu opens, items
         unclickable). Capture the tap, navigate, close drawer. */
      side.addEventListener('click', function (e) {
        var btn = e.target.closest && e.target.closest('button.nav');
        if (!btn) return;
        var route = routeFromOnclick(btn.getAttribute('onclick'));
        closeDrawer();
        if (route && typeof global.go === 'function') {
          e.preventDefault();
          // The captured click would otherwise also call the inline go().
          e.stopPropagation();
          global.go(route);
        }
      }, true);
      var startX = null, startY = null;
      side.addEventListener('touchstart', function (e) {
        var t = e.changedTouches[0]; startX = t.clientX; startY = t.clientY;
      }, { passive: true });
      side.addEventListener('touchend', function (e) {
        if (startX == null) return;
        var t = e.changedTouches[0];
        if (shouldCloseOnSwipe(t.clientX - startX, t.clientY - startY)) closeDrawer();
        startX = startY = null;
      }, { passive: true });
    }
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeDrawer();
  });
  window.addEventListener('resize', function () {
    if (!isDrawerWidth(window.innerWidth)) closeDrawer();
  });
  if (global.fishosRender725 && typeof global.fishosRender725.register === 'function') {
    // Same-page redraws temporarily shorten the sidebar before the groups
    // are restored. Preserve its position without overriding route changes.
    var lastPage, savedTop;
    global.fishosRender725.register({
      before: function () {
        var page = typeof state !== 'undefined' && state.page;
        var side = document.getElementById('side');
        savedTop = side && page && page === lastPage && !isDrawerWidth(global.innerWidth)
          ? side.scrollTop : 0;
        lastPage = page;
      },
      after: function () {
        wire();
        var side = document.getElementById('side');
        if (side && savedTop) queueMicrotask(function () {
          if (state.page === lastPage && side.scrollTop < savedTop) side.scrollTop = savedTop;
        });
      }
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', wire, { once: true });
  } else wire();
  setTimeout(wire, 250);
})(typeof window !== 'undefined' ? window : globalThis);
