/* Auth persistence v2 (Steelhead debug, Dec 18 2026): owner on SW20
   still signed out after sign-in / app-switch.
   Root-cause candidates fixed here:
   (1) Concurrent refresh-token rotation: visibility+focus+pageshow
       triple-fire on iOS app-switch return, each recover() could call
       refreshSession() while the SDK auto-refresh also refreshed.
       Supabase rotates refresh tokens; concurrent use of one token can
       trip reuse detection and revoke the session family -> SIGNED_OUT.
       Fix: single-flight recovery + 30s refresh cooldown; never refresh
       when getSession already returned a live session.
   (2) Manual stopAutoRefresh on hide fought the SDK's own visibility
       handling. Fix: never stop/start auto-refresh manually.
   (3) Invisible failures: every auth event/result now logged to a
       no-secrets debug ring (FishAuthDebug) shown by tapping the chip.
   Explicit sign-out remains the only sign-out. */
(function (global) {
  'use strict';
  function shouldRecover(loggedIn, session) { return !!session && !loggedIn; }
  function shouldAttemptRefresh(loggedIn, session) { return !session && !!loggedIn; }
  function isRestoring(state) { return !!(state && state.authRestoring); }
  function hasStoredToken(storage) {
    try {
      if (!storage) return false;
      for (var i = 0; i < storage.length; i++) {
        var k = storage.key(i);
        if (k && /^sb-.*-auth-token$/.test(k) && storage.getItem(k)) return true;
      }
    } catch (e) {}
    return false;
  }
  function shouldRefreshStored(loggedIn, session, stored) {
    return !loggedIn && !session && !!stored;
  }
  // Refresh only when there is no live session, a stored token exists,
  // no explicit sign-out, and the cooldown has elapsed. This is the
  // anti-token-reuse gate: one refresh attempt per window, ever.
  function shouldRefreshNow(o) {
    if (!o || o.session || o.explicitSignOut || !o.stored) return false;
    if (!(o.loggedIn || o.stored)) return false;
    return (o.now - (o.lastRefreshAt || 0)) >= (o.cooldownMs || 30000);
  }
  var api = { shouldRecover: shouldRecover, shouldAttemptRefresh: shouldAttemptRefresh,
    isRestoring: isRestoring, hasStoredToken: hasStoredToken,
    shouldRefreshStored: shouldRefreshStored, shouldRefreshNow: shouldRefreshNow };
  global.FishAuthPersist = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;

  /* ---- no-secrets debug ring (events/errors only, never tokens) ---- */
  var KEY = 'fishos_auth_debug';
  var memoryRows = [];
  function log(event, detail) {
    var row = { t: new Date().toISOString(), e: String(event || ''),
      d: String(detail || '').slice(0, 160) };
    memoryRows = memoryRows.concat([row]).slice(-30);
    try {
      if (global.fishStorage) {
        global.fishStorage.setItem(KEY, JSON.stringify(memoryRows));
      }
    } catch (e) {}
  }
  function read() {
    if (memoryRows.length) return memoryRows.slice();
    try {
      return JSON.parse((global.fishStorage &&
        global.fishStorage.getItem(KEY)) || '[]');
    } catch (e) { return []; }
  }
  global.FishAuthDebug = { log: log, read: read };
  api.log = log;

  if (typeof document === 'undefined') return;
  if (global.state) global.state.authRestoring = true;
  setTimeout(function () {
    if (global.state && global.state.authRestoring &&
        !(global.state.profile && global.state.profile.loggedIn)) {
      global.state.authRestoring = false;
      log('restoring-timeout', 'no session resolved in 8s');
      if (typeof global.render === 'function') global.render();
    }
  }, 8000);
  if (navigator.storage && navigator.storage.persist) {
    navigator.storage.persist().catch(function () {});
  }

  var inFlight = null;      // single-flight promise
  var lastRefreshAt = 0;
  function recover(source) {
    if (inFlight) return inFlight;   // triple-fire collapses to one run
    var client = global.supabaseClient;
    if (!client || !client.auth) return Promise.resolve(false);
    inFlight = client.auth.getSession().then(function (r) {
      var session = r && r.data && r.data.session;
      var loggedIn = !!(global.state && global.state.profile &&
        global.state.profile.loggedIn);
      if (session) {
        log('recover-session', (source || '') + ' exp=' +
          (session.expires_at ? new Date(session.expires_at * 1000).toISOString() : '?'));
        if (shouldRecover(loggedIn, session) &&
            typeof global.fishosAcceptSession === 'function') {
          global.fishosAcceptSession(session);
        }
        return true;
      }
      var stored = hasStoredToken(global.localStorage);
      log('recover-none', (source || '') + ' stored=' + (stored ? 'Y' : 'N') +
        ' ui=' + (loggedIn ? 'IN' : 'OUT'));
      if (!shouldRefreshNow({ session: null, loggedIn: loggedIn, stored: stored,
          explicitSignOut: !!global.__fishosExplicitSignOut,
          now: Date.now(), lastRefreshAt: lastRefreshAt })) return false;
      lastRefreshAt = Date.now();
      log('refresh-attempt', source || '');
      return client.auth.refreshSession().then(function (rr) {
        var s2 = rr && rr.data && rr.data.session;
        if (s2) {
          log('refresh-ok', '');
          if (typeof global.fishosAcceptSession === 'function') {
            global.fishosAcceptSession(s2);
          }
          return true;
        }
        log('refresh-none', (rr && rr.error && rr.error.message) || 'no session');
        return false;
      }).catch(function (e) {
        log('refresh-error', (e && e.message) || e);
        return false;
      });
    }).catch(function (e) {
      log('recover-error', (e && e.message) || e);
      return false;
    }).then(function (v) { inFlight = null; return v; });
    return inFlight;
  }
  api.recover = recover;
  api._resetForTest = function () { inFlight = null; lastRefreshAt = 0; };

  /* V1.083 auth-UI sync: banner/nav key off state.profile.loggedIn.
     If a live session exists but UI says OUT (or vice versa after
     explicit sign-out), reconcile instead of leaving stale banner. */
  function syncUi(source) {
    if (global.state && global.state.supabase && global.state.supabase.url && document.body) document.body.classList.add('fishos-supabase-configured');
    var client = global.supabaseClient;
    if (!client || !client.auth || !client.auth.getSession) return;
    client.auth.getSession().then(function (r) {
      var session = r && r.data && r.data.session;
      var loggedIn = !!(global.state && global.state.profile &&
        global.state.profile.loggedIn);
      if (session && session.user && !loggedIn &&
          typeof global.fishosAcceptSession === 'function') {
        log('sync-ui-in', source || '');
        global.fishosAcceptSession(session);
        if (typeof global.render === 'function') global.render();
      } else if (session && session.user && loggedIn &&
          global.fishosDedupe91 && global.fishosDedupe91.paint) {
        global.fishosDedupe91.paint(); // clear any stale banner
      }
    }).catch(function () {});
  }
  api.syncUi = syncUi;
  setInterval(function () { syncUi('poll'); }, 4000);
  setTimeout(function () { recover('launch-600'); }, 600);
  setTimeout(function () { recover('launch-2500'); }, 2500);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') recover('visible');
    /* never stopAutoRefresh: SDK owns visibility refresh */
  });
  global.addEventListener('focus', function () { recover('focus'); });
  global.addEventListener('pageshow', function () { recover('pageshow'); });
})(typeof window !== 'undefined' ? window : globalThis);
