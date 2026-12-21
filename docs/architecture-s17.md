# S17 component ownership and reuse

## Cohesive owners

| Surface | Owner | Boundary |
|---|---|---|
| Route composition | `DockerPageComponent`, `DemosPageComponent`, `ContactPageComponent`, `LabPageComponent`, `WorkPageComponent` | Routes compose focused pieces and localized data; page classes do not own multiple game/form/playground state machines, and they do not resolve a mark or split a string themselves. |
| Hero orchestration | `HeroMonitorComponent` | Preview selection, monitor expansion, depth transitions and console state. |
| Chart/destination metadata | `hero-monitor.catalog.ts` | Pure labels, icon paths and effect registries; directly tested. |
| Globe metadata | `earth-texture.catalog.ts` | 34 typed presets, categories, locale labels and origin labels; directly tested. |
| Globe controls | `EarthGlobeControlsComponent` | Category tabs, texture buttons, ARIA state, the ids that bind the two strips together and the DOM lookups inside its own host. Parent owns only the selected values. |
| Globe rendering | `EarthGlobeComponent` + `EarthRenderer` | The component owns input, RAF, texture LRU and route teardown; the renderer owns WebGL upload, shader compilation, context listeners and idempotent GPU release. |
| Runtime teardown | `HeroMonitorFacade` + fullscreen coordinator owners | Queued panel/effect timers and frames are cancelled and cleared; destroyed facades reject late scheduling. Named WEBGL-01 evidence proves repeated route entry owns one canvas and no stale node. |
| Work visual art | `WorkProjectVisualComponent` | Six decorative project modes with one typed `IHeroPanelId` contract. |
| Work technology marks | `work-visuals.constant.ts` | One lookup translates technology terms into semantic SVG/color pairs. |
| Catalogue marks | `src/domain/demo-visuals.constant.ts` | One owner for the mark of a demo, a platform and a project. The registry resolves the path, the status chips and the catalogue presentation; the routes render what they are given. |
| Contact delivery | `ContactDeliveryService` | HTTP boundary, timeout and fallback state separate from the form component. |
| Lab interactions | dashboard/workflow/motion/accessibility/concurrency components | One state machine or calculation domain per child; route remains composition-only. |
| Fullscreen control | `src/styles/motion/_index.scss` mixin `fullscreen-control` | One icon-only geometry/aria contract; each feature chooses the smallest interactive target. |
| Globe texture cache | `EarthGlobeComponent` | Quaternion/input owns loading and a four-entry LRU budget; the renderer only uploads/draws the current canvas. |
| Public visual assets | `public/images/{brand,games,globe,profile}` | Domain-owned folders; no root-level brand/portrait/globe files. |
| Demos interaction | `DemosPageComponent`, `ArcadeGamesComponent`, `DemoGamesComponent`, `ShowcaseComponent` | The route composes a six-game arcade, six-scene showcase and eight compact laboratory games; each game owns state while shared shells and control primitives own interaction mechanics. |
| Docker visual identity | `src/domain/demo-visuals.constant.ts` → `publicLinkImage('Docker Hub')` | The Docker Hub mark is resolved once by the registry and reused by footer, Work directory and Docker cards; no template and no route carries an asset path. |
| Docker route | `DockerPageComponent` | Composition root: the image catalogue, the registry and the locale. It holds no algorithm and no repeated link markup. |
| Demos route | `DemosPageComponent` | Composition root: the registry hands over the catalogue with its marks and the route renders it. |

## The catalogue registry

`src/domain/demo-visuals.constant.ts` is the single owner of how a public
catalogue entry is presented. It answers four questions and nothing else:

| Question | Contract | Line |
|---|---|---|
| Which mark does this demo show? | `demoVisual(title)` | `src/domain/demo-visuals.constant.ts:64` |
| Which mark does this platform or project show? | `publicLinkVisual(label)` / `publicLinkImage(label)` | `src/domain/demo-visuals.constant.ts:78`, `:90` |
| Which entries does the demo catalogue hold, with which mark? | `demoPresentations()` | `src/domain/demo-visuals.constant.ts:102` |
| How is a localized status split into badges? | `statusParts(status)` | `src/domain/demo-visuals.constant.ts:113` |

The registry exists because two places used to answer the first question on
their own, and the answers drifted:

- The Docker mark was resolved by the Docker route itself
  (`PUBLIC_LINKS.find(...)` inside `docker.page.ts`), while the footer and the
  work directory read the same catalogue. Three surfaces, one mark, and the
  route that owned the lookup could disagree with the two that did not.
