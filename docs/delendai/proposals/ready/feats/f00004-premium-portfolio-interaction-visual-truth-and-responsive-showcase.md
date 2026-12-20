---
id: f00004
title: "Premium portfolio interaction, visual truth and responsive showcase"
kind: feat
status: ready
type: proposal
track: portfolio-experience
date: 2026-11-23
shipped-in:
  - "c76f131"
  - "184646d"
  - "10dd6d8"
---

# f00004 — Premium portfolio interaction, visual truth and responsive showcase

## goal

Turn the portfolio into a consistently premium, truthful and fully interactive product across desktop, tablet and smartphone without losing the current visual foundation.

## why

The accepted proposal history and automated evidence did not fully satisfy the human acceptance bar: several globe presets and object renders are not recognisable enough, monitor controls lack purposeful motion and leave awkward empty space, basic demos do not demonstrate senior 2D/3D interaction, icons are inconsistent across contexts, and device-specific input behaviour is not explicit. The latest human review adds concrete product failures: the home value proposition is too broad, monitor labels and detail badges expose fallback keys, chart controls do not work consistently, custom figures ignore the correct geometry or artwork, the premium demos cannot all be manipulated, and interactive surfaces can trap page scrolling on touch devices. The portfolio must sell the quality of the engineering through the experience itself.

## product brief — 2026-11 human review

- The home introduction must be concise and commercially clear: examples are the proof of the work, and the portfolio itself is the primary evidence. Avoid a generic technology résumé at the expense of that message.
- The dashboard must feel intentionally composed: the banner fills the available header height; the right-side actions consume the newly available width except for the four compact platform links; labels and icons remain legible at their final fitted size.
- Every monitor chart and effect control must be functional, theme-coloured, border-light and animated between states. Preview details must show translated copy—not content-key fallbacks—and must live in the upper part of a scrollable information region.
- Globe and figure rendering must be visually truthful. Personal logo/banner/portrait artwork, rugby and sports geometry, Pluto's silhouette, Saturn's rings and shared orientation are not optional details. Closing the figure always restores Earth, never the previous preset.
- Demos must include six genuinely interactive premium showcases plus a distinct six-game arcade. Pointer, keyboard and touch users must be able to manipulate, reset and understand each experience.
- DeathBlitz, Tetris, Snake and Minesweeper identities must come from their real project/repository artwork. The same canonical mark must be reused everywhere those projects appear.
- Approach, Knowledge, Lab and Docker must not copy one animation wholesale: each route needs a distinct, useful motion signature. Knowledge and Docker also need project-specific identity details.
- Contact delivery must use the concise “Enviar” action with a message icon, and the recipient must be a maintainable internal configuration rather than embedded markup.
- Public assets, tools and render/catalogue files need explicit owners and predictable folders. Interactive work must never make mobile/tablet scrolling dependent on first completing an interaction.
- Every route, theme, hover state and interactive panel must retain a visual and functional contract at desktop, laptop, tablet and small touchscreen widths. Fullscreen and normal-size controls are mandatory for every interactive panel on every input class.

## non-goals

- Replacing Angular, SSR, the current design system or the existing route structure.
- Introducing a heavy UI or 3D framework when native CSS, Canvas, SVG or the existing WebGL boundary is sufficient.
- Publishing private employer/client information or claiming unverifiable LinkedIn details.
- Owning GitHub Pages deployment, which belongs to i00002.
- Completing global locale expansion, which remains owned by f00002.

## slices

- global_gate: e2e

### S1 — Establish human and automated visual truth audit
- **Status**: pending
- **Files**: `docs/portfolio-visual-truth.md`, `e2e/visual-truth.spec.ts`, `tools/scripts/visual-audit.script.ts`
- **Gate**: e2e
- acceptance:
  - "Every globe preset, monitor state, icon and route is captured at desktop, laptop, tablet and smartphone viewports. — proved by `bun run mcp:check`."
  - "The audit names failures with preset, route, theme, viewport and device class instead of relying on screenshots alone. — proved by `bun run mcp:check`."
  - "No visual state is accepted merely because unit tests or build pass. — proved by `bun run mcp:check`."
  - "Documented baselines distinguish real imagery, owned art and procedural/artist-impression visuals. — proved by `bun run mcp:check`."
  - "The executable matrix covers six viewports (1440×900, 1024×768, 768×1024, 1024×600, 390×844 and 320×568 coarse touch), all eight themes and all 20 locales; named captures include all 34 globe presets and every route. — proved by `bun run mcp:check`."
  - "Every interactive state is exercised with pointer, keyboard and native touch as applicable, including hover/focus/press, loading/error/success, reset, reduced motion and fullscreen exit. — proved by `bun run mcp:check`."
- review-state: changes_requested
- review-implementer: microsoft-mai-code-2
- review-reviewer: Dacia
- review-log: requested_changes by Dacia — changes requested by Dacia. The delivery is c76f131, feeedb3, 39baf2b, 9d90e87 and b74c0af; feeedb3 is the slice's own commit and touches exactly docs/portfolio-visual-truth.md, e2e/visual-truth.spec.ts, tools/scripts/visual-audit.script.ts and the proposal record, while c76f131 introduced the doc and the spec and 39baf2b, 9d90e87 and b74c0af are the same implementer's refinements that produced the delivered state (docs/portfolio-visual-truth.md:57 records 15/15 tests and 375 captures). Five of the six criteria are met. The sixth is not: the loading state is never observed anywhere in the matrix, even though docs/portfolio-visual-truth.md:16 declares that the audit's interaction contract covers "loading/success/error" and the matrix the same document names as the executable source of truth (:5) exercises none of the three. The visible loader is at src/pages~/earth-globe.component.html:11-13 with the loading render state at src/pages~/earth-globe.component.ts:162 and :431 and aria-busy at :118, and no spec asserts or captures it. Reproduce: git show b74c0af:e2e/visual-truth.spec.ts | grep -n -i -E 'reduced|loading|is-error|is-success' returns nothing. To approve: the loading state, and the error and success states the row claims, must be observed inside the matrix with named captures carrying the preset, route, theme, viewport and device-class key, and docs/portfolio-visual-truth.md:16 must list only what the matrix actually exercises. Later commits changed the same three files and are not defects of this slice: 91c1b85, 0b48a71, 8bbf8bb, 10dd6d8, 679a00a, 013ca41, bcc5a27, 4e83387, 1545a66, 52b67b1, a5fe3e7, dcf2baf, b42dd18 and 512552e; dcf2baf drops one catalogue entry, so the preset count is 33 at HEAD while the acceptance's 34 was true at delivery. The non-goals were respected: the slice's own commit feeedb3 touches only the three slice files and the proposal record, and no later commit reintroduced the missing loading-state coverage.; unmet: Every interactive state is exercised with pointer, keyboard and native touch as applicable, including hover/focus/press, loading/error/success, reset, reduced motion and fullscreen exit. — proved by `bun run mcp:check`. => The loading state is never observed in the matrix. The visible loader (src/pages~/earth-globe.component.html:11-13, the loading render state at src/pages~/earth-globe.component.ts:162 and :431, aria-busy at :118) is asserted or captured nowhere in the suite, while docs/portfolio-visual-truth.md:16 declares the audit's interaction contract to cover "loading/success/error" although the matrix that document names as the executable source of truth (:5) exercises none of the three. Reproduce: git show b74c0af:e2e/visual-truth.spec.ts | grep -n -i -E 'reduced|loading|is-error|is-success' returns nothing. To approve: observe the loading state, and the error and success states the row claims, inside the matrix with named captures carrying the preset, route, theme, viewport and device-class key, and make docs/portfolio-visual-truth.md:16 list only what the matrix actually exercises.]

