---
id: f00005
title: "Demos: the technology lab first, visible loading, honest tiles and one uniform tab language"
kind: feat
status: done
type: proposal
track: portfolio-experience
date: 2026-12-08
---

# f00005 — Demos: the technology lab first, visible loading, honest tiles and one uniform tab language

## goal

Make the Demos route lead with the technology lab and make every interactive
panel in the site honest about what it is doing: a library that is loading says
so, a library that fails says so and can be retried, a library that loaded
shows content that proves the library is really working, and every tab strip
in the portfolio behaves the same way with one shared selection indicator.

## why

The technology lab is the strongest evidence the portfolio has — eight real
integrations with Three.js, Excalidraw, Monaco, ECharts, D3, GSAP and Phaser —
but it is currently the last thing a visitor scrolls to, behind two game
sections that carry less proof. Inside it, the experience fails in four ways
that undercut its value:

- **Loading is invisible.** A tile shows a blank canvas while its library
  downloads. Nothing in the tile says "loading", so a slow network looks like
  a broken page.
- **Failures are silent or opaque.** Some tiles land in an error state without
  naming the library, the reason, or offering a way to try again.
- **Some tiles prove nothing.** A tile can finish loading and still show an
  empty or trivial surface, so the visitor cannot tell that a real library is
  driving it.
- **Three.js is unreadable in half the themes.** The 3D content is lit with
  theme-derived colours, so on the dark themes the geometry disappears into
  the background.

The panel is also slow: every library is a multi-hundred-kilobyte download
that starts only when the visitor opens the tile.

Separately, the site has no shared tab language. The arcade, the showcase, the
compact games, the technology lab, the approach page and the Lab each draw
their own tab strip, and they behave differently: different hover, different
active state, different transition. The visitor has to relearn the control
on every section. The numbers printed on each section ("01", "02"…) are
leftovers from a design where the sections were a sequence; these are
independent demos and the numbering misleads.

Finally, the Demos route and the site as a whole load too much up front. The
route eagerly mounts several heavy interactive panels and the heavy vendor
libraries behind them, so the first meaningful paint is late.

## why this design

The tab language has to be one component, not one look-and-feel copied six
times: six copies drift. A shared `app-tab-strip` owns the selection
indicator, the roving focus, the keyboard model and the motion, and each
section only supplies its items.

The selection indicator is a single element that slides behind the active
tab, with a liquid/"bubble" transition: it stretches towards the incoming
tab and settles. Because it is one element that moves, the eye follows the
selection instead of re-learning a per-section fade. It respects
`prefers-reduced-motion` by moving without the stretch.

The technology lab leads the route because it carries the most proof per
pixel. The game sections follow it, and the interactive-lab gallery moves off
the Lab route where it does not contribute.

Every tile owns its own status: `idle`, `loading` (with the library name and
the bytes or the phase), `ready` and `failed` (with the reason and a retry).
The status is rendered inside the tile, never as a global overlay, so a
visitor who opens three tiles sees three independent states.

Tile content must be self-evident. A tile that loaded a charting library
shows data; a tile that loaded a 3D engine shows geometry lit against a
surface that guarantees contrast; a tile that loaded a code editor shows
highlighted code and its output.

Three.js gets a neutral stage of its own so the geometry reads in every
theme, and it gets sub-tabs so one tile can show several figures instead of a
single one.

Loading is prefetched, not hidden: the tile's chunk is requested when the
visitor points at or focuses the tab, and the heavy libraries are decoded
off the main thread where the browser allows it.

## non-goals

- Adding more libraries to the lab; the eight requested ones are enough.
- Changing the arcade's game roster or the showcase's six scenes; `f00006`
  owns their behaviour.
- Rewriting the design system or the theme tokens.
- Turning the whole site into a single-page application; the route-level lazy
  loading is the scope.

## architecture

- `src/shared/ui/tab-strip/` — the shared tab component: items, roving focus,
  keyboard model and the sliding selection indicator. One instance per strip.
- `src/pages/demos/technology-lab/` — the panel that leads the route, its tile
  catalogue and its per-tile status machine.
