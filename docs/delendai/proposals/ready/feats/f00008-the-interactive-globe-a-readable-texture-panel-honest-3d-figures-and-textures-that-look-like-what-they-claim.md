---
id: f00008
title: "The interactive globe: a readable texture panel, honest 3D figures and textures that look like what they claim"
kind: feat
status: ready
type: proposal
track: portfolio-experience
date: 2026-12-08
---

# f00008 — The interactive globe: a readable texture panel, honest 3D figures and textures that look like what they claim

## goal

Make the globe's texture panel readable as two different things — the kinds of
model and the textures themselves — instead of one undifferentiated row of
buttons, stop the drag hint from sitting on top of the buttons, remove the
redundant "close figure" action, and fix every figure and texture that does
not look like what its label claims. Add more 3D models while doing it.

## why

The globe is the portfolio's centrepiece and it currently undercuts itself.
The panel at the bottom of the sphere mixes the two levels of the catalogue in
one visual language: the first row is the category — the kinds of model — and
the row below it is the individual textures and models, but the buttons look
identical, so a visitor cannot tell which row answers "what kind" and which
answers "which one". They also overlap each other.

The "drag and drop" hint sits on top of the buttons instead of above them,
and it says "drag" about the sphere when what the visitor actually drags when
a figure is open is the 3D model. There is also a "close figure" button that
duplicates the fullscreen exit control the visitor already has.

The figures themselves are the deeper problem. Reported directly:

1. **The Star Wars rings look right but rotate against the ball.** When the
   sphere is dragged, the rings turn the other way relative to it. The rings
   belong to the object, so they have to turn with it, about their own axes.
2. **Pluto has an area the texture does not show.** The texture needs to be a
   high-definition image in which Pluto is fully recognisable.
3. **None of the exoplanets reads.** They look pixelated, and every one of
   them carries the "artistic impression" label, which is noise: the visitor
   needs the planet's name and nothing else. More exoplanets are wanted, and
   all of them in high definition.
4. **The football texture does not fit the sphere.** It does not look like a
   football ball in place.
5. **The basketball texture does not fit either.**
6. **The tennis texture does not fit either.**
7. **The rugby texture should not exist** — the American football ball already
   covers it. And any name that says "3D" is redundant: everything here is a
   3D representation, so the name only repeats what the visitor is already
   looking at.
8. **The gamepad texture does not fit**, although the model itself is perfect.
9. **The American football ball's texture does not fit either.**
10. **More 3D models are wanted**, so they can be shown properly.
11. **In brands and faces, none of the three options rotates like the
    sphere's texture.** They show as flat images, when they should behave as
    a 3D figure and be seen correctly.

Every one of these is the difference between "a texture mapped on a sphere"
and "a recognisable object". The portfolio's own claim is visual truth, so a
basketball that does not look like a basketball is a broken promise.

The underlying cause for the sports balls is that a photograph of a ball is an
equirectangular image of a real object on a real background; mapped onto a
sphere it becomes a smear. The cause for the brands and faces is that they
are 2D images where the visitor expects a solid figure.

## why this design

The panel becomes two visually distinct levels: a category row that reads as
a navigation between kinds, and a grid of the individual items that reads as
a gallery. Each level has its own shape, spacing and label treatment, so the
hierarchy is visible before any text is read.

The drag hint moves above the panel as a header of the panel itself, and it
names what is actually draggable: the 3D model when a figure is open, the
sphere when it is not.

The redundant close action goes: the fullscreen exit control already closes
the focused surface, and two exits for one state is one too many.

The figures are separated into two kinds and each kind is fixed for its own
reason.

A **ball** is not a texture on a sphere. It is a sphere with the ball's own
canonical pattern: the football's truncated-icosahedron panels, the
basketball's seams, the tennis ball's curve. Rendering the pattern as
geometry means the object reads from every angle and in every theme, and the
result is recognisable instead of smeared.

A **brand or face** is not a texture either. It is a solid figure — a disc, a
badge or a slab — that turns with the sphere's drag, catches the light and
shows the artwork on a real surface rather than as a decal.

A **model** — the gamepad, the elephant, the moon rock, the football helmet —
already renders as geometry and reads correctly; what it lacks is a surface
that matches its shape, so its own texture is replaced by the geometry's own
material.

The rings are re-parented to the object they belong to, so they share its
orientation and turn with it about their own axis.

The exoplanets get a high-definition artist impression each, keep their
attribution, and stop carrying the "artistic impression" label in the button
— the name is enough, and the origin stays available in the panel's own
origin line and in the attribution document.

Every name that repeats "3D" is dropped.

## non-goals

- Claiming a texture is observed data when it is an artist impression; the
  attribution stays honest even when the label is shorter.
- Replacing the renderer or the shader pipeline.
- Removing the origin line from the panel; only the redundant per-button
  label goes.

## architecture

- `src/pages/home/hero-monitor/earth-globe-controls.component.*` — the two-level
  panel, the header that carries the drag hint and the origin line.