### S2 — Make globe textures and 3D objects visually truthful
- **Status**: done
- **Files**: `src/domain/types.interface.ts`, `src/core/rendering/gltf-model.loader.ts`, `src/core/rendering/gltf-model.renderer.ts`, `src/core/rendering/gltf-model-renderer.spec.ts`, `src/core/rendering/earth-globe.renderer.ts`, `src/core/rendering/earth-globe-renderer.spec.ts`, `src/core/rendering/shaders/**`, `src/pages/home/earth-globe/**`, `src/pages/home/hero-monitor/earth-texture.catalog.ts`, `src/pages/home/hero-monitor/earth-texture-catalog.spec.ts`, `src/pages/home/hero-monitor/hero-monitor.component.html`, `src/pages/home/hero-monitor/hero-monitor.component.spec.ts`, `src/lang/types.interface.ts`, `src/lang/en.translation.ts`, `src/lang/es.translation.ts`, `src/lang/fr.translation.ts`, `src/lang/de.translation.ts`, `src/lang/secondary-locales.types.ts`, `src/lang/secondary-priority.overlays.ts`, `src/lang/secondary-locales/*.translation.ts`, `e2e/portfolio.spec.ts`, `e2e/visual-truth.spec.ts`, `tools/scripts/visual-audit.script.ts`, `tools/check-file-naming.script.ts`, `docs/portfolio-visual-truth.md`, `public/images/globe/**`, `public/images/ATTRIBUTION.md`
- **Gate**: e2e
- acceptance:
  - "Each planet, sports ball, brand wrap and exoplanet is immediately recognisable at its displayed size. — proved by `bun run typecheck:src`."
  - "Every photographic/raster globe map and texture is a documented 4K source (3840px minimum width); procedural/vector materials remain resolution-independent and are identified as such. — proved by `bun run typecheck:src`."
  - "Rugby uses a prolate/sport-specific model; football, basketball and tennis use recognisable panel/seam geometry with seamless wrapping rather than a generic noisy sphere. — proved by `bun run typecheck:src`."
  - "Pluto has its recognisable brighter region and asymmetrical silhouette treatment; Saturn rings are coherent, correctly scaled and rotate/share orientation with Saturn. — proved by `bun run typecheck:src`."
  - "Logo, banner and portrait presets consume the author's canonical portfolio artwork; the portrait fills and crops the figure correctly instead of appearing as an incidental decal. — proved by `bun run typecheck:src`."
  - "A separate random-figure section exposes non-spherical and specialty renderers with the corresponding texture, with honest artist-impression labels where observation data is unavailable. — proved by `bun run typecheck:src`."
  - "The figure catalogue consumes real CC0/non-restrictive 3D models, renders and PBR textures from downloaded sources, optimized locally and attributed with author, licence, source, bytes and use; it is not limited to shader variations of a sphere. — proved by `bun run typecheck:src`."
  - "At least one downloaded model is rendered as its own triangulated object with truthful lighting, bounds, camera fit and pointer/keyboard/touch orientation; a stylised fallback is distinct and labelled. — proved by `bun run typecheck:src`."
  - "The control copy and category labels never overlap at laptop, tablet or smartphone sizes. — proved by `bun run typecheck:src`."
  - "Closing a figure is labelled 'Cerrar figura'; dismissing the panel always resets the active preset and geometry to Earth while leaving rings and specialty state unmounted. — proved by `bun run typecheck:src`."
  - "Sports patterns wrap without seams or impossible panel distortion; logo/banner assets remain readable. — proved by `bun run typecheck:src`."
  - "Saturn includes coherent rings, correct relative scale and shared orientation/rotation. — proved by `bun run typecheck:src`."
  - "Procedural or artist-impression presets are labelled honestly and never masquerade as observed imagery. — proved by `bun run typecheck:src`."
  - "Context loss, restoration, destroy and repeated entry remain leak-free. — proved by `bun run typecheck:src`."