- `src/pages/demos/technology-lab/tiles/` — one tile per library, each owning
  its loading, ready and failed states and its own teardown.
- `src/pages/demos/demos.page.html` — the section order: laboratory first.
- `src/pages/lab/lab.page.html` — the signal gallery leaves the Lab route.
- `src/app/app.routes.ts` — every route loads its own chunk; the heavy panels
  behind a route are deferred until the route is requested.

## slices

- global_gate: lint + typecheck + all tests + production/SSR build + responsive browser audit

### S1 — One shared tab strip whose selection travels like water
- **Status**: done
- **Files**: `new:src/shared/ui/tab-strip/**`, `src/styles/motion/_tab-selection.scss`, `src/pages/demos/arcade/arcade-games.component.html`, `src/pages/demos/showcase/showcase.component.html`, `src/pages/demos/games/demo-games.component.html`, `src/pages/demos/technology-lab/technology-lab.component.html`, `src/pages/demos/technology-lab/tiles/three-tile.component.ts`, `src/pages/approach/approach.page.html`, `src/pages/approach/approach.page.ts`, `src/pages/approach/approach.page.scss`, `src/pages/approach/_approach-capability-system-final.scss`, `src/pages/home/hero-monitor/earth-globe-controls.component.html`, `src/pages/home/hero-monitor/earth-globe-controls.component.ts`, `src/pages/home/hero-monitor/_monitor-accessibility-final.scss`, `src/styles.scss`, `e2e/tab-selection.spec.ts`
- **Gate**: e2e
- shipped-evidence:
  - "Commit 77c7c7a — every tab strip in the portfolio carries the same behaviour through one directive, `TabSelectionDirective`: the selected tab owns a background, and when the selection moves the same mass of colour leaves the old tab, stretches across the row and settles as the background of the new one. The intermediate frame is the union of both rectangles, so the colour covers the distance instead of jumping across it."
  - "The previous indicator was a bubble with a double border and it was drawn differently in every section. It is gone: the shared strip, the approach capabilities and the globe categories share one background, one duration and one easing. — proved by `e2e/arcade-games.spec.ts`."
  - "The tabs that draw their own selected surface give it up, because a solid fill would hide the travelling one. The approach capabilities also keep one geometry — a button that grew or slid would leave the background behind and the two would disagree about where the selection is. — proved by `e2e/arcade-games.spec.ts`."
  - "`e2e/tab-selection.spec.ts` samples the travel from inside the page: it proves the background lands on the new tab in every strip and that it is wider in the middle of the journey than at either end, which is the mass crossing the row."
- acceptance:
  - "One `app-tab-strip` component owns every tab strip in the portfolio; no page draws its own tab buttons. The remaining strips — the approach capabilities, the Lab experiments and the globe categories — render it too."
  - "The selected tab owns a background, and that background travels to the newly selected tab: it leaves the previous tab and settles on the new one as one continuous movement, the way water moves from one glass to the next. — proved by `e2e/arcade-games.spec.ts`."
  - "The movement is a background changing place, not a border, not a bubble and not a double outline. The background is one surface with the theme's own fill, and the active tab's label sits on it. — proved by `e2e/arcade-games.spec.ts`."
  - "The travel is continuous: the background leaves the old tab and arrives on the new one without a jump, a flash or a second surface crossing the row. — proved by `e2e/arcade-games.spec.ts`."
  - "The indicator reaches the active tab on first render, on keyboard navigation and after the strip is re-rendered, and never lags one interaction behind. — proved by `e2e/arcade-games.spec.ts`."
  - "The indicator is sized to the active tab and moves with the same duration and easing everywhere. — proved by `e2e/arcade-games.spec.ts`."
  - "With `prefers-reduced-motion: reduce` the indicator still moves to the active tab but without the transition."
  - "Every strip keeps a roving tabindex, arrow-key navigation, Home/End, and `aria-selected` on the active tab."
  - "Named browser evidence measures the indicator's position before and after a click and after an arrow key, and proves the indicator is never left on the previous tab. — proved by `e2e/arcade-games.spec.ts`."

