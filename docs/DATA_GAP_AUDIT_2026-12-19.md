# Fish-OS Data Gap Audit — 2026-12-19

Counts and status only. No private names, coordinates, or record
contents appear in this document. Built into V1.097 where a builder
could close the gap without inventing data; everything else is a
blocker needing owner input or approval.

## Gaps

| # | Gap | State | What's needed |
|---|-----|-------|---------------|
| 1 | Fishing Data sheet: 221 rows exist only in the sheet / Supabase account payload, not as structured Fish-OS records | **Blocked — mapping approval** | Owner approves the column → collection mapping (journal / locations / flies / trips) before any import runs. No rows move on a guessed mapping. |
| 2 | Fishing destinations: 435 entries live in the destinations hub, not in Fish-OS | **Blocked — import decision** | Decide whether Fish-OS mirrors the hub (sheet stays master, hub displays; Fish-OS would be a third copy) or links out. No silent duplication. |
| 3 | Country research pages: content unverified | **Flagged unverified** | Owner review pass per country before any of it is presented as fact. Until then it stays labeled research, not guidance. |
| 4 | Gear list: gated behind sign-in / account payload | **By design, noted** | Gear records are account-scoped; signed-out views cannot show them. Confirm that's still the intent vs. a public gear showcase. |
| 5 | Pins: track count mismatch between source files and imported layers | **Blocked — recount** | Re-import preview counts (personal / wishlist / tracks) must be compared against source-file counts before trusting the layer totals. Dedupe may legitimately drop near-identical points; the delta needs explaining, not assuming. |
| 6 | Fish artwork: 6 of 195 species have approved art | **In progress** | Owner approves each species rendering; remaining 189 are queued, not auto-generated into the library. |
| 7 | Fly recipes: no recipe collection found in files/sheets — only ~6 fragmentary named patterns in memory | **Builder shipped V1.097; content blocked** | Owner supplies recipes via the new CSV/JSON/paste import (preview + confirm), or drafts from patterns. Nothing invented or seeded. |
| 8 | Tying inventory: ~657-row sheet not yet in Fish-OS | **Builder shipped V1.097; content blocked** | Owner exports the sheet as CSV and runs the inventory import builder (column + qty mapping preview, dedupe, confirm). |

## What V1.097 built against this audit

- **Auto-link engine** (`assets/fishos-links-v1.js`): catch ↔ pins ↔
  flies ↔ gear ↔ trips ↔ journal ↔ locations (+ recipes/fish).
  ID backfill (UUID, additive) for flies/locations/fish/journal/
  recipes; pure `proposeLinks`; Link Review preview; only
  high-confidence or owner-confirmed links apply; dismissals persist
  in `field_settings.link_review`; no silent merges, ever.
- **Hatch/weather intel** (`assets/fishos-intel-v1.js`): general
  seasonal hatch reference by region/species (labeled general),
  journal-derived intel from the owner's own entries, live NWS +
  USGS bite windows reusing existing CSP hosts (no new host),
  cached with timestamps and STALE marking offline.
- **Import builders** (`assets/fishos-import-v1.js`): recipe
  CSV/JSON/paste + draft-from-pattern; tying-inventory sheet CSV
  with qty-mapping preview. In-app only, signed-in, preview +
  confirm, dedupe. Closes the *tooling* half of gaps 7–8; the
  *content* half stays blocked on owner-supplied data.

## Rules honored

- Sheets remain master; hubs display. Fish-OS imports are copies the
  owner explicitly confirms, never silent syncs.
- No private record names or coordinates in code, tests, or docs.
- Nothing seeded: empty collections stay empty until the owner
  imports or enters real data.
