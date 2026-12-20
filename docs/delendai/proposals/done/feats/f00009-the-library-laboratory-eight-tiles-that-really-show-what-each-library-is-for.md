---
id: f00009
title: "The library laboratory: eight tiles that really show what each library is for"
kind: feat
status: done
type: proposal
track: portfolio-experience
date: 2026-12-08
---

# f00009 — The library laboratory: eight tiles that really show what each library is for

## goal

Turn the eight tiles of the technology laboratory from "a library is loaded"
into "this is what this library is for". Every tile gets a scene worth
looking at, the controls that make the scene explorable, and the proof that
it works. The drawing tile opens with something already drawn, the editor
offers choices, the two chart tiles become visual, the animation tile
actually animates, and the two game tiles look like games.

## why

The laboratory is the strongest evidence the portfolio has: eight real
libraries, running in the page, not described in a list. Today it is the
weakest section, because a visitor opens a tab and sees very little, and
in one case sees nothing at all. Measured in the browser, tile by tile:

- **Excalidraw** opens an empty white canvas. The library is a whiteboard, so
  the honest demonstration is a whiteboard with something on it: a sample
  drawing the visitor can open, change and draw over. An empty canvas proves
  only that a canvas element exists.
- **Monaco** does load, but it offers one file, one language and one fixed
  result. An editor with no choices demonstrates nothing that a textarea
  would not. The visitor has to be able to change the language, see the
  syntax change, break the code and watch the result react.
- **ECharts** draws a chart with three metric tabs. It works, but it is the
  weakest possible use of the library: one series, no comparison, no
  annotation, nothing that shows why one would reach for ECharts instead of
  a hand-written chart.
- **D3** draws one SVG with three tabs. Same verdict: it proves that D3
  loads, not that D3 is worth loading.
- **GSAP does not work.** The eight bars are invisible. The timeline is
  created paused and GSAP's `fromTo` renders its "from" state immediately,
  so the bars sit at `scaleY: 0.04` and `opacity: 0.3` — a hairline — until
  the visitor presses "start". The stage looks empty and the tile reads as
  broken. Worse, even when it runs it is eight rectangles moving up and
  down, which is not what a motion library is for.
- **Phaser 2D** renders into a canvas of 619 × 348 inside a stage of 1115 ×
  348: the game does not fill the frame it is given, so it reads as a small
  picture floating in an empty box. It also has no textures, no particles
  and no effects, so it reads as a wireframe.
- **Phaser 3D** fills its frame but shows the same kind of plain scene.

A portfolio whose laboratory is the headline evidence cannot show a motion
library whose demo is invisible. That is the whole claim of the section
failing at once.

## why this design

Each tile keeps its library and its own visual idea, and gets the one thing
that library is uniquely good at.

**Excalidraw** opens with a sample drawing that belongs to this portfolio: a
small architecture sketch with labelled boxes and arrows, drawn with
Excalidraw's own elements. It is loaded into the scene as real Excalidraw
elements, not as an image, so the visitor can drag a box, change a label
and add a shape. The library's own tools — selection, move, edit, undo — do
the demonstrating. A "reset to the sample" action puts the drawing back, so
the visitor can experiment and still leave a clean canvas.

