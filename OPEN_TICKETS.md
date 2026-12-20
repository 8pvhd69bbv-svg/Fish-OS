# Fish OS — Work Checklist

Version rule: every live push bumps version. Repository build V1.112. Tickets below remain awaiting owner review — version tracks live builds, acceptance closes tickets.

**Open count Dec 19, 2026 audit: 46 tickets** (27 after audit; +19 game-expansion tickets FISH-094–112 added Dec 19, 2026 per Austin: game is not all Stillwater. Was 40; FISH-037+030 combined −1, acceptance backlog FISH-078–089 archived for restart −12; see TICKET_HISTORY.md). Largest to smallest within each group. Accepted work remains current for three published releases, then moves to [ticket history](TICKET_HISTORY.md). Descriptions explain the expected behavior and verification limits.

## V1.112 review update

DEVELOPMENT.md records catch evidence and links (FISH-011/063), private media (FISH-034/035), and editable categories and personal country source reviews (FISH-009/021/024) for owner review. Synthetic and Chromium checks were reported. Physical iOS, real accounts and private cloud writes remain unverified. Source verification and production duplicate cleanup were not performed. No tickets are closed by this documentation update. Entries below retain their earlier status details for context.

## Pending

| Ticket | Feature | Size | Status |
|---|---|---|---|
| FISH-009 | Connect verified private research to country pages | Large | PARTIAL Dec 18, 2026 (SW v21, Steelhead auth debug; SW v20, GT crew): country pages list owner sources resolved by stable source_id (FISH-091), text-match fallback flagged VERIFY, unresolved flagged; no research content invented; awaiting owner review — not accepted |
| FISH-034 | Integrated photo/video library, viewer and upload | Large | PARTIAL — V1.073 protects attached files during deletion; full media library remains planned |
| FISH-037 | Friend sharing + second-user tester (combined FISH-037+FISH-030, Austin Dec 19, 2026) | Large | NEW/PREP DONE — friend-code invites, messaging, permission-controlled sharing; isolation harness + live checklist ready Dec 18; REQUIRES TESTER (Wyatt) for live second-account sign-in/upload/isolation run |
| FISH-038 | Installable FishOS app (PWA first) | Large | IMPLEMENTED on V1.0795 base Dec 18, 2026; text files published to main, 4 PNG icons pending manual GitHub web upload into icons/; awaiting owner review — not accepted |
| FISH-039 | Stillwater fishing adventure, collection and growth | Large | ACTIVE — Stillwater is ONE mode of the game, not the whole game (Austin Dec 19, 2026; see FISH-094–112); PS2 pass Dec 18, 2026 (SW v13): 5 species (cutthroat/steelhead), XP/levels, pond growth+breeding, feeding AI, drag/jumps/wind, parallax/particles/day-cycle; awaiting owner review |
| FISH-093 | Map pins: Personal/Wishlist layers + KML/KMZ/GPX/CSV import | Large | IMPLEMENTED Dec 18, 2026 on V1.0795 base (SW v14); awaiting owner review — not accepted. In-app import only (owner imports his own files signed in; counts preview + confirm, dedupe same set+rounded coords+name, stable IDs), pins/tracks in account payload (map_pins/map_tracks), layer toggles + clustering/viewport filter + search + detail/directions on Maps & Locations, Tracks layer off by default. Parser validated locally against owner's two files (counts only, no pin data in repo). Same commit: mobile sidebar drawer (tap-outside/swipe/close/Esc), FISH-067 visibility (sidebar Fly Recipes item + banner on Fly Patterns/Tying/Materials), private/secret UI wording sweep (identifiers + security warnings unchanged) |
| FISH-092 | Fish artwork asset library + Rio favicon | Large | IMPLEMENTED v1 Dec 18, 2026 on V1.0795 base (SW v7); awaiting owner review — not accepted. Registry for 195 species, Brown Trout (Rio) + Giant Trevally (owner-approved GT hub art, Dec 18) ready (2/195), resolver on species rows/detail, favicon/apple-touch embedded real Rio; home-screen icon still needs manual PNG upload; batches continue under this ticket |
| FISH-091 | Duplicates major fix + signed-out read-only + app-feel (extends FISH-079) | Large | IMPLEMENTED Dec 18, 2026 on V1.0795 base (SW v6); awaiting owner review — not accepted. Signed-out read-only (Option A), stable source IDs, dedupe-on-save/import merge, dedupe report + cleanup PREVIEW tooling Dec 19 (in-app preview panel + backup export, no apply/delete path; cleanup of existing data still needs backup + preview review + owner approval), no pinch-zoom/glass-off/login-button app-feel fixes |
| FISH-090 | Design revamp pass v1 (additive design layer, Rio mascot) | Large | IMPLEMENTED Dec 18, 2026 on V1.0795 base; iPhone login-unreachable hotfix same day (safe-area/scroll fix, SW v4); glass-opacity + duplicate header fish fix same day (SW v5); awaiting owner review — not accepted |
| FISH-067 | Fly recipes linked to material availability | Large | IMPLEMENTED Dec 18, 2026 on V1.0795 base (SW v9); awaiting owner review — not accepted. Route fly-recipes, have/out/substitute/missing vs tying inventory, gap list to Buy List, draft-from-pattern + JSON import/export, nothing seeded. Visibility fix Dec 18, 2026 (SW v14) after owner could not find it: sidebar Fly Recipes item + banner card atop Fly Patterns/Tying/Materials, signed-out read-only explained |
| FISH-021 | Resource classification | Medium | PARTIAL |
| FISH-024 | Persistent manually editable resource categories | Medium | IN PROGRESS |
| FISH-033 | Improve/install consistent fish, rod, map icon pack | Medium | V1.074 supplied icon-sheet artwork throughout sidebar and brown trout favicon; owner review pending |
| FISH-035 | Selectable section photos, photography portfolio and fly-tying photos | Medium | Photo selection implemented; V1.073 deletion checks local/cloud attachments; live photo test pending |
| FISH-036 | Gear warranty wizard | Medium | IMPLEMENTED Dec 18, 2026 on V1.0795 base (SW v10); awaiting owner review — not accepted. Personal gear only; product-life/expiry countdown, deadline alerts, issue->policy->checklist->outcome flow, inventory drafts, JSON import/export, nothing seeded. Rio-held gear import = approval-gated proposal in DEVELOPMENT.md |
| FISH-056 | Back navigation | Medium | Fixed newer-route Back history; regression checks pass; owner review pending |
| FISH-063 | Journal-linked editable catches | Medium | Implemented — automatic reported catches; editable in Tracking |
| FISH-066 | Private research note organization | Medium | Mixed source notes reorganized privately; original text retained; ambiguous Oregon pins pending |
| FISH-025 | Upload-page resource-link shortcut | Small | Drop/picker and URL review implemented; synthetic checks pass; live upload verification pending |

