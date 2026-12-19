# Fish OS working rules

- Preserve the existing HTML app and design. Make focused changes; no framework migration without an agreed reason.
- This folder is the repository. Never serve or stage the parent workspace.
- Private inputs remain in D:\Fish OS\Private Data, outside Git and preview. Never commit real records, exports, credentials, or sensitive backups.
- Never print secret values. Publishable/legacy anon keys differ from privileged secret/service-role keys.
- Preview: node scripts/preview.mjs. Check: node scripts/check.mjs.
- Use a fresh signed-out browser and synthetic data. Preview HTML can connect to production; do not sign in or run production write tests during setup.
- Read OPEN_TICKETS.md for current priorities. If local STATUS.md exists, read it before changing import, auth, hydration, or sync. Check cache ownership and logout behavior.
- Use the Supabase skill for backend work. No production schema, policy, or data changes without task authorization.
- Review diffs and staged paths before commits. Secret-pattern scans do not guarantee privacy.
- Default for every Fish OS update: complete the checks, commit and push the update, and verify deployment unless the user explicitly says not to publish. This standing user instruction authorizes routine publication without asking again. Verify Pages source before pushing and live behavior afterward. Publish index.html and an identical versioned HTML archive; preserve earlier archives.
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
- Agent reports should list changes, checks, unresolved issues and relevant paths concisely. The orchestrator integrates once, runs the appropriate final checks, maintains the handoff and publishes.
- Keep private account reads/writes, credentials, data reconciliation and final publication under the orchestrator's control. Do not distribute private records unless a delegated task requires them.
- Keep the planner and reviewer checks bounded for small changes; parallelize only independent work with explicit file ownership. Never silently substitute an unavailable requested model.

- Ticket housekeeping: responsive/iOS/session/release checks are recurring release practice, not FISH-012 issue work. Keep user-accepted tickets current for three published releases, then preserve their status and descriptions in TICKET_HISTORY.md; never phase out pending work.

- VERSION RULE (Austin, Dec 18, 2026): every live push bumps the version (patch per push: V1.081, V1.082...; minor for feature batches at Rio/Austin call). Live build = new version. Ticket closure still requires Austin's acceptance. index.html == current Fish_OS_V<version>.html byte-identical; archive oldest + 10 previous + current. Diagnostic chip shows version only (Austin Dec 18); SW build internal to debug panel.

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
  archive oldest + 10 previous + current. Chip shows version only; SW internal.
