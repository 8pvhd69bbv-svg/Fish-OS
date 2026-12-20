# Blender → Pixi sprite pipeline (Austin, Dec 20, 2026)

Blender is the key art tool. Rio machine has no Blender installed, so
V1.113 ships PixiJS procedural graphics; Blender-rendered sprites drop
into the same Pixi layer next. Free tools only.

## Assets to model once, render many angles
1. **Rod + reel** — tapered blank (curve + bevel), cork grip, guides
   (torus), reel spool/handle. Rig blank with 8-bone armature; pose
   bend 0/25/50/75/100% load. Render side-on, transparent PNG,
   1024×1024, each load pose. Pixi swaps/blends poses by tension —
   true loaded-rod look, no procedural arc.
2. **Fish per species** — Lahontan first, then Rainbow/Brown/Bass.
   Sculpt low-poly, paint spots/stripe, armature spine+tail. Animate
   swim cycle 12 frames + jump arc 8 frames. Render side-on
   transparent PNG 512×256/frame, sprite sheet + JSON atlas
   (TexturePacker free / Blender compositor grid).
3. **Water** — plane with displacement + glass BSDF, HDRI dawn sky.
   Render 3 parallax layers (far shore, mid chop, near sparkle)
   2048×512 transparent, tileable horizontally.
4. **Locations** — Pyramid tufa+ladder, river bend, flats mangroves:
   low-poly diorama, fixed first-person camera matching game horizon
   (62% height), dawn/noon/dusk lighting presets.

## Render settings
- Eevee, transparent film, PNG RGBA, sRGB, no motion blur (Pixi does FX).
- Orthographic side camera for rod/fish (no perspective distortion).
- File naming: `assets/sprites/rod-load-00.png … rod-load-100.png`,
  `fish-lahontan-swim-00.png …`, atlas `sprites.json`.
- Keep each sheet < 1.5 MB (WebP q80) for PWA cache.

## Pixi integration (already wired V1.113)
- `assets/stillwater-pixi.js` reads `window.__SW`
  {state,tension,rodBend,power,holding} every frame.
- Replace procedural rod Graphics with `PIXI.AnimatedSprite`/pose
  blend keyed to rodBend; fish jump/wake with swim/jump sheets;
  mist/sparkle stay procedural particles over Blender water layers.
- Canvas game remains fallback if WebGL/sprites fail. Features never
  depend on the graphics layer.