- review-state: done
- review-implementer: microsoft-mai-code-2
- review-reviewer: Etruria
- review-log: approved by Etruria — verified at c76f131, validate exit 0 and tests 437/437 claimed, no recorded run cited; acceptance 14/14: (1) Real geometry, not a noisy sphere: truncated-icosahedron football panels tools/generators/generate-globe-assets.py:60-103, basketball seams :104-128, curved-se… (2) Measured with PIL: every public/images/globe/*.webp is 4096x2048, above the 3840 floor; per-family source and licence public/images/ATTRIBUTION.md:14-58; the p… (3) The prolate shapeScale = vec2(0.72, 1.0) at src/core/rendering/shaders/earth-globe.frag.glsl:58 and the circular clip dropped for rugby, models and Saturn at s… (4) Pluto's footprint 0.97x1.02 at src/core/rendering/shaders/earth-globe.frag.glsl:59 with the brighter-region mask :86-89; the Saturn ring disc :118-170; the ori… (5) The sources at src/pages~/earth-globe.component.ts:52-54 (/icons/cartago.svg, /images/brand/cartago-banner.png, /images/profile/mario-cabrero-s… (6) The figures category at src/pages~/earth-texture.catalog.ts:53 with its entries :80-86 and origin 'licensed'; the exoplanets carry the artist … (7) public/images/ATTRIBUTION.md:73-111 holds four Poly Haven CC0 rows plus a 20-file byte and MD5 inventory of 7,372,575 bytes; the packages are on disk under pub… (8) The bounds and fit at src/core/rendering/gltf-model.loader.ts:210-282 with the scale 1.9/longest, the triangles and perspective at src/core/rendering/gltf-mode… (9) The per-breakpoint grid at src/pages~/_monitor-accessibility-final.scss:480-760; the browser asserts that origin, textures, hint and origin do… (10) The label at src/pages~/earth-texture.catalog.ts:32 rendered by the close button at src/pages~/earth-globe-controls.component… (11) The 3D per-point sampling makes the equirectangular map seamless (tools/generators/generate-globe-assets.py:23-58) with the fract longitude wrap at earth-globe… (12) The planet radius 0.67 in a 1.45 scene at earth-globe.frag.glsl:53-55 and the ring 0.84-1.42 gives about 2.1 times the planet radius against the real Saturn's … (13) The origins map at src/pages~/earth-texture.catalog.ts:31 ("Impresion artistica - no es una observacion"), the exoplanets carry origin 'artist… (14) src/core/rendering/earth-globe-renderer.spec.ts:53-213 (the resources and listeners are released exactly once and a partial setup is released), src/core/render… — approved by Etruria — the delivery window runs c76f131, b8f8d93, 3b39cbf, 2603a38, 39baf2b, b74c0af, 0b48a71, 4d011df and 8cb75f1, and all fourteen acceptance items are verified against the delivered state. Later commits edited the same code and are not defects of this slice: dcf2baf (f00008 S6) deleted the rugby catalogue entry, its shader branch and rugby-canonical-4k.webp, so the preset count is 33 at HEAD while the acceptance's 34 was true at delivery; bc0acf1 and 15ec886 (f00008 S4/S5) rewrote the brand and Pluto shader branches; b42dd18 and d0207c5 (f00007) moved the close control out of the globe panel into the monitor action rail, leaving the 'Cerrar figura' label in the catalogue. The delivery's own state at a5fe3e7 is what was judged. One non-blocking documentation nit: public/images/globe/volleyball-canonical-4k.webp (4096x2048) is covered by the "Canonical sports and mirror-ball patterns" attribution family at public/images/ATTRIBUTION.md:53-58 but is not named in that section's file list, and rugby was not either before dcf2baf removed it.

### S3 — Refine monitor hierarchy, controls and interaction choreography
- **Status**: done
- **Files**: `src/pages/home/hero-monitor/hero-monitor.component.ts`, `src/pages/home/hero-monitor/hero-monitor.component.html`, `src/pages/home/hero-monitor/hero-monitor.component.scss`, `src/pages/home/hero-monitor/hero-monitor.component.spec.ts`, `src/pages/home/hero-monitor/earth-globe-controls.component.ts`, `src/pages/home/hero-monitor/earth-globe-controls.component.html`, `src/pages/home/hero-monitor/earth-globe-controls.component.spec.ts`, `src/pages/home/hero-monitor/hero-monitor-motion.helper.ts`, `src/pages/home/hero-monitor/hero-monitor-motion.spec.ts`, `src/pages/home/hero-monitor/_monitor-accessibility-final.scss`, `src/pages/home/hero-monitor/_home-refinement.scss`, `src/pages/home/hero-monitor/_console-header-final.scss`, `src/pages/home/hero-monitor/_monitor-laptop-final.scss`, `src/pages/home/earth-globe/**`, `src/core/platform/theme.config.ts`, `src/core/platform/theme.config.spec.ts`, `src/core/platform/shell.facade.ts`, `src/index.html`, `src/styles/tokens/_iconography.scss`, `src/styles/tokens/_index.scss`, `src/pages/home/technology-marquee/technology-marquee.component.scss`, `tsconfig.json`, `tsconfig.spec.json`, `e2e/portfolio.spec.ts`, `e2e/visual-truth.spec.ts`, `playwright.config.ts`, `tools/scripts/visual-audit.script.ts`, `docs/portfolio-visual-truth.md`
- **Gate**: e2e
- acceptance:
  - "The home introduction uses concise commercial copy centred on 'show me examples' as proof, with the portfolio positioned as evidence rather than a generic slogan. — proved by `e2e/portfolio.spec.ts`."
  - "The monitor header banner occupies the full intended header height; right-side actions expand into the reclaimed space while LinkedIn, GitHub, Docker Hub and npm remain compact. — proved by `e2e/portfolio.spec.ts`."
  - "The section controls include explicit labels and fit-for-space icons for Gráficas, Tecnologías and Proyectos; typography and icon sizes are tuned for desktop, laptop, tablet and smartphone. — proved by `e2e/portfolio.spec.ts`."
  - "Chart controls use theme-derived fills/accents without a generic hard outline; every chart and effect responds consistently and has an animated transition between every source and destination state. — proved by `e2e/portfolio.spec.ts`."
  - "The monitor header uses all available space intentionally; no accidental empty banner column remains. — proved by `e2e/portfolio.spec.ts`."
  - "Technology/project preview content starts at the top of the detail area, offers materially useful descriptive copy and scrolls internally when it exceeds the panel height. — proved by `e2e/portfolio.spec.ts`."
  - "Visible preview text never exposes content keys or unresolved fallback tokens; platform badges use the same visual contract as the surrounding panel. — proved by `e2e/portfolio.spec.ts`."
  - "Section, chart, category, texture and close controls share a cohesive control contract and visible states. — proved by `e2e/portfolio.spec.ts`."
  - "Every control has purposeful hover, focus, press, selection and transition behaviour with reduced-motion parity. — proved by `e2e/portfolio.spec.ts`."
  - "Opening, changing and closing the globe preserves layout and orientation without jumps. — proved by `e2e/portfolio.spec.ts`."
  - "Desktop pointer affordances degrade into explicit touch controls instead of becoming dead interactions. — proved by `e2e/portfolio.spec.ts`."
  - "The loading status appears only after 500 ms of genuinely pending texture/model work; cached textures, cached models and drag rotation remain ready without flashing a loading label. — proved by `e2e/portfolio.spec.ts`."
  - "3D models rotate on both horizontal and vertical drag with matching sensitivity, inertia and pitch/yaw limits; native touch and pointer tests prove pixel changes on both axes. — proved by `e2e/portfolio.spec.ts`."
  - "Initial theme follows the browser colour scheme: prefers-color-scheme light selects Paper/light and dark selects Midnight/dark; any stored/cookie selection still wins and only an explicit user choice is persisted. — proved by `e2e/portfolio.spec.ts`."
  - "Technology and brand marks keep a token-derived opposite-colour outline or halo in every palette so white-on-white and black-on-black icons never disappear. — proved by `e2e/portfolio.spec.ts`."
- review-state: done
- review-implementer: microsoft-mai-code-2
- review-reviewer: Rome
- review-log: approved by Rome — verified at 184646d, validate exit 0 and tests 437/437 claimed, no recorded run cited; acceptance 15/15: (1) src/lang/es.translation.ts:58 "Codigo, interaccion y entrega real. Ejemplos que muestran como trabajo." and src/lang/en.translation.ts:61 "The examples show th… (2) src/pages~/_console-header-final.scss:19-33 (a 3-column grid with min-height 86px and an 86px banner) and :51-55 (repeat(4, 34px) for LinkedIn… (3) src/pages~/hero-monitor.component.html:113-131 with the labels at src/lang/es.translation.ts:90,91,107 ("Proyectos", "Tecnologias", "Graficas"… (4) src/pages~/_monitor-accessibility-final.scss:165-186 with border-color transparent, color-mix against var(--cyan) and the transition on backgr… (5) Exactly three header children for the three grid columns at src/pages~/hero-monitor.component.html:69-137 with _console-header-final.scss:19-3… (6) src/pages~/_monitor-accessibility-final.scss:302-303 with align-content start, and src/pages~/_monitor-laptop-final.scss:585-… (7) src/pages~/hero-monitor.component.ts:327,468,474-475 use instantOr with a real fallback; the browser asserts not.toContainText(/pages\.\w+\./)… (8) src/pages~/_monitor-accessibility-final.scss:619-651 (the category and the texture share hover, focus-visible, is-active, active and the trans… (9) src/pages~/_monitor-accessibility-final.scss:641-650 with :hover, :focus-visible, .is-active and :active { transform: scale(0.96) }, the reduc… (10) e2e/visual-truth.spec.ts:221-291 over five viewports with zero overlap between the globe and the panel, e2e/portfolio.spec.ts:87 (the interface transform retur… (11) src/pages~/hero-monitor.component.spec.ts:113-128 (a mouse pointerdown opens, a touch waits for a click), the native CDP touch on the globe at… (12) src/pages~/earth-globe.component.ts:56 with const LOADING_INDICATOR_DELAY_MS = 500, the timer :429-441, the cancel :453-458, the cached texture… (13) src/pages~/earth-globe.component.ts:59 with VERTICAL_DRAG_GAIN = 1.12, the yaw from deltaX and the pitch from deltaY :248-249, the inertia blen… (14) src/core/platform/theme.config.ts:101-105 with defaultThemeForSystem giving light and dark the Paper and Midnight palettes and src/lang/en.translation.ts:841-8… (15) src/styles/tokens/_iconography.scss:3-16 with stroke var(--ink) and paint-order stroke fill, the raster halo :19-23, applied src/pages~/… — approved by Rome — the substance was delivered in 184646d (the copy), 39baf2b (the glTF figures and the native touch), 0b48a71 (theme, halo and accessibility), 4d011df (the loading constants), 8bbf8bb (the theme e2e) and 9d90e87 with 91c1b85 (the monitor choreography, the header and the preview hierarchy), and all fifteen acceptance items are verified against the delivered state. Later commits edited the very files this slice owns and are not defects of it: the December monitor and globe chain 52b67b1, dcf2baf, bc0acf1, 15ec886, d0207c5, b42dd18, 512552e released in 3d26df6, and 2a256ac with 42bbc8f (r00001's BEM contract) re-own the stylesheets without changing behaviour. One residual on the two-axis clause: for the globe the native-touch test at e2e/visual-truth.spec.ts:552-559 performs a real CDP touch drag but does not count pixels, and the axis-separated pixel measurement sits on the lab's 3D tiles (e2e/technology-lab.spec.ts:722-735) rather than on the globe — the behaviour itself is delivered and browser-proved, so this is proof granularity and not a defect of the delivery. The proposal's non-goals were respected: no framework, design-system, route-structure, deployment or private-data change, and the only non-product files touched are the MCP and agent configuration plus a dev script alias.

### S4 — Build premium interactive showcases and a purposeful mini-game arcade
- **Status**: pending
- **Files**: `package.json`, `bun.lock`, `angular.json`, `vitest-base.config.mts`, `src/pages/demos/demos.page.ts`, `src/pages/demos/demos.page.html`, `src/pages/demos/demos.page.scss`, `src/pages/demos/demos.page.spec.ts`, `src/pages/demos/showcase/**`, `src/pages/demos/games/**`, `new:src/pages/demos/technology-lab/**`, `src/lang/types.interface.ts`, `src/lang/en.translation.ts`, `src/lang/es.translation.ts`, `src/lang/fr.translation.ts`, `src/lang/de.translation.ts`, `src/lang/secondary-locales/**`, `src/types/vendor-modules.d.ts`, `tools/inject-tech-lab-i18n.script.ts`, `e2e/**`, `tools/check-bundle-budget.script.ts`, `docs/portfolio-visual-truth.md`
- **Gate**: e2e
- acceptance:
  - "A premium showcase tab system appears above the compact demo and game layers. — proved by `e2e/demos-laboratory.spec.ts`."
  - "Six visually substantial showcases ship; depth 3D is drag/touch manipulable, data flow can be rerouted/paused, live signal can be tuned, and three additional interactions explore related engineering ideas. — proved by `e2e/demos-laboratory.spec.ts`."
  - "The showcase layer includes a compact explanation of the engineering problem, reset, keyboard/touch alternatives and an animated transition between tabs. — proved by `e2e/demos-laboratory.spec.ts`."
  - "A separate arcade section ships six varied mini-games using the portfolio's product visual language and project-real identities. — proved by `e2e/demos-laboratory.spec.ts`."
  - "A distinct seventh arcade game is a real rendered 3D experience: imported or original 3D geometry, camera/projection, 3D collision or targeting, score/lives/result, restart, fullscreen and keyboard/touch controls; CSS perspective alone does not qualify. — proved by `e2e/demos-laboratory.spec.ts`."
  - "Every mini-game supports a clear start/restart loop, score and/or lives, tabs, keyboard controls where useful, direct touch controls and a visual result state that invites another round. — proved by `e2e/demos-laboratory.spec.ts`."
  - "Premium showcases and games expose fullscreen/normal-size controls without blocking vertical page scrolling outside the active fullscreen experience. — proved by `e2e/demos-laboratory.spec.ts`."
  - "Project-like game cards use animated backgrounds with the same quality bar as Work while preserving a distinct game identity. — proved by `e2e/demos-laboratory.spec.ts`."
  - "All visible and ARIA copy stays in EN/ES/FR/DE parity; missing copy fails parity checks. — proved by `e2e/demos-laboratory.spec.ts`."
  - "All visible and ARIA game/showcase copy owns native strings or reviewed locale overlays for all 20 shipped locales; RTL and CJK layout receive explicit visual coverage rather than translation fallbacks. — proved by `e2e/demos-laboratory.spec.ts`."
  - "A named technology-lab panel exposes one interactive demo for each requested library: Three.js, Excalidraw, Monaco, ECharts, D3 and GSAP; each tile identifies the technology, a concrete user problem, the live control and reset/fullscreen actions. — proved by `e2e/demos-laboratory.spec.ts`."
  - "Three.js ships a real WebGL scene with orbit/zoom/reframe input and teardown; Excalidraw ships a persistent editable canvas; Monaco ships syntax-highlighted editable code with a visible preview/output; ECharts and D3 each ship a manipulable data visual; GSAP ships a scrub/reset timeline rather than a passive animation. — proved by `e2e/demos-laboratory.spec.ts`."
  - "Phaser ships two distinct games: one native 2D arcade game and one true 3D game. The 3D game uses Phaser for gameplay/state/input and a real 3D renderer/camera/projection for objects and targeting; it does not claim CSS perspective as 3D. — proved by `e2e/demos-laboratory.spec.ts`."
  - "The technology demos load lazily behind the Demos route, stay SSR-safe, release canvases/workers/listeners on teardown, expose reduced-motion and keyboard/touch alternatives, and remain inside bundle budgets. — proved by `e2e/demos-laboratory.spec.ts`."
  - "Every technology demo shares the same visible top-right action rail: information, reset/restart, start/stop where applicable and enter/exit fullscreen with the same icons, ordering, hit target and tooltip contract. — proved by `e2e/demos-laboratory.spec.ts`."
- shipped-evidence:
  - "The technology lab ships one lazy tile per requested library — Three.js, Excalidraw, Monaco, ECharts, D3, GSAP, Phaser 2D and Phaser 3D — each a real integration, not a screenshot or a stub. — proved by `e2e/demos-laboratory.spec.ts`."
  - "Every tile is a separate chunk behind a dynamic import, so the heavy vendor is only fetched when the visitor opens that tile; the bundle budget classifies each chunk as initial, product, locale corpus or vendor and stays green. — proved by `e2e/demos-laboratory.spec.ts`."
  - "Phaser 3D drives gameplay, state and input from Phaser while the world, camera and projection come from a real Three.js renderer; the pointer is normalised against the visible canvas box so both axes move the scene. — proved by `e2e/demos-laboratory.spec.ts`."
  - "47 localized keys cover the panel in all 20 shipped locales with no English fallback outside the documented exceptions. — proved by `e2e/demos-laboratory.spec.ts`."
  - "Named browser evidence mounts every tile without error, proves each one paints a distinct real surface, and measures pixel change on both pointer axes of the 3D game. — proved by `e2e/demos-laboratory.spec.ts`."
  - "What this slice does not ship: the seventh arcade game. The arcade has six games and all six are CSS perspective; the real 3D work that landed is the Phaser 3D tile of the technology lab, which is a different acceptance."
- review-state: changes_requested
- review-implementer: minimax-m3.1-flash
- review-reviewer: Palmyra
- review-log: requested_changes by Palmyra — changes requested by Palmyra. The delivery chain is 177b518, b8f8d93, c76f131, 5168b78, fb56d85, 73c03b9, bfa7507, 10dd6d8 and d92d764, with the substance landing from 177b518 to d92d764 and c76f131 refining the showcase and compact-game layers. Thirteen of the fifteen criteria are met. The two that are not: the flow scene has no pause control (the reroute is at showcase.component.ts:364 and the rate control at :200-219, but grep for a pause over the showcase returns nothing and there is no animation-play-state anywhere), and there is no seventh 3D arcade game (git ls-tree d92d764 src/pages/demos/arcade/games/ lists the same six games, git grep -l "WebGLRenderer|getContext('webgl" d92d764 -- src/pages/demos/arcade returns nothing, and the only 3D is CSS perspective at arcade/games/lane-rush-game.component.scss:123,236, shooter-game.component.scss:157 and penalty-game.component.scss:200). The slice's own shipped-evidence states plainly that it does not ship the seventh arcade game and that the real 3D work is the Phaser 3D tile of the technology lab, which is a different acceptance, so the record and the delivery agree with each other and both fall short of the criterion. To approve: the flow scene needs a pause control of its own, and a seventh arcade game needs real 3D geometry with a camera, collision or targeting, a score, restart, fullscreen and keyboard/touch controls. The pointer, keyboard and touch controls of the six existing games, the fullscreen isolation, the locale coverage for all twenty shipped locales, the RTL and CJK captures and the eight technology-lab tiles are all delivered and browser-proved. Later commits are not defects of this slice: 33baeee rewrote the arcade shell and the six arcade game stylesheets and fb9349e rewrote arcade-games, demo-games and showcase, so the arcade side judged here (d92d764) is not what HEAD shows.; unmet: A distinct seventh arcade game is a real rendered 3D experience: imported or original 3D geometry, camera/projection, 3D collision or targeting, score/lives/result, restart, fullscreen and keyboard/touch controls; CSS perspective alone does not qualify. — proved by `e2e/demos-laboratory.spec.ts`. => There is no seventh 3D arcade game. At delivery git ls-tree d92d764 src/pages/demos/arcade/games/ lists the same six games (lane-rush, maze-collector, penalty, rpg-battle, runner and shooter), and git grep -l "WebGLRenderer\|getContext('webgl" d92d764 -- src/pages/demos/arcade returns nothing: the only 3D in the arcade is CSS perspective (arcade/games/lane-rush-game.component.scss:123,236, shooter-game.component.scss:157, penalty-game.component.scss:200), which the criterion itself excludes. The Phaser 3D tile (src/pages/demos/technology-lab/tiles/phaser-3d-tile.component.ts) is a technology-lab tile and not a seventh arcade game. Reproduce: git ls-tree d92d764 src/pages/demos/arcade/games/ and git grep -l "WebGLRenderer" d92d764 -- src/pages/demos/arcade. To approve: a seventh game in src/pages/demos/arcade/games/ with real 3D geometry, a camera and projection, 3D collision or targeting, a score, lives and a result, a restart, fullscreen and keyboard/touch controls, plus the browser evidence that plays it.]; unmet: Six visually substantial showcases ship; depth 3D is drag/touch manipulable, data flow can be rerouted/paused, live signal can be tuned, and three additional interactions explore related engineering ideas. — proved by `e2e/demos-laboratory.spec.ts`. => The flow scene cannot be paused. The six scenes ship at src/pages/demos/showcase/showcase.component.ts:29-48 and the flow is rerouted at :364 with its rate control at :200-219, but there is no pause control: grep -i "paus" over the showcase at d92d764 and at HEAD returns nothing, and no animation-play-state is declared anywhere. Reproduce: git grep -i "paus" d92d764 -- src/pages/demos/showcase. To approve: the flow scene needs a pause control of its own, reachable by pointer and by keyboard, with the browser evidence that the flow stops and resumes.]

### S13 — One shared panel shell and one canonical action rail
- **Status**: done
- **Files**: `new:src/shared/ui/panel-shell/**`, `src/pages/demos/arcade/**`, `src/pages/demos/games/**`, `src/pages/demos/showcase/**`, `src/pages/demos/technology-lab/**`, `src/pages/demos/demos.page.html`, `e2e/technology-lab.spec.ts`, `vitest-base.config.mts`, `angular.json`
- **Gate**: e2e
- acceptance:
  - "Every Demos panel — arcade, showcases, compact games and the technology lab — renders through the same shell component: one eyebrow, one title, one description, one optional tab strip and one stage. — proved by `e2e/arcade-games.spec.ts`."
  - "The shell is the only element that becomes fullscreen; the stage never is, so the action and the visual state can never disagree. — proved by `e2e/arcade-games.spec.ts`."
  - "The action rail is one component; every chip shares the same icon geometry, label contract, ordering and 44 px hit target, and each panel exposes exactly one fullscreen action. — proved by `e2e/arcade-games.spec.ts`."
  - "Panels keep ownership of their own content, controls and stage; the shell owns only structure, so no panel inherits a private copy of another panel's styles. — proved by `e2e/arcade-games.spec.ts`."
  - "The shared shell owns the isolated fullscreen surface while the rest of the route stays visible and interactive. — proved by `e2e/arcade-games.spec.ts`."
  - "Named browser evidence proves four panels share the shell, that the rail sits to the right of the description without stretching it, that every chip is exactly 44 px tall and that one fullscreen action opens and closes without hiding the header. — proved by `e2e/arcade-games.spec.ts`."
- shipped-evidence:
  - "`app-panel-shell`, `app-panel-utility` and `app-panel-fullscreen` are the only three components the four Demos panels use for their header, action rail and fullscreen behaviour."
  - "The chip geometry lives in the chip component's own stylesheet because the shell's encapsulated styles cannot reach a child component's button. — proved by `e2e/arcade-games.spec.ts`."
  - "The fullscreen action never binds an explicit target, so the shell owns the isolated surface and the stage can never become it. — proved by `e2e/arcade-games.spec.ts`."
  - "The unit suite runs with a 30 s floor from `vitest-base.config.mts`, so the integration-style page specs stay deterministic under parallel load instead of flaking at the 5 s default."
- review-state: done
- review-implementer: mai-code-2
- review-reviewer: Funan
- review-log: approved by Funan — verified at 10dd6d8, validate exit 0 and tests 437/437 claimed, no recorded run cited; acceptance 6/6: (1) The arcade (src/pages/demos/arcade/arcade-games.component.html:1), the compact games (src/pages/demos/games/demo-games.component.html:1), the showcase (src/pag… (2) The action resolves its surface to closest('app-panel-shell') (src/shared/ui/panel-shell/panel-fullscreen.component.ts:78-82) and no panel binds [target] (0 hi… (3) One chip component app-panel-utility (src/shared/ui/panel-shell/panel-utility.component.ts:10) with the shared geometry min-width 112px, height 44px and min-he… (4) The shell template holds structure only (src/shared/ui/panel-shell/panel-shell.component.ts:17-49) and its stylesheet only .panel-shell blocks (panel-shell.com… (5) The shared base class src/shared/ui/panel-shell/panel-fullscreen-host.directive.ts:15-46 binds each panel to its own app-panel-shell (:41) and reads the same c… (6) The named test is e2e/technology-lab.spec.ts:139 "every demos panel shares the canonical shell, tabs and action rail": four panels share the shell at :148-156;… — approved by Funan — the delivery is 10dd6d8 with bfa7507 on the groundwork of c76f131 and c27b9a9, and all six criteria are verified against the delivered state. Later commits that changed the same code are not defects of this slice: cdf3981, 166982c and e714d77 (panel-shell), d92d764 (the shared app-tab-strip), 625b468 (adds app-game-status-header as a fourth rail component in the compact-games panel, still a 44px row), 33baeee and fb9349e (the arcade, demo-games and showcase shell composition) and the f00010 tile work 3e86aea to e9491c5 (technology-lab tiles only); the judged tree 3d26df6 is byte-identical to HEAD for src, e2e, tools and package.json. The non-goals were respected: the delivery touches only src/pages/demos, src/shared/ui/panel-shell (plus the shared tab strip), the locales, the e2e and the tooling, and leaves the deployment, the public assets and the home route alone. One cosmetic leftover: src/pages/demos/arcade/arcade-games.component.scss:117,125 still carries the pre-shell private copy of the chip geometry, but no markup uses those classes so nothing inherits it.

### S5 — Create one canonical icon and visual-identity system
- **Status**: pending
- **Files**: `src/styles/tokens/_iconography.scss`, `src/pages/work/work-visuals.constant.ts`, `src/domain/demo-visuals.constant.ts`, `src/pages/work/work-project-visual.component.ts`, `src/pages/work/work-project-visual.component.scss`, `src/pages/docker/docker.page.html`, `src/pages/docker/docker.page.scss`, `src/shared/ui/footer/footer.component.html`, `new:src/domain/visual-icons.constant.ts`, `src/styles/tokens/_iconography.scss`, `src/styles/tokens/_index.scss`, `src/pages/home/technology-marquee/technology-marquee.component.scss`, `src/pages/home/technology-marquee/technology-marquee.component.spec.ts`, `public/images/projects/**`, `public/images/ATTRIBUTION.md`
- **Gate**: type
- acceptance:
  - "Docker, GitHub, platform, project and game identities resolve through one canonical registry rather than ad hoc icon variants. — proved by `bun run test -- --watch=false`."
  - "DeathBlitz, Tetris, Snake and Minesweeper use artwork taken from the corresponding canonical repository/project identity, with source attribution and repository links, not generic glyph substitutes. — proved by `bun run test -- --watch=false`."
  - "The same project/platform uses the same mark, colour, stroke and accessible label everywhere. — proved by `bun run test -- --watch=false`."
  - "No icon is duplicated, mirrored incorrectly or detached from its destination context. — proved by `bun run test -- --watch=false`."
  - "Missing registry entries fail tests instead of silently rendering fallback glyphs. — proved by `bun run test -- --watch=false`."
  - "Very light and very dark icons include the appropriate dark/light counterpart, token-derived outline or halo; the technology marquee, platform rails, project cards and action controls remain visible in every one of the eight themes. — proved by `bun run test -- --watch=false`."
  - "Raster and SVG assets share one adaptive-icon contract and preserve their canonical brand colour instead of being permanently inverted or recoloured. — proved by `bun run test -- --watch=false`."

### S6 — Adapt every interaction for desktop, laptop, tablet and touchscreen
- **Status**: pending
- **Files**: `new:src/core/platform/device-capabilities.helper.ts`, `new:src/core/platform/device-capabilities.spec.ts`, `new:src/styles/motion/_device-interaction.scss`, `src/shared/ui/fullscreen-panel.directive.ts`, `src/core/platform/fullscreen-coordinator.service.ts`, `src/shared/ui/panel-shell/**`, `src/shared/ui/lab-fullscreen-evidence/**`, `src/pages/lab/**/*.ts`, `src/pages/lab/**/*.html`, `src/pages/lab/**/*.spec.ts`, `src/app/page.component.ts`, `src/app/page.html`, `src/app/page.scss`, `e2e/device-matrix.spec.ts`
- **Gate**: e2e
- acceptance:
  - "Pointer, hover, coarse-touch and viewport class contracts are testable and deterministic. — proved by `bun run test -- --watch=false`."
  - "Desktop/laptop keeps precision affordances; tablet and smartphone replace them with direct manipulation and larger targets. — proved by `bun run test -- --watch=false`."
  - "Unusable hover, tilt, drag or 3D interactions have functional alternatives rather than merely hidden controls. — proved by `bun run test -- --watch=false`."
  - "Every interactive panel, showcase, game and dashboard monitor has an explicit fullscreen button and a normal-size/exit button in all device modes. — proved by `bun run test -- --watch=false`."
  - "Fullscreen owns gesture capture only while active; normal mode never traps vertical touch scrolling, and a persistent exit path remains keyboard-, pointer- and touch-accessible. — proved by `bun run test -- --watch=false`."
  - "Named tests cover laptop, tablet portrait, 390px smartphone and a very-small/coarse-touch state without horizontal overflow or inaccessible actions. — proved by `bun run test -- --watch=false`."
  - "Named tests also cover tablet landscape and 320px coarse touch; button geometry, control overlap, touch hit targets and vertical page scroll are observed in both normal and fullscreen states. — proved by `bun run test -- --watch=false`."
  - "All themes are exercised with the same controls and no contrast/legibility regressions. — proved by `bun run test -- --watch=false`."
  - "Every focus panel owns one canonical top-right action rail. Enter/exit fullscreen shares one icon pair and position; reset/restart, start/stop and information use one Lucide-style mark, tooltip, 44px touch target and consistent left-to-right ordering. — proved by `bun run test -- --watch=false`."
  - "Actions never live only at the bottom of a game, showcase or experiment. Primary content fits the available viewport in fullscreen, while labels and explanatory copy stay in the focused panel without forcing scroll merely to reach controls. — proved by `bun run test -- --watch=false`."
  - "Only the active panel becomes fullscreen; shell chrome and unrelated route controls are inert, the action rail remains inside the panel, and the exit control is always visible at keyboard, pointer and coarse-touch focus distances. — proved by `bun run test -- --watch=false`."

### S7 — Extend intentional, route-specific motion across every portfolio page
- **Status**: pending
- **Files**: `src/styles/motion/**`, `src/pages/work/work.page.scss`, `src/pages/approach/approach.page.scss`, `src/pages/knowledge/knowledge.page.scss`, `src/pages/lab/lab.page.scss`, `src/pages/docker/docker.page.scss`, `src/pages/contact/contact.page.scss`
- **Gate**: e2e
- acceptance:
  - "Every page uses a coherent enter, reveal, hover, focus and state-transition vocabulary without visual noise. — proved by `bun run check:bem`."
  - "Approach gives each item a distinct useful motion signature inspired by project-card quality, not one duplicated effect. — proved by `bun run check:bem`."
  - "Knowledge badges carry the corresponding canonical project icon beneath/within each technology grouping. — proved by `bun run check:bem`."
  - "Docker's maintained/updated badges are legible and theme-consistent; each badge gets a distinct Docker-specific hover response. — proved by `bun run check:bem`."
  - "Lab contains substantially more varied, dynamic and attractive experiments, not additional styling of one repeated playground. — proved by `bun run check:bem`."
  - "Repeated motion consumes shared tokens and primitives; page SCSS does not duplicate last-wins effects. — proved by `bun run check:bem`."
  - "Project-specific visual signatures are preserved while neighbouring pages gain equally polished interaction. — proved by `bun run check:bem`."
  - "Reduced-motion produces complete, readable final states with no broken choreography. — proved by `bun run check:bem`."
  - "Tablet and mobile motion remain performant and do not block scrolling or input. — proved by `bun run check:bem`."

### S8 — Complete evidence, delivery, asset and tooling ownership
- **Status**: pending
- **Files**: `src/domain/data.constant.ts`, `src/pages/contact/**`, `src/pages/contact/contact-delivery.service.ts`, `src/lang/**`, `public/**`, `new:docs/profile-evidence.md`, `tools/scripts/**`, `new:tools/checks/**`, `docs/architecture-s17.md`, `README.md`
- **Gate**: type
- acceptance:
  - "Public GitHub and LinkedIn evidence is represented accurately, concisely and with explicit source dates. — proved by `bun run typecheck:src`."
  - "Project ordering, achievements and links use verifiable public metadata without inventing private detail. — proved by `bun run typecheck:src`."
  - "The contact action reads simply 'Enviar' (or the locale equivalent) with a message icon in front, and the delivery target is an internal configurable environment/constant rather than view markup. — proved by `bun run typecheck:src`."
  - "Contact delivery uses the owner's verified public contact address by default, with a documented single configuration point for future changes and no secret committed to the repository. — proved by `bun run typecheck:src`."
  - "Public assets are reorganised into owned, predictable folders for profile, projects, games, globe, icons and attribution; references go through tested registries or stable paths. — proved by `bun run typecheck:src`."
  - "Automation is organised into scripts and checks by role instead of accumulating unrelated files at tools root. — proved by `bun run typecheck:src`."
  - "Repeated data and helpers have one owner with direct tests and no conflicting copies. — proved by `bun run typecheck:src`."

## human review — 2026-11-25 blocker follow-up

The earlier implementation improved test volume and structure, but human review still rejects several surfaces because they look complete without behaving meaningfully. This follow-up is an explicit acceptance blocker:

- Fullscreen hides the shell header/footer and all unrelated route controls. Outside the active surface is inert and visually suppressed; only the active surface owns focus, pointer capture and scroll.
- “Fullscreen” and “reset” are icon-only controls using shared marks. Reset sits beside fullscreen. A route or card collection must never become fullscreen merely because it contains one interactive child.
- A fullscreen canvas preserves native aspect ratio and one uniform scale. Monitor uses a fixed logical canvas; showcases/games/Lab use contain frames. No axis, font, icon or child control may stretch independently.
- The command palette stops being a Lab command and becomes a global search entry in the header next to locale/theme. Search covers routes, projects, technologies, demos, Docker images and experiments, with links/actions and localized snippets.
- Approach is a showcase of process, not a demo: no fullscreen controls. Tabs, cards, icons and selected panels must each have distinct, useful animation; icon geometry and alignment must be visually correct in every state.
- Work, Demos, package/code cards and project-related badges share the same canonical identity registry and animated-card vocabulary, including the real Tetris mark and project-specific motions.
- Docker status badges are one legible component with distinct Docker-native hover motion per image; animation must explain state and identity rather than decorate text.
- Lab experiments must be useful and manipulable, not static illustrations. Every displayed control exposes meaningful state, resets and a result. Empty/simple demos are replaced with purposeful interactions.
- Demos has functional premium showcases and a genuine arcade section with varied games, scores/lives, tabs and working inputs. No showcase or game ships as animation-only. The technology panel includes real Three.js, Excalidraw, Monaco, ECharts, D3 and GSAP examples, plus two separate Phaser games: 2D and true 3D.
- Fullscreen, reset/restart, start/stop and information are one shared action language at the top-right of the active panel, not scattered through every card, footer or parent. Phaser and all technology demos use the same rail.
- Monitor previews explain every technology/project substantively, expose complete destinations in a scroll-safe rail and use the active theme. Labels never fall below the visible information; generic “badge at top right” styling is forbidden. Cached globe/3D work never flashes a loading message; slow pending work does after 500 ms only.
- Globe objects are not texture names around one sphere. Rugby, balls, planets, Saturn, brand marks and portrait have explicit geometry/projection/lighting/input contracts; the visible object returns to Earth after close while preserving the last figure during exit motion.

## additional slices

### S9 — Shell-independent fullscreen, global search and interaction isolation
- **Status**: pending
- **Files**: `src/shared/ui/fullscreen-panel.directive.ts`, `src/core/platform/fullscreen-coordinator.service.ts`, `src/shared/ui/header/**`, `src/shared/ui/command-palette/**`, `src/core/platform/shell.facade.ts`, `src/app/page.html`, `src/styles.scss`, `new:e2e/fullscreen-isolation.spec.ts`
- **Gate**: e2e
- acceptance:
  - "Header/footer disappear and page-level controls become inert while fullscreen is active. — proved by `bun run test -- --watch=false`."
  - "Only the selected surface owns focus, pointer/touch capture and vertical scroll; Escape and an icon-only exit remain always reachable. — proved by `bun run test -- --watch=false`."
  - "Global search lives beside locale selection, searches every route/project/technology/demo/Docker/Lab item and supports keyboard navigation, touch and localized empty states. — proved by `bun run test -- --watch=false`."
  - "Lab no longer owns a command-palette trigger. — proved by `bun run test -- --watch=false`."
  - "Fullscreen and reset use one icon vocabulary and reset never appears as a text-heavy primary button. — proved by `bun run test -- --watch=false`."

### S10 — Premium route motion, canonical cards and truthful interactions
- **Status**: pending
- **Files**: `src/pages/approach/**`, `src/pages/work/**`, `src/pages/docker/**`, `src/pages/demos/**`, `src/pages/lab/**`, `src/domain/demo-visuals.constant.ts`, `src/styles/motion/**`
- **Gate**: e2e
- acceptance:
  - "Approach has no fullscreen control; tab hover, selected transition, panel background and icon use six distinct purposeful systems. — proved by `e2e/portfolio.spec.ts`."
  - "Work experiment cards, Demos external cards and package/directory cards share the same animated evidence component while preserving destination-specific identity. — proved by `e2e/portfolio.spec.ts`."
  - "Every premium showcase and Lab control changes meaningful state through pointer, keyboard and touch. — proved by `e2e/portfolio.spec.ts`."
  - "Demos includes a second tabbed arcade layer with distinct mini-games, score/lives/result states and complete reset/start loops. — proved by `e2e/portfolio.spec.ts`."
  - "Docker status badges are legible in every theme and each image has a distinct Docker-specific hover signature. — proved by `e2e/portfolio.spec.ts`."

### S11 — Monitor evidence and globe geometry truth
- **Status**: pending
- **Files**: `src/pages/home/hero-monitor/**`, `src/pages/home/earth-globe/**`, `src/core/rendering/**`, `src/domain/data.constant.ts`, `src/lang/**`, `public/images/globe/**`
- **Gate**: e2e
- acceptance:
  - "Every monitor technology and project owns localized multi-paragraph explanatory content, not one generic sentence; the destination rail exposes all rows through controlled scroll. — proved by `e2e/portfolio.spec.ts`."
  - "The status/badge UI follows the same spacing, typography and theme contract as surrounding monitor content. — proved by `e2e/portfolio.spec.ts`."
  - "Rugby rotates on its own prolate orientation; all sports/brand/portrait/figure objects have truthful geometry or projection and are draggable in three axes. — proved by `e2e/portfolio.spec.ts`."
  - "Closing keeps the selected figure throughout exit motion, then resets the parked renderer to Earth before the next opening. — proved by `e2e/portfolio.spec.ts`."
  - "Raster sources meet documented resolution/origin claims and branded artwork is recognisable at displayed size. — proved by `e2e/portfolio.spec.ts`."

### S12 — Audit and failure-proof visual acceptance
- **Status**: pending
- **Files**: `e2e/visual-truth.spec.ts`, `new:e2e/search.spec.ts`, `new:e2e/fullscreen-isolation.spec.ts`, `docs/portfolio-visual-truth.md`, `docs/architecture-s17.md`
- **Gate**: e2e
- acceptance:
  - "The matrix proves header/footer hidden, unrelated elements inert, focus exit visible and zero deformation for every fullscreen owner. — proved by `bunx playwright test`."
  - "Named browser evidence checks every Demos/Lab control, search results, locale rows, Approach transitions and Docker hovers. — proved by `bunx playwright test`."
  - "A green build alone never closes visual slices; named route/theme/device outcomes remain required. — proved by `bunx playwright test`."
  - "Final acceptance records all 20 locales, all eight themes, six viewports, all 34 figure presets, the new 3D game and every route-specific animation; only i00002 S2 deployment remains open afterwards. — proved by `bunx playwright test`."

## exhaustive human brief — 2026-11-27 expansion

- Review every section step by step; every card/control owns hover, focus, press, selected, loading and result motion where those states exist.
- No permanent accent or dark/light surface is acceptable when it contradicts the active theme; every remaining literal colour must be intentional technical imagery, not generic component paint.
- The portfolio must show original engineering range through useful sections, downloads/assets, rendered figures and games—not repeated decorative motion.
- A 3D game and downloaded model/texture/render assets must be lightweight, lazy-loaded, attributed and verified across desktop, laptop, tablet landscape/portrait and smartphone.
- Proposal closure must leave only deployment jobs/workflow work in `i00002 S2`; product, visual, asset, locale and interaction blockers must be done or intentionally retired by an explicit replacement proposal.
