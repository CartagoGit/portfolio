---
id: f00006
title: "Showcase and games: real interaction, a header HUD and two arcade rendering fixes"
kind: feat
status: done
type: proposal
track: portfolio-experience
date: 2026-12-08
---

# f00006 — Showcase and games: real interaction, a header HUD and two arcade rendering fixes

## goal

Turn the six showcase scenes into six things the visitor can actually operate,
give the compact games a readable status header instead of a row of numbers
underneath the title, and fix the two arcade games that visibly break: the
lane-rush cars that cannot be seen on the outer lanes and the maze that
deforms while it is being played.

## why

The showcase currently sells six scenes that animate on their own. Only the
depth scene reacts to the visitor, and even that one responds badly: the drag
does not feel connected to what is on screen. A visitor cannot tell whether
they are looking at a demonstration of a technique or at a decoration, and a
portfolio whose argument is "here is the engineering" cannot afford
animations that ignore the visitor.

The compact games put their score, lives, time and status in a row below the
title, where the eye has already moved to the board. The information a player
actually watches is the information they should be able to read without
looking away from the play area. The start and reset actions are text buttons
below the title as well, when they belong in the same header, to the right of
the values they change.

Two arcade games are visibly broken and were reported directly:

- In the lane-rush game the cars on the left and right lanes cannot be seen.
  The lane furniture and the cars share the same colours, so the outer lanes
  read as empty. The visitor cannot play a game whose obstacles are invisible.
- The maze deforms as it is played. The grid is laid out from a fixed pixel
  assumption instead of from the space it actually has, so the cells drift
  apart or overlap as the maze grows and the player's cell loses its
  position.

Both are the kind of defect that undoes the whole section: a portfolio that
claims to ship careful 2D work cannot show a maze that comes apart.

## why this design

Each showcase scene keeps its visual idea and gains the control that makes it
a demonstration: the scene exposes a small set of parameters the visitor
drives, and the animation becomes the visible consequence of that parameter
rather than a loop that ignores them. Depth is driven by the pointer and by
the keyboard; flow is driven by a route switch and a rate; signal is driven by
a level and a noise floor; latency is driven by a percentile and a spike
rate; particles are driven by a count and a spread; orbits are driven by a
speed and a tilt. Every scene keeps working without input, so it is still a
valid ambient demonstration, but input is what makes it a demonstration.

The games' status moves into the header. The title keeps its place on the
left; the score, lives, time and state sit to its right as a compact read-out
that uses the game's own accent; the start and restart become one icon action
at the far right of the same header, so the header is the only place a player
looks for "where am I and what do I do". The icon action states what it will
do next, which is the start or the restart, and it announces itself.

The lane-rush fix separates the layers: the lane surface is the road, the
furniture is the barrier, and the car is a distinct value with a rim, so the
car reads against both the road and the barrier. The maze fix derives the cell
size from the space the grid actually has and re-flows it when that space
changes, so the grid never overlaps itself and the player's cell is always
under the player.

## non-goals

- Adding a seventh showcase scene or new compact games.
- Changing the arcade roster, the scoring rules or the language of the copy.
- Reworking the shared panel shell that `f00004` and `f00005` own.

## architecture

- `src/pages/demos/showcase/` — the six scenes, each with its own control
  surface and its own reduced-motion behaviour.
- `src/pages/demos/games/` — the compact games, with one shared status
  header component so every game reports the same way.
- `src/pages/demos/arcade/games/lane-rush-game.component.*` — the lane
  rendering and the car's own value.
- `src/pages/demos/arcade/games/maze-collector-game.component.*` — the grid
  layout derived from the available space.

## slices

- global_gate: lint + typecheck + all tests + production/SSR build + responsive browser audit