- The Print CV mark was written out twice: once as a public project and once as
  a demo. The registry now resolves a demo that is also a public project from
  the public catalogue (`src/domain/demo-visuals.constant.ts:64`), so the path
  exists once.
- The Docker route also carried a second, unread copy of the status of every
  image (`'Maintained · updated 2026'` in the catalogue) while the route
  rendered the localized status from the content files. The dead copy is gone;
  the localized content is the only owner of the status.

## SCSS ownership

- Every component styles one host owner and one nested BEM block: `app-owner { .block { &__element { ... } &--modifier { ... } } }`. A custom-element modifier that binds to the host uses the explicit nested form `&.app-owner--modifier`; the checker recognizes it without permitting unrelated flat classes.
- Selectors that represent descendants must be nested from the block with `&__`; flat `.block__element` declarations and mixed compounds such as `.block.other__element` are not accepted as new code.
- State attributes/classes (`.is-active`, `[data-state]`, `[aria-pressed]`) stay inside the element they modify; keyframes and token definitions remain root-owned.
- Shared interaction, responsive, focus and motion geometry belongs in `src/styles/` or a single concern-owned system partial. Feature partials own a coherent responsibility, not one last-wins layer after another. Page and global shell SCSS may reference only the explicit shell allowlist; new feature classes or `app-*` components fail the gate unless their shell ownership is reviewed.

The BEM regression boundary is executable:

- `bun run check:bem` rejects counts above the versioned debt baseline in `tools/check-bem-boundaries.baseline.json`.
- Each refactor slice reduces that baseline; the final closure runs `bun run check:bem:strict`, which requires zero flat BEM, mixed BEM, duplicate effective rule or shell-leakage debt.
- `tools/check-bem-boundaries.script.ts --inventory` is the deterministic review output; package quality gates call the non-regression mode so the project cannot add debt while historical SCSS is migrated.

 The monitor cascade now loads four concern-owned partials:

1. `home-refinement` — visual hierarchy shared across monitor sections.
2. `console-header-final` — header/platform/console chrome geometry.
3. `monitor-laptop-final` — physical laptop, orb and desktop/mobile spatial contract.
4. `monitor-accessibility-final` — readable labels, overflow, chart representations and globe overlay.

The former `console-final` and `console-layout-final` partials are deleted because no runtime import or independent owner remained. The active cascade contains only `home-refinement`, `console-header-final`, `monitor-laptop-final` and `monitor-accessibility-final`.

## Reuse and testability

- `demoVisual(title)` is consumed by both Demos and Work, and the Print CV
  mark it returns is the public catalogue's mark, not a second declaration.
- `publicLinkVisual(label)` / `publicLinkImage(label)` are the only place a
  route resolves a platform mark; the Docker cards read the Docker Hub mark
  through them instead of searching the catalogue themselves.
- `demoPresentations()` hands the Demos route the catalogue with the mark of
  every entry attached, so the route no longer spreads a mark into a catalogue
  record by hand.
- `statusParts(status)` splits a localized status into its badges; the Docker
  route asks for the parts and no longer splits a string itself.
- The Docker card writes its two destinations once as a typed list and the
  template reads them with one loop, so the link markup exists once.
- Technology chip marks are resolved once by `workTechnologyVisual(label)` rather than encoded in the template.
- Earth labels and options are no longer embedded in `HeroMonitorComponent`.
- Globe controls now test category/texture output without constructing the full monitor.
- Project visual modes are directly tested for all six `IHeroPanelId` values.
- The extracted catalogues have direct integrity/parity tests.
- Route/page specs remain part of the full app test matrix and cover composition plus localized output.
- Fullscreen targets only the interactive surface: monitor, showcase stage, active game board or individual Lab experiment card.
- `e2e/visual-truth.spec.ts` names viewport/route/theme/locale failures separately from functional smoke tests.

## Tool ownership

The tooling is organised by role, so a reader can tell what a file is for
without opening it:

| Role | Directory | Files |
|---|---|---|
| Gates | `tools/checks/` | the fifteen `check-*.script.ts` files that decide whether the tree is acceptable: `check-bem-boundaries`, `check-bundle-budget`, `check-catalogue-copy`, `check-composition`, `check-contact-delivery`, `check-delendai`, `check-file-naming`, `check-icon-marks`, `check-proposals`, `check-public-assets`, `check-public-boundary`, `check-public-evidence`, `check-release-policy`, `check-root-pages` and `check-theme-contrast` |
| Scripts | `tools/scripts/` | the eight one-off scripts: `citation-proposals`, `inject-tech-lab-i18n`, `link-delendai-core`, `migrate-nested-bem`, `release-changelog`, `release-version`, `visual-audit` and `write-profile-evidence` |
| Generators | `tools/generators/` | reproducible asset generation; the duplicate root generator is removed |
| Baseline | `tools/check-bem-boundaries.baseline.json` | the recorded BEM debt the gate compares against |

**The move is done.** The gates are in `tools/checks/`, the one-off scripts are in
`tools/scripts/`, and every `package.json` path names the owner it calls:
`check:bem` and `check:bem:strict` call `tools/checks/check-bem-boundaries.script.ts`,
`check:composition` calls `tools/checks/check-composition.script.ts`,
`check:naming` calls `tools/checks/check-file-naming.script.ts`,
`check:root-pages` calls `tools/checks/check-root-pages.script.ts`,
`check:proposals` calls `tools/checks/check-proposals.script.ts`,
`check:public-boundary` and `check:public-assets` and `check:public-evidence`
and `check:theme-contrast` and `check:icon-marks` and `check:catalogue-copy`
and `check:contact-delivery` call their owner in the same directory,
`check:bundle-budget` calls `tools/checks/check-bundle-budget.script.ts`,
`mcp:check` calls `tools/checks/check-delendai.script.ts`, `mcp:link` and
`prepare` call `tools/scripts/link-delendai-core.script.ts`, `migrate:bem`
calls `tools/scripts/migrate-nested-bem.script.ts`, `release:version` and
`release:changelog` call their owner in `tools/scripts/`, and `release:check`
calls `tools/checks/check-release-policy.script.ts`. The lint of the tools
covers both directories: `lint:tools` globs `tools/**/*.script.ts`.

Product scripts in `package.json` compose these owners into `check`, `quality`
and `mcp` gates; templates and services do not shell out to tooling.

## Named findings outside this slice

The S17 lock covers eight files: this document, the catalogue registry, the
Docker route (component, template and spec), the Demos route and the globe
controls. Everything below was found while doing that work and could not be
fixed from inside the lock, so it is named here with the owner that has to fix
it. Each finding states the lines that prove it.

### F-01 — The demo art system is declared twice, and the page copy cannot apply

- `src/pages/demos/demos.page.scss:50-152` declares the card frame
  (`min-height: 190px`, the border, the radius, the background and the same
  transition) and the five `> a[data-demo='…']::before` art rules at `:86`,
  `:96`, `:113`, `:128` and `:142`.
- `src/pages/demos/demos.page.scss:229-264` declares the six `demo-card-*`
  keyframes those rules animate.
- `src/shared/ui/evidence-card/evidence-card.component.scss:13-31` declares the
  same frame, `:163`, `:174`, `:192`, `:204` and `:219` declare the same five
  art rules, and `:246-281` the same six keyframes under their own names.
- `src/pages/demos/demos.page.scss:153-228` declares `&__link-logo`, a logo
  tile that no longer exists in the template: the card component owns it
  (`evidence-card.component.scss:118-156`).

Why this is one system declared twice and not two designs: the demo cards are
rendered by `app-evidence-card`, so the anchor that carries `data-demo` belongs
to the card's template. Under Angular's emulated encapsulation a parent's rule
cannot select a child's element, so the page's copy cannot reach the card and
the card's copy is the one that paints. The two copies also disagree on the
details the page wrote down — a 58px logo column against the card's 64px,
`#ff5a5a30` against `#ff5a5a40` — which is what a duplicated system looks
like when nobody owns it.

Owner: `src/shared/ui/evidence-card/evidence-card.component.scss` keeps the
frame and the art; `src/pages/demos/demos.page.scss` deletes `:50-152`,
`:153-228` and `:229-264`. The `&__links` grid at `:44-49` stays, because the
grid is the route's.

Verification: `bun run check:bem` must not report a rise in duplicates, and
`/demos` has to be looked at at 1366×768 and 390×844 in two themes to confirm
the cards keep their art. The unreachable claim follows from the framework's
encapsulation; this slice did not capture a browser proof of it.

### F-02 — The gates are still flat in `tools/` — CLOSED

