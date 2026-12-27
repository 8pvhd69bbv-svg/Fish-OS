# Fish OS development instructions

This is the sole repository instruction document. Other documents record project state, technical references, plans or historical evidence.

**V1.113 exception.** Austin authorized the V1.113 push with Photo Portfolio and desktop scrolling. The existing hold remains for other releases. Austin paused all pushes, PR publication and deployments until he explicitly lifts the hold. Codex integrates main. Rio prepares branches, reviews and QA. Record owners and branches in OPEN_TICKETS.md and coordinate shared edits.

- Preserve the existing HTML app and design. Make focused changes; no framework migration without an agreed reason.
- This folder is the repository. Never serve or stage the parent workspace.
- Private inputs remain in D:\Fish OS\Private Data, outside Git and preview. Never commit real records, exports, credentials, or sensitive backups.
- Never print secret values. Publishable/legacy anon keys differ from privileged secret/service-role keys.
- Preview: node scripts/preview.mjs. Check: node scripts/check.mjs.
- Use a fresh signed-out browser and synthetic data. Preview HTML can connect to production; do not sign in or run production write tests during setup.
- Read OPEN_TICKETS.md for current priorities. If local STATUS.md exists, read it before changing import, auth, hydration, or sync. Check cache ownership and logout behavior.
- Use the Supabase skill for backend work. No production schema, policy, or data changes without task authorization.
- Review diffs and staged paths before commits. Secret-pattern scans do not guarantee privacy.
- Preserve approved artwork exactly. Austin selects visual options. Keep the compact design and existing navigation. Avoid emoji icons. Never invent records, provenance or backup timestamps.
- Keep documentation current and distinguish facts from assumptions.
- Incoming is a queue for unused inputs. After using an item, move it into its appropriate permanent location: public application assets into assets/ or icons/; private records/research into Private Data; original design references and consumed handoffs into a dated Private Data/Received folder. Verify the destination bytes before clearing the source, retain a private receipt, and leave unprocessed items in Incoming. Never publish private inputs.
- Preserve existing functions and estimates unless the user approves their removal. Keep recorded fishing distance separate from travel distance and labeled assumptions.
- Identify requested changes by page reference and exact control name. Close tickets only on user acceptance; a privately checked review box is input for the next ledger update.
- Keep completed-trip packing read-only; create independent named copies for future trips.
- Compare the complete proposed Git tree with the current main tree before publication so earlier assets and recovery scripts remain present.
- Maintain one current public DEVELOPMENT.md and current local HANDOFF.md/STATUS.md. Avoid full duplicate backups for code-only releases; capture records before authorized live data changes.

## Efficient delegated work

- In every new Fish OS project chat, use focused planner, implementer and reviewer subagents as the user requested. Reuse named agents with focused briefs. Include the goal, relevant file paths, constraints and acceptance checks; avoid inheriting the full chat when a short brief suffices.
- Planner reads only enough to identify dependencies, risks and bounded tasks. Grunt implements a bounded task with explicit file ownership. Avoid overlapping edits and repeated repository-wide audits.
- Agent reports should list changes, checks, unresolved issues and relevant paths concisely. The orchestrator integrates once, runs the appropriate final checks, maintains the handoff and observes the publication hold.
- Keep private account reads/writes, credentials, data reconciliation and final publication under the orchestrator's control. Do not distribute private records unless a delegated task requires them.
- Keep the planner and reviewer checks bounded for small changes; parallelize only independent work with explicit file ownership. Never silently substitute an unavailable requested model.

- Ticket housekeeping: responsive/iOS/session/release checks are recurring release practice, not FISH-012 issue work. Keep user-accepted tickets current for three published releases, then preserve their status and descriptions in TICKET_HISTORY.md; never phase out pending work.

## Release checks

- Batch related work. Choose the scope with Austin. Legacy consolidation follows the task and regression coverage.
- Each publication needs a new version. Use node scripts/release.mjs V1.xxx --apply once per candidate. Keep index.html byte-identical to its versioned archive. Retain the oldest, ten previous and current releases. Preserve additional recovery copies pending an explicit cleanup decision. The chip shows the version alone. Worker generation belongs in diagnostics.
- Run node scripts/check.mjs, node scripts/audit.mjs and node --test --test-isolation=none "scripts/test-*.mjs". Exercise desktop and iOS navigation, capture screenshots and record any emulation or unverified behavior. Add regressions for fixes. Update PROJECT_STATE.md, DEVELOPMENT.md and OPEN_TICKETS.md.
- After Austin lifts the hold, verify the Pages source and full proposed tree before authorized publication. Verify deployment, live version and routes afterward. Publication does not close tickets.
