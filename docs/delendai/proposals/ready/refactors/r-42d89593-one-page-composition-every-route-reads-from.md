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
- **Status**: review
- **Files**: `src/styles/composition/_index.scss`, `src/styles/composition/_page-frame.scss`, `src/styles/composition/_heading.scss`, `src/styles/composition/_section-grid.scss`, `tools/check-composition.script.ts`, `src/styles/tokens/_scale.scss`, `src/styles/tokens/_index.scss`, `src/styles.scss`, `package.json`
- **Gate**: type
- **Decisions**: The named parameters a page may change are custom properties, so they live in the `--space-*` block of `src/styles.scss`; `src/styles/tokens/_scale.scss` keeps the SCSS variables the contract compiles from. The checker reads the parameters from the stylesheet, not from the tokens file.
- acceptance:
  - "`bun tools/check-composition.script.ts` passes against the contract, which declares one page frame, one heading block and one section grid in `src/styles/composition/_index.scss`, each with named parameters for what a page may change."
  - "`bun tools/check-composition.script.ts` fails when a page stylesheet declares its own page padding, its own heading columns or its own section gap instead of consuming the contract, and reports file and line with the parameter to use."
  - "`bun run quality:product` runs `check:composition`, so the checker is part of the product gate."
  - "`bun tools/check-composition.script.ts` reads every space the contract uses from the `--space-*` custom properties of `src/styles.scss` and the variables of `src/styles/tokens/_scale.scss`, so the contract introduces no literal of its own."
- review-state: in_review
- review-implementer: Maya

### S2 — Home, Work, Knowledge and Lab compose from the contract
- **Status**: pending
- **Files**: `src/app/page.scss`, `src/pages/home/home-intro/home-intro.component.scss`, `src/pages/work/work.page.scss`, `src/pages/knowledge/knowledge.page.scss`, `src/pages/lab/lab.page.scss`
- **Gate**: e2e
- **Decisions**: The Home route owns no stylesheet of its own, so its frame moves from `src/app/page.scss` into the contract; the `.hero` columns and the `.portfolio` padding become parameters of it.
- acceptance:
  - "`bun tools/check-composition.script.ts` reports no page-padding, heading-column or section-gap declaration in the four route stylesheets."
  - "`bun run check:bem` stays green while each of the four routes states its distinction as a parameter of the contract instead of owning a second implementation of the frame, the heading or the grid."
  - "`bun run test -- --watch=false` passes, and the four routes keep their current content, their current interactive behaviour and their keyboard order."

### S3 — Approach, Docker, Contact and Demos compose from the contract
- **Status**: pending
- **Files**: `src/pages/approach/approach.page.scss`, `src/pages/docker/docker.page.scss`, `src/pages/contact/contact.page.scss`, `src/shared/ui/panel-shell/panel-shell.component.scss`, `src/pages/demos/demos.page.scss`
- **Gate**: e2e
- **Decisions**: Approach and Demos have no heading grid today. The contract's heading block is opt-in per route: a route that keeps its own heading declares `heading: none`, and the checker does not flag it. Contact's two breakpoint overrides of its padding are absorbed by the contract, not left behind.
- acceptance:
  - "`bun tools/check-composition.script.ts` reports no page-padding, heading-column or section-gap declaration in the four route stylesheets."
  - "`bun run check:bem` stays green while the panel shell reads the frame, the heading and the grid from the contract as its interactive variant."
  - "`bun run test -- --watch=false` passes, and the fullscreen fallback, the 20 locales and every interactive control of the four routes keep their current behaviour."

### S4 — The whole site is measured against the contract
- **Status**: pending
- **Files**: `e2e/visual-truth.spec.ts`
- **Gate**: e2e
- **Decisions**: none
- acceptance:
  - "Named browser evidence in `e2e/visual-truth.spec.ts` walks every route at 1440, 1024, 768 and 390 px and asserts the frame, the heading and the grid are the contract's at all four widths."
  - "The same evidence in `e2e/visual-truth.spec.ts` asserts that no route overflows horizontally at any of the four widths."
  - "`bun run quality:full` runs `check:composition`, so a regression in the contract fails the full gate."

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
