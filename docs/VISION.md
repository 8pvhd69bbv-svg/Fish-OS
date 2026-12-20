# Fish-OS — Vision

Written Dec 19, 2026 (Austin). This is the site vision every agent
builds toward. Read it with `PROJECT_STATE.md` (handoff),
`OPEN_TICKETS.md` (work), and `DEVELOPMENT.md` (release notes).

## What Fish-OS is

Fish-OS is not a tracker. It is Austin's **fishing operating
system** — one brain for his whole fishing life:

- **Pins** — personal and wishlist waters on one map, toggleable
  layers, imported from onX / Google Earth, stored in his account.
- **Catches** — journal and catch log, auto-linked to pins, flies,
  gear, trips, and locations. Nothing sits in a silo.
- **Flies** — patterns, recipes, tying inventory, and material
  checks: what he can tie now, what he is missing.
- **Gear** — rods, reels, lines, warranty and value, packing
  loadouts per trip.
- **Trips** — planner, destinations atlas (198 countries /
  territories: rate, research, plan), budgets, and research notes
  with sources.
- **Gauges** — live USGS flow and temperature where he fishes.
- **Hatch / weather intel** — which bugs emerge by water and
  season, plus weather, flow, and temperature bite windows, so he
  fishes the right fly with the right technique at the right time.
- **Photos** — media library tied to catches, trips, and species.
- **Species** — life list with real artwork he approves species by
  species; approved art ships exactly as approved.

## The game is the show-off, the data is the moat

The fishing game (Stillwater and its sibling modes) is the
show-off zone: first-person, his pins become spots, brand gear,
quests, tanks, weather and time, XP and money, long sessions with
no timer. It should feel like the games he grew up on, built from
his real fishing knowledge.

The data underneath is the moat: years of pins, catches, flies,
research, and notes, auto-linked and searchable, private by login
(onX-style — privacy implied, shared info obvious by design).
Private data lives in Supabase only, never in the public repo.

## It helps him write

Fish-OS stores pins and documents information so he can plan his
next destination and stay informed — and it helps with writing:
trip notes, destination research, journal entries, and captions
all draw from the same linked record instead of scattered files.
Copy on the site should read like that: plain, useful, his voice.

## How we build it

- Preserve existing functionality and data. **Never remove
  features that were not requested for removal** (Dec 19, 2026).
- **QA gate (Dec 19, 2026):** no push without live render + click
  check on iOS and desktop; regression test every bug; verify
  before saying done, not after Austin finds it. Batch size is
  flexible, not a hard rule.
- Every live push bumps the version. Ticket closure still needs
  Austin's acceptance.
- Checks and balances: for visual/orientation choices, present
  labeled options (A/B/C/D) and let Austin pick.
- Approved artwork ships exactly as approved — no redraws, no
  approximations. Rio is the real rendering, head left, back up.
- Legacy wrapping consolidation runs every session, one wrapper
  at a time, zero visible change.
- Never invent catches, coordinates, prices, or provenance.
  Estimates are labeled estimates.
- Update path: docs/UPDATE_SYSTEM.md is canonical for icons,
  tokens, layers, releases, and the QA screenshot gate.
