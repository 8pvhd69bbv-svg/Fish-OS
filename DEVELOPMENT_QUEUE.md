# FISH OS — Development Queue

Historical planning notes from November 2026. See [AGENTS.md](AGENTS.md) for instructions and [OPEN_TICKETS.md](OPEN_TICKETS.md) for current work.

## Current review priorities

- FISH-037 includes the former FISH-030 live two-account isolation test. Blocked on a second tester.
- FISH-014 remains incremental legacy renderer consolidation. Review current code and regression evidence before further changes.
- FISH-005 and FISH-013 require alternate-host or live-account verification.
- FISH-011/063, FISH-034/035 and FISH-009/021/024 have V1.112 review work. Consult OPEN_TICKETS.md and DEVELOPMENT.md for limits and obtain owner acceptance.

The earlier queue below is historical. Consult the active ticket ledger before selecting work.

## Historical backend-first queue

| Priority | Ticket | Scope / next action | Queue state |
|---|---|---|---|
| 1 | FISH-030 | Live second-user auth, upload, RLS isolation and cross-device tests | **BLOCKED** — second test account/person needed; do not synthesize production proof |
| 2 | FISH-014 | Incremental legacy renderer consolidation, preserving account/import/backup/trip behavior | **IN PROGRESS** — V1.0795 removes duplicate release-identity wrapper; shared-dispatcher startup and route regressions pass; remaining wrappers still pending |
| 3 | FISH-005 | Verify alternate-host deployment and sign-in without disrupting production | **WAITING** — requires safe alternate-host/test authorization |
| 4 | FISH-013 | Confirm persistence/isolation in live two-account test | **BLOCKED** — depends on FISH-030; existing synthetic checks reported |
| 5 | FISH-015 | Review and obtain acceptance of master/revision/manifest parity evidence | **REVIEW** — implementation reported, acceptance pending |
| 6 | FISH-026 | Review recovery checks, backup export, and parity; document limitations | **REVIEW** — implementation reported, acceptance pending |
| 7 | FISH-017 | Review ambiguous historical records and reconciliation; avoid destructive merges | **REVIEW** — owner acceptance pending |
| 8 | FISH-029 | Live branded-login usability review | **WAITING** — live tester review |
| 9 | FISH-009 | Verify private research provenance before country-page integration | **BLOCKED** — source verification needed |
| 10 | FISH-034 | Plan and incrementally build private photo/video catalog, viewer and upload | **PLANNED** — media/data safety first |
| 11 | FISH-067 | Link recipes to owned material quantities | **PLANNED** |
| 12 | FISH-036 | Gear warranty wizard | **PLANNED** |
| 13 | FISH-038 | PWA feasibility, installability and offline/data-safety design | **PLANNED** |
| 14 | FISH-037 | Permission-controlled friend codes/sharing/messaging | **PLANNED** — security design required |
| 15 | FISH-039 | Stillwater collection and growth | **PLANNED** |
| 16 | — (queue-only task) | Add a Fish OS favicon and verify it displays in browser tabs | **IMPLEMENTED V1.074** — promoted by explicit user request; brown trout favicon and sidebar artwork; owner review pending |

Other pending work stays in OPEN_TICKETS.md and can be promoted by user priority. The queue order does not change existing ticket status.

## Newly requested — queued November 1, 2026

Promoted for V1.077 by the November 1 request to execute queued items. Preserve this order; implementation and acceptance are tracked separately.

| Order | Ticket | Request | State |
|---|---|---|---|
| 1 | FISH-086 | Let users search/select and add different USGS stations, locations and rivers to river-flow panels | IMPLEMENTED V1.077 — awaiting owner review |
| 2 | FISH-087 | Fix Add Trip location search: matching locations appear but cannot be selected | IMPLEMENTED V1.077 — awaiting owner review |
| 3 | FISH-088 | Move Research navigation to References, immediately below Resources | IMPLEMENTED V1.077 — awaiting owner review |
| 4 | FISH-089 | Global search result click does not open selected location/record | IMPLEMENTED V1.077 — awaiting owner review |

## Change log

- 2026-11-01: Queued favicon work at priority 16; not implemented. Existing backend-first priorities and ticket statuses preserved. No application code changed.
- 2026-11-01: Created ChatGPT-first development queue. Prioritized backend and data integrity; marked required human/live verification as blocked or awaiting review. No application code, live data, or acceptance states changed.

- 2026-11-07: Audited V1.079 against the prior request; fixed Species Tracker rename preservation gaps and continued FISH-014. Updated in-app tickets and overdue accepted-ticket history. Live photo/iOS and tester-dependent work remains blocked; no owner acceptance inferred.