## Game expansion — not all Stillwater (Austin, Dec 19, 2026)

Inspired by Wade: Fly Fishing evolution reel (@playwadevr, shared Dec 19, 2026) — mechanics only, no copied assets/IP. Stillwater (FISH-039) becomes one mode among many. Beta first, not full launch. QA gate applies to every build: live render + click check iOS/desktop, regression test per bug, verify before done.

| Ticket | Feature | Size | Status |
|---|---|---|---|
| FISH-094 | Game rebrand + mode select (Stillwater / River / Stream / Salt / Steelhead) | Large | NEW Dec 19, 2026 — name options for Austin to pick (A/B/C/D); Stillwater kept as a mode, save migration, no data loss |
| FISH-095 | River mode: current seams, mending, drag-free drift meter | Large | NEW — lanes at different speeds, mend timing, presentation score drives eats |
| FISH-096 | Cast system v2: loop quality, accuracy, splash/spook radius | Medium | NEW — tight/wide loop from timing, false-cast count, wind effect |
| FISH-097 | Fish behavior AI + refusal feedback | Large | NEW — holding/rising/refusing/spooked states; feedback: too big, dragging, lined it, wrong depth |
| FISH-098 | Saltwater flats mode: tide, wind, sight-cast, strip-set, backing runs | Large | NEW — permit/tarpon/bonefish/GT; tailing fish, nervous water, long runs |
| FISH-099 | Steelhead/salmon mode: swing, step-down, holding lies | Large | NEW — run timing, water temp/flow windows, grab vs eat |
| FISH-100 | Stream trout mode: pocket water, dry/dropper, hatch matching | Medium | NEW — short casts, high-stick nymphing, hatch size/color match |
| FISH-101 | Locations/pools progression: pins become spots, unlocks, map hub | Large | NEW — personal/wishlist pins as game spots (account-only), pool-by-pool unlocks, cabin/map hub |
| FISH-102 | Conditions engine: time, weather, flow, tide, hatch windows | Large | NEW — day cycle + real conditions where available, best-window hints |
| FISH-103 | Fly box + presentation: size/sink/color, tying tie-in | Medium | NEW — fly choice matters per mode/species; recipes/materials link (FISH-067) |
| FISH-104 | Gear system: rods/lines/leaders, shop, XP/money, hardcore owned-gear mode | Large | NEW — brand gear not linked to owned gear by default; hardcore mode maybe |
| FISH-105 | Fight system v2: rod angle, tension, structure, jumps, net/land | Medium | NEW — fish uses current/structure, slack loses fish, drag management |
| FISH-106 | Challenges/quests board + species collection (195 tie-in) | Medium | NEW — daily/seasonal challenges, dry-only, no-spook, collection rewards |
| FISH-107 | Tanks/aquarium: display, feed, breed collected fish | Medium | NEW — extends FISH-039 pond growth/breeding across modes/species |
| FISH-108 | Lodge hub, NPCs, friend challenges/leaderboard (Wyatt) | Large | NEW — depends on FISH-037 sharing; no public leaderboard without Austin go |
| FISH-109 | Build timeline/devlog + shareable catch card | Small | NEW — evolution view (prototype to now); catch card with no face, no spot burn (general region only) |
| FISH-110 | Sound/ambience, haptics, controls + accessibility | Medium | NEW — iOS/desktop controls, mute, reduced motion, readable text |
| FISH-111 | Game save/cloud sync hardening + migration | Medium | NEW — account save, offline queue, no silent loss, versioned migrations with tests |
| FISH-112 | Seasons/events: Pyramid Feb, salmon runs, hatch seasons | Medium | NEW — timed waters/species, event challenges, no FOMO purchases |