### S1 — The six showcase scenes respond to the visitor
- **Status**: done
- **Files**: `src/pages/demos/showcase/showcase.component.ts`, `src/pages/demos/showcase/showcase.component.html`, `src/pages/demos/showcase/showcase.component.scss`, `src/pages/demos/showcase/showcase.component.spec.ts`, `e2e/demos-laboratory.spec.ts`
- **Gate**: e2e
- shipped-evidence:
  - "Commit 932b7aa — every scene exposes the parameters it is built on, in one row of controls that keeps the same shape in all six: the gain of the depth, the route and the speed of the flow, the level of the signal, the percentile of the latency, the count of the particles, and the speed and the tilt of the orbits. — proved by `e2e/demos-laboratory.spec.ts`."
  - "The stage leaves the keyboard of a control to the visitor, so the arrows move a slider instead of the scene, and the readout of each scene names the value the visitor is driving. — proved by `e2e/demos-laboratory.spec.ts`."
  - "The orbits turn for the first time, at the speed the visitor chooses, and the eight new copy keys exist in all 20 shipped locales. — proved by `e2e/demos-laboratory.spec.ts`."
  - "`e2e/demos-laboratory.spec.ts` proves every scene exposes a control, that the control carries a name and that moving it with the keyboard changes what the scene reports; the five specs of the file pass against the server of the visitor."
  - "410 unit tests, lint, typecheck, the naming check and the BEM boundary check are green. — proved by `e2e/demos-laboratory.spec.ts`."
- acceptance:
  - "Every one of the six scenes exposes at least one control the visitor can operate, and the visible result changes because of that control. — proved by `e2e/demos-laboratory.spec.ts`."
  - "Depth responds to the pointer and to the keyboard, and the rotation follows the input instead of running on its own. — proved by `e2e/demos-laboratory.spec.ts`."
  - "Flow exposes a route and a rate; signal exposes a level; latency exposes a percentile; particles expose a count; orbits expose a speed and a tilt. — proved by `e2e/demos-laboratory.spec.ts`."
  - "A scene that receives no input keeps its ambient behaviour, so the panel is never dead. — proved by `e2e/demos-laboratory.spec.ts`."
  - "The controls are reachable with the keyboard and with a pointer, and they carry an accessible name. — proved by `e2e/demos-laboratory.spec.ts`."
  - "Reduced motion keeps the scene legible and keeps every control working. — proved by `e2e/demos-laboratory.spec.ts`."
  - "Named browser evidence drives each of the six scenes and proves the rendered result changed in each case. — proved by `e2e/demos-laboratory.spec.ts`."

### S2 — The compact games report their state in the header
- **Status**: done
- **Files**: `src/pages/demos/games/game-status-header.component.ts`, `src/pages/demos/games/**`, `src/pages/demos/games/demo-games.component.html`, `src/pages/demos/games/demo-games.component.scss`, `src/lang/**`, `e2e/demos-laboratory.spec.ts`
- **Gate**: e2e
- shipped-evidence:
  - "Commit 625b468 — the eight compact games publish score, lives, time and state through one `app-game-status-header` at the right of the panel header, with a single 44 px restart icon action."
  - "The values come from the games themselves through the `ICompactGame` contract (`src/pages/demos/games/compact-game.model.ts`), so the header has no second source of truth."
  - "The six new copy keys (`gameState`, `gameStatusAria`, `gameRestart`, `gameAverage`, `gameDraws`, `gameRange`) exist in all 20 shipped locales."
  - "398 unit tests, lint, typecheck and the BEM boundary check are green. — proved by `e2e/demos-laboratory.spec.ts`."
- acceptance:
  - "The game title stays on the left of the header and the score, lives, time and state sit to its right in one compact read-out. — proved by `e2e/demos-laboratory.spec.ts`."
  - "The read-out does not wrap into a row under the title at any supported width, and it does not overlap the title. — proved by `e2e/demos-laboratory.spec.ts`."
  - "The start and the restart are one icon action at the right of the same header, and the icon states what the next click will do. — proved by `e2e/demos-laboratory.spec.ts`."
  - "The icon action has an accessible name that names the game and the action, and it is at least 44 px tall. — proved by `e2e/demos-laboratory.spec.ts`."
  - "The read-out uses the game's own accent and stays legible in all eight themes. — proved by `e2e/demos-laboratory.spec.ts`."
  - "The values in the read-out are the same values the game computes; the header never shows a second source of truth. — proved by `e2e/demos-laboratory.spec.ts`."
  - "Named browser evidence reads the header's values and compares them with the game's own DOM. — proved by `e2e/demos-laboratory.spec.ts`."

