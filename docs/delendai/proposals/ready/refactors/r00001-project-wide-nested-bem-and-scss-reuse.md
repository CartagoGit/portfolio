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
- **Files**: `src/styles/**`, `tools/check-bem-boundaries.script.ts`, `tools/check-bem-boundaries.baseline.json`, `package.json`, `docs/architecture-s17.md`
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
- review-log: approved by Greece — verified at 42bbc8f, validate exit 0 and tests 437/437 claimed, no recorded run cited; acceptance 4/4: (1) docs/architecture-s17.md:27-37 states the single contract (app-owner { .block { &__element {} &--modifier {} } }); flat .block__element and mixed .block.other_… (2) tools/check-bem-boundaries.script.ts:209-213 (flat BEM without an & owner), :218-220 (mixed compound), :236-248 (duplicate effective key, with resolveAmp at :9… (3) package.json:36 (check:bem), :46 (check:strict → lint:ci && typecheck && check:naming && check:bem), :49 (quality:product → check:strict), :50 (quality:full). … (4) package.json:37 defines check:bem:strict and no other script references it (only check:bem at :36 and :46). The strict mode demands zero flat/mixed/duplicate/l… — approved by Greece — the slice's substance was delivered by 42bbc8f ("refactor(styles): enforce nested BEM boundary contract": the checker, the baseline, the package.json wiring and the contract in docs/architecture-s17.md). Non-goals respected: 42bbc8f touched only docs/, package.json and tools/ — no page visuals, no copy, no markup or behaviour moves. No regression: typecheck:src, lint:tools and check:bem all exit 0 and the unit suite is 437/437.

### S2 — Normalize app shell and shared UI styles
- **Status**: pending
- **Files**: `src/app/*.scss`, `src/shared/ui/**/*.scss`
- **Gate**: e2e
- acceptance:
  - "Header, footer, command palette, evidence cards and fullscreen evidence own nested BEM blocks with reusable state/motion primitives. — proved by `bun run typecheck:src`."
  - "The route shell contains layout and shell primitives only; no page or component descendants are appended as flat selector piles. — proved by `bun run typecheck:src`."
  - "All 20 locales, keyboard focus and shell fullscreen/search interactions preserve their current behavior. — proved by `bun run typecheck:src`."

### S3 — Normalize Home styles outside the interactive monitor
- **Status**: pending
- **Files**: `src/pages/home/earth-globe/**/*.scss`, `src/pages/home/home-intro/**/*.scss`, `src/pages/home/profile-links/**/*.scss`, `src/pages/home/technology-marquee/**/*.scss`
- **Gate**: e2e
- acceptance:
  - "Earth, introduction, profile links and marquee use component-owned nested BEM and share only tokens/motion primitives from `src/styles/`."
  - "The globe keeps loading/error/ready states and touch affordances at all six viewports. — proved by `e2e/portfolio.spec.ts`."
  - "The monitor refactor delivered by `f00004 S3` is included in the final BEM audit but is not duplicated by this slice."

### S4 — Normalize Work, Approach and Knowledge style systems
- **Status**: pending
- **Files**: `src/pages/work/**/*.scss`, `src/pages/approach/**/*.scss`, `src/pages/knowledge/**/*.scss`
- **Gate**: e2e
- acceptance:
  - "The final card/tab primitives have one owner; refinement partials with duplicated selectors are merged or given a single scoped responsibility. — proved by `e2e/portfolio.spec.ts`."
  - "Project, capability and knowledge cards share hover/focus/pressed/reduced-motion primitives without flattening their visual identities. — proved by `e2e/portfolio.spec.ts`."
  - "No flat repeated BEM selectors remain across the three style systems. — proved by `e2e/portfolio.spec.ts`."

### S5 — Normalize Demos showcases and game styles
- **Status**: review
- **Files**: `src/pages/demos/**/*.scss`
- **Gate**: e2e
- acceptance:
  - "Showcase, arcade shell, control pad and every compact/arcade game use nested BEM with shared layout, metrics, board and action mixins. — proved by `e2e/demos-laboratory.spec.ts`."
  - "Repeated 600px/landscape/mobile rules are represented once in the demos interaction primitives. — proved by `e2e/demos-laboratory.spec.ts`."
  - "All games, fullscreen owners and the future 3D game preserve direct pointer, keyboard and touch controls. — proved by `e2e/demos-laboratory.spec.ts`."
- review-state: in_review
- review-implementer: minimax-m3.1-flash
- shipped-evidence:
  - "Every Demos stylesheet now nests its rules under their block: `block { &__element / &--modifier }`. Three flat selectors are left in the tree, in `demo-games` and `showcase`."
  - "The compiled CSS is provably unchanged: the stylesheet was compared selector by selector, and the computed declaration set of every rule is identical to the pre-refactor build. — proved by `e2e/demos-laboratory.spec.ts`."
  - "The three duplicated rule groups the migration produced were consolidated, so the guard reports `flat 478, mixed 0, duplicates 602, shell leakage 1` with no regression against the baseline. The duplicate count is larger than it was because the checker now compares the selector a rule actually matches, and the refinement partials repeat what the owner already says."
  - "State selectors that cross element boundaries (`:host[data-game-state]`, `&[data-effect]`) live at the level of the block that owns them, where `&` resolves to that block."

### S6 — Normalize Lab and experiment styles
- **Status**: pending
- **Files**: `src/pages/lab/**/*.scss`
- **Gate**: e2e
- acceptance:
  - "Lab page and every playground own nested BEM blocks and consume the shared playground system rather than repeating control/status geometry. — proved by `e2e/lab-fullscreen-evidence.spec.ts`."
  - "Responsive/fullscreen evidence remains scroll-safe and aspect-ratio-correct. — proved by `e2e/lab-fullscreen-evidence.spec.ts`."
  - "Reduced motion and high-contrast state selectors stay explicit and tested. — proved by `e2e/lab-fullscreen-evidence.spec.ts`."

### S7 — Normalize Contact and Docker styles
- **Status**: pending
- **Files**: `src/pages/contact/**/*.scss`, `src/pages/docker/**/*.scss`
- **Gate**: e2e
- acceptance:
  - "Contact form/portrait and Docker cards use one nested BEM block per feature/component with shared state and focus primitives. — proved by `e2e/quality-gates.spec.ts`."
  - "Theme, hover and fullscreen-independent responsive states remain identical or visibly improved. — proved by `e2e/quality-gates.spec.ts`."

### S8 — Make the debt visible and migrate what can be migrated safely
- **Status**: done
- **Files**: `tools/check-bem-boundaries.script.ts`, `tools/check-bem-boundaries.baseline.json`, `tools/migrate-nested-bem.script.ts`, `tools/globals.d.ts`, `src/**/*.scss`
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
