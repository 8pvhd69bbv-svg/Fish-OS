/* Diagnostic chip + tap panel (V1.084): build/auth state always visible;
   tap chip for auth debug (last events, session expiry, stored-token
   present Y/N, last error). No tokens/secrets ever displayed. */
(function (global) {
  'use strict';
  var BUILD = 'V1.102';
  var SW_BUILD = 'SW43'; // internal only: debug panel, not chip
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
  function storedTokenPresent(storage) {
    try {
      if (!storage) return false;
      for (var i = 0; i < storage.length; i++) {
        var k = storage.key(i);
        if (k && /^sb-.*-auth-token$/.test(k) && storage.getItem(k)) return true;
      }
    } catch (e) {}
    return false;
  }
  var api = { BUILD: BUILD, authLabel: authLabel, modeLabel: modeLabel,
    storedTokenPresent: storedTokenPresent };
  global.FishDiag = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof document === 'undefined') return;

  var open = false;
  function panelText(session) {
    var st = global.state || {};
    var rows = (global.FishAuthDebug && global.FishAuthDebug.read()) || [];
    var lines = ['FISH OS ' + BUILD + ' ' + SW_BUILD + ' AUTH DEBUG',
      'UI: ' + authLabel(st) + ' · ' + modeLabel(global.navigator, global),
      'Stored token: ' + (storedTokenPresent(global.localStorage) ? 'YES' : 'NO'),
      'Session: ' + (session ? 'ACTIVE exp ' +
        (session.expires_at ? new Date(session.expires_at * 1000).toLocaleString() : '?')
        : 'NONE'),
      'Cloud: ' + (st.cloudStatus || '?') +
        (st.cloudError ? ' | ' + st.cloudError : ''),
      '--- last auth events ---'];
    rows.slice(-12).forEach(function (r) {
      lines.push(r.t.slice(11, 19) + ' ' + r.e + (r.d ? ' ' + r.d : ''));
    });
    if (!rows.length) lines.push('(none logged yet)');
    lines.push('Tap chip again to close. Screenshot this if auth fails.');
    return lines.join('\n');
  }
  function paintPanel() {
    var p = document.getElementById('fishos-diag-panel');
    if (!open) { if (p) p.remove(); return; }
    if (!p) {
      p = document.createElement('pre');
      p.id = 'fishos-diag-panel';
      p.style.cssText = 'position:fixed;left:8px;right:8px;' +
        'bottom:calc(104px + env(safe-area-inset-bottom,0px));z-index:1501;' +
        'background:rgba(7,14,13,.97);color:#d3e2bd;border:1px solid #79c900;' +
        'border-radius:8px;padding:10px;font:11px/1.5 ui-monospace,Menlo,monospace;' +
        'white-space:pre-wrap;word-break:break-word;max-height:55vh;overflow:auto';
      document.body.appendChild(p);
    }
    p.textContent = panelText(null);
    var c = global.supabaseClient;
    if (c && c.auth && c.auth.getSession) {
      c.auth.getSession().then(function (r) {
        if (open && document.getElementById('fishos-diag-panel')) {
          p.textContent = panelText(r && r.data && r.data.session);
        }
      }).catch(function () {});
    }
  }
  function paint() {
    /* Austin Dec 18: diagnostics on SIGN-IN page only; no chip
       clutter in app interior. Desktop version pill unchanged. */
    var onSignIn = (global.state && global.state.page === 'account') ||
      (global.location && global.location.hash === '#account');
    if (!onSignIn) {
      var old = document.getElementById('fishos-diag');
      if (old) old.remove();
      open = false; paintPanel();
      return;
    }
    var el = document.getElementById('fishos-diag');
    if (!el) {
      el = document.createElement('button');
      el.id = 'fishos-diag';
      el.type = 'button';
      el.setAttribute('aria-label', 'Fish OS build and auth diagnostics');
      el.style.cssText = 'position:fixed;left:8px;bottom:calc(70px + env(safe-area-inset-bottom,0px));' +
        'z-index:1500;background:rgba(7,14,13,.92);color:#b7c9a4;' +
        'border:1px solid #284039;border-radius:6px;padding:6px 9px;min-height:32px;' +
        'font:700 10px ui-monospace,Menlo,monospace;letter-spacing:.04em';
      el.onclick = function () { open = !open; paintPanel(); };
      document.body.appendChild(el);
    }
    var label = 'FISH OS ' + BUILD + ' · ' + authLabel(global.state) +
      ' · ' + modeLabel(global.navigator, global) + ' ⓘ';
    if (el.textContent !== label) el.textContent = label; /* no-op writes churn observers */
    if (open) paintPanel();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', paint, { once: true });
  } else paint();
  setInterval(paint, 1000);
})(typeof window !== 'undefined' ? window : globalThis);
