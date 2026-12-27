# V1.113 · Photo Portfolio and desktop scrolling

Library → Portfolio (#portfolio) displays private catalog images. Upload within a collection to assign photos automatically. Open a card to edit its title, tags and collection memberships. Metadata uses account field_settings.photo_portfolio. Share Portfolio exports every filtered result, including results beyond Show more. The standalone HTML contains captions, tags and re-encoded JPEGs up to 1600 pixels. Anyone holding the file can view it. The export limit is 32 MiB. No public storage access or schema change.

Desktop scroll panes use the remaining shell height. Same-page redraws preserve sidebar position. Chrome wheel checks covered Dashboard, Journal and Species Tracker at 800×600, 1366×720 and 1920×1080. Local Chrome desktop and iPhone 13 emulation exercised navigation, synthetic uploads, collection creation, tag editing, filtering, sorting, HTML export and session teardown. Production writes, native share targets and physical iOS remain unverified. No ticket closures.

## Earlier stabilization notes

# Fish OS V1.113 stabilization · December 20, 2026

Local candidate on the published V1.112 baseline (573b616). Publication held. [AGENTS.md](AGENTS.md) is the sole source of development instructions. Older entries below record earlier decisions and test runs.

- One go function resolves route aliases, increments browser history once per change and closes the drawer. V34–55 share a route dispatcher. Calendar, details, pins and read-only state use the shared render hooks. One ticket page reflects all 46 open ledger rows.
- The source audit covers 62 local external scripts. It found 9 inline and 26 external render assignments, down from 9 and 31 in the earlier candidate. Navigation overrides fell from nine to zero. Counts describe source locations. FISH-014 remains open.
- Signed-out access is read-only. Session recovery suppresses the banner until resolved. Worker generation 54 uses an explicit public file list, network-first requests and generation-scoped offline fallback. Account services require network access.
- Regression tests read release metadata without release-time edits. 431 tests passed, 96 scripts checked, dependency audit clean. Desktop Chrome and iPhone 13 emulation exercised 29 sidebar controls each with synthetic records and external traffic blocked. Header checks covered 320, 375, 390 and 430 CSS pixels. Each run found 46 disabled ticket checkboxes and no page errors. Local evidence in .local/verify113.log and .local/V1.113-*.png.
- A separate V1.114 simulation passed the same 431 tests with unchanged test hashes. Login screenshots exposed a floating help overlap. The login form now includes Ask Wyatt below the controls. At 320, 375, 390, 430 and 1366 pixels all seven controls were enabled and clear of the floating button. The help panel opened on desktop and mobile.
- Physical iOS, installation on device, production authentication, cloud writes and second-account behavior remain unverified. No tickets closed.

## Brown Trout artwork · queued with V1.113

The supplied sheet matches the existing higher-resolution transparent sheet. The first left-facing pose supplies the site and install icons, header and Brown Trout cards. Stillwater uses the first six frames for Brown Trout. The general navigation glyph and other species are unchanged. No publication.

## Historical release notes

# Fish OS — V1.104 markup fixes (Dec 19, 2026)

- Country workspace spacing: profile form gaps, research links/buttons no overlap.
- Wyatt chat solid backgrounds, no transparency.
- Removed snag label, Configure Worker URL card, and chat Settings button (backend endpoint code kept).
- Atlas copy + vision from V1.103 retained. SW45.

# Fish OS — V1.103 Atlas copy + site vision (Dec 19, 2026)

- World Destination Atlas description (Austin's words, grammar
  polished): "198 countries / territories | Rate, research, plan.
  Store pins and document information to plan your next destination
  and stay informed." Count stays dynamic (`all.length`).
- Site vision written into `docs/VISION.md` and summarized in
  `PROJECT_STATE.md`: fishing operating system (pins/catches/flies/
  gear/trips/gauges/hatch/photos), game is the show-off, data is
  the moat, helps with writing. QA gate + never-remove-features
  rules restated there.
- No features or tickets removed. Version V1.102 -> V1.103,
  SW43 -> SW44; index.html == Fish_OS_V1.103.html.

# Fish OS — dedupe preview + security pass + FISH-014 session 4 (local, unpushed)

December 19, 2026 (Pacific). No push, no version bump (parent batches);
index.html and Fish_OS_V1.093.html kept byte-identical. Game/site-icon
files untouched.

- FISH-091 cleanup PREVIEW only: pure dedupePreview() in
  assets/fishos-dedupe-v1.js (would-merge groups, copies, matched-by,
  VERIFY title-only flags, kept fields + preserved note lines,
  previewOnly/deletes:0/applyAvailable:false) + DEDUPE PREVIEW button
  on Resources (signed-in) opening an escaped, preview-only panel with
  EXPORT BACKUP (verified links copy + preview JSON download) and
  DOWNLOAD REPORT. No apply/delete control exists; cleanup still
  requires backup export -> owner reviews preview -> owner approves
  the exact cleanup. Input never mutated (tested).
- Security pass: CSP meta + strict-origin referrer re-verified (no
  unsafe-eval, frame/form/worker/manifest self, only wildcard host is
  *.supabase.co, https-only script/link refs, CDN exact pins);
  secrets scan extended from entry-only to all top-level assets + sw.js
  (sb_secret/private-key/AWS/GitHub-token patterns + service_role JWT
  role check) — clean, publishable key only; signed-out read-only gate
  at central persistData regression-tested. Auth/RLS notes unchanged:
  RLS/ownership policies + private Storage bucket verified Oct 25, not
  re-verified live; owner dashboard items remain leaked-password
  protection (Pro plan), email confirmation/redirect allowlist check,
  and FISH-030 second-account isolation test before inviting anyone.
  No production schema/policy/data changed.
- FISH-014 session 4: V46 addStats legacy wrapper -> shared
  fishosRender725 dispatcher (deferred register). 22 -> 21 wrappers,
  zero visible change: addStats now reuses the Miles logged stat that
  dashboardStats already placed instead of appending a duplicate;
  same slot, same values, idempotent (regression-tested). Next
  candidates stay incremental; route-owning wrappers untouched.
- Verification: focused dedupe/security/renderer 26/26; full suite +
  check + audit in parent batch report.

# Fish OS — FISH-014 renderer consolidation session 3 (local, unpushed)

December 19, 2026 (Pacific). ONE more legacy wrapper consolidated,
23 -> 22: the V33 mapLinks/addImport setTimeout wrapper now registers
{after} on the shared fishosRender725 dispatcher (deferred registration;
partial-v1-0725 loads later in the page). The after-hook keeps the same
setTimeout(0) deferral and the initial 100ms startup call, so the
#fishos33-links card still appends after the synchronous render stack
(incl. workspace-v66 trip research box) with the same pages, links,
coords query, and idempotence; addImport remains dead code. Zero visible
change. Remaining 22 stay incremental: next candidate V46 addStats once
its ordering vs the V46/V47 dashboard-stats decorators is
regression-covered; route-owning wrappers remain higher risk.
Local only: no version bump, no push (parent batches with the V1.088
pins fix); index.html and Fish_OS_V1.087.html edited identically to
keep entry parity until the batch creates the next versioned file.
Verification: scripts/test-renderer-v14.mjs 3 pass (incl. session-3
append-ordering regression), check 89 scripts 0 issues, audit
legacyInlineRenderWrappers 22, failures [].

# Fish OS — V1.08 release (Dec 18, 2026)

## V1.08 release notes — Dec 18, 2026 stack
- FISH-038 installable PWA: manifest, service worker (network-first
  assets, forced updates), offline shell, safe-area login fix,
  app-feel (zoom lock, no rubber-band), diagnostic chip
  (build/auth/mode, tap for auth debug panel).
- FISH-090 design revamp: deep green-black/lime/gold system, solid
  readable panels, Rio brown-trout mascot (real rendering, header
  horizontal facing left), sidebar drawer tap-outside close.
- FISH-091 duplicates major fix: signed-out read-only (Option A),
  stable source IDs for links/fishing info, dedupe on save/import,
  dedupe report tooling.
- FISH-092 fish artwork library v1: 195-species registry, Brown
  Trout (Rio) + Giant Trevally ready, resolver on species
  rows/detail, Rio favicon.
- FISH-067 fly recipes vs material availability: have/out/
  substitute/missing, tieable-now, gap list.
- FISH-036 personal gear warranty: product life, expiry countdown,
  issue -> policy -> claim checklist -> outcome log.
- FISH-093 map pins: Personal/Wishlist layers, KML/KMZ/GPX/CSV
  import with dedupe, clustering/search/detail; private-wording
  sweep (onX-style).
- Auth: keep-signed-in recovery, single-flight refresh (anti
  token-reuse revocation), forgot-password flow, sign-in session
  verification + visible errors.
- FISH-039 Stillwater PS2 pass: 5 species, XP/levels, pond
  growth/breeding, drag/wind/day-cycle.
- Security: CSP + referrer policy, supabase-js pinned, secrets
  scan clean; dashboard items remain Austin's (leaked-password
  toggle, FISH-030 live tester).
