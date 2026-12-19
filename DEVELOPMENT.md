# Fish OS — FISH-090 glass readability + duplicate header fish fix (awaiting owner review)

December 18, 2026 (Pacific). Owner feedback on design pass v1: glass too transparent on desktop (text unreadable over backdrop), two fish icons in header. Fix (presentation-only, additive design layer): sidebar/header/cards/mobile-bar opacity raised to .94–.98 with blur(16px) and stronger borders, contour overlay opacity .5→.22, backdrop glows toned down, muted text #9db08c→#b7c9a4, hero paragraph #c3d4ae→#d3e2bd. Duplicate fish: legacy .ui68-logo hidden in design layer, Rio mascot only, .brand flex alignment. SW cache bumped fishos-pwa-v5. No functionality/data/auth changes. Scope notes recorded in OPEN_TICKETS: FISH-036 = owner's personal gear warranty (policies, timelines, process), FISH-067 owner priority, sources = owner's links + fishing info needing stable IDs/dedupe.

# Fish OS — FISH-090 hotfix: iPhone login unreachable (awaiting owner review)

December 18, 2026 (Pacific). Owner reported on iPhone after installing/opening Fish-OS: "I can't scroll up far enough to log in." Cause: viewport-fit=cover + black-translucent status bar (FISH-038) with no safe-area padding — in standalone mode the sticky header and login-card top sat under the notch/status bar, unreachable by scrolling. Fix (presentation-only, additive design layer): safe-area-inset padding on header/mobile bar, scroll-padding/scroll-margin for the login box, login margin reduced on mobile, hero compacted on small screens, 16px mobile inputs to stop iOS focus-zoom trapping the form, 100dvh app height. SW cache bumped fishos-pwa-v4 so phones pick it up on relaunch. No functionality/data/auth changes.

# Fish OS — FISH-090 design revamp pass v1 (awaiting owner review)

December 18, 2026 (Pacific). Owner directed design may progress beyond prior density constraints; foundation kept, visuals elevated. Additive layer only: assets/fishos-design-pass-v1.css loaded last + assets/fishos-design-pass-v1.js (Rio brown-trout mascot SVG in brand slot). No functionality, data, auth, RLS, backup, or legacy renderer changes; 25 wrappers untouched (FISH-014 remains incremental). Deep green-black base, lime #79c900, gold secondary; contour-ring backdrop, glass header, gradient hero with gold eyebrow, stat accent bars, card hover lift, focus glow, zebra tables, glass mobile bar, reduced-motion respected. index.html and Fish_OS_V1.0795.html byte-identical; no release promotion. SW cache bumped fishos-pwa-v3, design assets precached.

# Fish OS — FISH-038 PWA (published, icons pending)

December 18, 2026 (Pacific). Owner acceptance remains pending. Text files pushed to main (317e6db); the 4 PNG icons could not be pushed through the connector (UTF-8 only) and remain a manual upload via the GitHub web UI into icons/: icon-192.png, icon-512.png, icon-maskable-512.png, apple-touch-icon.png. Until then the service worker precaches shell files individually (missing PNGs never fail install) and the manifest falls back to icons/fish.svg.

- FISH-038 installable PWA implemented on the V1.0795 base: manifest.webmanifest (standalone, relative start_url/scope for GitHub Pages /Fish-OS/), sw.js, PNG icons rendered from existing icons/fish.svg geometry, assets/fishos-pwa-v1-0795.js (service worker registration + beforeinstallprompt install button, existing styling, no emoji), manifest/apple meta tags in index.html and Fish_OS_V1.0795.html (kept byte-identical).
- Service worker safety contract: only same-origin GET app shell/static assets cached; navigations network-first with cached-shell offline fallback; Supabase and all cross-origin requests, non-GET writes, and auth/token/session paths bypass cache entirely. Offline is shell-only by design.
- scripts/preview.mjs and scripts/package-site.mjs serve/bundle manifest, sw.js and PNG icons. New scripts/test-pwa.mjs covers the safety contract.
- Verification: 204 Node tests pass with --test-isolation=none (203 prior + PWA); 78 scripts parse, 0 issues; dependency audit failures: []; preview smoke 200 for shell, manifest (application/manifest+json), sw.js, icons and PWA script. No live sign-in, iOS install, or owner approval claimed. Verify Pages deployment and on-device install after the PNG upload.

# Fish OS V1.0795 — follow-up fixes

November 10, 2026 (Pacific). Owner acceptance remains pending.

- ADD A RIVER / USGS STATION has no Show in panel selector. ADD TO ALL STATION LISTS adds the station to the shared catalog without changing any selected panel. Catalog restoration, deduplication and account guards are covered.
- Trips and Journal retain whole-card mouse and keyboard activation with independent nested controls. Browser checks open both through card titles. Current design, species and river scripts use new release filenames to avoid reuse of older cached scripts.
- Species renaming preserves case-insensitive caught status, removed status and access to previous-name notes. Original alias evidence remains retained.
- FISH-014 removes the redundant release-marking wrapper; shared dispatcher retains startup/delayed marking. 25 legacy inline wrappers remain.
- In-app tickets include FISH-086–089. Previously accepted FISH-032/058 move to history under the existing retention policy; no pending ticket is closed.

Verification: 203 Node tests pass with --test-isolation=none; 77 scripts parse; dependency audit has no failures. Current HTML and Fish_OS_V1.0795.html match. Signed-out synthetic browser checks verify trip and journal title clicks and river controls. Live account photo persistence, actual iOS and second-account verification remain outstanding. No production private records or schema changed. Deployment results are recorded in local STATUS.md and HANDOFF.md.