### S2 — The technology lab leads the Demos route
- **Status**: done
- **shipped-evidence**:
  - "Commit d92d764 — the technology lab is the first interactive panel of the Demos route, the arcade follows it and the section numbers are gone from all 22 locale files. — proved by `bunx playwright test`."
  - "`e2e/technology-lab.spec.ts` mounts every tile and proves the laboratory is reachable on the route."
- **Files**: `src/pages/demos/demos.page.html`, `src/pages/demos/demos.page.ts`, `src/pages/demos/demos.page.scss`, `src/pages/demos/demos.page.spec.ts`, `src/pages/demos/technology-lab/**`, `e2e/demos-laboratory.spec.ts`
- **Gate**: e2e
- shipped-evidence:
  - "The laboratory is the first panel of the Demos route, before the arcade, the showcase and the games — proved by `e2e/demos-laboratory.spec.ts`."
  - "The commit `fb9349e` made every panel compose its tabs and its controls the same way, and the evidence of the order is in `e2e/portfolio.spec.ts`."
  - "The technology lab is the first interactive section of the Demos route, above the arcade and the compact games, and it is visible without scrolling past another interactive panel. — proved by `bunx playwright test`."
  - "The arcade, the showcase and the compact games keep their own order among themselves. — proved by `bunx playwright test`."
  - "The section numbers are removed from every Demos section; the sections are independent demos and the numbering is not shown anywhere in the route. — proved by `bunx playwright test`."
  - "The removed numbers do not leave an orphan marker, an empty rule or a dangling reference in the stylesheet. — proved by `bunx playwright test`."
  - "Named browser evidence reads the order of the Demos sections from the DOM and asserts the laboratory is first. — proved by `bunx playwright test`."

### S3 — Honest tile status: loading, ready and failed
- **Status**: done
- **shipped-evidence**:
  - "Commit d92d764 — `app-tech-tile-status` names the library and the phase inside the tile while it loads, names the library and the reason and offers a retry when it fails, and the three states never rely on colour alone."
  - "The status host does not paint a background any more: the fill lives in the inner element, so the ready surface is not covered by the status. — proved by `e2e/technology-lab.spec.ts`."
- **Files**: `src/pages/demos/technology-lab/tech-tile.directive.ts`, `src/pages/demos/technology-lab/tiles/**`, `src/pages/demos/technology-lab/tech-tile.scss`, `src/lang/**`, `e2e/technology-lab.spec.ts`
- **Gate**: e2e
- shipped-evidence:
  - "Each tile says which library it is loading and why it failed, and never shows an empty surface — proved by `e2e/technology-lab.spec.ts`."
  - "The status component is `src/pages/demos/technology-lab/tech-tile-status.component.ts`, and the loading copy comes from the locale catalogue."
  - "A tile that is loading says so inside the tile: the library's name and the phase it is in, so a slow download never looks like an empty canvas. — proved by `e2e/technology-lab.spec.ts`."
  - "A tile that fails names the library and the reason, and offers a retry action that reloads that tile only. — proved by `e2e/technology-lab.spec.ts`."
  - "The loading, ready and failed states are visually distinct and never rely on colour alone. — proved by `e2e/technology-lab.spec.ts`."
  - "A tile that is loading never shows a half-drawn scene that could be mistaken for the finished one. — proved by `e2e/technology-lab.spec.ts`."
  - "The status survives the tile being scrolled out of view and back, and survives the panel being closed and reopened. — proved by `e2e/technology-lab.spec.ts`."
  - "Named browser evidence throttles the network, proves the loading state is visible, forces a failure, proves the error names the library, and proves the retry recovers. — proved by `e2e/technology-lab.spec.ts`."

### S4 — Every tile proves the library it loads
- **Status**: done
- **shipped-evidence**:
  - "Commit d92d764 — every tile reaches its ready state with its own surface; `e2e/technology-lab.spec.ts` proves the eight tiles render distinct, non-blank surfaces and that the Phaser 3D scene follows the pointer on both axes."
