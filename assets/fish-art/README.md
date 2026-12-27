# Fish artwork asset library (FISH-092)

Owner direction Dec 18, 2026: build a library of fish artwork to reference
throughout Fish-OS — when a surface says "Brown Trout", the brown trout
asset shows on that card/page. Rio the brown trout is the first asset and
the style anchor. Related: FISH-033 (icon pack), FISH-035 (section photos).

## How it works

- `assets/fish-art/registry.js` — the manifest. One entry per unique
  `FISH_CATALOG` species: **195 species** (202 catalog entries across
  5 groups; duplicates/aliases collapse to one entry). Fields: `key`,
  `name`, `group`, `priority` (1 = next batches, 2 = trout/salmonids +
  coastal/flats, 3 = rest), `status` (`ready` | `planned`), `asset`
  (card size), `thumb`, plus `style`/`source` notes on ready entries.
- `assets/fishos-fish-art-v1.js` — resolver + decoration, loaded last.
  `FishArt.resolve('Brown Trout')` returns the ready entry or `null`
  (aliases like `brown`, `rio`, `king` resolve too). It decorates:
  Species Tracker rows (44px thumb), species detail modal (hero), and any
  opt-in surface via `<div data-fish-art="Brown Trout">`
  (`data-fish-art-size="thumb"` for the small size). Planned/unknown
  species keep existing imagery — never a broken image.
- `assets/fishos-fish-art-v1.css` — thumb/hero presentation.

## Current state (v1)

- Six species have artwork. Brown Trout uses the first left-facing sprite from the transparent Stillwater sheet (192 × 88 at x=0, y=106). The header, species cards and legacy navigation share icons/brown-trout.png. The favicon, touch and installation icons use the same frame. Stillwater draws the first six poses directly from the sheet.

## Style guide (every species, like Rio)

- Single fish portrait, three-quarter view, head prominent, rich natural
  color and species-accurate markings/spotting.
- Dark green-black background (`#070e0d` family), subtle lime (`#79c900`)
  rim light, soft gold accent. No text, no people, no hands, no lures
  unless the owner asks.
- Readable at 44px thumb and 260px hero; square master, fish fills frame.
- Sizes: 512px PNG master (kept with icon masters), 256px WebP card,
  128px WebP thumb. Embedded payload target <15KB per species all-in.
- Naming: key = lowercase hyphenated common name
  (`lahontan-cutthroat-trout`); file `assets/fish-art/<key>.webp`.

## Priority + batch workflow

- Priority 1 (35 species): owner's core water + dream targets — rainbow,
  steelhead, bull, brook, lake, cutthroats (Lahontan first for Pyramid),
  Pacific salmon, Arctic char, Dolly Varden, grayling, golden/tiger
  trout, permit, tarpon, bonefish, GT, golden dorado, bass, carp, pike,
  musky, walleye, bluegill, crappie.
- Proposed next batch (12): Rainbow Trout, Steelhead, Bull Trout,
  Brook Trout, Lake Trout, Lahontan Cutthroat Trout, Chinook Salmon,
  Coho Salmon, Sockeye Salmon, Arctic Char, Permit, Tarpon.
- Batch loop: generate in Rio style → owner approves/rejects each →
  compress to card+thumb → flip registry entry to `ready` with
  style/source notes → tests. See AGENTS.md for publication rules. Owner acceptance closes FISH-092;
  batches continue under it until the library is filled or reprioritized.
- How the owner references/adds art: name the species; Rio generates or
  the owner supplies an image, it gets compressed, registered under the
  species key, and appears everywhere that species is named. Custom
  species added in the tracker get a registry entry on request.
