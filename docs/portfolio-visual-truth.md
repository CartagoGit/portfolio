# Portfolio visual truth

## Authoritative acceptance method

Visual acceptance is never inferred from a build, unit test or screenshot alone. The executable source of truth is `e2e/visual-truth.spec.ts`; `bun tools/scripts/visual-audit.script.ts` reruns that matrix with named captures in `.cache/visual-audit` and writes `manifest.json`.

The capture and failure key always contains the relevant combination of route, viewport, locale, theme, device class, preset and state.

| Dimension | Contract |
|---|---|
| Routes | home, Work, Lab, Approach, Knowledge, Docker, Demos, Contact |
| Viewports | desktop `1440×900`, laptop `1024×768`, tablet portrait `768×1024`, tablet landscape `1024×600`, smartphone `390×844`, small/coarse `320×568` |
| Themes | dark, light, midnight, ocean, forest, sunset, solar, mono |
| Locales | all 20 canonical locales, including Arabic directionality and CJK fallbacks |
| Globe | all 33 named presets, including four downloaded glTF objects, origin classification and reset to Earth |
| Interaction | pointer, keyboard, native coarse-touch taps, reduced motion, normal/fullscreen, hover/focus/pressed/selected/loading/success/error/reset |
| Render truth | raster, owned art and procedural/artist-impression assets are identified separately |

The catalogue had thirty-four presets until the entry that belonged to no kind was taken out of it on 2026-12-15 (`dcf2baf`); thirty-three is what the product ships, and the audit fails when the catalogue drifts away from that number.

### How a failure is named

A failure that only says "the monitor is broken" cannot be fixed, so every assertion of the matrix carries a key and every capture of the audit belongs to one:

`route=home theme=dark locale=es viewport=1440x900 device=desktop preset=saturn state=loading`

The key names the route, the theme, the locale, the viewport, the device class, the preset and the state. The audit tool reads the plan of the captures, compares it with the captures the matrix wrote and reports every difference with the same key, so a missing capture is a named state and not a number that is short.

## Captured evidence

The audit captures:

- every route in every viewport;
- every globe preset in every viewport;
- the globe and controls in every theme;
- the four priority routes in every locale;
- the 320 px coarse-touch game path and explicit fullscreen owners;
- the states of the monitor at the four device classes: the icons, the dashboard, the technologies, the projects and the globe;
- the loading and the failure of the globe at the four device classes, and the reset that follows;
- the loading and the failure of the laboratory, and its reset;
- the loading state with the motion reduced, and the reset of the globe with a native touch.

A capture count different from the manifest count fails the audit. Missing images, unresolved content keys, horizontal overflow, zero-area canvases, wrong preset state and inaccessible exit paths also fail with the same named label.

## Human inspection is still required

For each new visual or asset change, inspect the named captures for:

1. correct identity and recognisability at the displayed size;
2. legible text, labels, icons and destination details;
3. visible hover/focus/press/selection feedback;
4. purposeful state transitions and reduced-motion parity;
5. no overlap, clipped controls, accidental empty space or hardcoded permanent colours;
6. truthful geometry, projection, lighting and rotation for every 3D figure;
7. native fullscreen containment and a visible exit without stretched axes or controls;
8. coherent mobile/tablet composition without depending on hover or trapping page scroll.

No build, unit count, screenshot or automation result closes these checks on its own. Human-visible acceptance must be recorded separately.

## S2 rendered-object inspection — 2026-11-27

- The executable audit passed **14/14** visual tests and wrote **374 named PNG captures**; the manifest covers 34 presets in six viewport classes, 32 model/theme combinations, all eight themes and the priority routes in 20 locales.
- Gamepad, American football, carved elephant and lunar rock render through real glTF buffers and PBR images, then retain pointer, keyboard and native coarse-touch orientation at 320 × 568.
- The twenty delivered model files match the attribution table byte-for-byte and by MD5; no Poly Haven preview/render image is redistributed.
- Portrait, Cartago banner and Cartago mark now remain visible after switching from any downloaded model. The Earth renderer explicitly rebinds its quad, texture and attribute state and disables glTF depth/cull/blend state on every frame.
- Error paths show a labelled, localized wireframe fallback instead of a blank canvas; reset returns the renderer and category state to Earth.
- Visual inspection is complete at the agent/browser level. The human review gate and the remaining 320 px rail hit-geometry/theme-colour blockers owned by S3 remain open.

## S3 monitor correction — 2026-11-27

