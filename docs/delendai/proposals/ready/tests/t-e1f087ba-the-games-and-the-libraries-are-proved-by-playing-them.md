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
shipped-in:
  - "33f8f41"
  - "c37a864"
  - "376bc9d"
  - "d35857e"
  - "f345325"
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
- **Status**: done
- **Files**: `e2e/game.helper.ts`, `e2e/library.helper.ts`
- **Gate**: e2e
- **Decisions**: none
- acceptance:
  - "`bun run test:e2e` passes with `e2e/game.helper.ts` and `e2e/library.helper.ts` in place, and both helpers are used by the specs that follow."
  - "`bun run lint:e2e` and `bun run typecheck:e2e` pass with the two helpers."
- review-state: done
- review-implementer: Moche
- review-reviewer: Kushan
- review-log: requested_changes by Etruria — The harness itself is sound and was exercised in a real browser, not only statically: openDemos -> selectArcadeGame -> startArcadeGame -> readArcadeStatus (phase 'running', score 0, lives 3, time 24s) -> driveArcadeWithKeyboard -> pressArcadeDirection -> resetArcadeGame ('ready'); compact: selectCompactGame -> readCompactPhase ('ready' -> 'running') -> pressCompactGameAction -> readStatusBar/readStatusBarState ('Listo para jugar' -> 'Partida en curso', the state last in all eight games); tiles: openTechnologyLab -> openTile('d3') -> waitForTileSurface -> readTileSurface (painted 28940/191400 px; the three.js WebGL tile read in the drawing frame: 36782/190850 px) -> readTileFailure (healthy: failed=false) and with the d3 chunk blocked (failed=true, library 'D3 no pudo iniciarse', retry 'Reintentar') -> retryTile -> readTileFullscreen/toggleTileFullscreen (pressed false -> true). Gates: typecheck:e2e 0, lint:e2e 0, check:naming 0, unit 438/438 (74 files), test:e2e 69/69 - all exit 0. Two metadata fixes are asked for, both one-liners: (1) the slice's own proposal must stop declaring the two delivered files as `new:` (docs/delendai/proposals/ready/tests/t-e1f087ba-the-games-and-the-libraries-are-proved-by-playing-them.md:44), otherwise `bun run check:proposals` - and with it `bun run ci:prepare` in .github/workflows/portfolio-pages.yml:64 - exits 1 the moment the slice carries the review/done marker it now carries; (2) the commit must not carry another slice's marker: docs/delendai/proposals/ready/feats/f00008-the-interactive-globe-...md (S7 pending -> review, review-state: in_review, review-implementer: AchaemenidPersia), a slice of a different proposal with no implementation in 1380cd8. Note for the later slices: the shared control pad is display:none below 840px of viewport height (src/pages/demos/arcade/arcade-game-shell.component.scss:270-272), so pressArcadeDirection/pressArcadeAction need a taller viewport (1280x900 works, 640x480 does not).; unmet: `bun run test:e2e` passes with `e2e/game.helper.ts` and `e2e/library.helper.ts` in place, and both helpers are used by the specs that follow. => The suite does pass (69/69, exit 0) and both helpers exist, but the second half of the criterion is not met at this commit: no spec under e2e/ imports either helper (the only import of the new harness is e2e/library.helper.ts:3 -> e2e/game.helper.ts), and the slice's own proposal still declares both files as to-be-created (docs/delendai/proposals/ready/tests/t-e1f087ba-the-games-and-the-libraries-are-proved-by-playing-them.md:44 reads `new:e2e/game.helper.ts`, `new:e2e/library.helper.ts`), which the repo's own gate refuses: tools/check-proposals.script.ts:169-181 fails any review/done slice that names an existing file as `new:`, so `bun run check:proposals` exits 1 with "el fichero \"e2e/game.helper.ts\" ya existe y la slice dice crearlo" (and the same for e2e/library.helper.ts) - and CI runs that check through `bun run ci:prepare` (.github/workflows/portfolio-pages.yml:64, portfolio-release.yml:63). Reproduce: `bun run check:proposals` -> exit 1. To approve: list the two files plainly in the S1 Files line, as the delivered slices of f00008 do, so `bun run check:proposals` exits 0; and drop the other proposal's slice marker that rode in this commit (docs/delendai/proposals/ready/feats/f00008-the-interactive-globe-a-readable-texture-panel-honest-3d-figures-and-textures-that-look-like-what-they-claim.md: S7 pending -> review + review-state: in_review + review-implementer: AchaemenidPersia), since S7 of that other proposal has no implementation in 1380cd8 and does not belong to S1's declared files.
- review-log: approved by Kushan — verified at d35857e, validate exit 0 and tests 52/52 claimed, no recorded run cited; acceptance 2/2: (1) e2e/arcade-games.spec.ts:4-15 (S2), e2e/demos-laboratory.spec.ts:5-7 (S3), e2e/technology-lab.spec.ts:3-10 (S4) and e2e/demos-matrix.spec.ts:4-22 (S5) all impo… (2) bun run typecheck:e2e exits 0 and bun run lint:e2e exits 0; the helpers have not been touched since 1380cd8 and neither config/eslint/ nor tsconfig.e2e.json ha… — approved by Kushan. The harness is sound and reads the real contract, not copies of it: e2e/game.helper.ts:2-5 imports IArcadeGameId and IArcadePhase from src/pages/demos/arcade/arcade.types.ts with ARCADE_GAME_HOSTS satisfies Record<IArcadeGameId,string> at :77, and e2e/library.helper.ts:2 imports ITechTileId from src/pages/demos/technology-lab/technology-lab.catalog.ts with TILE_SURFACES satisfies Record<ITechTileId,string> at :15; the selectors were verified against the real templates — #arcade-tab- at src/pages/demos/arcade/arcade-games.component.html:33, #demo-tab- at src/pages/demos/games/demo-games.component.html:27, #tech-tab- at src/pages/demos/technology-lab/technology-lab.component.html:35, the HUD attributes at arcade-game-shell.component.html:34-44, [data-arcade-action=start|reset] at :19 and :26, .tech-tile-status.is-error at tech-tile-status.component.ts:34 and .tech-lab__status.is-error at technology-lab.component.html:56. The two one-line metadata fixes the previous review asked for are both in: the slice's own proposal at docs/delendai/proposals/ready/tests/t-e1f087ba-...md:47 now reads e2e/game.helper.ts and e2e/library.helper.ts without the new: marker, and bun run check:proposals exits 0 where it exited 1 before; and d35857e replaces the stray f00008 S7 marker with a real record — f00008:215-216 carries Status done and shipped-in 9a0c0e3, an ancestor of HEAD — instead of the unreviewed in_review claim. The gates: bun run typecheck:e2e, bun run lint:e2e and bun run check:naming all exit 0, and bun run check:proposals exits 0. One note: the full bun run test:e2e was not run by the reviewer, so the suite-wide pass of S1 rests on the 52 of 52 subset rather than on the whole suite.