## Issues

| Ticket | Feature | Size | Status |
|---|---|---|---|
| FISH-011 | Fish sizes and species totals from journal evidence | Medium | OPEN |

## Backend

| Ticket | Feature | Size | Status |
|---|---|---|---|
| FISH-014 | Safely consolidate legacy renderers | Large | PARTIAL — current renderer isolated; new page hooks share one dispatcher; legacy inline chain remains (21 wrappers after Dec 18-19, 2026 sessions 1-4: signed-out notice + backup/export card + V33 mapLinks + V46 addStats wrappers consolidated onto shared dispatcher, zero visible change; session 4 local/unpushed awaiting batch, awaiting owner review) |
| FISH-015 | Automatic current master and future updates | Large | Implemented; master/revision triggers and live snapshot/manifest parity rechecked October 25; awaiting acceptance |
| FISH-017 | Historical record reconciliation | Large | Available historical sources reconciled; ambiguous source records retained; awaiting acceptance |
| FISH-005 | Hosting portability | Medium | Public-only hosting bundle and migration runbook implemented; alternate-host sign-in verification pending |
| FISH-013 | Account persistence | Medium | RLS and snapshot parity verified; isolation regressions pass; live two-account test remains FISH-037 (combined) |
| FISH-026 | Recurring recovery checks | Medium | Automatic parity/download checks implemented; live snapshot and file-manifest parity rechecked October 25; offline recovery tests pass |
| FISH-029 | Streamlined FishOS-branded login | Medium | Branded login, inline feedback, duplicate-submit guard, password visibility and keyboard submit implemented; live tester review pending |