- `src/pages/home/hero-monitor/earth-texture.catalog.ts` — the catalogue: the
  categories, the items, their origin and their rendering kind.
- `src/pages/home/earth-globe/earth-globe.component.ts` — the per-item
  rendering kind: texture, ball geometry, badge geometry or model.
- `src/core/rendering/earth-globe.renderer.ts` — the ball and badge geometry.
- `public/images/globe/` and `public/images/globe/models/` — the textures and
  the models, with their attribution.

## slices

- global_gate: lint + typecheck + all tests + production/SSR build + responsive browser audit

### S1 — The texture panel separates the kinds from the items
- **Status**: pending
- **Files**: `src/pages/home/hero-monitor/earth-globe-controls.component.html`, `src/pages/home/hero-monitor/earth-globe-controls.component.scss`, `src/pages/home/hero-monitor/earth-globe-controls.component.ts`, `src/pages/home/hero-monitor/earth-globe-controls.component.spec.ts`, `src/pages/home/hero-monitor/_monitor-accessibility-final.scss`, `src/pages/home/hero-monitor/_monitor-laptop-final.scss`, `e2e/visual-truth.spec.ts`
- **Gate**: e2e
- acceptance:
  - "The category row and the item grid are visually distinct: the categories read as a navigation between kinds and the items read as a gallery of choices."
  - "The two levels never overlap, at any viewport or theme."
  - "The category row keeps its current behaviour: it selects a category and the item grid follows."
  - "Every category and every item keeps its accessible name and its current behaviour."
  - "The panel keeps its scroll-safe behaviour when a category has many items."
  - "Named browser evidence measures the two levels' rectangles and asserts they do not intersect, and asserts their visual treatments differ."

### S2 — The drag hint becomes the panel's header and names the 3D model
- **Status**: pending
- **Files**: `src/pages/home/hero-monitor/earth-globe-controls.component.html`, `src/pages/home/hero-monitor/earth-globe-controls.component.scss`, `src/lang/**`, `e2e/visual-truth.spec.ts`
- **Gate**: e2e
- acceptance:
  - "The drag hint sits above the buttons as the panel's own header and never overlaps them."
  - "With a 3D model open the hint names the model; with the sphere open it names the sphere."
  - "The origin line stays available and keeps its current content."
  - "The hint is announced politely and does not steal focus."
  - "Named browser evidence proves the hint's rectangle does not intersect the buttons' rectangles and that its text changes with the open figure."

### S3 — The redundant "close figure" action goes
- **Status**: pending
- **Files**: `src/pages/home/hero-monitor/earth-globe-controls.component.html`, `src/pages/home/hero-monitor/hero-monitor.component.html`, `src/pages/home/hero-monitor/hero-monitor.component.ts`, `src/lang/**`, `src/lang/i18n-parity.spec.ts`, `e2e/visual-truth.spec.ts`
- **Gate**: e2e
- acceptance:
  - "The panel no longer offers a second close action; the fullscreen exit control is the single way out of the focused globe."
  - "The globe can still be dismissed from the sphere and returns to the monitor as before."
  - "The removed action leaves no orphan translation key and no orphan style."
  - "Named browser evidence proves exactly one close control is reachable while the globe is open and that it returns to the monitor."

### S4 — The rings turn with the object they belong to
- **Status**: pending
- **Files**: `src/pages/home/earth-globe/earth-globe.component.ts`, `src/core/rendering/earth-globe.renderer.ts`, `src/pages/home/earth-globe/earth-globe.component.spec.ts`, `e2e/visual-truth.spec.ts`
- **Gate**: e2e
- acceptance:
  - "The rings rotate with the object they belong to: dragging the object turns the rings the same way it turns the body."
  - "The rings turn about their own axis and keep their orientation relative to the body."
  - "The rings keep their scale and their distance from the body while both turn."
  - "Named browser evidence drags the object and measures the rendered ring pixels before and after, proving they moved with the body rather than against it."

### S5 — Pluto reads as Pluto
- **Status**: pending
- **Files**: `src/pages/home/hero-monitor/earth-texture.catalog.ts`, `public/images/globe/**`, `public/images/ATTRIBUTION.md`, `src/pages/home/earth-globe/earth-globe.component.ts`, `e2e/visual-truth.spec.ts`
- **Gate**: e2e
- acceptance:
  - "Pluto's texture is a high-definition image in which the body is fully recognisable, including the area that was previously not visible."
  - "The texture's width is at least 4096 px and its source is recorded in the attribution document with its licence and origin."
  - "The visible area of Pluto shows no cut-off or blank region at any rotation."
  - "Named browser evidence captures the globe at four rotations with Pluto open and asserts no region of the body is blank."

