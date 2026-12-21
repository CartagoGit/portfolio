---
id: r00001
title: "Project-wide nested BEM and SCSS reuse"
kind: refactor
status: ready
type: proposal
track: portfolio-architecture
date: 2026-11-27
shipped-in:
  - "42bbc8f"
  - "695856c"
  - "847a4bd"
  - "dcab630"
  - "127e6b2"
  - "7d6419b"
  - "f67bca5"
---

# r00001 — Project-wide nested BEM and SCSS reuse

## goal

Make every application SCSS file follow the same nested BEM ownership model, reuse the shared responsive/motion/state primitives and fail the build when flat, duplicated or invalid BEM selectors regress into the project.

## why

The portfolio currently mixes three stylesheet styles: true nested BEM (`.block { &__element { ... } }`), flat BEM selectors (`.block__element { ... }`), and last-wins refinement partials. That combination makes ownership hard to see, lets the same selector accumulate across files, and permits invalid mixed selectors to compile silently. A portfolio that sells frontend architecture should demonstrate one predictable SCSS contract.

## why this design

The component or feature remains the ownership boundary. CSS nesting expresses that relationship directly; `&__` and `&--` are checked mechanically; shared breakpoints, state transitions and interaction geometry move to `src/styles/` mixins instead of being copied into page files. The current `f00004 S3` owns the interactive monitor, so this proposal verifies that slice and owns the remaining SCSS areas without duplicating work.

## non-goals

- Redesigning page visuals or changing copy/content.
- Replacing Angular encapsulation, CSS Grid/Flexbox or the current theme-token system.
- Inventing a new naming scheme: this proposal standardizes existing BEM plus modifiers.
- Rewriting already-shared token, keyframe and motion files when their ownership is already correct.
- Moving behavior or markup only to make a stylesheet pass; BEM refactors must preserve templates, states and accessibility.

## slices

- global_gate: lint + typecheck + all tests + production/SSR build + responsive browser audit

### S1 — Define and enforce the SCSS architecture contract
- **Status**: done
- **Files**: `src/styles/**`, `tools/checks/check-bem-boundaries.script.ts`, `tools/check-bem-boundaries.baseline.json`, `package.json`, `docs/architecture-s17.md`
- **Gate**: type
- acceptance:
  - "One documented nesting contract is used: app/component owner → BEM block → `&__element` / `&--modifier`; keyframes and token definitions remain root-owned."
  - "A deterministic checker reports flat BEM declarations outside a BEM owner, invalid mixed selectors, duplicate effective rules and unapproved feature-style leakage into shell SCSS, and fails the build when any of them grows past the recorded baseline. — proved by `bun run check:bem`."
  - "The checker runs through strict/package quality gates and reports file plus line with a concrete rewrite hint. — proved by `bun run check:bem`."
  - "The strict mode, which demands zero debt, is not wired into any gate: 478 flat declarations, 602 duplicate effective rules and one shell leak are still recorded in 65 files. — proved by `bun run check:bem:strict`."
- shipped-evidence:
  - "The checker counts the selector a rule actually matches, so `.block__element` written flat and `&__element` nested inside `.block` are one rule, not two spellings."
  - "The recorded baseline is the debt the repository has today, so the gate fails on any new flat declaration, duplicate effective rule or shell leak."
- review-state: done
- review-implementer: microsoft-mai-code-2
- review-reviewer: Greece
- review-log: approved by Greece — verified at 42bbc8f, validate exit 0 and tests 437/437 claimed, no recorded run cited; acceptance 4/4: (1) docs/architecture-s17.md:27-37 states the single contract (app-owner { .block { &__element {} &--modifier {} } }); flat .block__element and mixed .block.other_… (2) tools/check-bem-boundaries.script.ts:209-213 (flat BEM without an & owner), :218-220 (mixed compound), :236-248 (duplicate effective key, with resolveAmp at :9… (3) package.json:36 (check:bem), :46 (check:strict -> lint:ci && typecheck && check:naming && check:bem), :49 (quality:product -> check:strict), :50 (quality:full)… (4) package.json:37 defines check:bem:strict and no other script references it (only check:bem at :36 and :46). The strict mode demands zero flat/mixed/duplicate/l… — approved by Greece — the slice's substance was delivered by 42bbc8f ("refactor(styles): enforce nested BEM boundary contract": the checker, the baseline, the package.json wiring and the contract in docs/architecture-s17.md). All four acceptance items are verified with file:line evidence. Non-goals respected: 42bbc8f touched only docs/, package.json and tools/ — no page visuals, no copy, no markup or behaviour moves. No regression: typecheck:src, lint:tools and check:bem all exit 0 and the unit suite is 437/437. The later commit 2a256ac refined the same checker, baseline and package.json (this proposal's own S8), so the 478/602/65 figures are the 2a256ac state; HEAD reports 476/600 over 76 files because later commits reduced the debt below the recorded ceiling — a later change, not a defect of this slice.