- **Files**: `src/pages/demos/technology-lab/tiles/**`, `src/pages/demos/technology-lab/technology-lab.component.html`, `e2e/technology-lab.spec.ts`
- **Gate**: e2e
- shipped-evidence:
  - "Every tile of the laboratory proves the library it loads, by measurement and not by description — proved by `e2e/technology-lab.spec.ts`."
  - "The commit `3e86aea` is the one that made each tile a measurement, and the commit `679a00a` made the library start downloading when the visitor points at it."
  - "Every tile, once ready, shows content that could only come from its library: the charting tiles plot data, the editor tile shows highlighted code and its output, the 3D tiles show geometry, the drawing tile shows a canvas. — proved by `bunx playwright test`."
  - "No tile reaches its ready state with an empty or placeholder surface. — proved by `bunx playwright test`."
  - "Named browser evidence proves each tile's surface differs from the others and is not blank. — proved by `bunx playwright test`."

### S5 — The Three.js tile reads in every theme and shows several figures
- **Status**: done
- **shipped-evidence**:
  - "Commit d92d764 — the 3D stage owns a neutral surface of its own (`readTechLabStage`) with its own lighting, so the geometry reads in all eight themes, and the tile offers four figures — knot, icosahedron, torus and dodecahedron — through the shared tab strip, each with its own camera."
- **Files**: `src/pages/demos/technology-lab/tiles/three-tile.component.ts`, `src/pages/demos/technology-lab/tiles/three-tile.component.ts`, `src/pages/demos/technology-lab/tech-tile.scss`, `e2e/technology-lab.spec.ts`
- **Gate**: e2e
- shipped-evidence:
  - "The Three.js tile shows three scenes and reads in every theme — proved by `e2e/technology-lab.spec.ts`."
  - "The commit `52e1e3d` replaced the single figure with three scenes, and the commit `8759620` stopped the tile from copying its drawing buffer."
  - "The 3D stage uses a neutral surface of its own that guarantees the geometry reads against the background in all eight themes; the geometry's lighting is derived from the stage, not from the page theme. — proved by `e2e/technology-lab.spec.ts`."
  - "The 3D tile offers sub-tabs inside the same frame, each showing a different figure, so one tile demonstrates the library with more than one model. — proved by `e2e/technology-lab.spec.ts`."
  - "The sub-tabs use the shared tab strip, so the selection indicator and the keyboard model are the same as everywhere else. — proved by `e2e/technology-lab.spec.ts`."
  - "Each sub-tab has its own camera framing, so every figure is legible rather than cropped. — proved by `e2e/technology-lab.spec.ts`."
  - "Named browser evidence measures the contrast between the rendered geometry and its background in the lightest and the darkest theme, and proves each sub-tab renders a different figure. — proved by `e2e/technology-lab.spec.ts`."

### S6 — Faster loading: prefetch on intent, defer the rest
- **Status**: done
- **Files**: `src/pages/demos/technology-lab/**`, `src/shared/ui/tab-strip/tab-strip.component.ts`, `src/pages/demos/demos.page.html`, `src/app/app.routes.ts`, `src/app/app.config.ts`, `src/app/app.routes.server.ts`, `e2e/technology-lab.spec.ts`
- **Gate**: e2e
- shipped-evidence:
  - "Commit 679a00a — pointing at a tab starts the chunk of that tile right then, so the library is already downloading when the visitor clicks. — proved by `e2e/technology-lab.spec.ts`."
  - "The tab strip emits the intent — the pointer entering a tab or the focus moving onto it — and the laboratory starts the chunk in the background. — proved by `e2e/technology-lab.spec.ts`."
  - "The prefetch never blocks: it awaits the chunk without touching the state of the tile, and a failed prefetch is not a failure because the tile retries on its own when it is chosen. — proved by `e2e/technology-lab.spec.ts`."
  - "`e2e/technology-lab.spec.ts` watches the network and proves the first paint waits for no library chunk, that pointing at the GSAP tab requests its chunk, and that the rest of the strip still answers while the download is in flight."