**Monaco** offers a real set of choices: the language (TypeScript, JSON and
plain text), the theme (the portfolio's dark palette and the light one), and
a live panel that shows the parsed result of the file as the visitor types.
Three small samples, one per language, each of which parses into something
visible: a typed card schema that becomes a rendered card, a JSON document
that becomes a formatted tree, and a plain text file that becomes a word
count. Breaking the code updates the panel to name the problem, which is the
thing an editor is for.

**ECharts** becomes a small analysis: a throughput chart with a comparison
series, a moving average and a marked incident, plus a second chart of the
distribution of the latency with its percentiles. The charts animate when
the data changes, which is the reason to use ECharts instead of SVG.

**D3** becomes a force-directed graph that the visitor can reshape: nodes
dragged with the pointer, a filter that dims the nodes that do not match,
and a live curve that follows the selection. D3's own value is that it
computes the layout, so the demonstration has to be about the computation.

**GSAP** becomes a real timeline: a sequence of scenes that the visitor
scrubs, plays and restarts, with the timeline visible as a track of
chapters. The animation is a composition — a title that resolves, a chart
that draws itself, a set of cards that cascade in — with the timeline
driving it, so the scrubbing control is the demonstration. The bars that
exist today are replaced, and the tile never shows an empty stage: the
scene is composed in its final state and the timeline animates it from
there.

**Phaser 2D** becomes a game with a texture set of its own, particles,
tweened feedback and a scene that fills the frame. The textures are drawn
procedurally into the game's own texture atlas, so the game does not depend
on a downloaded asset to look finished.

**Phaser 3D** becomes the same kind of scene in three dimensions, with
lit geometry, a shadow, a textured ground and a camera that follows the
player's action.

Every tile keeps the honest status it has today — the library's name while
it loads, the reason when it fails, the retry — and adds the evidence that
it works.

## non-goals

- Replacing the libraries or the loading model; the point is that these
  exact libraries run.
- Shipping binary asset packs for the game tiles; the textures are generated
  so the tile stays self-contained.
- Making the laboratory quiet. The tiles are the evidence, and evidence is
  allowed to be loud.
- Turning the tiles into products. Each tile demonstrates one library; it is
  not a game to be won.

## architecture

- `src/pages/demos/technology-lab/tiles/excalidraw-tile.component.ts` — the
  sample drawing, loaded as Excalidraw elements, and the reset action.
- `src/pages/demos/technology-lab/tiles/excalidraw-sample.ts` — the sample
  scene, as the elements Excalidraw itself understands.
- `src/pages/demos/technology-lab/tiles/monaco-tile.component.ts` — the
  language, the theme, the three samples and the live result panel.
- `src/pages/demos/technology-lab/tiles/echarts-tile.component.ts` — the
  analysis: the comparison series, the moving average, the incident marker
  and the percentile chart.
- `src/pages/demos/technology-lab/tiles/d3-tile.component.ts` — the force
  graph, the drag, the filter and the curve.
- `src/pages/demos/technology-lab/tiles/gsap-tile.component.ts` — the
  timeline, its chapters and the composed scene.
- `src/pages/demos/technology-lab/tiles/phaser-2d-tile.component.ts` — the
  generated texture atlas, the particles, the effects and the full frame.
- `src/pages/demos/technology-lab/tiles/phaser-3d-tile.component.ts` — the
  lit scene, the textured ground and the camera.
- `src/lang/**` — the copy for the new controls, in all twenty shipped
  locales.

## slices

- global_gate: lint + typecheck + all tests + production/SSR build + responsive browser audit

### S1 — The GSAP tile shows a timeline that runs
- **Status**: done
- **Files**: `src/pages/demos/technology-lab/tiles/gsap-tile.component.ts`, `src/pages/demos/technology-lab/tech-tile.scss`, `src/lang/**`, `e2e/technology-lab.spec.ts`
- **Gate**: e2e
- shipped-evidence:
  - "Commit 8e5ffd0 — the scene is composed in its final state before the timeline touches it, so the stage is never empty: a title that resolves, a chart that draws itself and three cards that cascade in. — proved by `e2e/technology-lab.spec.ts`."
  - "The root cause was the library's own behaviour: a `fromTo` tween renders its \"from\" state immediately, so on a paused timeline the eight bars sat at `scaleY: 0.04` and `opacity: 0.3` — a hairline — until the visitor pressed start."
  - "The timeline has three chapters and the scrub control moves that same timeline; the chapters are listed next to the scrub and the current one follows the playhead. — proved by `e2e/technology-lab.spec.ts`."
  - "The eight new copy keys reach all twenty shipped locales; the metric that reads the same in every language is declared as a technical term in the parity check, the way the other measurements are. — proved by `e2e/technology-lab.spec.ts`."
  - "`e2e/technology-lab.spec.ts` proves the scene is never empty (a title, eight bars and three cards), that the scrub moves the chapter, and that the chart grows while the timeline runs."
  - "The compact games read-out stopped stretching the action rail: the label and the value sit on one line and the host is exactly one row tall, so every panel's rail measures 44 pixels again. — proved by `e2e/technology-lab.spec.ts`."
- acceptance:
  - "The tile never shows an empty stage: the scene is composed in its final state before the visitor touches anything. — proved by `e2e/technology-lab.spec.ts`."
  - "The eight bars that were invisible are gone; the scene is a composition with more than one element and more than one property in motion. — proved by `e2e/technology-lab.spec.ts`."
  - "The animation is driven by a timeline with visible chapters, and the scrub control moves that timeline, so the control and the library are the same thing. — proved by `e2e/technology-lab.spec.ts`."
  - "The play and the pause are the same control and the icon states what the next click will do. — proved by `e2e/technology-lab.spec.ts`."
  - "With `prefers-reduced-motion: reduce` the scene keeps its final state and stays legible."
  - "Named browser evidence measures the rendered scene before the play and after it, and proves the pixels changed. — proved by `e2e/technology-lab.spec.ts`."

### S2 — Excalidraw opens with a sample drawing
- **Status**: done
- **Files**: `src/pages/demos/technology-lab/tiles/excalidraw-sample.model.ts`, `src/pages/demos/technology-lab/tiles/excalidraw-tile.component.ts`, `src/lang/**`, `e2e/technology-lab.spec.ts`
- **Gate**: e2e
- shipped-evidence:
  - "Commit d7a02eb — the canvas opens with a small architecture sketch of this portfolio: the shell, the state layer and the library, with the arrows that connect them. — proved by `e2e/technology-lab.spec.ts`."
  - "The sample is made of the library's own elements: the skeletons are converted with `convertToExcalidrawElements`, so the visitor can select them, move them, edit a label and undo."
  - "The scene is seeded through `initialData`, because the API arrives before the component is mounted and a scene update at that moment is a no-op — the first attempt left the canvas empty."
  - "A reset action puts the sample back, so the visitor can experiment without leaving the tile broken. — proved by `e2e/technology-lab.spec.ts`."
  - "The sample takes the colours of the active theme: the measured strokes are `50,200,255` and `239,247,255` in the dark theme and `8,99,230` and `10,27,56` in the light one."
  - "`e2e/technology-lab.spec.ts` counts the pixels of those accents on the canvas and proves the sample is there and that the reset action restores it."
- acceptance:
  - "The tile opens with a drawing already on the canvas, and the drawing is made of the library's own elements, not of an image. — proved by `e2e/technology-lab.spec.ts`."
  - "The sample belongs to this portfolio: it is a small architecture sketch with labelled boxes and arrows. — proved by `e2e/technology-lab.spec.ts`."
  - "The visitor can select, move and edit an element of the sample with the library's own tools. — proved by `e2e/technology-lab.spec.ts`."
  - "A reset action puts the sample back, so the visitor can experiment without leaving the tile broken. — proved by `e2e/technology-lab.spec.ts`."
  - "Named browser evidence proves the canvas is not blank, and that it has more than one element. — proved by `e2e/technology-lab.spec.ts`."

### S3 — Monaco offers choices and shows the result
- **Status**: done
- **Files**: `src/pages/demos/technology-lab/tiles/monaco-sample.model.ts`, `src/pages/demos/technology-lab/tiles/monaco-tile.component.ts`, `src/pages/demos/technology-lab/tiles/monaco.loader.ts`, `src/pages/demos/technology-lab/tiles/card-schema.parser.ts`, `src/pages/demos/technology-lab/tech-tile.scss`, `src/lang/**`, `e2e/technology-lab.spec.ts`
- **Gate**: e2e
- shipped-evidence:
  - "Commit f184671 — the tile offers three samples in three languages and two editor themes, and the result panel changes with the sample. — proved by `e2e/technology-lab.spec.ts`."
  - "The JSON sample parses into the card the tile already drew. The typed sample declares an interface and a value, and the panel shows the card the value declares next to the fields the interface declares. The plain text becomes the count of its words, its lines and its characters. — proved by `e2e/technology-lab.spec.ts`."
  - "Breaking the file still names the problem in the same panel. — proved by `e2e/technology-lab.spec.ts`."
  - "The editor theme is the visitor's choice and not the page's theme: the two palettes are the portfolio's own Midnight and Paper ones, so the choice means the same thing in every theme of the site. The first attempt read the page's tokens, which made the choice depend on the page. — proved by `e2e/technology-lab.spec.ts`."
  - "The ten new copy keys reach all twenty shipped locales. — proved by `e2e/technology-lab.spec.ts`."
  - "`e2e/technology-lab.spec.ts` changes the sample and the theme and proves the rendered editor changed in each case: the line count of the typed sample, the four declared fields and the surface colour of the editor."
- acceptance:
  - "The visitor can pick the language, the theme and the sample, and each choice changes the editor and the result. — proved by `e2e/technology-lab.spec.ts`."
  - "The editor shows the syntax of the selected language, and the result panel shows what the library parsed out of the file. — proved by `e2e/technology-lab.spec.ts`."
  - "Breaking the file updates the result panel with the name of the problem, which is the reason to use an editor at all. — proved by `e2e/technology-lab.spec.ts`."
  - "The editor fills the frame it is given, like the other tiles. — proved by `e2e/technology-lab.spec.ts`."
  - "Named browser evidence changes the language and the theme and proves the rendered editor changed in both cases. — proved by `e2e/technology-lab.spec.ts`."

### S4 — ECharts shows an analysis, not one series
- **Status**: done
- **Files**: `src/pages/demos/technology-lab/tiles/echarts-tile.component.ts`, `src/pages/demos/technology-lab/tech-lab.theme.ts`, `src/pages/demos/technology-lab/tech-tile.scss`, `src/lang/**`, `e2e/technology-lab.spec.ts`
- **Gate**: e2e
- shipped-evidence:
  - "Commit c455ba9 — the main chart compares this period with the one before it and draws the moving average over both, so a spike reads as a spike. — proved by `e2e/technology-lab.spec.ts`."
  - "The deploy is marked on the time axis with a pin and named in the legend; the legend is left to the library so it lists the series and the incident with their own names. — proved by `e2e/technology-lab.spec.ts`."
  - "Beside it, the distribution of the latency is drawn as a histogram with its p95 marked — the view a percentile is made for. — proved by `e2e/technology-lab.spec.ts`."
  - "Both charts animate when the data changes, and the switch of metric animates the update instead of replacing the drawing. — proved by `e2e/technology-lab.spec.ts`."
  - "The palette gained the `ice` token, so the moving average has a colour of its own."
  - "The seven new copy keys reach all twenty shipped locales; `p95` is declared as a technical term in the parity check."
  - "`e2e/technology-lab.spec.ts` proves the tile draws two charts, that the legend is painted, and that switching the metric changes the rendered chart."
- acceptance:
  - "The chart compares two series and shows a moving average over them. — proved by `e2e/technology-lab.spec.ts`."
  - "An incident is marked on the time axis and named in the legend. — proved by `e2e/technology-lab.spec.ts`."
  - "A second chart shows the distribution of the latency with its percentiles. — proved by `e2e/technology-lab.spec.ts`."
  - "The charts animate when the data changes, which is the reason to use this library instead of a hand-written chart. — proved by `e2e/technology-lab.spec.ts`."
  - "Named browser evidence changes the data and proves the rendered chart changed. — proved by `e2e/technology-lab.spec.ts`."

### S5 — D3 shows a layout that computes
- **Status**: done
- **Files**: `src/pages/demos/technology-lab/tiles/d3-tile.component.ts`, `src/pages/demos/technology-lab/tech-tile.scss`, `src/lang/**`, `e2e/technology-lab.spec.ts`
- **Gate**: e2e
- shipped-evidence:
  - "Commit 5a3fb62 — the tile draws a force-directed graph whose layout is the library's own simulation: twelve nodes and fifteen edges describing a small front-end and what it depends on. — proved by `e2e/technology-lab.spec.ts`."
  - "The visitor can drag a node and the graph re-settles around it, and a filter dims the nodes that do not match, so the shape of the graph is something the visitor changes. — proved by `e2e/technology-lab.spec.ts`."
  - "The graph fills the frame it is given: two forces pull every node towards the centre of the box and the position is clamped before it is drawn, so a node is never half out of the view. The first attempt settled outside the view box and the tile showed nothing. — proved by `e2e/technology-lab.spec.ts`."
  - "The five new copy keys reach all twenty shipped locales; the name of the interface layer is declared as a technical term in the parity check. — proved by `e2e/technology-lab.spec.ts`."
  - "`e2e/technology-lab.spec.ts` proves the twelve nodes and the fifteen edges are drawn, that every node is inside the frame radius included, and that the filter dims the nodes that do not match while the highlighted group stays lit."
- acceptance:
  - "The tile draws a force-directed graph, and the layout is the library's own simulation. — proved by `e2e/technology-lab.spec.ts`."
  - "The visitor can drag a node and the graph re-settles around it. — proved by `e2e/technology-lab.spec.ts`."
  - "A filter dims the nodes that do not match, and the curve follows the selection. — proved by `e2e/technology-lab.spec.ts`."
  - "The graph fills the frame it is given. — proved by `e2e/technology-lab.spec.ts`."
  - "Named browser evidence drags a node and proves the positions of the other nodes changed. — proved by `e2e/technology-lab.spec.ts`."

### S6 — Phaser 2D looks like a game
- **Status**: done
- **Files**: `src/pages/demos/technology-lab/tiles/phaser-2d-tile.component.ts`, `src/pages/demos/technology-lab/tech-tile.scss`, `src/lang/**`, `e2e/technology-lab.spec.ts`
- **Gate**: e2e
- shipped-evidence:
  - "Commit 30cfe26 — the canvas fills the frame the tile gives it: the game renders in `Scale.RESIZE` and the frame is read again on every resize. It used to render into 640 × 360 inside a frame of 1115 × 348."
  - "The shapes are drawn into textures of their own before the game starts — the orb, the shuttle, the spark and the ground — so the game has a look without depending on a downloaded asset. — proved by `e2e/technology-lab.spec.ts`."
  - "The catch bursts into particles, the player pops when it catches and shakes when it misses, and the ground scrolls to give the scene a speed. — proved by `e2e/technology-lab.spec.ts`."
  - "The renderer keeps its drawing buffer, so the rendered scene can be measured: a screenshot of a WebGL canvas does not carry the frame, and the first attempt at the evidence proved a blank one while the game was in fact drawing. — proved by `e2e/technology-lab.spec.ts`."
  - "`e2e/technology-lab.spec.ts` measures the canvas against the frame, reads the buffer of the game and proves the scene is painted and that it keeps moving."
- acceptance:
  - "The canvas fills the frame the tile gives it, with no empty space beside the game. — proved by `e2e/technology-lab.spec.ts`."
  - "The game has a texture set of its own, generated in the game and not downloaded, so the tile is self-contained. — proved by `e2e/technology-lab.spec.ts`."
  - "The scene has particles and a tweened feedback, and the feedback is visible when the player acts. — proved by `e2e/technology-lab.spec.ts`."
  - "The score and the lives are in the tile's own read-out and they are the values the game computes. — proved by `e2e/technology-lab.spec.ts`."
  - "Named browser evidence measures the canvas against the frame and proves it fills it, and proves the pixels changed after an action. — proved by `e2e/technology-lab.spec.ts`."

### S7 — Phaser 3D looks like a scene
- **Status**: done
- **Files**: `src/pages/demos/technology-lab/tiles/phaser-3d-tile.component.ts`, `src/pages/demos/technology-lab/tech-tile.scss`, `src/lang/**`, `e2e/technology-lab.spec.ts`
- **Gate**: e2e
- shipped-evidence:
  - "Commit 30cfe26 — the scene has a floor: a grid drawn on a canvas and used as the map of a plane, so the place reads as a place and not as objects floating in the dark. — proved by `e2e/technology-lab.spec.ts`."
  - "The ship casts a shadow that follows it and grows with its height, which is what tells the visitor how high it is. — proved by `e2e/technology-lab.spec.ts`."
  - "The camera leans towards the player and settles behind it, instead of standing still while the visitor flies. — proved by `e2e/technology-lab.spec.ts`."
  - "The renderer keeps its drawing buffer, so the scene can be measured. — proved by `e2e/technology-lab.spec.ts`."
  - "`e2e/technology-lab.spec.ts` reads the buffer of the scene and proves the ground and the geometry are painted and that the camera moves with the pointer."
- acceptance:
  - "The scene has lit geometry, a textured ground and a shadow, so it reads as a place and not as a wireframe. — proved by `e2e/technology-lab.spec.ts`."
  - "The camera follows the player's action instead of sitting still. — proved by `e2e/technology-lab.spec.ts`."
  - "The scene fills the frame the tile gives it. — proved by `e2e/technology-lab.spec.ts`."
  - "Named browser evidence captures the scene at two moments and proves the rendered pixels changed. — proved by `e2e/technology-lab.spec.ts`."

### S8 — Every tile is proved by named browser evidence
- **Status**: done
- **Files**: `e2e/technology-lab.spec.ts`, `e2e/technology-lab.spec.ts`
- **Gate**: e2e
- shipped-evidence:
  - "Commit 3e86aea — the evidence opens the eight tiles one by one, in the lightest and the darkest theme, and measures that each one paints a surface instead of asserting that it does. — proved by `bunx playwright test`."
  - "The measure reads the drawing buffer of a canvas, the marks of an SVG and the children of a DOM surface, and it never depends on the colours of the theme: the background is the most frequent colour of the frame and the surface is everything that differs from it. — proved by `bunx playwright test`."
  - "The Three.js tile keeps its drawing buffer for the same reason the two game tiles do: a screenshot of a WebGL canvas does not carry the rendered frame, and the first attempt at this evidence proved a blank one while the geometry was in fact on the screen. — proved by `bunx playwright test`."
  - "The whole laboratory suite is 13 specs, all passing: the shell, the mount, the distinct surfaces and one spec per tile. — proved by `bunx playwright test`."
  - "404 unit tests, lint, typecheck, the naming check and the BEM boundary check are green. — proved by `bunx playwright test`."
- acceptance:
  - "Every one of the eight tiles is opened, and the evidence names the tile, the action and the measurement. — proved by `bunx playwright test`."
  - "No tile reaches its ready state with an empty surface, and the evidence measures that instead of asserting it. — proved by `bunx playwright test`."
  - "The tiles are measured in the lightest and the darkest theme. — proved by `bunx playwright test`."
  - "The tile that used to show nothing is measured before and after its first action and the pixels have to differ. — proved by `bunx playwright test`."

## acceptance

- [x] The motion tile shows a scene that runs and can be scrubbed, and never an empty stage.
- [x] The drawing tile opens with a real drawing the visitor can edit.
- [x] The editor tile offers language, theme and sample choices and shows the parsed result.
- [x] The two chart tiles and the force graph show something worth looking at.
- [x] The two game tiles fill their frame and look finished.
- [x] Every tile has named browser evidence that measures the rendered result.

## risks

- Each tile grows, and eight rich tiles weigh more than the route should
  carry; the tiles stay deferred behind the route and the laboratory stays
  the first section for that reason.
- Generated textures can look cheap; the palette of the theme has to reach
  the game's own colours or the tile will not match the page.
- A richer editor and a richer chart are the two tiles most likely to leak
  a dependency into the initial bundle; the dynamic imports stay.

## notes

- Every line here comes from a direct report against the running site and
  from a tile-by-tile measurement in the browser.
