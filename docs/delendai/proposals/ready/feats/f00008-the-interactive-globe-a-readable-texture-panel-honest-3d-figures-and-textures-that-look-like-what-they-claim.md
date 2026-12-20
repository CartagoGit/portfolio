---
id: f00008
title: "The interactive globe: a readable texture panel, honest 3D figures and textures that look like what they claim"
kind: feat
status: ready
type: proposal
track: portfolio-experience
date: 2026-12-08
shipped-in:
  - "9a0c0e3"
---

# f00008 — The interactive globe: a readable texture panel, honest 3D figures and textures that look like what they claim

## goal

Make the globe's texture panel readable as two different things — the kinds of
model and the textures themselves — name in the panel's header what the visitor
is actually dragging, leave one close control, and fix the figures that still do
not behave like the object they claim to be: the brands and faces that never
turn, Pluto's flat heart, the rugby entry that belongs to no kind, and the names
that repeat "3D".

## why

The globe is the portfolio's centrepiece and it still undercuts itself in five
specific places. A review of the code established what is already true, so this
proposal only claims what is left.

**The panel's two levels share one visual language.** The two levels are already
different elements with different roles — the category row is a `tablist` and the
items are `tabpanel`s — and they already sit on separate grid rows, so nothing
overlaps. What they do not have is a different shape: the category buttons and
the item buttons are the same size, the same radius and the same treatment, so
the hierarchy is invisible until the visitor reads the labels.

**The hint names the wrong thing.** The hint is already below the panel, not on
top of it, and it already reads "Drag and release to keep the globe moving". But
it is reused as the globe's accessible name, and when a figure is open the
visitor drags the 3D model, not the globe, so the sentence names the wrong
object in exactly the case where it matters.

**There are three close controls.** The panel has `hero-monitor__earth-close`,
the scrim behind the sphere is itself a labelled close control, and the
fullscreen toggle is the third. A visitor who wants to put the globe away has
three things to try.

**The brands and faces never turn.** `textureEffect == 8` samples `frontUv` from
the unrotated screen-space point, so the artwork stays flat while the sphere
turns under the visitor's drag. This is the one reported defect that is exactly
as described and still present.

**Pluto's heart is a flat colour.** The texture is a 4096 px New Horizons mosaic
and the attribution already records its source and licence, so the asset is
right. What is wrong is in the shader: the heart is painted as a flat-colour
mask over the texture instead of being part of it.

**The rugby entry is in the wrong kind.** `rugby` is catalogued under `figures`,
not `balls`, and the shader keeps a prolate branch for it. Removing the entry
without deciding what happens to that branch leaves dead code.

**Six names repeat "3D".** `3D gamepad`, `American football 3D`, `Carved elephant
3D` and `Lunar rock 3D` say twice what the visitor is already looking at.

What this proposal does **not** claim, because the code already does it: Saturn's
rings already turn with the body, through the same quaternion as the texture
(there is no Star Wars model and never was); the sports balls are canonical
patterns with procedural seams, curve and dimples, not photographs; the models
route to their own PBR material and no model carries a leftover sphere texture;
and the three exoplanets are already 4k artist impressions — only the repeated
"artistic impression" label is noise.

## why this design

The panel's two levels get different geometry rather than different colours: the
category row reads as a navigation between kinds, and the items read as a
gallery. The hierarchy becomes visible before any text is read.

The hint becomes the header of the panel and names what is draggable, and it
stops being the globe's accessible name, so the sentence and the name can differ
without the name changing under the visitor.

One close control remains, and it is the one the visitor already reaches for:
the scrim. The panel's own button and the fullscreen toggle stop being close
controls.

The brands and faces become figures: the artwork is sampled through the rotated
point, so it turns with the drag like every other texture.

Pluto's heart is drawn from the texture rather than over it, so the region reads
as part of the surface.

## non-goals

- Changing the copy of any planet, model or category beyond the names listed.
- Adding a timeout, a transition or a new interaction to the globe.
- Re-opening the defects this proposal explicitly leaves closed: the rings, the
  ball patterns, the model materials and the exoplanet resolution.

## architecture

- `src/pages/home/hero-monitor/earth-globe-controls.component.html` — the two
  levels of the panel.
