# Stillwater — Ground-Up Rebuild Design
Austin-approved direction Dec 19, 2026. No full build until Austin approves this design.

## Pillars
- First-person. Fishing Planet loop × PS2-era chunky 3D look/gameplay.
- Species: bass, trout, etc. (realistic sizes — art note: fish smaller, Pyramid = Lahontan cutthroat, ladder scene kept, reel handle correct).
- Gear from real brands/info (rods/reels/lines/flies/lures) — NOT linked to user's owned gear; Hardcore mode may link owned gear later.
- Locations: user's pins become spots (personal + wishlist layers), plus curated starter spots (Pyramid dawn, trout stream).
- Long sessions, NO timer. Real conditions (weather/flow where available) + in-game day cycle.
- Multiplayer leaderboard if feasible — not main focus.

## Core loop
Pick spot (pin/curated) → rig rod/lure/fly in tackle shop UI → first-person cast (hold-release power meter) → drift/retrieve (tap-hold reel) → hookup → fight (tension management, fish runs/jumps, drag) → land → weigh/photo → keep biggest in tanks or release for XP+money → spend money/XP unlock gear+spots → feed/breed/grow tank fish → repeat bigger.

## Controls (mobile-first, desktop checked)
- Cast: hold to charge power meter, release to cast; aim by drag before hold.
- Reel: tap-hold to reel, release to let fish run; tension bar green zone, red = break risk.
- Rod angle: swipe left/right vs fish direction (fight depth, Q5 default A+C hybrid, confirm in prototype).
- No text selection/callout anywhere in game; touch-action none on canvas; 44px targets; safe-area HUD.

## Scenes (all approved decent)
1. Pyramid dawn first-person (ladder, cutty).
2. Trout stream first-person.
3. Tank room (biggest catches, feed/breed/grow, lodge interior).
4. Tackle shop (gear wall, inventory grid, coins/XP).

## Progression
- XP levels unlock species/spots/gear tiers; money from catches (release bonus vs keep) buys gear.
- Tanks: display biggest, feed to grow, breeding pairs, growth over real/in-game days.
- Hardcore (later): owned-gear-only loadouts.

## UI mock spec
- HUD: top-left spot+conditions+clock; top-right coins/XP; bottom-right rod/reel; bottom-left fly/lure quick-swap; center tension arc during fight; power meter vertical right during cast.
- Menus: Spot map (pins), Tackle, Tanks, Journal (biggest catches), Settings. Dark green-black/lime Fish-OS theme, solid panels, readable.
- Catch card: species art (realistic size), weight/length, PB badge, Keep/Release.

## Playable prototype plan (after approval)
1. One spot (Pyramid), one rod, 3 flies, cutty+bass+rainbow; cast/reel/fight/land loop; tension bar.
2. Catch card + XP/money + save to account (Supabase, private).
3. Tank room v1 (display+feed), tackle shop v1 (buy 6 items).
4. Pins-as-spots (read map_pins, generate spot params by region/water type — never expose coords to other users).
5. Day cycle + real conditions; leaderboard last.
Tech: canvas/WebGL lightweight, no heavy engine; iOS+desktop parity every fix; tests for save/progression math.