### S2 — The six arcade games are played to an end
- **Status**: done
- **Files**: `e2e/arcade-games.spec.ts`, `src/pages/demos/arcade/arcade-raf-loop.helper.ts`, `src/pages/demos/arcade/arcade-raf-loop.helper.spec.ts`, `src/pages/demos/arcade/games/runner-game.component.ts`, `src/pages/demos/arcade/games/lane-rush-game.component.ts`
- **Gate**: e2e
- **Decisions**: The evidence asserts the phase each game actually reaches. `IArcadePhase` is `ready | running | won | lost`, and a game that runs out of time resolves to `lost` or to `won` depending on the game, while the battle game has no clock. The slice does not add a timeout phase, because that would change the rules.
- acceptance:
  - "`bun run test:e2e` proves each of the six arcade games reaches the end phase its own rules produce — `won` or `lost` — and that the restart returns it to `ready` with its score at zero."
  - "`bun run test:e2e` proves each of the six arcade games answers the keyboard and the control pad, and that the score it shows is the score its own state computes."
  - "`bun run test:e2e` measures the painted surface of every arcade game in the lightest and the darkest theme and asserts the surface is not blank."
- review-state: done
- review-implementer: Nazca
- review-reviewer: Kushan
- review-log: requested_changes by Parthia — changes requested by Parthia. Everything else in the slice does satisfy the three S2 acceptance items with rule-derived assertions, the harness is used throughout, and both commits touch only e2e/arcade-games.spec.ts with typecheck:e2e, lint:e2e and check:naming all at 0 — but one spec in the slice own file fails reproducibly. The gate: PORTFOLIO_E2E_PRODUCTION=1 PORTFOLIO_E2E_PORT=4431 bunx playwright test e2e/arcade-games.spec.ts gave 12 of 17 passed with 5 failed on the contended machine, and the isolated diagnostic run gave 16 of 17 with the runner jump spec failing twice out of two, even with --workers=1 and a private output dir. Two of the five failures were environmental: four browserContext.close ENOENT errors on .cache/playwright/.playwright-artifacts-* traces are not the delivery fault but concurrent Playwright runs sharing the repo output dir and deleting each other temp traces; running the same specs with --workers=1 and --output=/tmp/... makes them pass.; unmet: `bun run test:e2e` proves each of the six arcade games answers the keyboard and the control pad, and that the score it shows is the score its own state computes. => One spec in the slice own file fails reproducibly — twice out of two, also with --workers=1 and a private output dir. e2e/arcade-games.spec.ts:1183 and its twin :1187 wait for the runner to land with the default 5000 ms expect timeout, but the jump lasts about 0.8 s of simulation time while the game advances at most 50 ms per rendered frame (runner-game.component.ts:86), so below roughly 3.5 fps. The failure trace shows 3.3 frames per second and data-game-state=running, so the game itself is correct: the landing takes more than 5 s and the spec fails on a wall-clock budget, which is the very race a79563a was created to remove. Reproduce with: PORTFOLIO_E2E_PRODUCTION=1 PORTFOLIO_E2E_PORT=4431 bunx playwright test e2e/arcade-games.spec.ts --grep 'runner jumps for the keyboard and for the pad' --workers=1, which gives expect(locator).not.toHaveClass(expected) failed, Received string: runner-game__player is-airborne, Timeout: 5000ms. To approve: bound that wait by the state instead of by the wall clock — for example not.toHaveClass(/is-airborne/, { timeout: 30_000 }) at :1183 and :1187 — and re-run the file twice green.
- review-log: approved by Kushan — verified at c37a864, validate exit 0 and tests 439/439 claimed, no recorded run cited; acceptance 3/3: (1) e2e/arcade-games.spec.ts:1013 (runner 'lost' :1031, restart :1038-1039), :1043 (shooter, rule-derived score band :1064-1075, restart :1082-1083), :1087 (lane-r… (2) e2e/arcade-games.spec.ts:1220 runner (keyboard :1234 and pad :1243, score equals RUNNER_OBSTACLE_POINTS :1252), :1255 shooter (:1265-1277, :1279-1282), :1285 l… (3) e2e/arcade-games.spec.ts:1423 (lightest, ranked by luminance :1426) and :1441 (darkest :1444), both through expectArcadeSurfaces :979-1007 with the not-blank b… — approved by Kushan. The gate: PORTFOLIO_E2E_PRODUCTION=1 PORTFOLIO_E2E_PORT=4452 bunx playwright test e2e/arcade-games.spec.ts exits 0 twice — 17 passed in 5.1m and again in 6.7m on a loaded machine (load average about 16 on 10 cores); bun run typecheck:e2e, lint:e2e, check:naming, typecheck:src and check:proposals all exit 0, and bun run test -- --watch=false is 439 of 439 over 74 files. The bar the previous reviewer set is met: the runner's waits are bounded by the player's own state with a 30 second ceiling, and two throwaway negative probes show a runner that never leaves the ground and a runner that never lands both fail loudly instead of passing vacuously. The app fix delivers what its message claims: the simulation runs on one fixed step (src/pages/demos/arcade/arcade-raf-loop.helper.ts:10 ARCADE_STEP_MS, :20 MAX_CATCH_UP_MS, :76-78), the 50 ms caps are gone from the runner and the lane-rush so the clock and the world share one delta, the loop's own spec proves the fixed step and the catch-up cap, and a throwaway throttle probe on the current build gives the lane-rush the same phase, score and clock at one and twenty times the CPU throttle. Two observations from the review were acted on in the following commit: the comments that still described the removed fifty-milliseconds cap are gone, and the S2 Files line now names the four arcade files the delivery touched.

### S3 — The eight compact games are played to an end
- **Status**: done
- **Files**: `e2e/demos-laboratory.spec.ts`
- **Gate**: e2e
- **Decisions**: The file also holds the four showcase specs (lab-02 twice, lab-03 and lab-04). They stay: the slice adds the compact-game evidence to the file and does not remove a spec that already passes.
- acceptance:
  - "`bun run test:e2e` proves each of the eight compact games reaches its end state, and that the action of the header starts it and starts it over."
  - "`bun run test:e2e` proves the read-out of the header equals the state each game computes, for every one of the eight, and that the game's own DOM agrees with the header."
  - "`bun run test:e2e` proves every compact game stays contained at 390 px with its controls at 44 px or more."
  - "`bun run test:e2e` still passes the four showcase specs the file already holds."
- review-state: done
- review-implementer: Tiwanaku
- review-reviewer: Kushan
- review-log: requested_changes by Susa — changes requested by Susa. The gate: PORTFOLIO_E2E_PRODUCTION=1 PORTFOLIO_E2E_PORT=4432 bunx playwright test e2e/demos-laboratory.spec.ts gave exit 1 with 5 passed and 3 failed on the contended machine — lab-01 and lab-05 failed with browserContext.close ENOENT on .cache/playwright/.playwright-artifacts-*/traces/*.trace, which is another agent Playwright run wiping the shared output dir and not an assertion failure — while lab-06 failed with a real assertion. The same command re-run with --output=/tmp/susa-pw-out3 on a quiet machine gave exit 0 with 8 of 8, and --repeat-each=4 --grep lab-06 gave 4 of 4. The typecheck:e2e, lint:e2e and check:naming gates all exit 0. The harness is the entry point for openDemos, selectCompactGame and pressCompactGameAction (:1-8), but readCompactPhase, readStatusBar and readStatusBarState are re-implemented locally (:402-522) to add waiting, which the S1 harness decision did not ask for.; unmet: `bun run test:e2e` proves each of the eight compact games reaches its end state, and that the action of the header starts it and starts it over. => The memory case is not deterministic. At e2e/demos-laboratory.spec.ts:713 the game answered running instead of result (Expected: result, Received: running) in the reviewer run, because the play picks each pair from the card's span (:686) and the is-matched class (:707) — DOM views of state the game keeps in signals — while the click itself can be swallowed by the game's own guard (open.length === 2 and matched().includes(index), src/pages/demos/games/memory-game.component.ts:62-68). To approve: the memory play must wait on the game's own state — the count of the .is-matched cards, or the game's own status line — instead of the transient classes, and must assert the 12 matched cards before data-phase=result, so the proof holds under load.
- review-log: approved by Kushan — verified at 33f8f41, validate exit 0 and tests 439/439 claimed, no recorded run cited; acceptance 4/4: (1) e2e/demos-laboratory.spec.ts:1110-1154 (lab-05): the harness action is pressed at :1125 to start and at :1141 to start over, data-phase=result is asserted at :… (2) e2e/demos-laboratory.spec.ts:1156-1194 (lab-06): the expected state is derived from the game's own DOM (:1174 overState — rps :943, guess :1084, reaction :676)… (3) e2e/demos-laboratory.spec.ts:1196-1259 (lab-07): viewport 390 (:1200), horizontal overflow measured from documentElement (:1206), the game's own scrollWidth mi… (4) lab-02 twice, lab-03 and lab-04 at e2e/demos-laboratory.spec.ts:114, :128, :192 and :212 — all four green in the run, and the slice's three commits (98d8261, d… — approved by Kushan. The gate: PORTFOLIO_E2E_PRODUCTION=1 PORTFOLIO_E2E_PORT=4451 bunx playwright test e2e/demos-laboratory.spec.ts exits 0 with 8 passed over 3.8m, and the same command with --grep lab-05 --repeat-each=4 exits 0 with 4 passed — eight memory plays green; bun run typecheck:e2e, bun run lint:e2e and bun run check:naming all exit 0, the last reporting 309 files. The fix meets the bar the previous reviewer set: the memory play now reads the state the game keeps (the aria-label it writes, the move counter it publishes, the matched and open signals behind .is-matched and .is-open), waits for every click to take effect, and asserts the twelve matched cards before data-phase=result. The same class of race does not live in the other seven plays: reflex, tap and guess await the count the game computes, reaction awaits its own data-cue=go, colour awaits its own Acertado. line, and dice and rps await the phase their own timers publish. The only residual observation, carried over from the previous review and not part of the demand, is that the header readers are re-implemented locally (:402-522) instead of the harness's, because the harness readers carry no waiting.

### S4 — The eight library tiles prove the library is doing the work
- **Status**: done
- **Files**: `e2e/technology-lab.spec.ts`
- **Gate**: e2e
- **Decisions**: none
- acceptance:
  - "`bun run test:e2e` proves each of the eight tiles names its failure and retries it when the library cannot load, and that the tile says what it is doing while it loads."
  - "`bun run test:e2e` proves each of the eight tiles survives being left and re-entered without a second canvas or a stale surface."
  - "`bun run test:e2e` proves each of the eight tiles keeps its surface and its controls under reduced motion and at 390 px."
- review-state: done
- review-implementer: Wari
- review-reviewer: Kushan
- review-log: approved by Kushan — verified at 376bc9d, validate exit 0 and tests 20/20 claimed, no recorded run cited; acceptance 3/3: (1) e2e/technology-lab.spec.ts:1274-1345 injects the fault as a gate on the API the library needs — canvas, context, head, query, svg or textarea — not a network b… (2) e2e/technology-lab.spec.ts:1544 marks the surface data-visited, :1408-1430 parkTile waits for the old tile to be really gone (:1426-1429), :1547-1552 the re-en… (3) e2e/technology-lab.spec.ts:1567 emulates reducedMotion reduce, :1568 sets the viewport to 390x844, :1573-1578 the surface must be visible and painted, and :158… — approved by Kushan. The gate: the browser run exited 0 with e2e/technology-lab.spec.ts 20 of 20 — the three delivered specs are green: the eight tiles name the failure of a library that cannot load, retry it and say what they are doing while they load (1.1m); the eight tiles survive being left and re-entered without a second canvas or a stale surface (1.0m); the eight tiles keep their surface and their controls under reduced motion at 390 px (17.2s). The fault-injection approach is the right one for this acceptance: a blocked chunk is remembered by the browser and could never be recovered, while a gate on the API can be lifted, and the spec proves the recovery by painting the surface again. The static gates bun run typecheck:e2e, bun run lint:e2e, bun run check:naming and bun run check:proposals all exit 0. Two observations that do not touch the acceptance items: the delivery commit left two lint warnings in the file — max-params on setTileFault and the array type of the DOM patch — so bun run lint:e2e exits 0 but bun run lint:ci with --max-warnings=0 was red until 22fb621 fixed it four commits later; and the label field of ITileProbe at :1181 is never read.

### S5 — The Demos route is measured in every theme and at every width
- **Status**: done
- **Files**: `e2e/demos-matrix.spec.ts`
- **Gate**: e2e
- **Decisions**: none
- acceptance:
  - "`bun run test:e2e` walks the whole Demos route in all eight themes and at 1440, 1024, 768 and 390 px, and asserts every game and every tile paints a surface at all of them."
  - "`bun run test:e2e` asserts no surface in the route is blank and no route overflows horizontally at any of the four widths."
- review-state: done
- review-implementer: Olmec
- review-reviewer: Kushan
- review-log: approved by Kushan — verified at f345325, validate exit 0 and tests 32/32 claimed, no recorded run cited; acceptance 2/2: (1) e2e/demos-matrix.spec.ts:38-49 (the eight theme ids) and :50-55 (1440x900, 1024x768, 768x1024, 390x844) drive the 32 specs at :334-371. The theme is applied th… (2) e2e/demos-matrix.spec.ts:153-183 measurePaintedSurface polls readTileSurface (e2e/library.helper.ts:172-255, which reads the WebGL drawing buffer in the frame … — approved by Kushan. The gate: the browser run exited 0 with e2e/demos-matrix.spec.ts 32 of 32 — all eight themes at all four widths are green, for example dark at desktop (1.3m), midnight at phone (2.9m) and mono at phone (2.6m). The static gates bun run typecheck:e2e, bun run lint:e2e, bun run check:naming and bun run check:proposals all exit 0. Two observations that do not touch the acceptance items: the eight themes are hard-coded literals rather than derived from the app's THEMES registry, and they are not ranked by luminance the way the S2 arcade spec ranks them, so a ninth palette added later would not be walked — as delivered it does walk all eight real themes and verifies the applied data-theme per combination, which is what the acceptance asks; and the showcase panel is not measured, because it is neither a game nor a tile and the acceptance speaks of games and tiles.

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