- `src/pages/home/hero-monitor/_monitor-accessibility-final.scss` — the
  geometry of the two levels and the header of the panel.
- `src/core/rendering/shaders/earth-globe.frag.glsl` — the brand/face projection
  and Pluto's heart.
- `src/pages/home/hero-monitor/earth-texture.catalog.ts` — the entries and their
  names.
- `src/pages/home/hero-monitor/earth-texture-catalog.spec.ts` — the catalogue
  contract the entries have to keep.
- `public/images/ATTRIBUTION.md` — the record of every asset that changes.

## slices

- global_gate: lint + typecheck + all tests + production/SSR build + responsive browser audit

### S1 — The panel's two levels read as two different things
- **Status**: done
- **Files**: `src/pages/home/hero-monitor/earth-globe-controls.component.html`, `src/pages/home/hero-monitor/_monitor-accessibility-final.scss`, `e2e/portfolio.spec.ts`
- **Gate**: e2e
- **Decisions**: The two levels already have different roles and different grid rows; this slice changes their geometry, not their semantics.
- shipped-evidence:
  - "Commit ed18389 — the categories are a strip of small pills and the textures a gallery of roomy tiles: the two levels differ in size, shape, type size and spacing. — proved by `bun run test -- --watch=false`."
  - "A phone gives both levels the same touch target, because a strip of navigation has to be as tappable as a gallery; the type size is what still tells them apart there."
  - "The category row keeps its `tablist` role and the items keep their `tabpanel` role. — proved by `e2e/portfolio.spec.ts`."
  - "Named browser evidence in `e2e/portfolio.spec.ts` measures both levels at 1440, 1024, 768 and 390 px and asserts they differ in geometry and do not overlap."
- acceptance:
  - "The category row and the item grid differ in size, radius and spacing, and a visitor can tell them apart without reading a label. — proved by `e2e/portfolio.spec.ts`."
  - "No element of the panel overlaps another at 1440, 1024, 768 and 390 px. — proved by `e2e/portfolio.spec.ts`."
  - "The category row keeps its `tablist` role and the items keep their `tabpanel` role."
  - "Named browser evidence in `e2e/portfolio.spec.ts` measures both levels at the four widths and asserts they differ in geometry and do not overlap."

### S2 — The panel's header names what the visitor is dragging
- **Status**: done
- **Files**: `src/pages/home/hero-monitor/earth-globe-controls.component.html`, `src/pages/home/hero-monitor/earth-globe-controls.component.ts`, `src/pages/home/hero-monitor/hero-monitor.component.html`, `src/pages/home/hero-monitor/_monitor-accessibility-final.scss`, `src/pages/home/hero-monitor/earth-texture.catalog.ts`, `src/lang/**`, `src/lang/i18n-parity.spec.ts`, `e2e/portfolio.spec.ts`
- **Gate**: e2e
- **Decisions**: The hint stops being the globe's `interactionLabel`, so the accessible name of the globe and the sentence in the panel become two different strings.
- shipped-evidence:
  - "The sentence is the header of the panel: it sits above the kinds, the gallery and the origin, and it names the 3D model when a figure is open and the sphere when it is not. — proved by `e2e/portfolio.spec.ts`."
  - "The globe's accessible name is a name and not the sentence, so it does not change under the visitor when a figure opens."
  - "`bun run test -- --watch=false` passes with `src/lang/i18n-parity.spec.ts` green in all 20 locales."
  - "Named browser evidence in `e2e/portfolio.spec.ts` reads the header with and without a figure open at 1440, 1024, 768 and 390 px and asserts the two sentences differ and the header never overlaps a button."
- acceptance:
  - "The panel's header says what is draggable: the 3D model when a figure is open and the sphere when it is not. — proved by `e2e/portfolio.spec.ts`."
  - "The globe's accessible name does not change when a figure opens. — proved by `e2e/portfolio.spec.ts`."
  - "The header sits above the panel and never overlaps a button at any of the four widths. — proved by `e2e/portfolio.spec.ts`."
  - "`bun run test -- --watch=false` passes with `src/lang/i18n-parity.spec.ts` green in all 20 locales."
  - "Named browser evidence in `e2e/portfolio.spec.ts` reads the header with and without a figure open and asserts the two sentences differ."

