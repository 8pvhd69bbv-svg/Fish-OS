# FISH OS — Project State

Last documentation update: 2026-12-20 (Pacific time). This is the first-read handoff for new development chats. See DEVELOPMENT.md for current verification and limits.

## Vision
Fish-OS is Austin's fishing operating system, not a tracker: pins,
catches, flies, gear, trips, gauges, hatch/weather intel, and photos
in one auto-linked brain. The game is the show-off, the data is the
moat. It stores pins and documents information to plan the next
destination, stay informed, and help with writing. Full vision:
`docs/VISION.md` (Dec 19, 2026, Austin).

## Current state

- **Repository release:** V1.112. `index.html` and `Fish_OS_V1.112.html` have identical Git blob hashes on main.
- **GitHub:** https://github.com/8pvhd69bbv-svg/Fish-OS — default branch `main`.
- **Live app:** https://8pvhd69bbv-svg.github.io/Fish-OS/ — deployment and live account behavior were not checked in this documentation review.
- **Recent work:** V1.105–V1.111 refined header artwork, navigation, icons, release tooling, gauges, station preferences and PWA icons. V1.112 connects catch evidence, private media and country source reviews. See DEVELOPMENT.md for verification and limits.
- **Acceptance:** Release implementation does not close tickets. Owner acceptance remains required. See OPEN_TICKETS.md and TICKET_HISTORY.md.
- **Verification:** V1.112 reports synthetic tests and desktop/iPhone-sized Chromium checks. Physical iOS, real accounts and private cloud writes remain unverified in those notes.

## Architecture and design
HTML/CSS/JavaScript front end on GitHub Pages with Leaflet mapping and Supabase Auth, database and private Storage. Earlier shared UI assets remain documented in the repository:
- `assets/fishos-design-v1-0795.js`
- `assets/fishos-design-models-v1-068.js`
- `assets/fishos-ui-v1-068.css`

The Oct 25 backend review verified four application tables with RLS/ownership policies, private media Storage, master/revision triggers and matching current snapshots. **Reinspect the actual schema, policies and data before backend changes.** Added and verified the file-owner index; no private records or ownership policies changed.

## Historical ticket snapshot (December 18, 2026)

Consult OPEN_TICKETS.md and the V1.112 review note for subsequent work.
**Accepted:** FISH-058 (gear/pack health) and FISH-032 (release backups), accepted V1.071; now preserved in TICKET_HISTORY.md after the V1.074 retention boundary.

**Requires attention:**
- FISH-037 (combined 037+030 Dec 19, 2026): second-account sign-in, upload and isolation test; requires tester.
- FISH-014: incremental legacy renderer consolidation (24 inherited wrappers remain after Dec 18, 2026 session 1 consolidation).
- FISH-005: alternate-host authentication verification.
- FISH-009: verified private research integration (blocked pending source verification).
- FISH-034: integrated media library.
- FISH-067: fly recipes/material availability — implemented Dec 18, 2026 (SW v9), awaiting owner review.
- FISH-036: warranty wizard — implemented Dec 18, 2026 (SW v10, personal gear), awaiting owner review.
- FISH-038: installable PWA — implemented locally on V1.0795 Dec 18, 2026, awaiting owner review/publish.
- - FISH-039: Stillwater — PS2 pass implemented Dec 18, 2026 (SW v13): 5 species, XP/levels, pond growth/breeding, AI/fight/presentation upgrades; awaiting owner review.
- FISH-093: map pins (Personal/Wishlist layers, KML/KMZ/GPX/CSV in-app import) + mobile drawer fix + FISH-067 visibility + private/secret wording sweep — implemented Dec 18, 2026 (SW v14), awaiting owner review. Owner imports his two pin files in-app; no pin data in repo.

**Other ongoing or awaiting acceptance:** FISH-011, 013, 015, 017, 021, 024, 025, 026, 029, 033, 035, 056, 063, 066, (078–089 backlog archived Dec 19, 2026 for restart). For precise implementation status, see `OPEN_TICKETS.md`; some are implemented or synthetically verified but **not owner-accepted**. Automatic market-listing valuations were in archived FISH-082.

**Removed:** FISH-040 must not be reinstated as another game; Stillwater work is FISH-039.

**Documented priority order:** FISH-037 when a tester is available; FISH-014 (legacy always run next session, Austin Dec 19); FISH-005; FISH-009; FISH-034; FISH-067; FISH-036; FISH-038; FISH-039.

## Known verification gaps and risks
- Live two-account tests and live photo/upload persistence checks are outstanding.
- Alternate-host login is not verified.
- Supabase advisor confirmed on Oct 25 that leaked-password protection remains disabled. Security review Dec 18, 2026: CSP/referrer meta + supabase-js pin fixed in code (SW v12); dashboard items (leaked-password, advisors re-run, FISH-030) remain owner actions — see DEVELOPMENT.md.
- Legacy renderer wrappers remain; wholesale removal risks breaking editors, account, backups/import and trips.
- Resource categorization needs persistent manual control and verification; some geographical sources and pins are uncertain.
- A source reference, estimate or planned trip is not a confirmed catch, visit, or precise fishing coordinate.