- FISH-014 legacy consolidation sessions 1-2: 25 -> 23 wrappers.
- FISH-009 country pages list owner sources by stable source_id.
All tickets awaiting owner review; none closed by this release.

## V1.082 (Dec 18, 2026)
Header Rio framing fix: contain + zoomed-out pill (104x48 desktop, 88x42 mobile) so full trout visible horizontal facing left; was mega-cropped by cover. iOS home-screen icon still pending manual PNG upload (note only).

## V1.081 (Dec 18, 2026)
Docs-only: release workflow encoded (batch larger updates, backend tests green, then push/publish, version bump per live push).

# Fish OS — SW v19 stale-build fix (awaiting owner review)

December 18, 2026 (Pacific), late. Owner: "Still the same app issues"
(signed-out after sign-in, session not persisting, left-menu taps)
after SW v16-v18 fixes. Diagnosis: Pages/GitHub were current
(bff5c14), but the installed iOS PWA could sit on a mixed old build —
SW served same-name assets cache-first, registration had no
updateViaCache/update() forcing, and no controllerchange reload.
CSP audited: connect-src allows https/wss *.supabase.co, script-src
allows jsdelivr/unpkg — CSP was not blocking auth.

- sw.js v19: assets network-first with cache fallback (offline kept).
- Registration: updateViaCache 'none', reg.update() on load + return
  to foreground, one guarded reload on controllerchange.
- Cache-busted (?v=19) shell/auth/dedupe/pwa/diag script tags so even
  the old worker fetches fresh copies.
- Diagnostic chip (assets/fishos-diag-v1.js): always-visible
  "FISH OS SW19 · AUTH IN/OUT/RESTORING · APP/BROWSER".
- Auth: stored-token refresh recovery on launch (600ms/2.5s) when
  INITIAL_SESSION resolves null but a Supabase token is stored.
- Drawer scrim visibility:hidden when closed; header above scrim.
- Tests: 262 pass, check 88 scripts 0 issues.

# Fish OS — FISH-093 map pins + drawer/visibility/wording fixes (awaiting owner review)