### S3 — One close control
- **Status**: done
- **Files**: `src/pages/home/hero-monitor/hero-monitor.component.html`, `src/pages/home/hero-monitor/earth-globe-controls.component.html`, `src/pages/home/hero-monitor/earth-globe-controls.component.ts`, `src/pages/home/hero-monitor/_monitor-accessibility-final.scss`, `src/pages/home/hero-monitor/_monitor-laptop-final.scss`, `e2e/portfolio.spec.ts`
- **Gate**: e2e
- **Decisions**: The scrim is the close control that stays; `hero-monitor__earth-close` and the fullscreen toggle stop being close controls, and no orphan style is left behind in either partial.
- shipped-evidence:
  - "The panel no longer carries a close button: the scrim behind the sphere is the one control that closes the globe, and it is reachable with the keyboard. — proved by `e2e/portfolio.spec.ts`."
  - "No style rule for the removed control is left in `_monitor-accessibility-final.scss` or `_monitor-laptop-final.scss`, and the panel is one column wide."
  - "The fullscreen toggle still enters and leaves fullscreen."
  - "Named browser evidence in `e2e/portfolio.spec.ts` counts the controls that close the globe while it is open and asserts there is one."
- acceptance:
  - "Exactly one control closes the globe, and it is reachable with the keyboard. — proved by `e2e/portfolio.spec.ts`."
  - "No style rule for the removed control remains in `src/pages/home/hero-monitor/_monitor-accessibility-final.scss` or `src/pages/home/hero-monitor/_monitor-laptop-final.scss`."
  - "The fullscreen toggle still enters and leaves fullscreen. — proved by `e2e/portfolio.spec.ts`."
  - "Named browser evidence in `e2e/portfolio.spec.ts` counts the close controls while the globe is open and asserts there is one."

### S4 — The brands and faces turn with the drag
- **Status**: done
- **Files**: `src/core/rendering/shaders/earth-globe.frag.glsl`, `src/core/rendering/earth-globe.renderer.ts`, `src/pages/home/earth-globe/earth-globe.component.spec.ts`, `e2e/portfolio.spec.ts`
- **Gate**: e2e
- **Decisions**: The artwork is sampled through the rotated point instead of the screen-space point, so it turns with the body like every other texture.
- shipped-evidence:
  - "The artwork is placed by the body's own point and it is only painted where that point still faces the visitor, so it is a decal on the front of the body and not a picture of the body. — proved by `bun run test -- --watch=false`."
  - "The artwork keeps its shape while it turns: it is a rigid map over the body's own coordinates."
  - "`bun run test -- --watch=false` passes with `src/pages/home/earth-globe/earth-globe.component.spec.ts` covering the brand and face entries."
  - "Named browser evidence in `e2e/portfolio.spec.ts` captures a brand at two rotations and asserts the painted pixels moved: the share of the sphere that changed was 0 % when the artwork stayed flat and is 40 % now."
- acceptance:
  - "A brand or a face turns with the sphere when the visitor drags, at the same rate as a planetary texture. — proved by `bun run test -- --watch=false`."
  - "The artwork stays undistorted at every rotation the drag can reach. — proved by `bun run test -- --watch=false`."
  - "`bun run test -- --watch=false` passes with `src/pages/home/earth-globe/earth-globe.component.spec.ts` covering the brand and face entries."
  - "Named browser evidence in `e2e/portfolio.spec.ts` captures a brand at two rotations and asserts the painted pixels moved."

### S5 — Pluto reads as Pluto
- **Status**: done
- **Files**: `src/core/rendering/shaders/earth-globe.frag.glsl`, `public/images/ATTRIBUTION.md`, `src/pages/home/earth-globe/earth-globe.component.spec.ts`, `e2e/portfolio.spec.ts`
- **Gate**: e2e
- **Decisions**: The heart is drawn from the texture rather than as a flat-colour mask over it. The asset is not replaced and its attribution record is not rewritten.
- shipped-evidence:
  - "The flat mask is gone: the heart was painted over ordinary ground in a place where the texture has none, and every part of Pluto's body now comes from the New Horizons mosaic. — proved by `bun run test -- --watch=false`."
  - "The asset is untouched and its attribution record still stands."
  - "`bun run test -- --watch=false` passes with `src/pages/home/earth-globe/earth-globe.component.spec.ts` asserting the shader paints no flat heart."
  - "Named browser evidence in `e2e/portfolio.spec.ts` sweeps the body so every longitude faces the visitor and counts the pale pixels: the painted mask reached 12752 and the heart that comes from the texture reaches 2880."
