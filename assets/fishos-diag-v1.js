/* Diagnostic chip (owner report Dec 18, 2026: fixes shipped but app
   still behaved old — no way to tell which build the phone was on).
   Always-visible build + auth state so owner can report exactly. */
(function (global) {
  'use strict';
  var BUILD = 'SW19';
  function authLabel(state) {
    if (state && state.authRestoring) return 'AUTH RESTORING';
    if (state && state.profile && state.profile.loggedIn) return 'AUTH IN';
    return 'AUTH OUT';
  }
  function modeLabel(nav, win) {
    var standalone = (win && win.matchMedia &&
      win.matchMedia('(display-mode: standalone)').matches) ||
      (nav && nav.standalone === true);
    return standalone ? 'APP' : 'BROWSER';
  }
  var api = { BUILD: BUILD, authLabel: authLabel, modeLabel: modeLabel };
  global.FishDiag = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof document === 'undefined') return;

  function paint() {
    var el = document.getElementById('fishos-diag');
    if (!el) {
      el = document.createElement('div');
      el.id = 'fishos-diag';
      el.setAttribute('aria-hidden', 'true');
      el.style.cssText = 'position:fixed;left:8px;bottom:calc(70px + env(safe-area-inset-bottom,0px));' +
        'z-index:1500;pointer-events:none;background:rgba(7,14,13,.92);color:#b7c9a4;' +
        'border:1px solid #284039;border-radius:6px;padding:3px 7px;' +
        'font:700 10px ui-monospace,Menlo,monospace;letter-spacing:.04em';
      document.body.appendChild(el);
    }
    el.textContent = 'FISH OS ' + BUILD + ' · ' + authLabel(global.state) +
      ' · ' + modeLabel(global.navigator, global);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', paint, { once: true });
  } else paint();
  setInterval(paint, 1000);
})(typeof window !== 'undefined' ? window : globalThis);