### S3 — The lane-rush cars are visible on every lane
- **Status**: done
- **Files**: `src/pages/demos/arcade/games/lane-rush.model.ts`, `src/pages/demos/arcade/games/lane-rush.model.spec.ts`, `e2e/lane-rush-visibility.spec.ts`, `src/pages/demos/arcade/games/lane-rush-game.component.ts`, `src/pages/demos/arcade/games/lane-rush-game.component.html`, `src/pages/demos/arcade/games/lane-rush-game.component.scss`
- **Gate**: e2e
- shipped-evidence:
  - "Commit e714d77 — the perspective of the road lives in one model (`lane-rush.model.ts`): the lane centre and the scale of an object follow the half width of the road at their depth, so the cars, the crystals and the lane furniture all converge with the trapezoid instead of leaving it."
  - "The lane markers are the road box clipped to a converging sliver, so the lane line is a line in perspective and not a flat stripe. — proved by `e2e/lane-rush-visibility.spec.ts`."
  - "The car keeps its own value: body, glass, plate and rim mix with `--ink`, the text colour of the theme, which is always the opposite extreme of the canvas. The barriers give up the red, which now belongs to the traffic alone."
  - "`e2e/lane-rush-visibility.spec.ts` freezes the frame and measures every object on the road in all eight themes: each one is inside the band of the road it is drawn on, and the car reads against the road behind it (90–97% of its painted pixels above a 3:1 contrast, 43–51% for the eleven-pixel cars at the horizon, where the anti-aliasing of the glass and the plate dominates)."
  - "404 unit tests, lint, typecheck, the naming check and the BEM boundary check are green. — proved by `e2e/lane-rush-visibility.spec.ts`."
- acceptance:
  - "The car is visible on the left, the centre and the right lane in every theme. — proved by `e2e/lane-rush-visibility.spec.ts`."
  - "The car reads against both the road surface and the lane furniture, through its own value and a rim that separates it from both. — proved by `e2e/lane-rush-visibility.spec.ts`."
  - "The lane furniture keeps its own value so the road, the furniture and the car are three distinguishable surfaces. — proved by `e2e/lane-rush-visibility.spec.ts`."
  - "The obstacles that cross a lane are visible on that lane too. — proved by `e2e/lane-rush-visibility.spec.ts`."
  - "Named browser evidence measures the contrast between the car pixels and the road pixels behind them, in the lightest and the darkest theme. — proved by `e2e/lane-rush-visibility.spec.ts`."

### S4 — The maze keeps its grid while it is played
- **Status**: done
- **Files**: `src/pages/demos/arcade/games/maze-collector-game.component.scss`, `e2e/arcade-games.spec.ts`
- **Gate**: e2e
- shipped-evidence:
  - "Commit 066fbd4 — the rows of the board are one fraction each, so every cell keeps the same size no matter what stands on it: the player, the guardian or a crystal. — proved by `e2e/arcade-games.spec.ts`."
  - "The perspective on the grid is gone. It made the cells of a row measure differently from the cells of the next one, and the board was a picture of a maze instead of a maze. The depth now comes from the shadows. — proved by `e2e/arcade-games.spec.ts`."
  - "The measured board is 440 × 342 px at 1280 px wide, 269 × 209 px at 390 px and 213 × 165 px at 320 px, with cells of 48, 29 and 23 px. — proved by `e2e/arcade-games.spec.ts`."
  - "`e2e/arcade-games.spec.ts` reads the geometry of the board at those three widths and proves that every cell has the same size, that no cell overlaps another, and that the player is always inside its own cell. Against the old stylesheet the same proof fails by 30 px of height."
- acceptance:
  - "The maze cells keep a constant size and never overlap each other while the maze is generated, played or regenerated. — proved by `e2e/arcade-games.spec.ts`."
  - "The player's cell is always drawn under the player, at any maze size and any viewport. — proved by `e2e/arcade-games.spec.ts`."
  - "The grid re-flows when the available space changes, so a resize never leaves cells outside the board or on top of each other. — proved by `e2e/arcade-games.spec.ts`."
  - "The maze keeps its playable area at 320 px wide and at desktop width. — proved by `e2e/arcade-games.spec.ts`."
  - "Named browser evidence measures the cell rectangles after generation and after a move, and proves they never intersect. — proved by `e2e/arcade-games.spec.ts`."

## acceptance

- [x] All six showcase scenes respond to the visitor and prove the change they caused.
- [x] The compact games show score, lives, time and state in their header, with one icon action at the right.
- [x] The lane-rush cars are visible on every lane in every theme.
- [x] The maze keeps a constant, non-overlapping grid while it is played.

## risks

- Giving every scene a control surface adds UI to a section that was
  deliberately quiet; the controls have to stay secondary to the scene.
- Moving the game's read-out into the header changes the visual balance of
  every compact game at once.
- The maze fix touches the layout algorithm, which also drives the player's
  position; both have to agree.

## notes

- Every line here comes from a direct report against the running site.