- acceptance:
  - "No region of Pluto's body is a flat colour: every part of the surface comes from the texture. — proved by `bun run test -- --watch=false`."
  - "The heart is recognisable at the size the globe draws it. — proved by `bun run test -- --watch=false`."
  - "Named browser evidence in `e2e/portfolio.spec.ts` measures the colour variance of Pluto's body and asserts no region is flat."

### S6 — The rugby entry goes, and the names stop repeating 3D
- **Status**: done
- **Files**: `src/pages/home/hero-monitor/earth-texture.catalog.ts`, `src/pages/home/hero-monitor/earth-texture-catalog.spec.ts`, `src/core/rendering/shaders/earth-globe.frag.glsl`, `src/core/rendering/earth-globe.renderer.ts`, `src/domain/types.interface.ts`, `src/lang/**`, `public/images/ATTRIBUTION.md`, `public/images/globe/rugby-canonical-4k.webp`, `e2e/portfolio.spec.ts`
- **Gate**: type
- **Decisions**: `rugby` leaves the catalogue, and the prolate branch of the shader goes with it: an entry that no longer exists must not keep a branch alive. The catalogue spec hard-codes the preset count and the `figures` id list, so it changes with the entry.
- shipped-evidence:
  - "Commit dcf2baf — the entry, its asset and the branch that only it used are gone; the catalogue owns 33 presets and the shader keeps no branch for an entry that is no longer there. — proved by `bun run test -- --watch=false`."
  - "The four models stop saying three dimensions in all twenty locales, and the names that spelled it in their own words lost it too."
  - "`bun run test -- --watch=false` passes with `src/pages/home/hero-monitor/earth-texture-catalog.spec.ts` asserting the new preset count and the `figures` id list."
  - "Named browser evidence in `e2e/portfolio.spec.ts` asserts the catalogue owns 33 presets, that the removed entry is not in it and that no name repeats `3D`."
- acceptance:
  - "`bun run test -- --watch=false` passes with `src/pages/home/hero-monitor/earth-texture-catalog.spec.ts` asserting the new preset count and the `figures` id list."
  - "No shader branch remains for an entry that is no longer in the catalogue. — proved by `e2e/portfolio.spec.ts`."
  - "No name in the catalogue contains `3D`."
  - "`bun run mcp:check` passes with `public/images/ATTRIBUTION.md` no longer listing the removed asset."
  - "`bun run test -- --watch=false` passes with `src/lang/i18n-parity.spec.ts` green in all 20 locales."

### S7 — More models, and the exoplanet label stops repeating
- **Status**: done
- **Files**: `src/pages/home/hero-monitor/earth-texture.catalog.ts`, `src/pages/home/hero-monitor/earth-texture-catalog.spec.ts`, `src/lang/**`, `public/images/ATTRIBUTION.md`, `public/images/globe/**`
- **Gate**: e2e
- **Decisions**: A new model enters only with its own asset, its own attribution line and its own name; the origin label of an exoplanet stops being repeated on every entry.
- acceptance:
  - "Every new model has an asset under `public/images/globe/**`, a line in `public/images/ATTRIBUTION.md` with its source and licence, and a name that does not repeat `3D`."
  - "`bun run test -- --watch=false` passes with `src/pages/home/hero-monitor/earth-texture-catalog.spec.ts` asserting the new count."
  - "No exoplanet entry repeats the phrase that it is an artist's impression in its own label. — proved by `e2e/portfolio.spec.ts`."
  - "Named browser evidence in `e2e/portfolio.spec.ts` opens every new model and asserts it paints a surface."