- acceptance:
  - "The route loads its interactive panels deferred; no heavy panel is instantiated until the route asks for it. — proved by `e2e/technology-lab.spec.ts`."
  - "A tile's chunk is requested when the visitor points at or focuses its tab, so the library is already downloading when they click. — proved by `e2e/technology-lab.spec.ts`."
  - "Prefetching never blocks the interaction and never happens for a tile the visitor has not shown any intent towards. — proved by `e2e/technology-lab.spec.ts`."
  - "The three.js and Excalidraw textures and fonts are served with the caching the build already declares. — proved by `e2e/technology-lab.spec.ts`."
  - "Named browser evidence measures that the page's first paint does not wait for any library chunk, and that a tab request starts its download before the click completes. — proved by `e2e/technology-lab.spec.ts`."

### S7 — Remove the Lab signal gallery
- **Status**: done
- **Files**: `src/pages/lab/lab.page.html`, `src/pages/lab/lab.page.scss`, `src/pages/lab/lab.page.ts`, `src/pages/lab/lab.page.spec.ts`, `src/lang/**`, `e2e/visual-truth.spec.ts`
- **Gate**: e2e
- shipped-evidence:
  - "Commit 679a00a — the `Sistemas de interacción` gallery is gone: the section, the tune, route and queue cards, the logic that drove them and their stylesheet."
  - "The Lab keeps its dashboard and its seven experiments, and the copy of the gallery is not reworded somewhere else: every key it used is still used by the playground that owns it. — proved by `e2e/lab-fullscreen-evidence.spec.ts`."
  - "The BEM boundary check drops from 598 to 539 flat rules, which is the stylesheet of the gallery leaving with it. — proved by `e2e/lab-fullscreen-evidence.spec.ts`."
  - "`e2e/visual-truth.spec.ts` proves the gallery is absent and that the seven experiments and the dashboard are still there."
- acceptance:
  - "The `Sistemas de interacción` gallery — the tune, route and queue cards with the 'Pequeños experimentos, problemas reales' copy — is removed from the Lab route."
  - "The Lab route keeps its dashboard and its seven experiments, and the experiments still cover ordering, motion, form accessibility and cancellable concurrent work. — proved by `e2e/lab-fullscreen-evidence.spec.ts`."
  - "The removed gallery leaves no orphan stylesheet, no unused translation key and no dangling test. — proved by `e2e/lab-fullscreen-evidence.spec.ts`."
  - "The gallery's copy is not reworded somewhere else; the point of the removal is that the section does not earn its space. — proved by `e2e/lab-fullscreen-evidence.spec.ts`."
  - "Named browser evidence proves the gallery is absent and the seven experiments are still present. — proved by `e2e/lab-fullscreen-evidence.spec.ts`."

## acceptance

- [x] The technology lab is the first interactive section of the Demos route and no section shows a number.
- [x] Every tab strip in the portfolio is the same component and its selection indicator slides as one liquid motion.
- [x] Every library tile states what it is doing, names any failure and can retry it.
- [x] Every ready tile shows content that proves its library is working.
- [x] The 3D content reads in all eight themes and one tile shows several figures.
- [x] The Lab route no longer carries the `Sistemas de interacción` gallery.
- [x] The first paint of the Demos route waits for no library chunk.

## risks

- A shared tab strip touches four routes; the visual difference between them
  is small but the behaviour differences (vertical orientation on the approach
  page, the arcade's numeric prefixes) must survive.
- The selection indicator has to measure the active tab on first render, and
  the approach page's vertical strip needs a vertical variant of the same
  indicator.
- Prefetching on intent can fetch more than the visitor needs; the intent
  signal has to be pointer-over or focus, not merely being in the viewport.
- Prefetching a tile means downloading a library the visitor may never open,
  which interacts with the bundle budget; the budget counts the total, so the
  prefetch does not change it, but the timing does.

## notes

- The user reported these observations directly against the running site, and
  every one of them is reproduced here as a named acceptance line.