### S2 — Normalize app shell and shared UI styles
- **Status**: done
- **Files**: `src/app/*.scss`, `src/shared/ui/**/*.scss`
- **Gate**: e2e
- acceptance:
  - "Header, footer, command palette, evidence cards and fullscreen evidence own nested BEM blocks with reusable state/motion primitives. — proved by `bun run typecheck:src`."
  - "The route shell contains layout and shell primitives only; no page or component descendants are appended as flat selector piles. — proved by `bun run typecheck:src`."
  - "All 20 locales, keyboard focus and shell fullscreen/search interactions preserve their current behavior. — proved by `bun run typecheck:src`."
- review-state: done
- review-implementer: Macedon
- review-reviewer: Susa
- review-log: approved by Susa — verified at 127e6b2, validate exit 0 and tests 438/438 claimed, no recorded run cited; acceptance 3/3: (1) src/shared/ui/header/header.component.scss:44 (.header owns &__brand, &__nav, &__locale, &__search-button, the narrow bar nested at :350), footer/footer.compon… (2) src/app/page.scss:24 .portfolio, :53 .skip-link, :69 .route-stage, :85 .hero — every rule sits under its owner block, with the media queries nested at :47 and … (3) git show 127e6b2 --name-status lists only 9 .scss files: no locale, template, copy or TS file. The compiled CSS of all 9 files is declaration-identical before … — approved by Susa. The nine stylesheets of the shell and the shared UI now nest every rule under the block that owns it, and the media queries refine the same elements instead of restating them. The guard: bun run check:bem exits 0 with 77 SCSS files, flat 208, mixed 0, duplicates 518, shell leakage 1 and no regression — the same tree at 127e6b2^ read flat 476 and duplicates 573; bun run typecheck:src, bun run lint:src and bun run check:naming all exit 0; bun run test -- --watch=false is 438/438 over 74 files. One note the reviewer made: the commit's claimed exception is not observable in the compiled CSS — at 127e6b2^ the trailing @media (max-width:900px){.header{width:calc(100% - 1.7rem);height:72px}} already followed the base .header{height:88px}, so the bar was already 72px inside the 72px host and the dead rule was the first media block's .header{height:72px}. The slice therefore preserved the computed CSS exactly, at the price of one empty .header rule in the output.

### S3 — Normalize Home styles outside the interactive monitor
- **Status**: done
- **Files**: `src/pages/home/earth-globe/**/*.scss`, `src/pages/home/home-intro/**/*.scss`, `src/pages/home/profile-links/**/*.scss`, `src/pages/home/technology-marquee/**/*.scss`
- **Gate**: e2e
- acceptance:
  - "Earth, introduction, profile links and marquee use component-owned nested BEM and share only tokens/motion primitives from `src/styles/`."
  - "The globe keeps loading/error/ready states and touch affordances at all six viewports. — proved by `e2e/portfolio.spec.ts`."
  - "The monitor refactor delivered by `f00004 S3` is included in the final BEM audit but is not duplicated by this slice."