December 18, 2026 (Pacific). Owner sent two pin files (Google Earth
KML wishlist set; onX GPX personal set) and asked for both as
toggleable layers on the main map, stored for his account only;
drop "private/secret" wording (onX-style, login implies it); fix the
mobile sidebar that would not close on tap-outside; FISH-067 was not
visible to him ("I don't see any changes?").

- Pins (assets/fishos-pins-v1.js): in-app importer for KML/KMZ/GPX/CSV
  (content-sniffed, so .txt exports work), layer choice Personal /
  Wishlist, counts preview + confirm before save, dedupe on import
  (same set + coords rounded 5dp + normalized name), stable pin IDs.
  Signed-in only; signed-out import is blocked with a sign-in prompt.
  Storage: DATA.map_pins / DATA.map_tracks added to the existing
  account payload (privatePayload/applyPrivate in index.html), so
  RLS/account isolation/logout clearing apply unchanged; no schema
  change. JSON size for both owner sets is well under 1 MB (tracks
  simplified to <=200 points each; original point counts kept), far
  inside the Supabase free-tier 500 MB database. No pin names/coords
  in the repo or docs — owner imports his original files in-app.
- Map layers on Maps + Locations: Personal Pins (gold) / Wishlist
  Pins (blue) / Tracks (off by default) toggles with counts,
  viewport filtering + grid clustering (<=500 markers drawn), pin
  search, tap pin -> detail card (name, notes, layer, directions).
- Parser validation against the owner's two files, locally, counts
  only: KML 346 placemarks parsed (337 points + 9 area/line
  centroids), 0 skipped, 0 duplicates; GPX 1,055 waypoints parsed,
  0 skipped, 4 duplicates within file (1,051 new), 89 tracks/routes
  (26,854 points simplified for storage). Re-import adds 0.
- Sidebar drawer (assets/fishos-shell-v1.js): cause was an in-flow
  block toggled by inline display with no scrim. Now a fixed drawer
  under 800px: tap scrim / swipe left / CLOSE MENU / Escape /
  picking a destination all close it; desktop collapse unchanged.
- FISH-067 root cause: discoverability, not deploy/cache (SW
  navigations are network-first; the recipes asset was new). The only
  entry was one small button appended to the end of the first
  toolbar on Fly Patterns/Tying/Materials, with no nav item. Now a
  sidebar "Fly Recipes" item (2 taps from anywhere) plus a banner
  card at the top of Fly Patterns/Tying/Materials (1 tap), visible
  signed out with read-only explained; recipes page says the same.
- Wording sweep: ~290 "private" UI labels removed across index.html
  and loaded assets (neutral onX-style copy). Identifiers unchanged
  (fishos-private bucket/format, privatePayload, private-research
  section key) and security warnings ("service-role/secret key")
  kept accurate. One test label updated (SAVE NOTES).
SW cache fishos-pwa-v14. Version stays V1.0795.
Verification: 258 Node tests (248 + 10 scripts/test-pins-v1.mjs),
86 scripts parse. No live/browser or signed-in import test: owner
imports his two files and reviews on device.

# Fish OS — FISH-039 Stillwater PS2 pass (awaiting owner review)

December 18, 2026 (Pacific). Owner: progress Stillwater substantially
toward a PS2-level fishing game. Existing canvas game (cast/drift/bite/
fight, 3 zones, quests, lodge dinner service, shop, journal, local save)
extended in place, isolated module assets/stillwater-game.{html,js,css}:
- Species 3 -> 5: Cutthroat trout (Alder Bend), Steelhead (Copper Gorge,
  jumps, 110cm cap); journal/save migration pads old 3-species saves.
- Progression: XP + levels/titles (First Cast -> Stillwater Legend),
  level-up coin bonus, LV/XP in the ledger.
- Collection/growth/breeding: released fish stock the lodge pond, grow
  ~1.5cm/day to species cap, pairs may produce fry overnight; pond
  shown in species journal.
- Fish AI/fight: feeding windows (interest builds faster on the rise),
  splash spook radius, adjustable drag ([ ] keys / Drag button) trading
  tension vs progress, jumping species slack window, daily wind
  affecting drift (shown in weather line).
- Presentation: parallax pine row, hatch particles, splash/take rings,
  dawn/dusk day-cycle tint, vignette. Mobile perf guardrail: particles
  auto-skip when frame time degrades; fixed 960x540 canvas, no new
  assets/network; save stays localStorage-only, separate from account.
Controls: A/D wade, arrows/click aim, hold/release SPACE cast, Q/E or
arrows depth, M mend, [ ] drag, 1-3 fly, 4-6 zone, J journal, H help,
L lodge, P pause, touch: tap water to aim, hold action button.
SW cache fishos-pwa-v13. Version stays V1.0795.
Verification: 248 Node tests (243 + 5 scripts/test-stillwater-v39.mjs;
existing 11 Stillwater tests still pass), 84 scripts parse, audit
failures [], wrappers 24.

# Fish OS — security review Dec 18, 2026 (complete, code+docs; no prod changes)

Scope: auth/RLS/storage from code+docs, repo secrets scan, CSP/headers,
XSS, CDN integrity, SW cache safety, signed-out read-only, backup/export.
No production data/schema/policy changed; live dashboard state not
re-verified (items for owner below).

FIXED (this commit, SW v12):
- Content-Security-Policy meta added: default-src self; script/style
  self + unsafe-inline (legacy inline handlers require it) + the two
  CDNs; img https/data/blob (map tiles, signed photos, embedded art);
  connect-src self + *.supabase.co (https/wss) + Nominatim + USGS +
  weather.gov only; frame/worker/manifest self; object-src none;
  base-uri/form-action self. Referrer-Policy strict-origin-when-cross-origin.
- supabase-js CDN pinned @2 -> @2.120.1 exact (was floating major);
  Leaflet already pinned 1.9.4.