## Recently accepted

FISH-032 and FISH-058, accepted in V1.071 and retained through V1.074, are now preserved in [ticket history](TICKET_HISTORY.md). No additional tickets have been accepted.

## Ticket descriptions

### FISH-005 — Hosting portability

Hosting portability. Preserve current behavior while completing this feature. Verify the affected page and cloud persistence before marking it accepted.

### FISH-009 — Connect verified private research to country pages

Connect verified private research to country pages. Preserve current behavior while completing this feature. Verify the affected page and cloud persistence before marking it accepted.

### FISH-011 — Fish sizes and species totals from journal evidence

Fish sizes and species totals from journal evidence. Preserve current behavior while completing this feature. Verify the affected page and cloud persistence before marking it accepted.

### FISH-013 — Account persistence

Account persistence. Preserve current behavior while completing this feature. Verify the affected page and cloud persistence before marking it accepted.

### FISH-014 — Safely consolidate legacy renderers

Safely consolidate legacy renderers. Preserve current behavior while completing this feature. Verify the affected page and cloud persistence before marking it accepted.

### FISH-015 — Automatic current master and future updates

Automatic current master and future updates. Preserve current behavior while completing this feature. Verify the affected page and cloud persistence before marking it accepted.

### FISH-017 — Historical record reconciliation

Historical record reconciliation. Preserve current behavior while completing this feature. Verify the affected page and cloud persistence before marking it accepted.

### FISH-021 — Resource classification

Resource classification. Preserve current behavior while completing this feature. Verify the affected page and cloud persistence before marking it accepted.

### FISH-024 — Persistent manually editable resource categories

Persistent manually editable resource categories. Preserve current behavior while completing this feature. Verify the affected page and cloud persistence before marking it accepted.

### FISH-025 — Upload-page resource-link shortcut

Upload-page resource-link shortcut. Preserve current behavior while completing this feature. Verify the affected page and cloud persistence before marking it accepted.

### FISH-026 — Recurring recovery checks

Recurring recovery checks. Preserve current behavior while completing this feature. Verify the affected page and cloud persistence before marking it accepted.

### FISH-029 — Streamlined FishOS-branded login

Streamlined FishOS-branded login. Preserve current behavior while completing this feature. Verify the affected page and cloud persistence before marking it accepted.



### FISH-033 — Improve/install consistent fish, rod, map icon pack

Improve/install consistent fish, rod, map icon pack. Preserve current behavior while completing this feature. Verify the affected page and cloud persistence before marking it accepted.

### FISH-034 — Integrated photo/video library, viewer and upload

Integrated photo/video library, viewer and upload. Preserve current behavior while completing this feature. Verify the affected page and cloud persistence before marking it accepted.

### FISH-035 — Selectable section photos, photography portfolio and fly-tying photos

Selectable section photos, photography portfolio and fly-tying photos. Preserve current behavior while completing this feature. Verify the affected page and cloud persistence before marking it accepted.

### FISH-036 — Gear warranty wizard

Owner scope Dec 18, 2026: Austin's PERSONAL gear only (separate from Echo work warranty tool) — track each item's warranty policy, timelines/deadlines, and actually do the warranty process (file, track status, follow up). Gear warranty wizard. Preserve current behavior while completing this feature. Verify the affected page and cloud persistence before marking it accepted.

### FISH-037 — Friend sharing + second-user tester (combined FISH-037+FISH-030)

