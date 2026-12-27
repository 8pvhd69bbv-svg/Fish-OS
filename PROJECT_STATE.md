# FISH OS — Project State

Last documentation update: 2026-12-20 (Pacific time). [AGENTS.md](AGENTS.md) contains all development instructions. See DEVELOPMENT.md for verification.

## Vision
Fish-OS is Austin's fishing operating system, not a tracker: pins,
catches, flies, gear, trips, gauges and photos
in one auto-linked brain. The game is the show-off, the data is the
moat. It stores pins and documents information to plan the next
destination, stay informed, and help with writing. Full vision:
`docs/VISION.md` (Dec 19, 2026, Austin).

## Current state
- **V1.113** adds Library → Portfolio, private catalog uploads and offline sharing. Desktop scroll panes now fit the available viewport. GitHub Pages serves the main branch root.
- V1.112 connected catch evidence, private media and country reviews after V1.105–111 navigation, icon, station and PWA changes. See DEVELOPMENT.md for verification limits.
- **GitHub:** https://github.com/8pvhd69bbv-svg/Fish-OS — default branch `main`.
- **Live app:** https://8pvhd69bbv-svg.github.io/Fish-OS/
- Local index.html matches Fish_OS_V1.113.html. Prior releases preserved.
- Local tests use synthetic records. Option A selected. The four chosen SVGs match the Rio patch. Physical iOS verification remains open.
- Owner acceptance pending. No ticket closures.

## Source of truth
- **GitHub:** public application code, designs, and development documentation.
- **Supabase:** authoritative authenticated private application data, uploads and account-scoped persistence. Do not put private records, credentials or service-role keys in GitHub.
- **This file:** concise handoff, known risks.
- **DEVELOPMENT_QUEUE.md:** ordered, backend-first ChatGPT work queue; planning only, not automatic execution.
- **OPEN_TICKETS.md:** detailed active ticket status; **TICKET_HISTORY.md:** archived/accepted history.
- **DEVELOPMENT.md:** current release-specific implementation notes and evidence.
- **DESIGN_IMPLEMENTATION.md:** current composition assets and UI verification requirements.
- **HOSTING.md:** portability and deployment runbook.

## Architecture and design
HTML/CSS/JavaScript front end on GitHub Pages with Leaflet mapping and Supabase Auth, database and private Storage. Current shared UI assets documented in the repository:
- `assets/fishos-design-v1-0795.js`
- `assets/fishos-design-models-v1-068.js`
- `assets/fishos-ui-v1-068.css`

The Oct 25 backend review verified four application tables with RLS/ownership policies, private media Storage, master/revision triggers and matching current snapshots. **Reinspect the actual schema, policies and data before backend changes.** Added and verified the file-owner index; no private records or ownership policies changed.

## Ticket status
See [OPEN_TICKETS.md](OPEN_TICKETS.md) for the 46 open tickets and [TICKET_HISTORY.md](TICKET_HISTORY.md) for past decisions. FISH-014 remains partial.

## Known verification gaps and risks
- Live two-account tests and live photo/upload persistence checks are outstanding.
- Alternate-host login is not verified.
- Supabase advisor confirmed on Oct 25 that leaked-password protection remains disabled. Security review Dec 18, 2026: CSP/referrer meta + supabase-js pin fixed in code (SW v12); dashboard items (leaked-password, advisors re-run, FISH-030) remain owner actions — see DEVELOPMENT.md.
- Legacy renderer wrappers remain; wholesale removal risks breaking editors, account, backups/import and trips.
- Resource categorization needs persistent manual control and verification; some geographical sources and pins are uncertain.
- A source reference, estimate or planned trip is not a confirmed catch, visit, or precise fishing coordinate.