- scripts/test-security.mjs regression checks (5 tests).

FINDINGS RANKED:
1. MEDIUM (dashboard, owner): Supabase leaked-password protection still
   disabled (advisor, Oct 25). Enable in Supabase Auth settings (Pro
   plan feature). Also confirm: email confirmation on, MFA available,
   auth redirect URLs limited to the Pages origin.
2. MEDIUM (dashboard, owner): RLS/ownership policies + private Storage
   bucket verified Oct 25 (4 tables, owner policies, private bucket,
   master/revision triggers). Not re-verified live in this review;
   FISH-030 second-account isolation test still outstanding. Re-run
   Supabase advisors + FISH-030 before inviting anyone.
3. LOW-MEDIUM: no SRI hashes on CDN scripts (Leaflet, supabase-js).
   Exact-version pinning now in place; SRI hashes were not added
   because they could not be verified byte-exact in this environment --
   add integrity= from the CDN file hashes, or vendor the two files.
4. LOW: GitHub Pages cannot set response headers, so no
   X-Content-Type-Options / frame-ancestors / HSTS control; CSP meta
   covers most, frame-ancestors is header-only (clickjacking risk low:
   no sensitive one-click actions, auth is Supabase-hosted flow).
   Alternate host (FISH-005) could add headers.
5. LOW: session persists in localStorage (Supabase default). Any XSS
   would expose it; mitigations: consistent esc()/E()/H() escaping
   (281 uses; spot-audit found user fields escaped, incl. dashboard
   trip meta), no eval/Function/document.write/javascript: URLs,
   all target=_blank links rel=noopener, CSP now restricts exfil
   connect-src. Import JSON (recipes/warranty/resources) is
   owner-pasted only and field-whitelisted.
6. INFO/OK: repo secrets scan clean (all files incl. historical
   releases): no service-role JWT, sb_secret, private keys, AWS/GitHub
   tokens, password literals. Only the Supabase publishable key is in
   code (safe with RLS). Public DATA baseline contains no personal
   records. SW caches same-origin shell/static only; cross-origin,
   non-GET and auth/token/session paths bypass; navigations
   network-first. Signed-out read-only enforced at persistData
   (FISH-091) + syncCloud login/hydration guards + account-scoped
   localStorage with guest in-memory map; legacy local copy export-only.
   Backup/export is owner-initiated download; account-change
   cancellation (FISH-085) in place. New fly_recipes/warranty_items
   ride the same private payload/backup path.

Verification: 243 Node tests (238 + 5 security), 84 scripts parse.
Version stays V1.0795.

# Fish OS — FISH-014 renderer consolidation session 1 (awaiting owner review)

December 18, 2026 (Pacific). Owner priority. ONE legacy wrapper
consolidated, lowest risk first: the signed-out privateSessionNotice
window.render wrapper now registers {after} on the shared
fishosRender725 dispatcher (deferred registration; partial-v1-0725 loads
later in the page). Same notice text/conditions (signed-out, not
fishing-game, idempotent); FISH-091 paint still removes/replaces it with
the read-only banner, so zero visible change. Legacy inline render
wrappers 25 -> 24 (scripts/audit.mjs). Remaining 24 stay incremental:
next candidates are pure post-render decorators (V33 mapLinks/addImport
setTimeout wrapper, V46 addStats) once their ordering vs outer wrappers
is regression-covered; route-owning wrappers (fly-patterns, trips,
upload, locations...) are higher risk and untouched.
SW cache fishos-pwa-v11. Version stays V1.0795.
Verification: 238 Node tests (236 + 2 scripts/test-renderer-v14.mjs),
84 scripts parse, audit failures [].

# Fish OS — FISH-036 personal gear warranty wizard (awaiting owner review)

December 18, 2026 (Pacific). Owner: FISH-036 yes — personal gear warranty
(track product life, issue arises, consult website, problem solved);
separate from the Echo Rod Break work tool. Additive layer
assets/fishos-warranty-v1.js, route warranty (entry GEAR WARRANTY with
alert count on Gear Health / Gear / Inventory). Items in private
DATA.warranty_items (payload keys added with FISH-067). Product-life
tracking: purchase date + age, warranty years or exact end date or
lifetime, expiry countdown (active/expiring <=90d/expired/unknown),
deadline alerts surface. Issue flow: REPORT ISSUE -> stored policy notes
+ brand warranty page link (https only) -> claim checklist (proof,
photos, policy consulted, contacted, shipped, outcome) -> status +
outcome/follow-up log, claim history kept. Draft candidates from
existing rods/component_gear carry only fields already present.
JSON import/export. NOTHING seeded: no invented gear/policies/terms.
PROPOSAL (approval-gated, docs only): Rio-held gear records (buy list /
pro-form purchases) could be imported as warranty candidates for owner
confirmation item-by-item; not done, needs explicit owner go.
SW cache fishos-pwa-v10. Version stays V1.0795.
Verification: 236 Node tests (230 + 6 scripts/test-warranty-v36.mjs),
84 scripts parse.

# Fish OS — FISH-067 fly recipes linked to material availability (awaiting owner review)