### S6 — The exoplanets read and are named plainly
- **Status**: pending
- **Files**: `src/pages/home/hero-monitor/earth-texture.catalog.ts`, `public/images/globe/**`, `public/images/ATTRIBUTION.md`, `src/lang/**`, `src/lang/i18n-parity.spec.ts`, `e2e/visual-truth.spec.ts`
- **Gate**: e2e
- acceptance:
  - "Every exoplanet texture is high definition — at least 4096 px wide — and none of them reads as pixelated at the displayed size."
  - "The exoplanet buttons show the planet's name and nothing else; the "artistic impression" text is not repeated on every button."
  - "The origin line and the attribution document still record that these are artist impressions."
  - "More exoplanets are available, each with its own high-definition texture and its own attribution."
  - "The planet count for the exoplanet category increases and the catalogue test proves the new count."
  - "Named browser evidence measures the rendered resolution of every exoplanet and asserts none is below the threshold."

### S7 — The sports balls are recognisable balls
- **Status**: pending
- **Files**: `src/core/rendering/earth-globe.renderer.ts`, `src/pages/home/earth-globe/earth-globe.component.ts`, `src/pages/home/hero-monitor/earth-texture.catalog.ts`, `src/pages/home/earth-globe/earth-globe.component.spec.ts`, `public/images/ATTRIBUTION.md`, `e2e/visual-truth.spec.ts`
- **Gate**: e2e
- acceptance:
  - "The football renders as a football: its panels are visible from every angle and the ball reads as a football, not as a smeared photograph."
  - "The basketball renders with its seams and the tennis ball with its curve, both recognisable from every angle."
  - "The American football renders with its laces and its shape, and the rugby texture is removed from the catalogue because the American football already covers it."
  - "Each ball keeps a canonical pattern rather than a photograph of a real ball on a real background."
  - "The catalogue test proves the rugby entry is gone and the ball entries are the expected ones."
  - "Named browser evidence captures each ball at four rotations and asserts the pattern is present and structured in every capture."

### S8 — The models wear their own material
- **Status**: pending
- **Files**: `src/pages/home/earth-globe/earth-globe.component.ts`, `src/core/rendering/earth-globe.renderer.ts`, `public/images/globe/models/**`, `public/images/ATTRIBUTION.md`, `e2e/visual-truth.spec.ts`
- **Gate**: e2e
- acceptance:
  - "The gamepad renders with its own material instead of a texture that does not fit its geometry."
  - "The American football renders with its own material and no separate texture is mapped onto it."
  - "Every model renders with the surface its geometry describes, and no model carries a leftover sphere texture."
  - "Named browser evidence captures each model and asserts the surface is the model's own."

### S9 — The brands and faces turn as figures
- **Status**: pending
- **Files**: `src/pages/home/earth-globe/earth-globe.component.ts`, `src/core/rendering/earth-globe.renderer.ts`, `src/pages/home/earth-globe/earth-globe.component.spec.ts`, `e2e/visual-truth.spec.ts`
- **Gate**: e2e
- acceptance:
  - "The brand mark, the banner and the portrait render as solid figures that turn with the sphere's drag, not as flat images."
  - "Each of them catches the light as a solid does, so the visitor can see that it is a figure in space."
  - "The artwork stays readable on the figure in every theme and at every rotation."
  - "The figure's silhouette is distinguishable from the sphere's."
  - "Named browser evidence drags the globe with each of the three open and asserts the rendered pixels changed with the drag."

### S10 — More 3D models, and no redundant names
- **Status**: pending
- **Files**: `public/images/globe/models/**`, `src/pages/home/hero-monitor/earth-texture.catalog.ts`, `src/pages/home/earth-globe/earth-globe.component.ts`, `public/images/ATTRIBUTION.md`, `src/pages/home/hero-monitor/earth-texture-catalog.spec.ts`, `src/lang/**`
- **Gate**: e2e
- acceptance:
  - "At least two more attributed 3D models are available in the catalogue, each with its own real asset and its own licence recorded."
  - "No catalogue name repeats "3D"; the models are already visibly three-dimensional."
  - "Every new model is distinct from the existing ones and is legible at the displayed size."
  - "The catalogue test proves the new entries and the absence of the redundant names."
  - "Named browser evidence captures each new model and asserts it renders geometry rather than a flat image."

## acceptance

- [ ] The globe's panel separates the kinds from the items and never overlaps them.
- [ ] The drag hint is the panel's header and names what is draggable.
- [ ] The globe has one close control, not two.
- [ ] The rings turn with their object, Pluto reads, the exoplanets read and are named plainly.
- [ ] The football, basketball and tennis balls read as balls; the rugby entry is gone.
- [ ] The models wear their own material, the brands and faces turn as figures.
- [ ] More attributed 3D models exist and no name says "3D".

## risks

- Rendering the balls as geometry instead of textures changes what the
  renderer owns, so the texture path and the geometry path have to coexist.
- Replacing the brand and face textures with figures changes the visual
  character of those three presets, which were chosen as playful decals.
- The new models have to be licensed and attributed, which constrains where
  they come from.
- The higher-definition exoplanet textures raise the asset weight; the budget
  has to absorb them.

## notes

- The eleven numbered points are a direct report against the running site and
  are reproduced one by one above.
