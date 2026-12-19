// FISH-038: installable PWA registration + install prompt.
// Registration is same-origin and relative so it works on GitHub Pages
// (/Fish-OS/) and alternate hosts alike. No data is read or stored here.
(() => {
  if ('serviceWorker' in navigator) {
    // v19: force update checks. iOS standalone otherwise sits on an old
    // worker (and its stale cache-first assets) across relaunches.
    let reloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (reloading) return;
      try {
        if (sessionStorage.getItem('fishos-sw-reloaded') === 'v19') return;
        sessionStorage.setItem('fishos-sw-reloaded', 'v19');
      } catch (e) {}
      reloading = true;
      window.location.reload();
    });
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' })
        .then((reg) => {
          const check = () => { try { reg.update(); } catch (e) {} };
          check();
          document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') check();
          });
        })
        .catch(() => {
          // Offline/install is an enhancement; the app must work without it.
        });
    });
  }

  let deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event;
    if (document.getElementById('fishosInstallBtn')) return;
    const btn = document.createElement('button');
    btn.id = 'fishosInstallBtn';
    btn.type = 'button';
    btn.textContent = 'Install Fish OS';
    btn.setAttribute('style',
      'position:fixed;right:14px;bottom:14px;z-index:200;' +
      'border:1px solid #596044;background:#0d1917;color:#d8b46a;' +
      'padding:10px 13px;border-radius:9px;font:inherit;cursor:pointer;' +
      'box-shadow:0 14px 40px #0006');
    btn.addEventListener('click', async () => {
      btn.remove();
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      try { await deferredPrompt.userChoice; } catch (e) { /* dismissed */ }
      deferredPrompt = null;
    });
    document.body.appendChild(btn);
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    const btn = document.getElementById('fishosInstallBtn');
    if (btn) btn.remove();
  });
})();
