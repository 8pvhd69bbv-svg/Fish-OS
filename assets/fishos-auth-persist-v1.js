/* Auth persistence (owner report Dec 18, 2026): "It says I'm signed out
   after it signs me in" + no keep-signed-in when switching apps on iOS.
   Causes: (1) signed-out read-only layer painted before INITIAL_SESSION
   restore finished; (2) iOS suspends auto-refresh timers in standalone
   PWA, and nothing refreshed/recovered the session on return;
   (3) a spurious SIGNED_OUT (failed refresh on resume) was accepted
   immediately with no recovery attempt.
   Fix: restoring flag suppresses signed-out UI, session recovery on
   visibility/focus/pageshow, explicit sign-out is the only sign-out. */
(function (global) {
  'use strict';
  function shouldRecover(loggedIn, session) {
    return !!session && !loggedIn;
  }
  function shouldAttemptRefresh(loggedIn, session) {
    return !session && !!loggedIn;
  }
  function isRestoring(state) {
    return !!(state && state.authRestoring);
  }
  var api = { shouldRecover: shouldRecover, shouldAttemptRefresh: shouldAttemptRefresh, isRestoring: isRestoring };
  global.FishAuthPersist = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof document === 'undefined') return;

  if (global.state) global.state.authRestoring = true;
  // Safety: never suppress signed-out UI forever if auth never resolves.
  setTimeout(function () {
    if (global.state && global.state.authRestoring && !(global.state.profile && global.state.profile.loggedIn)) {
      global.state.authRestoring = false;
      if (typeof global.render === 'function') global.render();
    }
  }, 8000);

  if (navigator.storage && navigator.storage.persist) {
    navigator.storage.persist().catch(function () {});
  }

  var recovering = false;
  function recover() {
    var client = global.supabaseClient;
    if (!client || !client.auth || recovering) return;
    recovering = true;
    try { client.auth.startAutoRefresh && client.auth.startAutoRefresh(); } catch (e) {}
    client.auth.getSession().then(function (r) {
      var session = r && r.data && r.data.session;
      var loggedIn = !!(global.state && global.state.profile && global.state.profile.loggedIn);
      if (shouldRecover(loggedIn, session)) {
        if (typeof global.fishosAcceptSession === 'function') global.fishosAcceptSession(session);
      } else if (shouldAttemptRefresh(loggedIn, session) && !global.__fishosExplicitSignOut) {
        return client.auth.refreshSession().then(function (rr) {
          var s2 = rr && rr.data && rr.data.session;
          if (s2 && typeof global.fishosAcceptSession === 'function') global.fishosAcceptSession(s2);
        }).catch(function () {});
      }
    }).catch(function () {}).then(function () { recovering = false; });
  }
  api.recover = recover;

  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') recover();
    else {
      var c = global.supabaseClient;
      try { c && c.auth && c.auth.stopAutoRefresh && c.auth.stopAutoRefresh(); } catch (e) {}
    }
  });
  global.addEventListener('focus', recover);
  global.addEventListener('pageshow', recover);
})(typeof window !== 'undefined' ? window : globalThis);