## Non-negotiable development rules
1. Preserve existing functionality and data; make targeted changes, check regressions, and do not casually refactor legacy code.
2. Keep compact early-2000s/LimeWire-style information density, responsive behavior and existing navigation; do not introduce emoji UI icons.
3. Never invent catches, coordinates, research provenance, prices or backup timestamps; distinguish estimated from confirmed information.
4. Respect authentication, RLS, owner isolation, private Storage and backup/restore paths. Do not alter production data/schema without an explicit scoped task and suitable safeguards.
5. Retain oldest + ten preceding + current versioned HTML releases, as documented.
6. Only **owner acceptance** closes a ticket. Keep implemented, tested, awaiting review and accepted distinct.
7. Do not promote a partial release to a full Update without owner direction.

## Development workflow
1. Read `PROJECT_STATE.md`, `DEVELOPMENT_QUEUE.md`, `OPEN_TICKETS.md` and `DEVELOPMENT.md`; inspect relevant current code before edits.
2. Check connected Supabase state when backend work requires it; never rely on stale descriptions.
3. Implement scoped changes, update `index.html` and matching versioned release as appropriate.
4. Run `node scripts/check.mjs`, `node --test --test-isolation=none scripts/test-*.mjs`; run `node scripts/audit.mjs` and `node scripts/preview.mjs`/browser checks when relevant.
5. Report actual tests and unverifiable conditions; never claim live or owner approval from synthetic tests.
6. Commit documentation alongside code: update ticket statuses in `OPEN_TICKETS.md`, release detail in `DEVELOPMENT.md`, and current snapshot/decisions here.

## Important decisions
- GitHub contains public source; Supabase remains private data authority.
- This one file is the **first-read handoff**. Detailed ledgers remain linked rather than duplicated.
- Preserve existing editors/auth/import/backup logic during incremental UI consolidation.
- Version archive retention: oldest + ten previous + current.
- All Stillwater work belongs under FISH-039.

## Changelog
- **2026-11-01:** Established backend-first `DEVELOPMENT_QUEUE.md` for ChatGPT development sessions; blocked tasks remain pending until prerequisites are available. No application code changed.
- **2026-10-25:** V1.074 library deletion safety, file-owner database index, ticket refresh and verified private intake receipt. Existing HTML archives preserved; 14 retained, above the minimum target.
- **2026-10-24:** Established central project state documentation and README separation. Documentation-only change; no new application features or tests claimed.

- Dec 18, 2026: mobile drawer close button removed (owner); SW v16.

- Dec 18, 2026: auth persistence fix, SW v17.

- Dec 18, 2026: nav tap fix, SW v18.

- Dec 18, 2026: backend hardening SW v20 (GT crew): header Rio horizontal facing left; FISH-014 23 wrappers; FISH-009 country sources by source_id; FISH-030 harness ready, tester required; schema guard + backup round-trip. 267 tests. Awaiting owner review.
- Dec 18, 2026 (Steelhead crew, SW v21): deep auth debug — owner still signed out on SW20. Fixes: single-flight session recovery + 30s refresh cooldown (visibility/focus/pageshow triple-fire + SDK auto-refresh could concurrently rotate refresh token and trip reuse revocation); manual stopAutoRefresh removed (SDK owns visibility); sign-in verifies live session and surfaces error on login form; FORGOT PASSWORD reset flow added (resetPasswordForEmail, redirect origin+pathname, PASSWORD_RECOVERY prompts set-password) — none existed before; diagnostic chip is now a tap target opening no-secrets auth debug panel (last events, session expiry, stored-token Y/N, cloud error). 272 tests pass. Awaiting owner review; if still failing, chip panel screenshot identifies exact failure. Dashboard check if reset link fails: Supabase Auth URL Configuration Site URL + redirect allowlist must include https://8pvhd69bbv-svg.github.io/Fish-OS/

## Release workflow (Austin, Dec 18, 2026)
- Push LARGER updates: batch features/fixes into one substantial
  release instead of many tiny pushes. Progress matters; don't
  break things to get it.
- Test on the backend as much as possible BEFORE publishing:
  full test suite + check.mjs + audit green locally first.
- Then push and publish live (GitHub Pages), verify deployment.
- Every live push bumps the version: patch per push
  (V1.081, V1.082, ...), minor for larger feature batches at
  Rio/Austin call. Live build = new version.
- Ticket closure still requires Austin's acceptance; version
  tracks live builds, acceptance tracks tickets.
- index.html == current Fish_OS_V<version>.html byte-identical;
  archive oldest + 10 previous + current. Chip shows version + SW.

- 2026-12-20: Documentation reconciliation for V1.112. No application code, ticket acceptance or private data changed.