The gates sat in `tools/` next to the generators and the one-off scripts, and
`tools/scripts/` held a single script. The role separation the human asked for
is stated in *Tool ownership* above, and the move has been made: the fifteen
gates live in `tools/checks/`, the eight scripts in `tools/scripts/`, the
generators in `tools/generators/`, and every `package.json` path names the
owner it calls. The lint of the tools covers both directories.

### F-03 — The shared layer still has one control primitive, and the hit target is a page concern — CLOSED

- `src/styles/motion/_index.scss` declares six mixins: `composited:15`,
  `opacity-transform-transition:21`, `neon-glow:28`, `cyan-glow:33`,
  `orb-base:42` and `fullscreen-control:53`. Only the last one is a control
  primitive.
- The demo primitives are real and shared inside their own tree —
  `src/pages/demos/_demos-interaction-system.scss:19` `hit-target`,
  `:28` `hit-target-height`, `:56` `game-stage`, `:77` `game-controls`,
  `:114` `game-layout`, `:222` `game-board`, `:230` `action-cluster` — and
  every arcade stylesheet consumes them now. They live in a page-owned
  partial, though, so no other feature can reach them.

What was missing: the 44px hit target was the geometry every interactive
surface needs and it existed only for the demos. **This is closed.** The
shared layer now owns it: `src/styles/motion/_hit-target.scss` declares
`hit-target` (the 44px box, the focus ring and the reduced-motion rule) and
`hit-target-height`, and `src/styles/motion/_index.scss` forwards it, so any
feature can consume it. The system of the games keeps its own names and calls
the shared primitive (`src/pages/demos/_demos-interaction-system.scss`), and
the eight stylesheets that wrote the floor by hand now consume it too.

The check that guards it is `bun run check:hit-target`
(`tools/checks/check-hit-target.script.ts`), and it is part of `check:strict`.
It proves that the primitive declares the whole contract, that the games
consume it instead of repeating it, and that **no** stylesheet of the demos
writes the floor by hand. It fails when the mixin is deleted: removing
`src/styles/motion/_hit-target.scss` makes the check exit 1 with the reason
that the shared touch target is the owner of the floor.

### F-04 — The monitor cascade is a last-wins visual system

- Five files declare the monitor: `hero-monitor.component.scss` (809 lines),
  `_console-header-final.scss` (117), `_home-refinement.scss` (252),
  `_monitor-accessibility-final.scss` (1060) and `_monitor-laptop-final.scss`
  (1018) — 3256 lines in total, and 50 selectors are declared in more than one
  of them. The last file in the cascade wins.
- The clearest case is the globe controls, which are a standalone component
  with no stylesheet of their own: their geometry is declared twice, in
  `_monitor-accessibility-final.scss:480-716` and
  `_monitor-laptop-final.scss:954-987`.

Owner: `EarthGlobeControlsComponent` owns its own stylesheet
(`earth-globe-controls.component.scss`) and the monitor partials keep the
monitor's own concerns. The component file is inside this slice's lock; its
stylesheet is not, and creating one is outside the lock as well.

### F-05 — The Docker image catalogue is route data that lives in the route

- `src/pages/docker/docker.page.ts:44-113` declares the six public images with
  their purpose, command, technologies and destinations. The proposal's design
  says the route data stays in the domain: `src/domain/data.constant.ts`
  already owns `DEMOS`, `HERO_PANELS` and `PUBLIC_LINKS`.
- The route itself is now a composition root — it holds the catalogue, the
  registry and the locale and nothing else — so the remaining step is only
  where the catalogue is declared.

Owner: `src/domain/data.constant.ts` gains `DOCKER_IMAGES` and the route
imports it. Blocked: `src/domain/data.constant.ts` is outside the lock.

### F-06 — The Demos substance objection is deferred to the demo owners, not dropped

- The route composes six arcade games, six showcase scenes, eight compact games
  and the technology lab (`src/pages/demos/demos.page.html:16-47`). The human
  review asked for more substance than that composition.
- This slice is the ownership slice: it gives the catalogue one owner and the
  route one contract. The demo content belongs to the demo proposals — f00001
  S9, f00005, f00006 and f00009, all delivered — and to the in-progress
  `q00001` plan. The substance is therefore explicitly deferred to those
  owners: the demos route keeps the 6+6+8 composition, and a new demo or game
  arrives with a slice that can carry its own catalogue entry, its own state
  and its own tests.

### F-07 — The arcade tree: closed at HEAD by another slice

- The previous review recorded the 44px hit target written out in seven places
  and the `&__stage { min-height: 230px; }` repeated in four arcade game
  stylesheets, with six of them not consuming the shared primitives.