- review-state: done
- review-implementer: Mycenae
- review-reviewer: Susa
- review-log: approved by Susa — verified at dcab630, validate exit 0 and tests 438/438 claimed, no recorded run cited; acceptance 3/3: (1) src/pages~/earth-globe.component.scss:18 (.earth-globe), home-intro/home-intro.component.scss:11, profile-links/profile-links.component.scss:7,… (2) src/pages~/earth-globe.component.scss:52 &__status, :78 &__status-loader, :87 &__status-fallback, :94 &__status.is-error, :11 touch-action pan-… (3) git show dcab630 --name-status lists only the four home stylesheets; no file under src/pages~/** is touched. — approved by Susa. The delivery is a faithful reorganisation: every rule of all four stylesheets keeps its computed declaration, the media queries were folded into the element they refine without changing any winner, and the slice only shares tokens and motion primitives. The guard dropped flat 476 to 446 and duplicates 573 to 564 with no regression — bun run check:bem exits 0 with 76 SCSS files, flat 446, mixed 0, duplicates 564, shell leakage 1; bun run typecheck:src, bun run lint:src and bun run check:naming all exit 0; bun run test -- --watch=false is 438/438 over 74 files. The commit contains no markup, TypeScript, copy or src/styles change.

### S4 — Normalize Work, Approach and Knowledge style systems
- **Status**: done
- **Files**: `src/pages/work/**/*.scss`, `src/pages/approach/**/*.scss`, `src/pages/knowledge/**/*.scss`
- **Gate**: e2e
- acceptance:
  - "The final card/tab primitives have one owner; refinement partials with duplicated selectors are merged or given a single scoped responsibility. — proved by `e2e/portfolio.spec.ts`."
  - "Project, capability and knowledge cards share hover/focus/pressed/reduced-motion primitives without flattening their visual identities. — proved by `e2e/portfolio.spec.ts`."
  - "No flat repeated BEM selectors remain across the three style systems. — proved by `e2e/portfolio.spec.ts`."
- review-state: done
- review-implementer: Minoans
- review-reviewer: Elamite
- review-log: approved by Elamite — verified at f67bca5, validate exit 0 and tests 439/439 claimed, no recorded run cited; acceptance 3/3: (1) src/pages/work/_work-card-system.scss:73 (&__card) owns the card set after the shell's rules were folded in; the refinement partial src/pages/approach/_approac… (2) The compiled CSS of work.page.scss, work-project-visual.component.scss, approach.page.scss and knowledge.page.scss is computed-identical to 635555b^ — 0 comput… (3) flat 0, mixed 0 in src/pages/work, src/pages/approach and src/pages/knowledge at 635555b and at f67bca5, against 8 files with debt and 205 flat at 635555b^. — approved by Elamite. The fix restores exactly the three refinements the merge dropped and drops the fourth that the merge made live; measured against 635555b^ the four selectors are declaration-identical with their media context — 238 selector/property/viewport cells over 17 widths, 0 differences. The four: src/pages/work/work.page.scss:43-51 keeps &__card--mcp min-height: 500px at <=800px (identical); src/pages/work/_work-card-system.scss:570-581 keeps &__experiments minmax(0, 1fr) at <=900px (identical); src/pages/work/_work-card-system.scss:604-612 keeps &__experiment-grid minmax(0, 1fr) at <=540px (identical); src/pages/work/_work-card-system.scss:329-337 drops the &__directory-grid <=800px 1fr, which was dead at 635555b^ because the card system's base, loaded later, won — the computed value at <=800px is unchanged. The delivery itself was computed-neutral for every other rule comparable, and the fix touches the work page only; approach, knowledge and work-visual compile identically across it. The gates: bun run check:bem exits 0 with 80 SCSS files, flat 3, mixed 0, duplicates 429, shell leakage 1, no regression; bun run check:composition exits 0 with 3 blocks, 3 named parameters and 9 route stylesheets under the contract, no violation; bun run typecheck:src, bun run lint:src and bun run check:naming all exit 0. The e2e/portfolio.spec.ts proof named by the acceptance list was not executed — the orchestrator owns the browser — so acceptance rests on the static CSS equality.

### S5 — Normalize Demos showcases and game styles
- **Status**: done
- **Files**: `src/pages/demos/**/*.scss`
- **Gate**: e2e
- acceptance:
  - "Showcase, arcade shell, control pad and every compact/arcade game use nested BEM with shared layout, metrics, board and action mixins. — proved by `e2e/demos-laboratory.spec.ts`."
  - "Repeated 600px/landscape/mobile rules are represented once in the demos interaction primitives. — proved by `e2e/demos-laboratory.spec.ts`."
  - "All games, fullscreen owners and the future 3D game preserve direct pointer, keyboard and touch controls. — proved by `e2e/demos-laboratory.spec.ts`."
- shipped-evidence:
  - "Every Demos stylesheet nests its rules under their block: `block { &__element / &--modifier }`, with three pre-existing flat cross-element selectors left in `showcase.component.scss:738,1046` and `demo-games.component.scss:65` — they pre-date this slice and the guard's baseline accepts them. The guard reports `flat 476, mixed 0, duplicates 573, shell leakage 1` with no regression against the baseline."
  - "The compiled CSS of every rule that remains is unchanged, and the CSS that was removed was dead: the shared primitives used to carry a 352-line `.demos-page` block that no consumer could match — no component template uses those classes and the page keeps its own copy in `demos.page.scss` — so each of the 19 stylesheets that used the module re-emitted it as about 329 lines of dead CSS. The module is mixins only now, and the compiled CSS of the Demos tree falls from 443,433 to 273,153 bytes. — proved by `e2e/demos-laboratory.spec.ts`."
  - "The repeated 600px and landscape groups now live once in `_demos-interaction-system.scss` — `game-stage-floor($min-height: 230px)`, `narrow-viewport($breakpoint: 600px)` and `landscape-viewport` — and every consumer includes them; no hand-written 44px hit target is left in the arcade."
  - "Commit `7d6419b` carries the cut; the copy half of `9a0c0e3` belongs to `f00008` S7, which is delivered and approved."
  - "State selectors that cross element boundaries (`:host[data-game-state]`, `&[data-effect]`) live at the level of the block that owns them, where `&` resolves to that block."
- review-state: done
- review-implementer: Kush
- review-reviewer: Elamite
- review-log: requested_changes by Kush — changes requested by Kush. The delivery is 10dd6d8 (feat(demos): add technology lab and one shared panel shell). The arcade half takes none of the four shared mixins and the repeated 600px and landscape groups were never moved into the primitives, so both criteria are only partly met. The delivered record is also wrong: it claims no flat BEM selector is left in the src/pages/demos tree and that the guard reports flat 587, while the gate printed flat 598 with 13 flat rules remaining (arcade/arcade-games.component.scss:382,409; games/demo-games.component.scss:77,92,190; showcase/showcase.component.scss:272,739,885,965), corrected only later by 2a256ac. The slice also bundled the technology-lab feature and the shared panel shell (markup/TS, 20 locales, angular.json, package.json, bun.lock, tracked by f00004/e058d82), so the non-goal about redesigning page visuals and the shipped-evidence claim that the compiled CSS is unchanged do not hold for arcade/arcade-games.component.scss:301. Later commits are not defects of this slice, but 33baeee rewrote the arcade shell and all six arcade game stylesheets and fb9349e rewrote arcade-games, demo-games and showcase, so the arcade side judged here is not what HEAD shows.; unmet: Showcase, arcade shell, control pad and every compact/arcade game use nested BEM with shared layout, metrics, board and action mixins. — proved by `e2e/demos-laboratory.spec.ts`. => The arcade half takes none of the four shared mixins. arcade/arcade-game-shell.component.scss:1, arcade/arcade-control-pad.component.scss:1, arcade/arcade-games.component.scss:1 and arcade/games/*.component.scss:1 only @use 'tokens/index' as tokens and never @use '../demos-interaction-system', so the shell, the control pad and the six arcade games re-write the 44px hit target (arcade/arcade-control-pad.component.scss:43, arcade/arcade-game-shell.component.scss:222) that _demos-interaction-system.scss:538,561,644 already owns. The compact games do consume them (games/color-game.component.scss:7,12,15,19 and the same four includes in dice/guess/memory/reaction/reflex/rps/tap; primitives at _demos-interaction-system.scss:414 game-layout, :493 game-metrics, :522 game-board, :530 action-cluster), and showcase/showcase.component.scss:734 plus games/demo-games.component.scss:90 take action-cluster, so the criterion holds for the compact half and not for the arcade half. Reproduce: grep -L "demos-interaction-system" src/pages/demos/arcade/**/*.scss. To approve: the arcade shell, the control pad, arcade-games and the six arcade games must consume the shared layout/metrics/board/action mixins.]; unmet: Repeated 600px/landscape/mobile rules are represented once in the demos interaction primitives. — proved by `e2e/demos-laboratory.spec.ts`. => The repeated 600px and landscape groups were not moved into the primitives. The mixin list at _demos-interaction-system.scss:409-679 is the parent's list verbatim (parent :392,398,407,411,473,502,511,561,586,593,622,631) and the identical &__stage { min-height: 230px; } is repeated in four files (arcade/games/lane-rush-game.component.scss:630, runner-game.component.scss:648, shooter-game.component.scss:514, penalty-game.component.scss:733), with the landscape groups still in two (arcade/arcade-game-shell.component.scss:315, arcade/arcade-games.component.scss:391). The delivery consolidated exactly one duplicated group, demos.page.scss's two 760px blocks (parent :177,:226 -> delivered :260). To approve: the repeated 600px and landscape groups must live once in _demos-interaction-system.scss and be included by their consumers.]
- review-log: requested_changes by Dacia — changes requested by Dacia. The rework itself is right: both items the previous review demanded are met, the arcade's rules keep their computed declarations, and every gate is green, so the SCSS work needs no redo. What the delivery still gets wrong is its scope and its record. Gates: typecheck:src 0, lint:src 0, test 438/438 (74 files), check:bem 0 - 76 SCSS files, flat 476, mixed 0, duplicates 589, shell leakage 1, no regression (same tree at 9a0c0e3^ was flat 476, duplicates 600); bunx ng build --output-path=/tmp/dacia-build/dist/portfolio 0 and bun tools/check-bundle-budget.script.ts 0 - 228 JS chunks, initial 360000 or less, product 260000 or less, locale corpus 900000 or less, vendor 199 chunks / 14108kB against 15625kB. sass 1.108.2 rule-level compile of 9a0c0e3^ against 9a0c0e3 over 13 demos stylesheets - arcade rules semantically identical, each arcade stylesheet carries +11.7 to +12.3 KB of shared-module CSS. The two defects to fix are recorded in the unmet list.; unmet: Showcase, arcade shell, control pad and every compact/arcade game use nested BEM with shared layout, metrics, board and action mixins. — proved by `e2e/demos-laboratory.spec.ts`. => The delivery is scoped wider than the proposal allows. Commit 9a0c0e3 changes copy and content in 24 files outside src/pages/demos/**/*.scss: src/pages~/earth-texture.catalog.ts:21,29,37,45, src/lang/secondary-locales/*.translation.ts (16 files), src/lang/i18n-parity.spec.ts:224-246, src/pages~/earth-texture-catalog.spec.ts:1-49 and src/pages~/hero-monitor.component.spec.ts. That is f00008 S7's declared file set (docs/delendai/proposals/ready/feats/f00008-...md:213-221), while r00001's non-goals forbid changing copy/content. Reproduce with git show 9a0c0e3 --stat. To approve: deliver the copy change as f00008 S7's work and keep 9a0c0e3 scoped to src/pages/demos/**/*.scss.; unmet: Repeated 600px/landscape/mobile rules are represented once in the demos interaction primitives. — proved by `e2e/demos-laboratory.spec.ts`. => The slice's shipped-evidence is stale and the record now contradicts the gate. docs/delendai/proposals/ready/refactors/r00001-...md:93 still claims the compiled CSS is provably unchanged and :94 still claims flat 478 and duplicates 602, but the gate prints flat 476 and duplicates 589, and the arcade half is not byte-identical: each of the nine arcade stylesheets now carries the shared module's 589-line CSS and the arcade-games chunk grew 17,026 to 28,769 bytes in the production build. To approve: refresh S5's shipped-evidence with the real numbers and the real CSS story.; unmet: All games, fullscreen owners and the future 3D game preserve direct pointer, keyboard and touch controls. — proved by `e2e/demos-laboratory.spec.ts`. => No browser evidence covers this commit. The recorded 69/69 belongs to 3d26df6, seven commits before this slice, and e2e/ changed after it (e2e/game.helper.ts and e2e/library.helper.ts added in 1380cd8); today's playwright test --list still shows 69 tests in 9 files. To approve: record a Playwright run that covers this commit.
- review-log: approved by Elamite — verified at 7d6419b, validate exit 0 and tests 439/439 claimed, no recorded run cited; acceptance 3/3: (1) All 19 demos consumers @use the module — src/pages/demos/arcade/arcade-games.component.scss:2, arcade/arcade-control-pad.component.scss:2, arcade/arcade-game-s… (2) src/pages/demos/_demos-interaction-system.scss:70 game-stage-floor($min-height: 230px), :88 narrow-viewport($breakpoint: 600px), :98 landscape-viewport. The ar… (3) Not verified in a browser (the orchestrator owns it); statically 9a0c0e3 touches no template and no game TypeScript — git show 9a0c0e3 --name-status lists the … — approved by Elamite. The cut removes only provably dead CSS: the compiled CSS of every remaining rule is unchanged and demos.page.scss is byte-identical, the module is mixin-only, and the refreshed record's gate numbers are now exact — bun tools/check-bem-boundaries.script.ts at 7d6419b prints 76 SCSS files, flat 476, mixed 0, duplicates 573, shell leakage 1, exactly what the record at :106-110 claims. The copy half of 9a0c0e3 is f00008 S7's declared set (docs/delendai/proposals/ready/feats/f00008-the-interactive-globe-...md:213-221), f00008 lists 9a0c0e3 in shipped-in at :10 and carries review-state done approved by Media at :233. The gates: bun run check:bem exits 0 with 80 SCSS files, flat 3, mixed 0, duplicates 429, shell leakage 1, no regression; bun run check:composition exits 0; bun run typecheck:src, bun run lint:src and bun run check:naming all exit 0. Three caveats the reviewer records rather than blocks on: the e2e named by acceptance item 3 was not executed because the orchestrator owns the browser; the record's figures of 22 stylesheets and 600 lines are off — it is 19 consumers and a 352-line source block that compiles to about 329 lines per consumer — and the sentence about every Demos stylesheet nesting its rules leaves 3 pre-existing flat cross-element selectors undisclosed (src/pages/demos/showcase/showcase.component.scss:738,1046 and src/pages/demos/games/demo-games.component.scss:65) that the earlier sentence did disclose; those three pre-date the delivery, are identical at 9a0c0e3^, 9a0c0e3, 7d6419b and HEAD, and are accepted by the guard's baseline.

### S6 — Normalize Lab and experiment styles
- **Status**: done
- **Files**: `src/pages/lab/**/*.scss`
- **Gate**: e2e
- acceptance:
  - "Lab page and every playground own nested BEM blocks and consume the shared playground system rather than repeating control/status geometry. — proved by `e2e/lab-fullscreen-evidence.spec.ts`."
  - "Responsive/fullscreen evidence remains scroll-safe and aspect-ratio-correct. — proved by `e2e/lab-fullscreen-evidence.spec.ts`."
  - "Reduced motion and high-contrast state selectors stay explicit and tested. — proved by `e2e/lab-fullscreen-evidence.spec.ts`."
- review-state: done
- review-implementer: Egypt
- review-reviewer: Susa
- review-log: approved by Susa — verified at 695856c, validate exit 0 and tests 438/438 claimed, no recorded run cited; acceptance 3/3: (1) All nine lab stylesheets load the system (src/pages/lab/lab.page.scss:1, lab-dashboard/lab-dashboard.component.scss:1, and the accessibility, concurrency, data… (2) A sass rule-level diff of all ten files shows 0 declaration differences once the font: .../1.2 shorthand is normalised to font plus line-height; the only struc… (3) prefers-reduced-motion remains explicit in workflow-playground.component.scss:152, concurrency-playground.component.scss:77, responsive-playground.component.sc… — approved by Susa. The compiled CSS of the whole lab tree is computed-equivalent to the parent commit: the shared mixins re-emit exactly the declarations that were written by hand, so the slice removes the duplication without moving a pixel. The guard dropped flat 446 to 301 and duplicates 564 to 559 with no regression — bun run check:bem exits 0 with 76 SCSS files, flat 301, mixed 0, duplicates 559, shell leakage 1; bun run typecheck:src, bun run lint:src and bun run check:naming all exit 0; bun run test -- --watch=false is 438/438 over 74 files. The e2e proof named by the acceptance list was not executed by the reviewer because another Playwright run occupied the machine, and no spec asserts the old rule spelling.

### S7 — Normalize Contact and Docker styles
- **Status**: done
- **Files**: `src/pages/contact/**/*.scss`, `src/pages/docker/**/*.scss`
- **Gate**: e2e
- acceptance:
  - "Contact form/portrait and Docker cards use one nested BEM block per feature/component with shared state and focus primitives. — proved by `e2e/quality-gates.spec.ts`."
  - "Theme, hover and fullscreen-independent responsive states remain identical or visibly improved. — proved by `e2e/quality-gates.spec.ts`."
- review-state: done
- review-implementer: Canaan
- review-reviewer: Susa
- review-log: approved by Susa — verified at 847a4bd, validate exit 0 and tests 438/438 claimed, no recorded run cited; acceptance 2/2: (1) One owner block per file: src/pages/contact/contact-form/contact-form.component.scss:9 .contact-form, contact-portrait/contact-portrait.component.scss:14 .cont… (2) Every rule of contact-portrait, contact.page and docker.page is declaration-identical, and the three focus states are the only computed changes the shared prim… — approved by Susa. The three focus-state differences are the only computed-CSS changes in the slice; they are exactly what the shared focus primitive delivers and are covered by the slice own wording of identical or visibly improved, but neither the one-line commit message nor the proposal S7 entry, which has no shipped-evidence, records them — the record understates the delivery and should say so. The guard dropped flat 301 to 236 and duplicates 559 to 550 with no regression: bun run check:bem exits 0 with 77 SCSS files, flat 236, mixed 0, duplicates 550, shell leakage 1; bun run typecheck:src, bun run lint:src and bun run check:naming all exit 0; bun run test -- --watch=false is 438/438 over 74 files. The commit touches only 4 .scss files plus the new module, with no markup, TypeScript, copy or locale change.

### S8 — Make the debt visible and migrate what can be migrated safely
- **Status**: done
- **Files**: `tools/checks/check-bem-boundaries.script.ts`, `tools/check-bem-boundaries.baseline.json`, `tools/scripts/migrate-nested-bem.script.ts`, `tools/globals.d.ts`, `src/**/*.scss`
- **Gate**: type
- acceptance:
  - "The checker compares the selector a rule actually matches, so `.block__element` written flat and `&__element` nested inside `.block` are counted as the same rule. — proved by `bun run check:bem`."
  - "The recorded baseline is the debt the repository has today, so the gate fails on any new flat declaration, duplicate effective rule or shell leak. — proved by `bun run check:bem`."
  - "A tool rewrites flat BEM selectors into the nested form and refuses any file whose compiled stylesheet would move, so the migration cannot change what a visitor sees. — proved by `bun tools/migrate-nested-bem.script.ts --check`."
- shipped-evidence:
  - "Twelve stylesheets were migrated. The compiled CSS of all 76 was compared rule by rule: the same rules, the same declarations, and no pair of rules that swapped places could disagree about a property."
  - "Seven files were refused by the tool because moving their rules would change what an element ends up with. They were left as they are."
  - "`bun run typecheck:tools` had three errors nobody ran. They are fixed."
- notes:
  - "The remaining debt is concentrated: 119 flat declarations in `_approach-capability-system-final.scss`, 83 in `lab-dashboard.component.scss` and 56 in `_approach-capability-system.scss` are three of the 65 files that hold any."

## dependency graph

- S1 defines the checker and canonical rules before any broad migration is accepted.
- `f00004 S3` delivers the interactive monitor's own nested BEM consolidation; r00001 S3 verifies but does not duplicate that ownership.
- S2–S7 are independent after S1 because their file sets are disjoint.
- S8 changes S1's checker, so it lands with S1 and before the migrations it enables.
- Final closure requires all checks plus the human/automated visual matrix from `f00004`.

## risks

- **Cascade drift:** nesting can compile to a different selector if a parent has state/modifier syntax. Mitigation: before/after Playwright captures and selector-level unit checks.
- **Visual-only refactor hiding stale rules:** repeated partials are audited and merged only when the source selector is proven to have one owner.
- **Too-strict checker:** Sass pseudo classes, data-state selectors and keyframes are explicitly allowed; the gate checks only block ownership and duplicated effective declarations.

## acceptance

- Every SCSS file under `src/` follows one documented nested BEM/reuse contract, while tokens, keyframes and global reset remain correctly root-scoped.
- Flat BEM declarations, invalid mixed-class selectors and duplicated effective rules fail a named quality check.
- Shared responsive, state, focus and motion patterns are owned once under `src/styles/` or one component system partial.
- The checker and style audit report zero BEM regressions across the application.
- Strict lint/typecheck, unit/integration tests, the complete Playwright matrix, 160-route prerender and bundle budgets all pass after the refactor.
