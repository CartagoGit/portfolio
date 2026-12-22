---
id: r-42d89593
title: "One page composition every route reads from"
kind: refactor
status: ready
type: proposal
track: portfolio-architecture
date: 2026-12-11
delendai-version: 0.4.19
createdAt: 2026-12-11T19:25:50.556Z
shipped-in:
  - "de21351"
  - "1d8e15c"
  - "b7fd970"
  - "eef6ea7e72d89a87a91f49ae5941f7bc35e4c092"
---

# r-42d89593 — One page composition every route reads from

## goal

Make every route compose from one declared composition contract — the page frame, the heading block, the section grid and the action rail — so the pages read as one site, and express what differs per page as a parameter of that contract instead of as a second implementation of it.

## why

Every route re-declares the same composition with different numbers, and eight files carry the decision. Work, Lab, Docker and Demos pad their page with `clamp(3rem, 5vw, 5.5rem) 0`; Knowledge pads with `clamp(var(--space-12), 5vw, 5.5rem) 0`; Approach pads with `var(--space-8) 0`; Contact pads with `clamp(3rem, 5vw, 5rem) 0` and overrides it twice, at 760 px and at 761 px. The Home route has no stylesheet of its own: its frame lives in `src/app/page.scss`, which the other seven never read.

The heading block is the same shape in every route — an eyebrow, a title, a detail, and an action rail on the routes that have one — and it is laid out four different ways: `1fr 1.5fr 1fr` on Work and Knowledge, `minmax(0, 1.5fr) minmax(260px, 0.8fr) auto` on Lab, `minmax(0, .9fr) minmax(0, 1.1fr)` on Docker and `minmax(280px, 0.85fr) minmax(0, 1.15fr)` on Contact. Approach and Demos have no heading grid at all. The gaps are five values for one intent — `1.25rem`, `var(--space-5)`, `1.5rem`, `clamp(1.5rem, 6vw, 6rem)` and `clamp(2rem, 7vw, 7rem)`.

The Demos route already has the answer for an interactive surface: `app-panel-shell` is the canonical composition and every panel in it renders from the same tokens, radii and action geometry. A visitor who moves between routes sees the same page with a different ruler each time, and a maintainer who wants to change the rhythm of the site has to find and edit the same decision in eight files.

## non-goals

- Redesigning any page's visual identity, copy or content.
- Replacing the panel shell, the theme tokens or Angular's view encapsulation.
- Removing the distinction between routes: a page may still have its own accent, its own column ratio and its own density, as long as it is a parameter of the contract.
- Moving behaviour or markup only to make a stylesheet pass the checker.

## slices

- global_gate: none

### S1 — Declare the composition contract and prove it mechanically
- **Status**: done
- **Files**: `src/styles/composition/_index.scss`, `src/styles/composition/_page-frame.scss`, `src/styles/composition/_heading.scss`, `src/styles/composition/_section-grid.scss`, `tools/checks/check-composition.script.ts`, `src/styles/tokens/_scale.scss`, `src/styles/tokens/_index.scss`, `src/styles.scss`, `package.json`
- **Gate**: type
- **Decisions**: The named parameters a page may change are custom properties, so they live in the `--space-*` block of `src/styles.scss`; `src/styles/tokens/_scale.scss` keeps the SCSS variables the contract compiles from. The checker reads the parameters from the stylesheet, not from the tokens file.
- acceptance:
  - "`bun tools/check-composition.script.ts` passes against the contract, which declares one page frame, one heading block and one section grid in `src/styles/composition/_index.scss`, each with named parameters for what a page may change."
  - "`bun tools/check-composition.script.ts` fails when a page stylesheet declares its own page padding, its own heading columns or its own section gap instead of consuming the contract, and reports file and line with the parameter to use."
  - "`bun run quality:product` runs `check:composition`, so the checker is part of the product gate."
  - "`bun tools/check-composition.script.ts` reads every space the contract uses from the `--space-*` custom properties of `src/styles.scss` and the variables of `src/styles/tokens/_scale.scss`, so the contract introduces no literal of its own."