- The executable audit now passes **15/15 visual tests** and writes **375 named PNG captures**. Its manifest covers 48 route/viewport captures, 40 theme/model captures, 204 preset/viewport captures, 80 locale/route captures and three named interaction states.
- The monitor banner keeps its native `1023:300` ratio at full height. The globe control owns only its grid column, the action rail receives only the remaining width and the 390/320 px variants place the controls on a separate row without horizontal container overflow.
- Platform and technology previews now combine the locale-specific purpose with portfolio usage context. Kind remains small metadata; the status badge is a compact token-derived element, while the useful description owns the visual hierarchy.
- The globe opens on `pointerdown` for stable mouse/touch behavior and keeps `click` for keyboard activation. The scrim and controls become hit-testable only at `front-ready`, so the opening gesture retains ownership of its pointerup. `EarthDepthFacade` makes the opening idempotent so a trailing click cannot restart the 560 ms choreography. The complete 34-preset × six-device capture run passes after this race fix.
- This is technical/browser evidence. Visible human acceptance remains pending and must be recorded separately.

## Asset truth baseline

The baselines are three, and the catalogue of the globe says which one every preset belongs to. The counts below are read from `src/pages/home/hero-monitor/earth-texture.catalog.ts`.

| Baseline | What it is | Catalogue origin | Presets | Count |
|---|---|---|---|---|
| Real imagery | Observed or derived maps of a body, and the four downloaded CC0 figures that render through real glTF buffers | `observed`, `licensed` | clouds, natural, night, terrain, bathymetry, infrared, sun, moon, mercury, venus, mars, jupiter, saturn, uranus, neptune, pluto, model-gamepad, model-football, model-elephant, model-moon-rock | 20 |
| Owned art | Cartago's own marks: the logo, the banner and the portrait | `owned` | cartago-mark, cartago-banner, portrait | 3 |
| Procedural / artist impression | A pattern painted by the renderer or an artist's picture of a body that was never observed | `canonical`, `artist` | soccer, basketball, tennis, golf, volleyball, beach-ball, disco, kepler-186f, proxima-b, trappist-1e | 10 |

- Current raster globe display assets remain the local 4096×2048 set documented in `public/images/ATTRIBUTION.md`.
- Uranus and Neptune are display upscales from licensed 2K sources, not new observed maps.
- Exoplanets are artist impressions, never observations.
- Rugby, sports balls, Saturn and brand/portrait material currently share a shader/canvas boundary; f00004 S2 must replace generic spherical treatment where the visible geometry requires it.
- The 3D model catalogue records source URL, author, licence, local path, per-file bytes/MD5 and live use in `public/images/ATTRIBUTION.md`; the four CC0 packages render from downloaded glTF/texture data through the native WebGL path.
- DeathBlitz, Tetris, Snake and Minesweeper continue to use their canonical project marks through the tested visual registry.

## Open blockers owned outside S1

- Replace all remaining sphere-like specialty figures with truthful geometry or projection (S2).
- Add a real rendered 3D playable game (S4).
- Remove permanent-colour monitor/detail treatments and complete route-specific motion (S3/S7).
- Finish native copy and RTL/copy parity across all twenty locales (f00002).
- Record visible human acceptance only after the final captures and rendered product are reviewed.

## Visible findings — 2026-11-27

These findings are audit results, not accepted output:

| Capture | Device/theme | Finding | Owner |
|---|---|---|---|
| `preset-desktop-portrait.png` / `preset-small-touch-portrait.png` | desktop and 320 px | The original inverted/distorted crop is corrected: final captures show an upright canonical portrait with the intended crop. | f00004 S2 — technically resolved; human visible approval pending |
| `preset-small-touch-bathymetry.png` and preset control set | 320 px | The sticky close button overlaps preset rows; the pointer route to “Batimetría” was intercepted in the named audit. | f00004 S3 |
| `route-small-touch-lab.png` | 320 × 568 | The hero title and explanatory copy collide, and the first evidence panel starts while the heading remains unreadable. | f00004 S6/S7 |
| `route-small-touch-demos.png` / `coarse-touch-320-demos-penalty.png` | 320 × 568 | The viewport remains usable by touch, but the premium/arcade hierarchy and real game identity need a stronger, complete 3D-led section. | f00004 S4 |
| light, solar and mono globe captures | all light themes | Background detail becomes very low-contrast under the scrim; controls remain token-driven, but the monitor copy still depends on fixed dark treatments. | f00004 S3 |
| all light-theme route captures | light/solar/mono | Hardcoded dark monitor and preview surfaces need a final per-component token audit rather than relying on the theme shell. | f00004 S3/S12 |

## S1 visual truth audit — 2026-12-20

This slice established the audit itself: the matrix, the tool and this document. What follows is what the matrix covers today, what it now observes that it did not observe before, and the failures it names.

### What the matrix covers