December 18, 2026 (Pacific). Owner: "067 I need to" / GO. Additive layer
assets/fishos-recipes-v1.js, route fly-recipes (entry button RECIPES +
MATERIAL CHECK on Fly Patterns / Tying Materials). Recipes in private
DATA.fly_recipes (added to privatePayload/applyPrivate/backup copy list in
index.html + Fish_OS_V1.0795.html, byte-identical), linked to DATA.flies by
pattern name and checked against existing DATA.fly_tying_inventory +
DATA.material_inventory. Per-material HAVE / OUT (qty 0) / SUBSTITUTE /
MISSING, TIEABLE NOW flag, aggregated gap list -> existing Buy List
(DATA.buy_items, category Fly tying materials, price left $0, open
duplicates skipped). Draft-from-pattern pre-fills from saved materials
text for owner review; JSON import/export hooks. NOTHING seeded: no
invented recipes/materials/prices; empty state explains the flow.
Signed-out read-only applies (persistData blocked + controls disabled).
SW cache fishos-pwa-v9, recipes asset precached. Version stays V1.0795.
Verification: 230 Node tests (223 + 7 scripts/test-recipes-v67.mjs),
83 scripts parse, audit failures [].

# Fish OS — FISH-092 GT artwork ready (awaiting owner review)

December 18, 2026 (Pacific). Owner approved the Giant Trevally hub artwork
(from the Fishing Destinations hub) for the fish-art library. Embedded as
256px WebP card (~3.6KB) + 128px thumb data URIs in
assets/fish-art/registry.js; Giant Trevally status ready (2/195 with Brown
Trout/Rio); resolver shows it on Species Tracker row + species detail via
existing decoration (alias GT). No other species art generated — owner
approves each. SW cache fishos-pwa-v8. Version stays V1.0795.

# Fish OS — FISH-092 fish artwork asset library v1 + Rio favicon (awaiting owner review)

December 18, 2026 (Pacific). Owner: "Can we update the fav icon? ... I need to build a library of fish artwork so I can reference it and it's used throughout the site, for instance when [it says] brown trout, then you get the brown trout asset in that page on the card." Additive layer only; no functionality/data/auth/RLS changes; SW cache fishos-pwa-v7.

- Favicon: real Rio rendering embedded as 64px PNG data URI in index.html + Fish_OS_V1.0795.html (byte-identical), replacing the SVG favicon link (icons/brown-trout-favicon.svg retained in repo). Apple-touch-icon: embedded 180px PNG data URI added after the icons/apple-touch-icon.png file ref, so real Rio shows now and the file serves after the owner's manual PNG upload. Home-screen PWA icon still needs that upload (manifest icons are binary files; connector push is UTF-8 text only) — favicon/header/cards show real Rio regardless.
- Asset library: assets/fish-art/registry.js manifest, one entry per unique FISH_CATALOG species (195 species; 202 catalog entries, 5 groups), fields key/name/group/priority/status/asset/thumb. Priority 1 = 35 core/dream species, 2 = remaining trout/salmonids + coastal/flats, 3 = rest. Ready: 1/195 (Brown Trout = Rio, embedded 256px WebP card ~4.6KB + 128px thumb). assets/fish-art/README.md holds the library plan, Rio style guide (single-fish portrait, dark green-black ground, lime rim light, no text), naming, batch workflow, proposed next batch of 12.
- Resolver: assets/fishos-fish-art-v1.js (+ .css) loaded last. FishArt.resolve(name) by display name/key/alias returns ready entry or null; decorates Species Tracker rows (thumb), species detail modal (hero), and opt-in [data-fish-art] surfaces. Planned/unknown species keep existing imagery — never a broken image. MutationObserver decoration is idempotent.
- Verification: 222 Node tests pass with --test-isolation=none (216 baseline + 6 new scripts/test-fish-art-v92.mjs; test-dedupe-v91 SW assertion widened to v6+); 82 scripts parse, 0 issues; dependency audit failures: []; preview smoke 200 for shell/registry/resolver/css/sw.js with both PNG data-URI embeds present. No live sign-in or owner-approval claim.

# Fish OS — FISH-091 duplicates major fix + signed-out read-only + app-feel (awaiting owner review)

December 18, 2026 (Pacific). Owner decisions: Option A signed-out read-only; "sources" = his links + fishing info; duplicates = major fix; no webpage pinch-zoom in installed PWA; glass transparency off on app too; sign-in button still ~15% cut off. Extends FISH-079. Additive layer only: assets/fishos-dedupe-v1.js + assets/fishos-app-feel-v1.css loaded last, viewport maximum-scale=1,user-scalable=no, SW cache fishos-pwa-v6 (includes the FISH-090 glass/header SW v5 fix). No schema/RLS/auth changes; no production data read, merged, or deleted.

