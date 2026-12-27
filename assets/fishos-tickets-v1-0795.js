/* Current ledger override; historical release scripts remain unchanged. */
(function(){
'use strict';
const tickets=[
  {
    "id": "FISH-009",
    "feature": "Connect verified private research to country pages",
    "size": "Large",
    "status": "PARTIAL Dec 18, 2026 (SW v21, Steelhead auth debug; SW v20, GT crew): country pages list owner sources resolved by stable source_id (FISH-091), text-match fallback flagged VERIFY, unresolved flagged; no research content invented; awaiting owner review — not accepted",
    "group": "Pending"
  },
  {
    "id": "FISH-034",
    "feature": "Integrated photo/video library, viewer and upload",
    "size": "Large",
    "status": "V1.112 added a private media library. Live uploads, deletion and persistence need verification",
    "group": "Pending"
  },
  {
    "id": "FISH-037",
    "feature": "Friend sharing + second-user tester (combined FISH-037+FISH-030, Austin Dec 19, 2026)",
    "size": "Large",
    "status": "NEW/PREP DONE — friend-code invites, messaging, permission-controlled sharing; isolation harness + live checklist ready Dec 18; REQUIRES TESTER (Wyatt) for live second-account sign-in/upload/isolation run",
    "group": "Pending"
  },
  {
    "id": "FISH-038",
    "feature": "Installable FishOS app (PWA first)",
    "size": "Large",
    "status": "Icons restored in V1.110. V1.113 revises the shell cache and Rio installation artwork. Device review pending",
    "group": "Pending"
  },
  {
    "id": "FISH-039",
    "feature": "Stillwater fishing adventure, collection and growth",
    "size": "Large",
    "status": "ACTIVE — Stillwater is ONE mode of the game, not the whole game (Austin Dec 19, 2026; see FISH-094–112); PS2 pass Dec 18, 2026 (SW v13): 5 species (cutthroat/steelhead), XP/levels, pond growth+breeding, feeding AI, drag/jumps/wind, parallax/particles/day-cycle; awaiting owner review",
    "group": "Pending"
  },
  {
    "id": "FISH-093",
    "feature": "Map pins: Personal/Wishlist layers + KML/KMZ/GPX/CSV import",
    "size": "Large",
    "status": "IMPLEMENTED Dec 18, 2026 on V1.0795 base (SW v14); awaiting owner review — not accepted. In-app import only (owner imports his own files signed in; counts preview + confirm, dedupe same set+rounded coords+name, stable IDs), pins/tracks in account payload (map_pins/map_tracks), layer toggles + clustering/viewport filter + search + detail/directions on Maps & Locations, Tracks layer off by default. Parser validated locally against owner's two files (counts only, no pin data in repo). Same commit: mobile sidebar drawer (tap-outside/swipe/close/Esc), FISH-067 visibility (sidebar Fly Recipes item + banner on Fly Patterns/Tying/Materials), private/secret UI wording sweep (identifiers + security warnings unchanged)",
    "group": "Pending"
  },
  {
    "id": "FISH-092",
    "feature": "Fish artwork asset library + Rio favicon",
    "size": "Large",
    "status": "6 of 195 species have art. Local V1.113 uses the selected Brown Trout sheet for the header, species artwork, Stillwater, favicon and install icons. Owner review pending",
    "group": "Pending"
  },
  {
    "id": "FISH-091",
    "feature": "Duplicates major fix + signed-out read-only + app-feel (extends FISH-079)",
    "size": "Large",
    "status": "IMPLEMENTED Dec 18, 2026 on V1.0795 base (SW v6); awaiting owner review — not accepted. Signed-out read-only (Option A), stable source IDs, dedupe-on-save/import merge, dedupe report + cleanup PREVIEW tooling Dec 19 (in-app preview panel + backup export, no apply/delete path; cleanup of existing data still needs backup + preview review + owner approval), no pinch-zoom/glass-off/login-button app-feel fixes",
    "group": "Pending"
  },
  {
    "id": "FISH-090",
    "feature": "Design revamp pass v1 (additive design layer, Rio mascot)",
    "size": "Large",
    "status": "IMPLEMENTED Dec 18, 2026 on V1.0795 base; iPhone login-unreachable hotfix same day (safe-area/scroll fix, SW v4); glass-opacity + duplicate header fish fix same day (SW v5); awaiting owner review — not accepted",
    "group": "Pending"
  },
  {
    "id": "FISH-067",
    "feature": "Fly recipes linked to material availability",
    "size": "Large",
    "status": "IMPLEMENTED Dec 18, 2026 on V1.0795 base (SW v9); awaiting owner review — not accepted. Route fly-recipes, have/out/substitute/missing vs tying inventory, gap list to Buy List, draft-from-pattern + JSON import/export, nothing seeded. Visibility fix Dec 18, 2026 (SW v14) after owner could not find it: sidebar Fly Recipes item + banner card atop Fly Patterns/Tying/Materials, signed-out read-only explained",
    "group": "Pending"
  },
  {
    "id": "FISH-021",
    "feature": "Resource classification",
    "size": "Medium",
    "status": "PARTIAL",
    "group": "Pending"
  },
  {
    "id": "FISH-024",
    "feature": "Persistent manually editable resource categories",
    "size": "Medium",
    "status": "IN PROGRESS",
    "group": "Pending"
  },
  {
    "id": "FISH-033",
    "feature": "Improve/install consistent fish, rod, map icon pack",
    "size": "Medium",
    "status": "Local V1.113 option A retains the head-left fish and uses the fly, rod, compass and calendar supplied by Rio. Owner acceptance pending",
    "group": "Pending"
  },
  {
    "id": "FISH-035",
    "feature": "Selectable section photos, photography portfolio and fly-tying photos",
    "size": "Medium",
    "status": "Photo selection implemented; V1.073 deletion checks local/cloud attachments; live photo test pending",
    "group": "Pending"
  },
  {
    "id": "FISH-036",
    "feature": "Gear warranty wizard",
    "size": "Medium",
    "status": "IMPLEMENTED Dec 18, 2026 on V1.0795 base (SW v10); awaiting owner review — not accepted. Personal gear only; product-life/expiry countdown, deadline alerts, issue->policy->checklist->outcome flow, inventory drafts, JSON import/export, nothing seeded. Rio-held gear import = approval-gated proposal in DEVELOPMENT.md",
    "group": "Pending"
  },
  {
    "id": "FISH-056",
    "feature": "Back navigation",
    "size": "Medium",
    "status": "Fixed newer-route Back history; regression checks pass; owner review pending",
    "group": "Pending"
  },
  {
    "id": "FISH-063",
    "feature": "Journal-linked editable catches",
    "size": "Medium",
    "status": "Implemented — automatic reported catches; editable in Tracking",
    "group": "Pending"
  },
  {
    "id": "FISH-066",
    "feature": "Private research note organization",
    "size": "Medium",
    "status": "V1.113 groups matching trip note titles and preserves original bodies. Ambiguous Oregon pins pending",
    "group": "Pending"
  },
  {
    "id": "FISH-025",
    "feature": "Upload-page resource-link shortcut",
    "size": "Small",
    "status": "Drop/picker and URL review implemented; synthetic checks pass; live upload verification pending",
    "group": "Pending"
  },
  {
    "id": "FISH-094",
    "feature": "Game rebrand + mode select (Stillwater / River / Stream / Salt / Steelhead)",
    "size": "Large",
    "status": "NEW Dec 19, 2026 — name options for Austin to pick (A/B/C/D); Stillwater kept as a mode, save migration, no data loss",
    "group": "Game expansion"
  },
  {
    "id": "FISH-095",
    "feature": "River mode: current seams, mending, drag-free drift meter",
    "size": "Large",
    "status": "NEW — lanes at different speeds, mend timing, presentation score drives eats",
    "group": "Game expansion"
  },
  {
    "id": "FISH-096",
    "feature": "Cast system v2: loop quality, accuracy, splash/spook radius",
    "size": "Medium",
    "status": "NEW — tight/wide loop from timing, false-cast count, wind effect",
    "group": "Game expansion"
  },
  {
    "id": "FISH-097",
    "feature": "Fish behavior AI + refusal feedback",
    "size": "Large",
    "status": "NEW — holding/rising/refusing/spooked states; feedback: too big, dragging, lined it, wrong depth",
    "group": "Game expansion"
  },
  {
    "id": "FISH-098",
    "feature": "Saltwater flats mode: tide, wind, sight-cast, strip-set, backing runs",
    "size": "Large",
    "status": "NEW — permit/tarpon/bonefish/GT; tailing fish, nervous water, long runs",
    "group": "Game expansion"
  },
  {
    "id": "FISH-099",
    "feature": "Steelhead/salmon mode: swing, step-down, holding lies",
    "size": "Large",
    "status": "NEW — run timing, water temp/flow windows, grab vs eat",
    "group": "Game expansion"
  },
  {
    "id": "FISH-100",
    "feature": "Stream trout mode: pocket water, dry/dropper, hatch matching",
    "size": "Medium",
    "status": "NEW — short casts, high-stick nymphing, hatch size/color match",
    "group": "Game expansion"
  },
  {
    "id": "FISH-101",
    "feature": "Locations/pools progression: pins become spots, unlocks, map hub",
    "size": "Large",
    "status": "NEW — personal/wishlist pins as game spots (account-only), pool-by-pool unlocks, cabin/map hub",
    "group": "Game expansion"
  },
  {
    "id": "FISH-102",
    "feature": "Conditions engine: time, weather, flow, tide, hatch windows",
    "size": "Large",
    "status": "NEW — day cycle + real conditions where available, best-window hints",
    "group": "Game expansion"
  },
  {
    "id": "FISH-103",
    "feature": "Fly box + presentation: size/sink/color, tying tie-in",
    "size": "Medium",
    "status": "NEW — fly choice matters per mode/species; recipes/materials link (FISH-067)",
    "group": "Game expansion"
  },
  {
    "id": "FISH-104",
    "feature": "Gear system: rods/lines/leaders, shop, XP/money, hardcore owned-gear mode",
    "size": "Large",
    "status": "NEW — brand gear not linked to owned gear by default; hardcore mode maybe",
    "group": "Game expansion"
  },
  {
    "id": "FISH-105",
    "feature": "Fight system v2: rod angle, tension, structure, jumps, net/land",
    "size": "Medium",
    "status": "NEW — fish uses current/structure, slack loses fish, drag management",
    "group": "Game expansion"
  },
  {
    "id": "FISH-106",
    "feature": "Challenges/quests board + species collection (195 tie-in)",
    "size": "Medium",
    "status": "NEW — daily/seasonal challenges, dry-only, no-spook, collection rewards",
    "group": "Game expansion"
  },
  {
    "id": "FISH-107",
    "feature": "Tanks/aquarium: display, feed, breed collected fish",
    "size": "Medium",
    "status": "NEW — extends FISH-039 pond growth/breeding across modes/species",
    "group": "Game expansion"
  },
  {
    "id": "FISH-108",
    "feature": "Lodge hub, NPCs, friend challenges/leaderboard (Wyatt)",
    "size": "Large",
    "status": "NEW — depends on FISH-037 sharing; no public leaderboard without Austin go",
    "group": "Game expansion"
  },
  {
    "id": "FISH-109",
    "feature": "Build timeline/devlog + shareable catch card",
    "size": "Small",
    "status": "NEW — evolution view (prototype to now); catch card with no face, no spot burn (general region only)",
    "group": "Game expansion"
  },
  {
    "id": "FISH-110",
    "feature": "Sound/ambience, haptics, controls + accessibility",
    "size": "Medium",
    "status": "NEW — iOS/desktop controls, mute, reduced motion, readable text",
    "group": "Game expansion"
  },
  {
    "id": "FISH-111",
    "feature": "Game save/cloud sync hardening + migration",
    "size": "Medium",
    "status": "NEW — account save, offline queue, no silent loss, versioned migrations with tests",
    "group": "Game expansion"
  },
  {
    "id": "FISH-112",
    "feature": "Seasons/events: Pyramid Feb, salmon runs, hatch seasons",
    "size": "Medium",
    "status": "NEW — timed waters/species, event challenges, no FOMO purchases",
    "group": "Game expansion"
  },
  {
    "id": "FISH-011",
    "feature": "Fish sizes and species totals from journal evidence",
    "size": "Medium",
    "status": "OPEN",
    "group": "Issues"
  },
  {
    "id": "FISH-014",
    "feature": "Safely consolidate legacy renderers",
    "size": "Large",
    "status": "V1.113 consolidates navigation and V34–55 rendering. Audit found 9 inline and 26 external render assignments. Further consolidation and owner review pending",
    "group": "Backend"
  },
  {
    "id": "FISH-015",
    "feature": "Automatic current master and future updates",
    "size": "Large",
    "status": "Implemented; master/revision triggers and live snapshot/manifest parity rechecked October 25; awaiting acceptance",
    "group": "Backend"
  },
  {
    "id": "FISH-017",
    "feature": "Historical record reconciliation",
    "size": "Large",
    "status": "Available historical sources reconciled; ambiguous source records retained; awaiting acceptance",
    "group": "Backend"
  },
  {
    "id": "FISH-005",
    "feature": "Hosting portability",
    "size": "Medium",
    "status": "Public-only hosting bundle and migration runbook implemented; alternate-host sign-in verification pending",
    "group": "Backend"
  },
  {
    "id": "FISH-013",
    "feature": "Account persistence",
    "size": "Medium",
    "status": "RLS and snapshot parity verified; isolation regressions pass; live two-account test remains FISH-037 (combined)",
    "group": "Backend"
  },
  {
    "id": "FISH-026",
    "feature": "Recurring recovery checks",
    "size": "Medium",
    "status": "Automatic parity/download checks implemented; live snapshot and file-manifest parity rechecked October 25; offline recovery tests pass",
    "group": "Backend"
  },
  {
    "id": "FISH-029",
    "feature": "Streamlined FishOS-branded login",
    "size": "Medium",
    "status": "Branded login, inline feedback, duplicate-submit guard, password visibility and keyboard submit implemented; live tester review pending",
    "group": "Backend"
  }
];
const E=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const base='https://github.com/8pvhd69bbv-svg/Fish-OS/blob/main/';
function render(){
const checks=DATA.field_settings?.ticket_acceptance||{};
document.getElementById('main').innerHTML=shell('Tickets','Current work, largest to smallest. Review checkmarks are input for the next ledger update; only owner acceptance closes work.','<div class="toolbar"><a class="btn" target="_blank" rel="noopener" href="'+base+'OPEN_TICKETS.md">CURRENT LEDGER</a><a class="btn" target="_blank" rel="noopener" href="'+base+'TICKET_HISTORY.md">ACCEPTED HISTORY</a></div><p>Accepted tickets retire after three published releases. Responsive layout, release identity and cloud/session checks are routine release practice.</p>'+['Pending','Game expansion','Issues','Backend','Recently accepted'].map(group=>'<section class="card"><h3>'+E(group)+'</h3>'+tickets.filter(t=>t.group===group).sort((a,b)=>({Large:3,Medium:2,Small:1}[b.size]-{Large:3,Medium:2,Small:1}[a.size])||a.id.localeCompare(b.id)).map(t=>'<label class="row"><input type="checkbox" data-ticket69="'+E(t.id)+'" '+(checks[t.id]?'checked':'')+'><span><b>'+E(t.id+' · '+t.feature)+'</b><span class="meta" style="display:block">'+E(t.size+' · '+t.status)+'</span></span></label>').join('')+'</section>').join(''));
document.querySelectorAll('[data-ticket69]').forEach(box=>box.onchange=()=>{if(!state.profile?.loggedIn||!state.privateHydrated){box.checked=!!checks[box.dataset.ticket69];return}DATA.field_settings=DATA.field_settings||{};DATA.field_settings.ticket_acceptance=DATA.field_settings.ticket_acceptance||{};DATA.field_settings.ticket_acceptance[box.dataset.ticket69]=box.checked;persistData()});
window.fishosCleanup65?.annotate();}
window.fishosTickets69={tickets,render};
})();
