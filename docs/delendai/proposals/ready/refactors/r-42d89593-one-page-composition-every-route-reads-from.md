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

Every route re-declares the same composition with different numbers. Work, Lab and Docker pad their page with `clamp(3rem, 5vw, 5.5rem) 0`; Knowledge pads with `clamp(var(--space-12), 5vw, 5.5rem) 0`; Approach pads with `var(--space-8) 0`; Contact pads with `clamp(3rem, 5vw, 5rem) 0`. The heading block is the same shape in all of them — an eyebrow, a title, a detail and an action rail — and it is laid out four different ways: `1fr 1.5fr 1fr` on Work and Knowledge, `minmax(0, 1.5fr) minmax(260px, 0.8fr) auto` on Lab, `minmax(0, .9fr) minmax(0, 1.1fr)` on Docker and `minmax(280px, 0.85fr) minmax(0, 1.15fr)` on Contact. The gaps are five different expressions of one intent. The Demos route already has the answer: `app-panel-shell` is the canonical composition for an interactive surface and every panel in it renders from the same tokens, radii and action geometry. A visitor who moves between routes sees the same page five times with five different rulers, and a maintainer who wants to change the rhythm of the site has to find and edit the same decision in eight files.

## non-goals

- Redesigning any page's visual identity, copy or content.
- Replacing the panel shell, the theme tokens or Angular's view encapsulation.
- Removing the distinction between routes: a page may still have its own accent, its own column ratio and its own density, as long as it is a parameter of the contract.
- Moving behaviour or markup only to make a stylesheet pass the checker.

## slices

- global_gate: none

### S1 — Declare the composition contract and prove it mechanically
- **Status**: pending
- **Files**: `new:src/styles/composition/_index.scss`, `new:src/styles/composition/_page-frame.scss`, `new:src/styles/composition/_heading.scss`, `new:src/styles/composition/_section-grid.scss`, `new:tools/check-composition.script.ts`, `src/styles/tokens/_scale.scss`, `src/styles/tokens/_index.scss`, `package.json`
- **Gate**: type
- **Decisions**: none
- acceptance:
  - "`bun tools/check-composition.script.ts` passes against the contract, which declares one page frame, one heading block and one section grid in `src/styles/composition/_index.scss`, each with named parameters for what a page may change."
  - "`bun tools/check-composition.script.ts` fails when a page stylesheet declares its own page padding, its own heading columns or its own section gap instead of consuming the contract, and reports file and line with the parameter to use."
  - "`bun run quality:product` runs `check:composition`, so the checker is part of the product gate."
  - "`bun tools/check-composition.script.ts` reads every space the contract uses from `src/styles/tokens/_scale.scss`, so the contract introduces no literal of its own."

### S2 — Home, Work, Knowledge and Lab compose from the contract
- **Status**: pending
- **Files**: `src/pages/home/home-intro/home-intro.component.scss`, `src/pages/work/work.page.scss`, `src/pages/knowledge/knowledge.page.scss`, `src/pages/lab/lab.page.scss`
- **Gate**: e2e
- **Decisions**: none
- acceptance:
  - "`bun tools/check-composition.script.ts` reports no page-padding, heading-column or section-gap declaration in the four route stylesheets."
  - "`bun run check:bem` stays green while each of the four routes states its distinction as a parameter of the contract instead of owning a second implementation of the frame, the heading or the grid."
  - "`bun run test -- --watch=false` passes, and the four routes keep their current content, their current interactive behaviour and their keyboard order."

### S3 — Approach, Docker, Contact and Demos compose from the contract
- **Status**: pending
- **Files**: `src/pages/approach/approach.page.scss`, `src/pages/docker/docker.page.scss`, `src/pages/contact/contact.page.scss`, `src/shared/ui/panel-shell/panel-shell.component.scss`, `src/pages/demos/demos.page.scss`
- **Gate**: e2e
- **Decisions**: none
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
- `bun tools/check-composition.script.ts` reads every space the contract uses from `src/styles/tokens/_scale.scss`, so the contract introduces no literal of its own.
- `bun tools/check-composition.script.ts` reports no page-padding, heading-column or section-gap declaration in the four route stylesheets.
- `bun run check:bem` stays green while each of the four routes states its distinction as a parameter of the contract instead of owning a second implementation of the frame, the heading or the grid.
- `bun run test -- --watch=false` passes, and the four routes keep their current content, their current interactive behaviour and their keyboard order.
- `bun tools/check-composition.script.ts` reports no page-padding, heading-column or section-gap declaration in the four route stylesheets.
- `bun run check:bem` stays green while the panel shell reads the frame, the heading and the grid from the contract as its interactive variant.
- `bun run test -- --watch=false` passes, and the fullscreen fallback, the 20 locales and every interactive control of the four routes keep their current behaviour.
- Named browser evidence in `e2e/visual-truth.spec.ts` walks every route at 1440, 1024, 768 and 390 px and asserts the frame, the heading and the grid are the contract's at all four widths.
- The same evidence in `e2e/visual-truth.spec.ts` asserts that no route overflows horizontally at any of the four widths.
- `bun run quality:full` runs `check:composition`, so a regression in the contract fails the full gate.