- At HEAD that is no longer the case: every stylesheet in
  `src/pages/demos/arcade/` consumes
  `src/pages/demos/_demos-interaction-system.scss`, the hit target is written
  once (`arcade-control-pad.component.scss:43`) and the stage height once
  (`rpg-battle-game.component.scss:14`, as `clamp(230px, 33vh, 360px)` through
  `game-stage-floor`). Commits `9a0c0e3` and `7d6419b` (r00001 S5) carry that
  work.
- Recorded so the next review measures against the state that closed the item
  instead of against an older tree.

## Acceptance evidence

| # | Criterion | Proof |
|---|---|---|
| 1 | Route page components remain thin composition roots | `src/pages/docker/docker.page.ts:114-136` — the class holds the catalogue, the registry and the locale; the mark is resolved by `publicLinkImage` (`:118`) and the status is split by `statusParts` (`:126`), so no algorithm is written in the route. `src/pages/demos/demos.page.ts:34` — the route asks the registry for the catalogue and renders it. |
| 2 | Cohesive interaction systems are split into focused standalone components | `src/pages/home/hero-monitor/earth-globe-controls.component.ts:39-169` — the component owns its own DOM (`:140`), the ids that bind its two strips (`:56`, `:57`, `:73`) and its focus movement (`:154`); the monitor keeps only the selected values. |
| 3 | Non-UI algorithms live in typed helpers/services | `src/domain/demo-visuals.constant.ts:113` `statusParts` and `:64`/`:78` the mark lookups — the string split and the catalogue lookups are typed helpers in the domain layer, tested directly in `src/pages/docker/docker.page.spec.ts:83`, `:100` and `:108`. |
| 4 | Repeated SCSS and template structures are consolidated | Template: `src/pages/docker/docker.page.html:58-64` — one link shape for every destination instead of two copies of it; `src/pages/home/hero-monitor/earth-globe-controls.component.html:14-40` — the ids that bind the two strips are written once in the component that owns them. SCSS: the remaining duplication is outside this lock and is named as F-01, F-03 and F-04 with their owners. |
| 5 | No component owns unrelated route/page concerns, no duplicated last-wins visual system is accepted, and every extracted public contract has direct tests | The catalogue mark has one owner: the Docker route no longer searches `PUBLIC_LINKS` itself (`docker.page.ts:118`) and the Print CV path is declared once (`demo-visuals.constant.ts:64`). The globe controls no longer name a block of the monitor they live in (`earth-globe-controls.component.ts:140`). The extracted contracts are tested in `src/pages/docker/docker.page.spec.ts:83-115`, and the specs of the affected routes still pass. |

## Review rationale

A boundary was accepted when it represented one reason to change: visual catalogue data, GPU rendering, control state, delivery integration or project decoration. Extraction was not based on line-count targets alone; it keeps templates and state with the component that owns the interaction while moving pure algorithms and registries to directly testable helpers.

The boundaries of this slice, and why each one is cohesive:

- **The catalogue registry (`src/domain/demo-visuals.constant.ts`).** One
  reason to change: *which mark a catalogue entry shows, and how its status is
  presented*. The mark of a demo, of a platform and of a project is one kind
  of fact, and it was written in three places — the public catalogue, the demo
  registry and the Docker route — so the registry is where the answers live.
  The status split belongs to the same question because a status is shown as
  the chips of a card, and the chips are presentation. It is not a general
  utility module: it knows about catalogue entries and nothing else.
- **The Docker route.** One reason to change: *the Docker page*. It composes
  the catalogue, the registry and the locale. It is thinner not because the
  lines moved elsewhere but because the two decisions it used to make — which
  file the Docker mark is, and where the parts of a status come from — are
  decisions about the catalogue, not about the page.
- **The Demos route.** One reason to change: *the demos page*. The catalogue
  and the marks travel together in one registry call, so a demo can never be
  rendered without its artwork and the route cannot show the artwork of
  another demo.
- **The globe controls.** One reason to change: *the globe's texture
  selection*. The component owns the two strips, the ids that bind them, the
  roving focus and the DOM lookups inside its own host. It stopped naming a
  block of the monitor it lives in, because the block belongs to the monitor
  and the control belongs to the component: a component that reaches for a
  parent's class name owns a page concern it should not own.
- **The art system (F-01).** The frame, the five per-demo art rules and the
  six keyframes are one visual system for one card, so they belong to the
  card component — not to the route that used to render the card and no
  longer does.