- review-state: done
- review-implementer: Maya
- review-reviewer: Elamite
- review-log: approved by Elamite — verified at b7fd970, validate exit 0 and tests 438/438 claimed, no recorded run cited; acceptance 4/4: (1) src/styles/composition/_index.scss:28-30 @forwards the three blocks; _page-frame.scss:11-12 (padding: var(--page-pad, ...)), _heading.scss:8-10 (grid-template-… (2) The detector is at tools/check-composition.script.ts:547-660, the message at :814-818, the report at :953. An out-of-repo fixture run printed src/pages/fixture… (3) package.json:38 declares check:composition and package.json:50 wires it into quality:product. (4) The checker refuses a literal at :742, requires a var(--space-*) to exist in src/styles.scss at :751, requires the SCSS variable to exist in _scale.scss at :76… — approved by Elamite. The gates: bun run check:composition exits 0 with 3 blocks, 3 named parameters and 9 route stylesheets under the contract, no violation; bun tools/check-composition.script.ts --self-test exits 0; bun run typecheck:tools, typecheck:src, lint:tools and check:naming all exit 0; bun run check:bem exits 0. The unit and browser suites were not run by the reviewer (the brief forbids it); the checker was proved instead by out-of-repo fixtures and by Sass compiling the delivered tree. Two things the reader should know: at delivery the plain run reported 0 route stylesheets under the contract — the guard is scoped to contract consumers, so the delivered product gate proved the contract's internal consistency, not that the routes had migrated; the routes were migrated afterwards by S2 and S3, and the contract was first compiled by Sass when a route imported it. And --self-test prints the same line as a normal run, so only its exit code distinguishes it.

### S2 — Home, Work, Knowledge and Lab compose from the contract
- **Status**: done
- **Files**: `src/app/page.scss`, `src/pages/home/home-intro/home-intro.component.scss`, `src/pages/work/work.page.scss`, `src/pages/knowledge/knowledge.page.scss`, `src/pages/lab/lab.page.scss`
- **Gate**: e2e
- **Decisions**: The Home route owns no stylesheet of its own, so its frame moves from `src/app/page.scss` into the contract; the `.hero` columns and the `.portfolio` padding become parameters of it.
- acceptance:
  - "`bun tools/check-composition.script.ts` reports no page-padding, heading-column or section-gap declaration in the four route stylesheets."
  - "`bun run check:bem` stays green while each of the four routes states its distinction as a parameter of the contract instead of owning a second implementation of the frame, the heading or the grid."
  - "`bun run test -- --watch=false` passes, and the four routes keep their current content, their current interactive behaviour and their keyboard order."
- review-state: done
- review-implementer: Zapotec
- review-reviewer: Elamite
- review-log: approved by Elamite — verified at 1d8e15c, validate exit 0 and tests 438/438 claimed, no recorded run cited; acceptance 3/3: (1) The checker reports 9 route stylesheets under the contract and no violation at 1d8e15c, and each route states its distinction as a parameter: src/app/page.scss… (2) bun run check:bem at 1d8e15c reads flat 3, mixed 0, duplicates 429, shell leakage 1 with no regression — exactly the numbers at 1d8e15c^, so the slice added no… (3) Not run by the reviewer (the brief forbids it); the diff touches four stylesheets only — src/app/page.scss, src/pages/knowledge/knowledge.page.scss, src/pages/… — approved by Elamite. Home, Work, Knowledge and Lab now read the frame, the heading and the grid from the one declared contract and state only their distinction as --page-pad, --heading-columns and --section-gap, with the same computed pixels as before at every breakpoint — including the 900px Work and Knowledge page padding, which the implementer rebuilt from padding-top: 2.5rem into --page-pad: 2.5rem 0 clamp(3rem, 5vw, 5.5rem) so the shorthand's sides survive the card system's now-earlier media block. The gates: bun run check:bem exits 0 with 80 SCSS files, flat 3, mixed 0, duplicates 429, shell leakage 1 and no regression — identical to the parent; bun run check:composition exits 0 with 3 blocks, 3 named parameters and 9 route stylesheets under the contract, no violation; bun run typecheck:src, bun run lint:src and bun run check:naming all exit 0; bun run test -- --watch=false is 438/438 over 74 files. One observation, not a defect: the shared card systems still carry their own literal padding and grid-template-columns for the same frame and heading (src/pages/work/_work-card-system.scss:7,16 and src/pages/knowledge/_knowledge-card-system.scss:7,16) — they are now overridden by the route's parameters, so they are dead, but they are a second implementation that r00001 S4 owns, outside this slice's file set.

### S3 — Approach, Docker, Contact and Demos compose from the contract
- **Status**: done
- **Files**: `src/pages/approach/approach.page.scss`, `src/pages/docker/docker.page.scss`, `src/pages/contact/contact.page.scss`, `src/shared/ui/panel-shell/panel-shell.component.scss`, `src/pages/demos/demos.page.scss`
- **Gate**: e2e
- **Decisions**: Approach and Demos have no heading grid today. The contract's heading block is opt-in per route: a route that keeps its own heading declares `heading: none`, and the checker does not flag it. Contact's two breakpoint overrides of its padding are absorbed by the contract, not left behind.
- acceptance:
  - "`bun tools/check-composition.script.ts` reports no page-padding, heading-column or section-gap declaration in the four route stylesheets."
  - "`bun run check:bem` stays green while the panel shell reads the frame, the heading and the grid from the contract as its interactive variant."
  - "`bun run test -- --watch=false` passes, and the fullscreen fallback, the 20 locales and every interactive control of the four routes keep their current behaviour."
- review-state: done
- review-implementer: Nazca
- review-reviewer: Elamite
- review-log: approved by Elamite — verified at de21351, validate exit 0 and tests 438/438 claimed, no recorded run cited; acceptance 3/3: (1) The checker reports 5 route stylesheets under the contract and no violation at de21351, and the parameters are stated per route: src/pages/approach/approach.pa… (2) bun run check:bem at de21351 reads flat 3, mixed 0, duplicates 429, shell leakage 1 with no regression — the same numbers as at the parent. The panel shell rea… (3) Not run by the reviewer (the brief forbids it); git show de21351 --name-status lists only five stylesheets — src/pages/approach/approach.page.scss, src/pages/c… — approved by Elamite. Approach, Docker, Contact and Demos now compose from the one declared contract, and the panel shell reads the frame, the heading and the grid from it as the interactive variant — the two routes with no heading grid opt out explicitly with the composition: heading none marker the checker expects. The compiled CSS is computed-identical to the parent commit at every breakpoint, so nothing a visitor sees moved, and the slice changed only stylesheets. Contact's two padding overrides are absorbed correctly (contact.page.scss:97 rebuilds padding: 2.5rem 0 4rem as --page-pad and :104 rebuilds padding: 1rem 0 as --page-pad) and Demos' padding-top: 2.5rem becomes --page-pad: 2.5rem 0 clamp(3rem, 5vw, 5.5rem) at :268, which keeps the bottom edge the old shorthand kept. The gates: bun run check:bem exits 0 with 80 SCSS files, flat 3, mixed 0, duplicates 429, shell leakage 1, no regression, identical to the parent; bun run check:composition exits 0 with 3 blocks, 3 named parameters and 5 route stylesheets under the contract, no violation; bun run typecheck:src, bun run lint:src and bun run check:naming all exit 0; bun run test -- --watch=false is 438/438 over 74 files. One observation for the record, not a defect of this slice: the shared card systems still carry literal frame and heading values (src/pages/work/_work-card-system.scss:7,16 and src/pages/knowledge/_knowledge-card-system.scss:7,16) that the routes' parameters now override — dead code owned by r00001 S4, outside this slice's file set.

### S4 — The whole site is measured against the contract
- **Status**: done
- **Files**: `e2e/visual-truth.spec.ts`
- **Gate**: e2e
- **Decisions**: The browser reads the contract instead of restating it. The frame owns the page padding through `--page-pad`, the heading block owns its columns through `--heading-columns` and the section grid owns its gap through `--section-gap` (src/styles/composition/_index.scss). The named test proves it by behaviour: it overrides each parameter on the element that consumes it and observes the rendered geometry follow. Changing `--page-pad` to `0px` must make the frame's padding `0px`; changing `--heading-columns` to two equal halves must make the heading's tracks two equal halves; changing `--section-gap` to `42px` must make the grid's gap `42px`. A route that declared its own padding, columns or gap would not move, so the test fails on the route and the width that disagrees. The halves are declared with `minmax(0, 1fr)`: a bare `1fr` keeps the automatic minimum of its items, and an item wider than the surface would then take the whole track. The same evidence asserts that no route overflows horizontally at the four widths, and `bun run quality:full` runs `check:composition`, so a regression in the contract fails the full gate.
- acceptance:
  - "Named browser evidence in `e2e/visual-truth.spec.ts` walks every route at 1440, 1024, 768 and 390 px and asserts the frame, the heading and the grid are the contract's at all four widths."
  - "The same evidence in `e2e/visual-truth.spec.ts` asserts that no route overflows horizontally at any of the four widths."
  - "`bun run quality:full` runs `check:composition`, so a regression in the contract fails the full gate."
- review-state: done
- review-implementer: microsoft-mai-code-2
- review-reviewer: m4-reviewer-r42-s4-20261221
- review-log: approved by m4-reviewer-r42-s4-20261221 — verified at eef6ea7e72d8, validate exit 0 and tests 1/1 claimed, no recorded run cited; acceptance 3/3: (1) The named test 'the composition contract is what every route draws at the four widths' (e2e/visual-truth.spec.ts:474) walks the eight routes of ROUTES at the f… (2) The same test calls expectContained(page, where) for every route at every one of the four widths (e2e/visual-truth.spec.ts:510), and that helper reads document… (3) quality:full is `bun run quality:product && bun run build && bun run check:bundle-budget && bun run test:e2e`, and quality:product is `bun run check:strict && …

## acceptance

- `bun tools/check-composition.script.ts` passes against the contract, which declares one page frame, one heading block and one section grid in `src/styles/composition/_index.scss`, each with named parameters for what a page may change.
- `bun tools/check-composition.script.ts` fails when a page stylesheet declares its own page padding, its own heading columns or its own section gap instead of consuming the contract, and reports file and line with the parameter to use.
- `bun run quality:product` runs `check:composition`, so the checker is part of the product gate.
- `bun tools/check-composition.script.ts` reads every space the contract uses from the `--space-*` custom properties of `src/styles.scss` and the variables of `src/styles/tokens/_scale.scss`, so the contract introduces no literal of its own.
- `bun tools/check-composition.script.ts` reports no page-padding, heading-column or section-gap declaration in the four route stylesheets.
- `bun run check:bem` stays green while each of the four routes states its distinction as a parameter of the contract instead of owning a second implementation of the frame, the heading or the grid.
- `bun run test -- --watch=false` passes, and the four routes keep their current content, their current interactive behaviour and their keyboard order.
- `bun tools/check-composition.script.ts` reports no page-padding, heading-column or section-gap declaration in the four route stylesheets.
- `bun run check:bem` stays green while the panel shell reads the frame, the heading and the grid from the contract as its interactive variant.
- `bun run test -- --watch=false` passes, and the fullscreen fallback, the 20 locales and every interactive control of the four routes keep their current behaviour.
- Named browser evidence in `e2e/visual-truth.spec.ts` walks every route at 1440, 1024, 768 and 390 px and asserts the frame, the heading and the grid are the contract's at all four widths.
- The same evidence in `e2e/visual-truth.spec.ts` asserts that no route overflows horizontally at any of the four widths.
- `bun run quality:full` runs `check:composition`, so a regression in the contract fails the full gate.