Combined Dec 19, 2026 per Austin (same work): friend-code invites, messaging, permission-controlled sharing, plus invite/test second user safely (isolation harness ready, live tester required). Preserve current behavior while completing this feature. Verify the affected page and cloud persistence before marking it accepted.

### FISH-038 — Installable FishOS app (PWA first)

Installable FishOS app (PWA first). Implemented locally Dec 18, 2026 on the V1.0795 base (rebased from an initial V1.0725 build): manifest.webmanifest, sw.js, icons rendered from existing icons/fish.svg, assets/fishos-pwa-v1-0795.js install handling. Service worker caches only same-origin GET app shell/static assets; Supabase, cross-origin, non-GET and auth paths bypass cache entirely — no private/authenticated response is stored. Offline is shell-only; data/auth need network. Published Dec 18, 2026 except 4 PNG icons (connector is UTF-8 only; manual upload via GitHub web UI into icons/ remains). Service worker precache is resilient to the missing PNGs and manifest includes icons/fish.svg fallback. Awaiting owner review; verify install, sign-in and cloud persistence on device before marking accepted.

### FISH-039 — Stillwater fishing adventure, collection and growth

The current Stillwater game is FISH-039. V1.0725 applies the supplied artwork direction, Wyatt, readable typography and keyboard controls. Existing fishing, quests, lodge service, collection and save behavior remain. Dec 18, 2026 PS2 pass: 5 species, XP/levels, lodge-pond growth and pair breeding, feeding-window AI, splash spook, adjustable drag, jumping fish, daily wind, parallax/hatch particles/splash rings/day-cycle tint/vignette with frame-time perf guardrail; save migration from 3-species journal. Awaiting owner review; not accepted. FISH-040 was removed at the owner’s request; it is not a separate game project.

### FISH-056 — Back navigation

Back navigation. Preserve current behavior while completing this feature. Verify the affected page and cloud persistence before marking it accepted.


### FISH-063 — Journal-linked editable catches

Journal-linked editable catches. Preserve current behavior while completing this feature. Verify the affected page and cloud persistence before marking it accepted.

### FISH-066 — Private research note organization

Private research note organization. Preserve current behavior while completing this feature. Verify the affected page and cloud persistence before marking it accepted.

### FISH-067 — Fly recipes linked to material availability

Owner priority Dec 18, 2026: "067 I need to" — build soon after FISH-038/090 review. Fly recipes linked to material availability. Preserve current behavior while completing this feature. Verify the affected page and cloud persistence before marking it accepted.

FISH-014 audit note retained in DEVELOPMENT.md. Further consolidation must preserve account/import/backup/trip behavior through incremental tests. Legacy wrapping: Austin Dec 19, 2026 — always run next session.

## Release practice

Responsive layout, release identity and cloud/session checks run every release. Actual iOS and live-account verification limits must be reported. This routine work is no longer an issue ticket (formerly FISH-012). Only user acceptance closes a ticket. Keep newly accepted tickets for three published releases, recording acceptance release and archive-after release, then preserve them in TICKET_HISTORY.md. Pending and implemented-but-unaccepted work stays current.

## V1.0725 partial update and backend review

The 30 browser annotations are tracked in DEVELOPMENT.md. Partial releases use the requested suffix; do not promote to a full Update without owner direction. No additional tickets were closed by this pass. FISH-040 is removed; current game work belongs to FISH-039.

Backend evidence (October 18): all four public application tables have RLS; ownership policies constrain authenticated access; the file bucket is private; master and revision triggers exist and current snapshots match. The advisor flags leaked-password protection as disabled. No backend schema, permissions, credentials or private records were changed. A second account is required for FISH-037 live verification.

Continue remaining work in this order: FISH-037 live test once a tester is available; FISH-014 incremental renderer consolidation; FISH-005 alternate-host verification; FISH-009 source verification; FISH-034 media library; FISH-067 recipe/material matching; FISH-036 warranty flow; FISH-038 PWA; FISH-037 sharing; FISH-039 collection/growth. These remain planned work, not completed features.

