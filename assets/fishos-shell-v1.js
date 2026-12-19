/* Shell fixes (owner report Dec 18, 2026): "I can't click out of the
   left side window (icons window/tab)".
   Cause: on mobile the sidebar was an in-flow block toggled by inline
   display — no overlay, no scrim, so tapping outside it did nothing
   and only the hamburger could close it.
   Fix: on narrow screens the sidebar becomes a proper drawer over a
   scrim. Tap the scrim, swipe it left, tap the close button, press
   Escape, or pick a destination — all close it. Desktop collapse
   behavior is unchanged. Presentation/navigation only. */
(function (global) {
  'use strict';

  function isDrawerWidth(width) { return Number(width) < 800; }
  function shouldCloseOnSwipe(dx, dy) {
    return dx < -48 && Math.abs(dx) > Math.abs(dy) * 1.4;
  }
  var api = { isDrawerWidth: isDrawerWidth, shouldCloseOnSwipe: shouldCloseOnSwipe };
  global.FishShell = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof document === 'undefined') return;

  function ensureStyles() {
    if (document.getElementById('fishos-shell-style')) return;
    var st = document.createElement('style');
    st.id = 'fishos-shell-style';
    st.textContent =
      '#side-scrim{display:none}' +
      '#side-close{display:none}' +
      '@media(max-width:799px){' +
      'body #side{position:fixed!important;top:0;left:0;bottom:0;' +
      'width:min(300px,86vw);height:100dvh;z-index:1300;display:block!important;' +
      'transform:translateX(-106%);transition:transform .22s ease;' +
      'overflow-y:auto;-webkit-overflow-scrolling:touch;' +
      'padding-top:calc(12px + env(safe-area-inset-top,0px))!important;' +
      'padding-bottom:calc(20px + env(safe-area-inset-bottom,0px))!important}' +
      'body.side-open #side{transform:translateX(0);' +
      'box-shadow:18px 0 44px rgba(0,0,0,.55)}' +
      '#side-scrim{display:block;position:fixed;inset:0;z-index:1290;' +
      'background:rgba(0,0,0,.55);opacity:0;pointer-events:none;' +
      'transition:opacity .22s ease}' +
      'body.side-open #side-scrim{opacity:1;pointer-events:auto}' +
      'body.side-open{overflow:hidden}' +
      '#side-close{display:flex;align-items:center;justify-content:center;' +
      'width:100%;min-height:48px;margin:0 0 10px;border-radius:10px;' +
      'border:1px solid rgba(121,201,0,.5);background:rgba(24,40,26,.98);' +
      'color:#eef5e4;font-weight:800;letter-spacing:.06em;cursor:pointer}' +
      '}';
    document.head.appendChild(st);
  }

  function scrim() {
    var el = document.getElementById('side-scrim');
    if (!el) {
      el = document.createElement('div');
      el.id = 'side-scrim';
      el.setAttribute('aria-hidden', 'true');
      document.body.appendChild(el);
      el.addEventListener('click', closeDrawer);
      el.addEventListener('touchend', function (e) { e.preventDefault(); closeDrawer(); },
        { passive: false });
    }
    return el;
  }
  function menuBtn() { return document.getElementById('menuBtn'); }
  function isOpen() { return document.body.classList.contains('side-open'); }
  function openDrawer() {
    ensureStyles(); scrim(); ensureCloseButton();
    document.body.classList.add('side-open');
    var b = menuBtn(); if (b) b.setAttribute('aria-expanded', 'true');
  }
  function closeDrawer() {
    document.body.classList.remove('side-open');
    var b = menuBtn(); if (b) b.setAttribute('aria-expanded', 'false');
  }
  function ensureCloseButton() {
    var side = document.getElementById('side');
    if (!side || document.getElementById('side-close')) return;
    var btn = document.createElement('button');
    btn.id = 'side-close';
    btn.type = 'button';
    btn.textContent = 'CLOSE MENU';
    btn.setAttribute('aria-label', 'Close menu');
    btn.onclick = closeDrawer;
    side.prepend(btn);
  }

  function wire() {
    ensureStyles(); scrim();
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
      side.addEventListener('click', function (e) {
        if (e.target.closest && e.target.closest('button.nav')) closeDrawer();
      });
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
    ensureCloseButton();
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeDrawer();
  });
  window.addEventListener('resize', function () {
    if (!isDrawerWidth(window.innerWidth)) closeDrawer();
  });
  if (global.fishosRender725 && typeof global.fishosRender725.register === 'function') {
    global.fishosRender725.register({ after: wire });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', wire, { once: true });
  } else wire();
  setTimeout(wire, 250);
})(typeof window !== 'undefined' ? window : globalThis);
