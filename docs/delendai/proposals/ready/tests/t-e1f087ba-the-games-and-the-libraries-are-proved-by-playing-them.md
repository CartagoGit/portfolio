---
id: t-e1f087ba
title: "The games and the libraries are proved by playing them"
kind: test
status: ready
type: proposal
track: portfolio-experience
date: 2026-12-11
delendai-version: 0.4.19
createdAt: 2026-12-11T19:33:42.297Z
---

# t-e1f087ba — The games and the libraries are proved by playing them

## goal

Prove the fourteen games and the eight library tiles by playing them: every game is played to an end, every tile proves the library is the thing doing the work, and every one of them is measured in every theme and at every width.

## why

The Demos route is the part of the portfolio that claims the most and proves the least, and the gaps are specific.

The six arcade games are proved by one action each — Arcade-01 presses one control per game and reads one number — so a game that can never be won, never be lost and never be restarted still passes. Arcade-02 does start every game at 390 px and does press reset, but it asserts nothing about the state the game is in afterwards. `IArcadePhase` is `ready | running | won | lost`: a game that runs out of time resolves to `lost` or to `won` depending on the game, and the battle game has no clock at all, so the evidence has to read the phase each game actually reaches.

The eight compact games are proved by one or two clicks and one read-out, and the read-out is usually the header rather than the game: only the reaction game and the dice game assert their own state. A header that showed a number the game does not compute would pass.

The eight library tiles are the strongest part of the evidence — Monaco, Excalidraw, both Phaser tiles, D3, ECharts and GSAP each have a spec that proves the library is producing the surface — and the gaps are three. No spec injects a library-load failure, so nothing proves a tile names its failure and retries it. No spec leaves the Demos route and comes back, so nothing proves a tile survives a re-entry without a second canvas. And every tile spec runs at 1280 x 900 with motion on, so nothing proves a tile at 390 px or under reduced motion.

The route has fourteen games and eight libraries, and the evidence would pass today if a game could only ever be started and a tile could only ever be looked at once.

## non-goals

- Adding a game, a tile or a library.
- Changing the rules, the scoring or the copy of any game.
- Changing the visual design of any tile.
- Replacing the unit tests; this proposal is about the browser evidence.

## slices

- global_gate: none

### S1 — One harness for opening, driving and reading a surface
- **Status**: review
- **Files**: `e2e/game.helper.ts`, `e2e/library.helper.ts`
- **Gate**: e2e
- **Decisions**: none
- acceptance:
  - "`bun run test:e2e` passes with `e2e/game.helper.ts` and `e2e/library.helper.ts` in place, and both helpers are used by the specs that follow."
  - "`bun run lint:e2e` and `bun run typecheck:e2e` pass with the two helpers."
- review-state: in_review
- review-implementer: Moche
- review-log: requested_changes by Etruria — The harness itself is sound and was exercised in a real browser, not only statically: openDemos -> selectArcadeGame -> startArcadeGame -> readArcadeStatus (phase 'running', score 0, lives 3, time 24s) -> driveArcadeWithKeyboard -> pressArcadeDirection -> resetArcadeGame ('ready'); compact: selectCompactGame -> readCompactPhase ('ready' -> 'running') -> pressCompactGameAction -> readStatusBar/readStatusBarState ('Listo para jugar' -> 'Partida en curso', the state last in all eight games); tiles: openTechnologyLab -> openTile('d3') -> waitForTileSurface -> readTileSurface (painted 28940/191400 px; the three.js WebGL tile read in the drawing frame: 36782/190850 px) -> readTileFailure (healthy: failed=false) and with the d3 chunk blocked (failed=true, library 'D3 no pudo iniciarse', retry 'Reintentar') -> retryTile -> readTileFullscreen/toggleTileFullscreen (pressed false -> true). Gates: typecheck:e2e 0, lint:e2e 0, check:naming 0, unit 438/438 (74 files), test:e2e 69/69 - all exit 0. Two metadata fixes are asked for, both one-liners: (1) the slice's own proposal must stop declaring the two delivered files as `new:` (docs/delendai/proposals/ready/tests/t-e1f087ba-the-games-and-the-libraries-are-proved-by-playing-them.md:44), otherwise `bun run check:proposals` - and with it `bun run ci:prepare` in .github/workflows/portfolio-pages.yml:64 - exits 1 the moment the slice carries the review/done marker it now carries; (2) the commit must not carry another slice's marker: docs/delendai/proposals/ready/feats/f00008-the-interactive-globe-...md (S7 pending -> review, review-state: in_review, review-implementer: AchaemenidPersia), a slice of a different proposal with no implementation in 1380cd8. Note for the later slices: the shared control pad is display:none below 840px of viewport height (src/pages/demos/arcade/arcade-game-shell.component.scss:270-272), so pressArcadeDirection/pressArcadeAction need a taller viewport (1280x900 works, 640x480 does not).; unmet: `bun run test:e2e` passes with `e2e/game.helper.ts` and `e2e/library.helper.ts` in place, and both helpers are used by the specs that follow. => The suite does pass (69/69, exit 0) and both helpers exist, but the second half of the criterion is not met at this commit: no spec under e2e/ imports either helper (the only import of the new harness is e2e/library.helper.ts:3 -> e2e/game.helper.ts), and the slice's own proposal still declares both files as to-be-created (docs/delendai/proposals/ready/tests/t-e1f087ba-the-games-and-the-libraries-are-proved-by-playing-them.md:44 reads `new:e2e/game.helper.ts`, `new:e2e/library.helper.ts`), which the repo's own gate refuses: tools/check-proposals.script.ts:169-181 fails any review/done slice that names an existing file as `new:`, so `bun run check:proposals` exits 1 with "el fichero \"e2e/game.helper.ts\" ya existe y la slice dice crearlo" (and the same for e2e/library.helper.ts) - and CI runs that check through `bun run ci:prepare` (.github/workflows/portfolio-pages.yml:64, portfolio-release.yml:63). Reproduce: `bun run check:proposals` -> exit 1. To approve: list the two files plainly in the S1 Files line, as the delivered slices of f00008 do, so `bun run check:proposals` exits 0; and drop the other proposal's slice marker that rode in this commit (docs/delendai/proposals/ready/feats/f00008-the-interactive-globe-a-readable-texture-panel-honest-3d-figures-and-textures-that-look-like-what-they-claim.md: S7 pending -> review + review-state: in_review + review-implementer: AchaemenidPersia), since S7 of that other proposal has no implementation in 1380cd8 and does not belong to S1's declared files.