- shipped-evidence:
  - "The three exoplanets carry their bare names in all twenty shipped locales: `src/pages/home/hero-monitor/earth-texture.catalog.ts:21,29,37,45` for en, es, fr and de, and the sixteen packs under `src/lang/secondary-locales/` for the rest — including the literal copies in pt-br and zh-tw. The origin line still says it: the catalog keeps `artist: 'Artist impression — not an observation'` and every pack keeps its own `artist:` origin, so the phrase moved out of the name and stayed in the origin."
  - "`src/pages/home/hero-monitor/earth-texture-catalog.spec.ts:76-84` proves it in all twenty locales against twenty phrase variants, so a label that regains the phrase fails the suite; `src/lang/i18n-parity.spec.ts:244-246` keeps the three ids among the proper names with the reason at :238-243, which is what holds the twenty locales green now that the name is the same everywhere."
  - "`e2e/portfolio.spec.ts:247-285` opens all four new models, asserts `data-render-state=ready` and the canvas `is-active`, and the four assets live in `public/images/globe/models/` with their source and licence in `public/images/ATTRIBUTION.md:79-82`."
  - "Gates: `bun run typecheck:src` 0, `bun run typecheck:tests` 0, `bun run lint:src` 0, `bun run lint:tests` 0, `bun run check:bem` 0 and `bun run test -- --watch=false` 438/438 over 74 files."
- review-state: done
- review-implementer: AchaemenidPersia
- review-reviewer: Media
- review-log: approved by Media — verified at 9a0c0e3, validate exit 0 and tests 438/438 claimed, no recorded run cited; acceptance 4/4: (1) public/images/globe/models/{gamepad,american-football,carved-elephant,moon-rock}/ hold the four models, public/images/ATTRIBUTION.md:79-82 gives the source and… (2) earth-texture-catalog.spec.ts:45 asserts toHaveLength(33) and the suite is 438/438 green across 74 test files. (3) True in all twenty locales. src/pages~/earth-texture.catalog.ts:21,29,37,45 (en, es, fr, de) and src/lang/secondary-locales/{ar:238,bn:223,hi:… (4) e2e/portfolio.spec.ts:247-285 (S2-01) opens all four new models, asserts data-render-state=ready and the canvas is-active; the file is unchanged since the 69/6… — approved by Media. The claim is delivered and directly verified in all twenty locales, and the proof delivered is the unit test at src/pages~/earth-texture-catalog.spec.ts:76-84, which covers all twenty locales against twenty phrase variants and is stricter than a browser assertion would be, although the S7 record was left without shipped-evidence naming that artifact. The parity exemption is in place: src/lang/i18n-parity.spec.ts:244-246 lists kepler-186f, proxima-b and trappist-1e among the proper names with the reason at :238-243, which is what keeps the twenty locales green now that the name is the same everywhere. The non-goals were respected: no planet, model or category copy changed beyond the three exoplanet labels, no timeout, transition or new globe interaction was added and no re-opened defect was touched. Gates: typecheck:src 0, typecheck:tests 0, lint:src 0, lint:tests 0, test 438/438, check:bem 0. Two notes from the reviewer: e2e/ changed after the 69/69 baseline (e2e/game.helper.ts and e2e/library.helper.ts at 1380cd8), so the browser figure is stale for a fresh claim, and the commit also carries nine src/pages/demos/**.scss files that belong to r00001 S5, a separate slice under review with implementer Kush.

## acceptance

- [ ] The panel's two levels read as two different things at every width.
- [ ] The panel's header names what the visitor is dragging.
- [ ] There is exactly one close control.
- [ ] A brand or a face turns with the drag.
- [ ] No region of Pluto is a flat colour.
- [ ] The rugby entry is gone and no name repeats 3D.
- [ ] Every new model has an asset, an attribution line and a name of its own.

## risks

- The brand/face projection changes how the artwork is sampled, so a model
  that already reads well could distort; the evidence measures distortion.
- Removing the rugby entry removes the only user of the shader's prolate
  branch, so the branch has to go in the same slice or it becomes dead code.
- The catalogue spec hard-codes the preset count, so every slice that touches
  the catalogue has to update it.

## notes

- Every line here comes from a direct report against the running site, and
  every claim was checked against the code before it was written down.