## V1.073 maintenance update — October 25

Upload → Delete now checks local and freshly loaded cloud photo references, file ownership and account/client continuity. Attached photos must be removed from their section, fly or location before deletion. Both catalog handlers share the guard. Storage and catalog removal remain separate operations; cross-device changes cannot be made atomic by this client check.

Backend: four application tables retain RLS/ownership policies, private Storage and master/revision triggers. Current snapshot and file manifest match their source. Added `fishos_files_user_id_idx` through migration `fishos_v1073_file_owner_index`; index verified valid/ready and missing-foreign-key-index advisory resolved. New index is initially reported unused; no measured speedup claimed. Leaked-password protection remains disabled. No private records or policies changed. No new owner acceptance was recorded; pending tickets remain open.

## V1.075 owner-requested refinements

Seven navigation, research, packing, map and icon refinements implemented and checked; awaiting owner acceptance. General packing records are preserved. FISH-033 remains awaiting review.

FISH-014 V1.076: map research-tools decorator now uses shared dispatcher; four focused regressions pass. Remaining legacy renderer consolidation stays open.

## November 7 refinements — V1.079, awaiting owner review

| Request | Page / control | Result |
|---|---|---|
| 1, 5, 6 | Trips / Journal | Location groups, count/A–Z sorting, Delete and whole-card navigation |
| 2 | Location / Fly / Knot thumbnails | Drag and slider framing with saved aspect ratio |
| 3, 4 | Dashboard / USGS | Shared station catalogue, no panel picker; workspace tools always visible |
| 7 | Maps | Removed duplicate yellow coordinate notice |
| 8 | Gear Health | Cards open inventory item; Assess retained |
| 9, 10, 14 | Species Tracker | Unified manager, remove/restore, canonical salmon cards with preserved notes, renamed UI |
| 11 | Sidebar | Compact vector icons on desktop; mobile artwork retained |
| 12 | Research | Removed Private uploaded research panel; files retained |
| 13 | Knots | Editable information, add/remove saved records and attach photos |
| 99 | Agent workflow | Three focused subagents plus orchestrator, separated file ownership and independent review |

No tickets closed without owner acceptance. Salmon consolidation is a display projection retaining original private source records. Live photo persistence and actual iOS verification remain outstanding.

## V1.0795 follow-up — November 10

Species Tracker rename now preserves case-insensitive caught references, notes and removal state. FISH-014 removes the duplicate release-identity wrapper and retains shared-dispatcher marking, including delayed startup. Both remain awaiting owner acceptance. The in-app ticket list now includes FISH-086–089; previously accepted FISH-032/058 move to history without changing their acceptance. Live photo persistence, actual iOS and second-account checks remain unverified.

- Dec 18, 2026: drawer CLOSE MENU button removed per owner; FISH-093 remains awaiting owner review.

- Dec 18, 2026: keep-signed-in fix shipped (SW v17), awaiting owner verification on device.

- Dec 18, 2026: left-menu nav clicks fixed (scrim stacking), SW v18, awaiting owner verification.
- Dec 18, 2026: SW v21 auth debug (Steelhead) — single-flight recovery/refresh cooldown, forgot-password flow, tap-chip auth debug panel; awaiting owner review, not accepted.

### V1.110 review pending
FISH-038 install assets, FISH-013 scoped station restoration, FISH-091 cross-page suggestion freshness. No duplicate cleanup or account writes.

### V1.111 review pending
FISH-033 and FISH-056 navigation and icon review. No dashboard metric changes.

### V1.112 review pending
FISH-011/063 evidence and links, FISH-034/035 media, FISH-009/021/024 categories and personal source review ready for owner review. Research remains unverified until reviewed. FISH-037 social features and game work deferred.