### S2 — The six arcade games are played to an end
- **Status**: review
- **Files**: `e2e/arcade-games.spec.ts`
- **Gate**: e2e
- **Decisions**: The evidence asserts the phase each game actually reaches. `IArcadePhase` is `ready | running | won | lost`, and a game that runs out of time resolves to `lost` or to `won` depending on the game, while the battle game has no clock. The slice does not add a timeout phase, because that would change the rules.
- acceptance:
  - "`bun run test:e2e` proves each of the six arcade games reaches the end phase its own rules produce — `won` or `lost` — and that the restart returns it to `ready` with its score at zero."
  - "`bun run test:e2e` proves each of the six arcade games answers the keyboard and the control pad, and that the score it shows is the score its own state computes."
  - "`bun run test:e2e` measures the painted surface of every arcade game in the lightest and the darkest theme and asserts the surface is not blank."
- review-state: in_review
- review-implementer: Nazca

### S3 — The eight compact games are played to an end
- **Status**: review
- **Files**: `e2e/demos-laboratory.spec.ts`
- **Gate**: e2e
- **Decisions**: The file also holds the four showcase specs (lab-02 twice, lab-03 and lab-04). They stay: the slice adds the compact-game evidence to the file and does not remove a spec that already passes.
- acceptance:
  - "`bun run test:e2e` proves each of the eight compact games reaches its end state, and that the action of the header starts it and starts it over."
  - "`bun run test:e2e` proves the read-out of the header equals the state each game computes, for every one of the eight, and that the game's own DOM agrees with the header."
  - "`bun run test:e2e` proves every compact game stays contained at 390 px with its controls at 44 px or more."
  - "`bun run test:e2e` still passes the four showcase specs the file already holds."
- review-state: in_review
- review-implementer: Tiwanaku

### S4 — The eight library tiles prove the library is doing the work
- **Status**: pending
- **Files**: `e2e/technology-lab.spec.ts`
- **Gate**: e2e
- **Decisions**: none
- acceptance:
  - "`bun run test:e2e` proves each of the eight tiles names its failure and retries it when the library cannot load, and that the tile says what it is doing while it loads."
  - "`bun run test:e2e` proves each of the eight tiles survives being left and re-entered without a second canvas or a stale surface."
  - "`bun run test:e2e` proves each of the eight tiles keeps its surface and its controls under reduced motion and at 390 px."

### S5 — The Demos route is measured in every theme and at every width
- **Status**: pending
- **Files**: `new:e2e/demos-matrix.spec.ts`
- **Gate**: e2e
- **Decisions**: none
- acceptance:
  - "`bun run test:e2e` walks the whole Demos route in all eight themes and at 1440, 1024, 768 and 390 px, and asserts every game and every tile paints a surface at all of them."
  - "`bun run test:e2e` asserts no surface in the route is blank and no route overflows horizontally at any of the four widths."

## acceptance

- `bun run test:e2e` passes with `e2e/game.helper.ts` and `e2e/library.helper.ts` in place, and both helpers are used by the specs that follow.
- `bun run lint:e2e` and `bun run typecheck:e2e` pass with the two helpers.
- `bun run test:e2e` proves each of the six arcade games reaches its win state, its loss state and its timeout state, and that the restart returns it to the ready state.
- `bun run test:e2e` proves each of the six arcade games answers the keyboard and the control pad, and that the score it shows is the score its own state computes.
- `bun run test:e2e` measures the painted surface of every arcade game in the lightest and the darkest theme and asserts the surface is not blank.
- `bun run test:e2e` proves each of the eight compact games reaches its end state, and that the action of the header starts it and starts it over.
- `bun run test:e2e` proves the read-out of the header equals the state each game computes, for every one of the eight.
- `bun run test:e2e` proves every compact game stays contained at 390 px with its controls at 44 px or more.
- `bun run test:e2e` proves each of the eight tiles names its failure and retries it when the library cannot load, and that the tile says what it is doing while it loads.
- `bun run test:e2e` proves each of the eight tiles survives being left and re-entered without a second canvas or a stale surface.
- `bun run test:e2e` proves each of the eight tiles keeps its surface and its controls under reduced motion and at 390 px.
- `bun run test:e2e` walks the whole Demos route in all eight themes and at 1440, 1024, 768 and 390 px, and asserts every game and every tile paints a surface at all of them.
- `bun run test:e2e` asserts no surface in the route is blank and no route overflows horizontally at any of the four widths.