- Signed-out read-only: banner "Signed out — read-only. Sign in to edit.", editing affordances disabled (navigation/search/login stay usable), central persistData save path blocked while signed out so no local writes exist to merge later. Login/account-connection/hydration paths untouched. A pre-existing unscoped local copy is surfaced with an EXPORT LOCAL COPY button only — never deleted, never silently merged (read via a new read-only fishStorage.legacyGet allowlist accessor).
- Stable IDs: resources/references (DATA.links) get a permanent deterministic ID (src-<hash> of normalized URL, else normalized title) on save/import when missing; existing IDs never reassigned. Fishing-info records (locations/rivers/destinations/journal/trips/flies/research) referencing a source get source_id where the model allows; title-text fallback is flagged verify/source_verify.
- Dedupe on save/import: persistData (the path editors, imports and research bridges persist through) dedupes links before saving when signed in + hydrated: normalized URL (tracking params stripped, www/case/trailing-slash/hash normalized) + normalized title; duplicates merge into the existing record (union of fields, richest value kept, unique notes/tags preserved, merged_from recorded) instead of appending. Idempotent; a serialized backup is verified (parse + count) before any transform, and the transform is skipped if verification fails.
- Cleanup tooling: DEDUPE REPORT button on Resources (signed-in) downloads counts/groups JSON and changes nothing. Cleanup of existing duplicates still requires: export → review report → owner approval. Not run on production data.
- App-feel: viewport lock (owner request), touch-action:manipulation, overscroll-behavior:none, double-tap/pinch (gesturestart) prevented, solid background (no rubber-band reveal); glass pinned near-opaque (.97–.99) on mobile/app surfaces in the layer after the design pass; login card gets extra safe-area/top spacing, 48px full-width buttons, scroll-padding and 128px+safe-area bottom padding so SIGN IN scrolls fully clear of header and mobile bar at 390x844 and 375x667 (layout math asserted in tests; on-device check still owner's).

Real Rio header image (owner Dec 18, 2026, "Yeah real copy forsure!"): SVG mascot replaced with the real Rio rendering — icons/icon-192.png primary with an embedded 128px WebP data-URI fallback (~1.5KB) in assets/fishos-design-pass-v1.js, rounded badge crop; swap is automatic once the PNG upload lands (file path then serves it). Login has no mascot slot, header only.

Verification: 216 Node tests pass with --test-isolation=none (204 baseline + 12 new scripts/test-dedupe-v91.mjs: signed-out write blocked, duplicate URL/title merge, ID stability/idempotence, source_id resolution, local no-silent-merge, report generation, app-feel wiring); 80 scripts parse, 0 issues; dependency audit failures: []. index.html and Fish_OS_V1.0795.html byte-identical. No live sign-in, production-data, or owner-approval claim.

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

- Dec 18, 2026 owner feedback folded into FISH-093 push: header Rio badge horizontal pill crop; pins upload broad accept (*/*, iOS greys unknown .kml/.gpx) + big CHOOSE FILE button + visible input; SW v15.

- Dec 18, 2026 (owner): removed CLOSE MENU button from mobile drawer; tap-outside/swipe/Escape/destination still close. SW v16.

- Dec 18, 2026: auth persistence fix — restoring flag suppresses signed-out UI, session recovery on visibility/focus/pageshow, spurious SIGNED_OUT recovery, explicit sign-out only. SW v17.

- Dec 18, 2026: nav tap fix — drawer scrim moved inside shell stacking context (was intercepting nav taps); 48px nav targets; double-tap guard exempts interactive elements. SW v18.

- Dec 18, 2026 (GT crew, SW v20): header Rio rotated -90deg (swims horizontal facing left, source art vertical); FISH-014 session 2 backup/export wrapper -> dispatcher (24->23); backend v1 asset: FISH-009 country sources by source_id + VERIFY fallback, FISH-030 isolation harness/checklist (live tester still required), JSON schema versioning/migration guard, backup export validate/round-trip integrity. 267 tests pass. Awaiting owner review; no prod schema/data changes.
- Dec 18, 2026 (Steelhead crew, SW v21): deep auth debug — owner still signed out on SW20. Fixes: single-flight session recovery + 30s refresh cooldown (visibility/focus/pageshow triple-fire + SDK auto-refresh could concurrently rotate refresh token and trip reuse revocation); manual stopAutoRefresh removed (SDK owns visibility); sign-in verifies live session and surfaces error on login form; FORGOT PASSWORD reset flow added (resetPasswordForEmail, redirect origin+pathname, PASSWORD_RECOVERY prompts set-password) — none existed before; diagnostic chip is now a tap target opening no-secrets auth debug panel (last events, session expiry, stored-token Y/N, cloud error). 272 tests pass. Awaiting owner review; if still failing, chip panel screenshot identifies exact failure. Dashboard check if reset link fails: Supabase Auth URL Configuration Site URL + redirect allowlist must include https://8pvhd69bbv-svg.github.io/Fish-OS/


## V1.083 (Dec 18, 2026, Steelhead)
- Auth-UI sync: live session vs UI flag reconciled on poll; read-only
  banner repaints on auth flip (stale "Signed out" banner fix).
- Drawer nav: delegated tap handling (menu opens, items navigate).
- Chip simplified to version only: FISH OS V1.083 · AUTH IN/OUT · APP.
  SW build (SW25) internal to debug panel.
- Tests 276/276, check.mjs clean.

## V1.084 (Dec 18, 2026)
- Diagnostics chip on sign-in page only; removed from app interior.
- Desktop version presentation unchanged. SW26 internal.

## V1.085 (Dec 18, 2026, Steelhead) — lexical-globals root cause
- `let state`/`const DATA`/`const fishStorage` are lexical globals, not
  window properties. External modules reading `window.state` got
  undefined: dedupe signedIn() always false (permanent signed-out
  banner + read-only), diag chip never painted, auth sync blind.
  Fix: expose window.state/DATA/fishStorage early in index.html.
- Supabase config seeded before first render; connection panel hidden
  on configured builds (no first-load "not connected" flash).
- Drawer: scrim offset to content area only (left:min(300px,86vw)),
  drawer z-index 1300!important above scrim 1290.
- Chip: sign-in detection via state.page OR #account hash.
- Trips: window.safe defined (trips() called undefined safe());
  go() same-page now re-renders instead of early-returning.
- SW v27. Awaiting Austin review; tickets not closed.

## V1.086 (Dec 18, 2026, Cutthroat) — legacy version flash removed
- Source fix: `VER='V60'` home banner and `FISH OS V55` chip in
  index.html now read V1.086; loaded modules that repainted stale
  release/PAGE versions (artwork, cleanup, partial, review, update,
  workspace, design, maintenance) updated at source. No overlay swap,
  no brief legacy label on load.
- SW v28 internal. Awaiting Austin review; tickets not closed.

## V1.087 (Dec 19, 2026, Cutthroat) — Rio icon option A embedded
- Austin picked icon option A (head left, back up) Dec 19 after the
  first horizontal set was upside down. Embedded data-URI icons in
  index.html were still the old sky-facing/head-up Rio, so manual
  PNG upload alone would not fix the iPhone home-screen icon:
  embedded apple-touch (180) replaced with option A
  apple-touch-icon.png byte-for-byte, embedded favicon (64) replaced
  with a 64x64 downscale of the same A rendering. No new art.
- Manifest PNGs (icons/icon-192.png, icon-512.png,
  icon-maskable-512.png, apple-touch-icon.png file) still need
  Austin's manual GitHub upload from
  workspace/your_files/fishos-rio-icons-A/ (connector is text-only).
- Version bump V1.086 -> V1.087 at source (diag BUILD, release pill,
  PAGE tags, VER, tests); stale-tag regex in cleanup/maintenance
  restored to V1.08[34] (prior blind bump had mangled it to
  V1.086[34]). SW v29 internal, cache-busters ?v=29.
- Prepared locally only; NOT pushed — awaiting Austin approval tap.
  Tickets not closed.

## V1.088 (Dec 19, 2026) — pins cloud-save fix + legacy session 3 + iOS touch
- FISH-093: pin SAVE awaits cloud confirmation; status line visible
  (cloud-confirmed vs device-only warning), not swallowed by render.
- FISH-014 session 3: V33 mapLinks wrapper -> shared dispatcher
  after-hook; 23 -> 22 wrappers, zero visible change.
- iOS: user-select/touch-callout off UI+game (fields selectable),
  touch-action manipulation/none, safe-area insets, 44px targets.
  Stillwater mobile text-highlight stopgap; ground-up rebuild
  pending Austin answers + art/UI approval (not rebuilt).
- SW v30 internal, cache-busters ?v=30. 285 tests.

## V1.091 (Dec 19, 2026) — USGS gauges iOS fix
- Identity churn (hydration flips) no longer wipes gauge box or
  discards fetches; box rescued from collapsed details; watchdog
  + pageshow remount; fetch retry/error+RETRY button; DPR canvas;
  responsive grid. Checked iOS + desktop viewports per Austin rule.
- SW v31 internal, cache-busters ?v=31.

- Dec 19, 2026 (V1.093): Stillwater Pyramid scene now uses Austin-approved art as the full background (720x1280 WebP embedded as data URI in assets/stillwater-pyramid-art.js, ~102KB, because snapshot push is UTF-8 only); baked rod/reel/ladder/cutty stay aligned, canvas adds line/fly/splash overlays only. Portrait stage centered on desktop, full-bleed iOS.

## V1.101 perf hang fix (Dec 19, 2026)
- Root cause: proposeLinks O(journal x pins) regex norm per pair, synchronous in every home/journal render — seconds main-thread block, page never settled. Memoized norm/haystack (3639ms -> 358ms synthetic owner scale), entry-card scan idle-deferred + fingerprint cache, diag no-op write guard, fish-art observer scoped to #main ignoring own inserts, icons observer ignores own slots, game tick pauses when hidden. Regression: scripts/test-perf-v1099.mjs. FISH-094-112 preserved.
- Never remove features not requested for removal (Dec 19, 2026, Austin). Wizard incident.

- V1.102 markup fixes (Dec 19, 2026): Rio cover-fill bubble bigger A, header brand nowrap, solid backgrounds sitewide replacing gradient/contour hero, country rating row colors (Bust red/Unrated grey/Great-Good-OK scale), set-A icons differentiated (A wins nav, label-from-span), wizard compact + row clearance. 356 tests.

## V1.105 markup batch (Dec 19, 2026, Austin confirmed)
- Menu clean A hamburger; Rio bubble wide art with generated/outpainted background filling whole photo, full fish A head-left/back-up, no zoom/crop (scale removed).
- Brand moved up; Search/Log Out fit mobile header no overflow (compact, release chip hidden mobile, diag footer remains).
- COUNTRY PROFILE banner removed (requested); country notes strip duplicate rating prefix, easy-verify research hint.
- Icons distinct A: robust label matching for legacy nav markup + repaint timers; cache-bust v42.
- QA: 369/369 tests, check 95 scripts 0 issues, audit failures [], local preview 200. Live render/click verify after Pages flip; owner phone check pending.

## V1.106 (Dec 19, 2026) — icons route-keyed + legacy cleanup session 5
- Icons still compass live: label matching fragile + 'Flies' unmapped +
  legacy nav painters (navigation-074/075, artwork-072 nav, iconAdd)
  competing. Fix: route-keyed icons (onclick go route first, label
  fallback), Flies/Fish labels, 1s guard repaint, legacy painters
  removed (files kept for history, tags gone).
- Legacy wrappers 21 -> 18: V46/V47/V51 after-only wrappers ->
  fishosRender725 after-hooks. Route-owning wrappers remain (risk).
- Regression: test-icons-legacy-v1106 distinct SVG paths bottom+sidebar.

## V1.107 (Dec 19, 2026) — update system, single source
- Austin: best path for future updates on icons and everything.
- docs/UPDATE_SYSTEM.md canonical: registry icons, tokens, layer
  order, one painter, release command, QA screenshot gate.
- assets/fishos-system-v1.css tokens + final contract loaded last;
  fishos-system-v1.js window.FishOS registry (version/tokens/icons).
- scripts/sync-icons.mjs regenerates icons/*.svg from registry;
  scripts/release.mjs one-command version+SW+cache-bust+archive.
- V1.107/SW48 via release script; ?v= unified. No features removed.

## V1.108 (Dec 19, 2026) icons root cause + drawer + gauge + overflow
- Icons compass-everywhere ROOT CAUSE: dataset.iconA writes data-icon-a
  attribute; generic [data-icon-a] painter re-matched painted nav slots,
  read name "a:pin", svg() fell back to compass, overwrote correct icons
  (menu too). Guard: skip a:-prefixed/unknown names. DOM-verified distinct.
- Drawer scroll: #side overflow + ::after safe-area spacer.
- USGS migrated to api.waterdata.usgs.gov continuous/latest-continuous,
  legacy fallback. Wilson verified 4,230 cfs.
- White cards/overflow: dark cards/inputs, overflow-x hidden, 16px inputs.
- 385/385 tests, check clean, screenshot QA drawer + home.

## V1.109 (Dec 19, 2026) QA exceptions small fixes
- Fly Recipes + Link Review sidebar icons were missing: injected nav
  buttons had no data-route/onclick attr and labels unmapped in
  registry. Added recipe/link icons, ROUTES+LABELS, data-route on
  injected buttons.
- Resources (library shelf) vs Research (magnifier) distinct; was
  same book icon. sync-icons covers full registry (27).
- Ask Wyatt clipped right: artwork-072 display:block!important
  stacked figure over nowrap label. Final contract: flex pill,
  safe-area right inset, max-width viewport. Screenshot QA
  mobile+desktop (smallfix-verify-v1109-*).
- 389/389 tests, check clean. No features removed.

## V1.110 · December 20, 2026
Synced from 6c3bae1. Restored four PWA PNGs from the existing fish icon. Restricted service worker cache cleanup and navigation writes. Shared pending gauge downloads, preserved legacy station choices in account snapshots, prevented stale Link Review callbacks and removed routine icon polling in modern browsers. Release script now updates regression expectations alongside the archive.
Verified with synthetic records, isolated Node tests, script and dependency checks, desktop Chromium and iPhone-sized Chromium emulation. Physical iOS, real accounts and private cloud writes untested. Owner acceptance pending.

## V1.111 · December 20, 2026
Organized the sidebar by task. Kept all routes and bottom shortcuts. New trip, pattern, casting, game and recap icons. Drawer clears mobile controls, keyboard focus is visible, and Tracking reuses its Review gear action. Tested all 28 destinations. Account initially intercepted at mobile width and passed after the fix.
Verified with synthetic records, isolated Node tests, script and dependency checks, desktop Chromium and iPhone-sized Chromium emulation. Physical iOS, real accounts and private cloud writes untested. Owner acceptance pending.

## V1.112 · December 20, 2026
Tracking and Journal now show catch evidence with measured and estimated lengths, conservative journal counts and connected entries. Species Tracker opens catch details. Library → Media Library supports private photo and video browsing, uploads and links to trips, catches and species. Linked files are protected at deletion. Resources supports editable categories and Destination pages support owner reviews. Account reset clears the active dialog. Confirmed synthetic export, reset and restore. No production data edits, source verification, duplicate cleanup or schema migrations. Full video downloads depend on browser codec support.
Verified with synthetic records, isolated Node tests, script and dependency checks, desktop Chromium and iPhone-sized Chromium emulation. Physical iOS, real accounts and private cloud writes untested. Owner acceptance pending.

## V1.113 local review · December 20, 2026

Push held by Austin until explicitly lifted. Published baseline V1.112 at 573b616. Codex owns main, Rio owns separate branch work. No separate Rio patch or pictured Set A reference available. Changes reconstructed from the brief. See docs/COLLABORATION.md.

- FISH-014 session 6 consolidated V40–55 via a shared route table. Wrapper count 18 to 13. Kept route priority, Locations fallback, decorator order and game functions.
- Removed the dashboard hatch/weather script and precache entry, retained the historical module and unchanged USGS charts. Bench group, one-line brand, species and travel label layout, note title matching, simpler media wording and Rio install PNGs from the embedded Apple icon. Larger PNGs scale the 180px source.
- 423 synthetic checks pass. 97 scripts parse. Dependency audit clean. Local index and V1.113 archive match. Desktop and phone-sized Chromium screenshots in .local/V1.113-*.png. External network requests blocked in the browser fixture. Verified header widths 320, 375, 390 and 430. First pass clipped Log In at 320, fixed and retested.
- Pending physical iOS, pictured icon comparison, separate Rio work and owner acceptance. No accounts, imports, gear seeds, merges or production edits.

### Rio patch comparison · V1.113 local
Compared the 65-file V1.110 patch against main and the local candidate. Ported alphabetical, normalized trip research labels with title-only matching and grouped distinct bodies. Original notes stay intact. Retained newer flow, gear, account, media and navigation behavior. The patch includes five changed standalone SVGs but lacks the source registry and a separate pictured Set A reference. The proposed fish faces right. No icon swap, personal gear seed, data writes or push. Review image in .local/Rio-icon-comparison.png.

### V1.113 local · Option A and FISH-014 session 7

Austin selected the existing head-left fish with Rio’s fly, rod, compass and calendar. Regenerated from the registry and checked the four SVGs against the supplied patch. Species Tracker and details now use the horizontal Rio artwork from the embedded touch icon. Checklist targets measure 44 × 44 CSS pixels.

Consolidated V34, V36, V38 and V39 into the shared dispatcher. Nine inline render wrappers remain, down from 13 locally and 18 in the published build. Tests cover country exclusions, fly aliases, fallback, decorator order and image reuse. The deletion test now finds the handlers independently of the following comment.

427 tests passed, 97 scripts checked, dependency audit clean. Synthetic desktop and phone-sized Chrome checks verified 29 distinct navigation icons, route clicks and Rio artwork. Screenshots in .local/V1.113-{desktop,phone}-{Bench,Rio-card,sidebar}.png. Physical iOS and signed-in production behavior unverified. Push hold continues. No tickets closed.