| Dimension | Covered | Where it is walked |
|---|---|---|
| Routes | **8 of 8** — home, Work, Lab, Approach, Knowledge, Docker, Demos, Contact | the route grid walks every route in every viewport |
| Viewports | **6 of 6** — `1440×900`, `1024×768`, `768×1024`, `1024×600`, `390×844`, `320×568` | the same grid; `320×568` is the coarse-touch class |
| Themes | **8 of 8** — dark, light, midnight, ocean, forest, sunset, solar, mono | the theme spec opens a context per theme and reads the monitor, the globe and the figures in it |
| Locales | **20 of 20** — `en`, `es`, `fr`, `de`, `it`, `pt-PT`, `pt-BR`, `ru`, `uk`, `pl`, `hr`, `tr`, `ar`, `hi`, `bn`, `zh-CN`, `zh-TW`, `ja`, `ko`, `id` | the four priority routes are walked in every locale |
| Globe presets | **33 of 33** — every preset of the catalogue, in every viewport | the preset spec walks the six categories and every option of each |
| Device classes | **4 of 4** — desktop, laptop, tablet, smartphone; `320×568` is the coarse-touch class | the state audits read the monitor, the globe and the states at the four classes |
| Named captures | **408** — 375 from the matrix that was there and 33 from the states | the plan of `tools/scripts/visual-audit.script.ts` names every one of them with its dimensions |

The audit tool reads that plan before it reads a single capture, and it refuses to run when a dimension is short: a matrix that covers five viewports, seven themes, nineteen locales or thirty-two presets fails before the browser is opened, and it says which dimension is missing.

### The states, and how the loading state is observed

The loading state is the state that had no observation at all. It is now observed by making it happen, not by catching it if it happens to be on screen:

- **The globe** publishes `data-render-state` (`idle`, `loading`, `ready`, `error`) and `aria-busy="true"` while it loads, and it draws `.earth-globe__status-loader` once the work has been pending for half a second (`LOADING_INDICATOR_DELAY_MS`, `src/pages/home/earth-globe/earth-globe.component.ts:55`). The audit holds the request for the texture of the preset under test (`page.route` on `/images/globe/<preset>-4k.webp`), so the state is on screen for exactly as long as the audit measures it; the state is read from the attribute the globe publishes, the loader is read as visible, the capture is taken while the request is still held, and the audit lets the request through afterwards and waits for `ready`.
- **The failure of the globe** is made the same way: the texture of another preset is answered with a 404, so the globe publishes `data-render-state="error"` and draws `.earth-globe__status-fallback` instead of an empty canvas. The reset is then measured: closing the globe returns it to `data-texture-style="clouds"`, the Earth it opened with.
- **The laboratory** publishes `.tech-lab__status` (`role="status"`) while the chunk of its first tile is on its way, and the label names the library that is loading. The audit holds that chunk after the page has booted — the bundles the page starts with are not the ones under audit — so the label is on screen and can be read.
- **The failure of the laboratory** is the same chunk answered with a failure, so `.tech-lab__status.is-error` names the library that failed and offers the retry.
- **Reduced motion** is measured in a context that asks for it: the loader is still announced, but it does not spin (`animation-name: none`) and the canvas does not travel (`transition-duration: 0.01ms`). The same loader in a context that does not ask for it is compared with it, so the difference is measured and not assumed.
- **The pointer, the keyboard and the press** are measured on the same control: the background and the frame of the control change under the pointer and under the focus, and the control is scaled while the pointer is down and is not scaled once the pointer is up.
- **A native touch** is measured at `320×568`: the touch opens the globe, chooses a preset and leaves the globe again, and the globe returns to the Earth — the reset, with a native touch.

### The failures the audit names

| Key | Finding | Owner |
|---|---|---|
| `route=home theme=dark locale=es viewport=1440x900 device=desktop preset=clouds state=project` | The monitor's project detail and the retry that clears it never render. `activatePanel()` is the only caller of `selectPanel()`, and nothing calls `activatePanel()`, so `activePanel` stays empty and the reset action of the monitor cannot be reached; the project is shown as a preview instead. | f00004 S3 |
| `route=demos theme=dark locale=es viewport=1440x900 device=desktop preset=clouds state=error` | The retry of a tile whose chunk never arrived repeats the failure. The browser remembers the failed module, so "Reintentar" cannot recover in the same page load and the laboratory stays in its failure. | f00004 S3 |

### What could not be verified by this slice

- The matrix was not run by the test runner: the browser belongs to the orchestrator and a second set of browsers is what hung the machine before. Every measurement above was taken with one short script against the running production build (`node` with `@playwright/test`, the same driver the runner uses), so the mechanisms are verified, but the runner's own report is not.
- The human review gate stays open: the captures of this slice are evidence, not acceptance.

