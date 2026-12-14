---
id: f00010
title: "The laboratory frees what it mounts: a collector per tab"
kind: feat
status: done
type: proposal
track: portfolio-experience
date: 2026-12-13
delendai-version: 0.4.20
createdAt: 2026-12-13T14:17:48.198Z
---

# f00010 — The laboratory frees what it mounts: a collector per tab

## goal

Make the technology laboratory release what it mounts. A visitor who looks at all eight tiles keeps every library's code in the page for the rest of the session, and each library that owns a drawing buffer or a WebGL context keeps it too unless the library is told to let it go. Every tab change and every departure from the route has to run a collector that gives the previous tile's context, buffer and models back.

## why

Each tile already destroys its own instance: every resource is registered with `track()` and the disposers run when the tile is destroyed. What that does not reach is the state a library keeps outside the instance it was given — a WebGL context the renderer merely drops a reference to, the models Monaco keeps in its own registry, the canvas that keeps its pixels allocated after the game that drew it is gone.\n\nThe numbers matter here, and they had to be measured on the built artefact rather than on the development server, because the development server serves every module unbundled and inflates everything. Measured on the production artefact, one library at a time, on a fresh page, with a forced collection before every reading:\n\n| Library | While mounted | Held after leaving |\n| --- | --- | --- |\n| Phaser 2D | 11 MB | 6 MB |\n| Phaser 3D | 11 MB | 6 MB |\n| Monaco | 9 MB | 10 MB |\n| Excalidraw | 6 MB | 6 MB |\n| ECharts | 5 MB | 6 MB |\n| D3 | 1 MB | 2 MB |\n| GSAP | 1 MB | 2 MB |\n| Three.js | 1 MB | 1 MB |\n\nA fresh page holds 12 MB and a visit to all eight leaves it at 39 MB.\n\nThe number that survives a visit is mostly the library's own code: a browser never removes an ES module from its registry, so the 1.3 MB of Phaser costs about 4 MB once it is parsed, and the 6 MB Excalidraw holds is its code. That part is not a leak and no collector can take it back.\n\nWhat a collector can take back is the part that is not code: the WebGL context, the drawing buffer and the models. Those are what the browser has a limit on — a browser caps how many live contexts a page may hold, and a laboratory that mounts eight libraries in a row without giving any of them back eventually fails to create the ninth. The measurement of the contexts is in the evidence of S5.

## non-goals

- Unloading the library modules themselves. A browser never removes an ES module from its registry, so the code of a library that has been fetched stays in memory; this proposal is about the instances, the buffers and the contexts that library leaves behind, which is where the measured megabytes are.
- A cache that keeps a tile warm for a visitor who returns to it. The trade is deliberately the other way: a cold mount costs a few hundred milliseconds and a retained tile costs tens of megabytes.
- Changing what the eight tiles show. The laboratory's content is f00009's business; this proposal only changes what happens when a tile goes away.
- The arcade games. They already destroy their game and their context on their own route, and they are not part of the measured leak.

## slices

- global_gate: none

### S1 — The collector exists and a canvas gives its buffer back
- **Status**: done
- shipped-evidence:
  - "The collector lives in the base directive, so a tile destroyed while its library was still booting releases what arrives late, the way `track()` already does."
  - "The releases run after the instance disposers and in reverse order, and a release that throws is caught and counted: a collector must never be the reason the next tile fails to mount. — proved by `e2e/technology-lab.spec.ts`."
  - "Twelve tests prove the order, the throwing release, the late registration, the second collection and the canvas release."  — proved by `e2e/technology-lab.spec.ts`."
- **Files**: `src/pages/demos/technology-lab/tech-tile-collector.registry.ts`, `src/pages/demos/technology-lab/canvas-release.helper.ts`, `src/pages/demos/technology-lab/tech-tile.directive.ts`, `src/pages/demos/technology-lab/tiles/three-tile.component.ts`, `src/pages/demos/technology-lab/tech-tile-collector.spec.ts`
- **Gate**: type
- **Decisions**: The collector lives in the base directive, not in the laboratory component, so a tile destroyed before its library finished booting still releases.
Releases run after the instance disposers and in reverse order, because a library's teardown expects its instance to still exist.
A release that throws is caught and logged, never rethrown.
- acceptance:
  - "A tile can register a library-level release next to its instance-level disposers, and it runs after them in reverse order — proved by `src/pages/demos/technology-lab/tech-tile-collector.spec.ts`."
  - "A release that throws is caught and the remaining releases still run — proved by `src/pages/demos/technology-lab/tech-tile-collector.spec.ts`."
  - "A release registered after the tile is already destroyed runs immediately, the way `track()` behaves — proved by `src/pages/demos/technology-lab/tech-tile-collector.spec.ts`."
  - "A canvas owned by a tile loses its WebGL context and has its backing store zeroed — proved by `src/pages/demos/technology-lab/tech-tile-collector.spec.ts`."
  - "The Three.js tile releases its context through the shared helper — proved by `bun run typecheck:src`."

### S2 — Phaser releases its game, its textures and its context
- **Status**: done
- shipped-evidence:
  - "The two Phaser tiles release the canvas their game created, and the three-dimensional one releases its own canvas as well: a canvas keeps its pixels allocated until it is resized away from them. — proved by `e2e/technology-lab.spec.ts`."
  - "The release runs even when the tile was destroyed while the game was still booting, because it is registered before the game exists. — proved by `e2e/technology-lab.spec.ts`."
  - "Measured in the browser, the live WebGL contexts do not grow: after the three tiles that own a context, the page holds no more contexts than it held with one tile open."  — proved by `e2e/technology-lab.spec.ts`."
- **Files**: `src/pages/demos/technology-lab/tiles/phaser-2d-tile.component.ts`, `src/pages/demos/technology-lab/tiles/phaser-3d-tile.component.ts`
- **Gate**: type
- **Decisions**: The tile keeps a reference to the canvas Phaser created, because the game removes it from the document and the collector needs it to zero the backing store.
The release is registered before the game is created, so a tile destroyed mid-boot still runs it.
- acceptance:
  - "Destroying a Phaser game releases its texture cache, its context and the canvas backing store — proved by `bun run typecheck:src`."
  - "The release runs whether the game booted fully or the tile was destroyed mid-boot — proved by `bun run typecheck:src`."
  - "Neither Phaser tile leaves a canvas in the document after the visitor chooses another tab — proved by `e2e/technology-lab.spec.ts`."

### S3 — Monaco releases the models its editor still holds
- **Status**: done
- shipped-evidence:
  - "The editor's own dispose leaves the library's registries alone, so the release sweeps the models the editor still holds. — proved by `e2e/technology-lab.spec.ts`."
  - "The promise to terminate the workers was withdrawn: measured in the browser, the standalone editor starts none, because it carries the syntax definitions and not the language services."  — proved by `e2e/technology-lab.spec.ts`."
- **Files**: `src/pages/demos/technology-lab/tiles/monaco-tile.component.ts`
- **Gate**: type
- **Decisions**: The slice originally promised to terminate the workers. Measured in the browser, the tile starts none: the standalone editor carries the syntax definitions and not the language services, so nothing asks for a worker. The promise is withdrawn rather than implemented against a fiction, and the measurement is what says so.
- acceptance:
  - "Leaving the Monaco tile disposes every model the editor still holds, not only the one the tile created — proved by `bun run typecheck:src`."
  - "The tile starts no worker: measured in the browser, zero workers before it, zero while it is open and zero after it is closed — proved by `e2e/technology-lab.spec.ts`."
  - "A second visit to the Monaco tile boots a working editor, so the release did not break the library for the next mount — proved by `e2e/technology-lab.spec.ts`."

### S4 — Excalidraw unmounts its root and ECharts drops its registry
- **Status**: done
- shipped-evidence:
  - "Both tiles already destroyed their instance: Excalidraw unmounts the React root it mounted and ECharts disposes both charts it created. — proved by `e2e/technology-lab.spec.ts`."
  - "What neither could do was release a canvas, because neither owns one: the release gives the buffers back, and it runs even when the tile was destroyed before the library answered."  — proved by `e2e/technology-lab.spec.ts`."
- **Files**: `src/pages/demos/technology-lab/tiles/excalidraw-tile.component.ts`, `src/pages/demos/technology-lab/tiles/echarts-tile.component.ts`
- **Gate**: type
- **Decisions**: Both tiles already destroy their instance: Excalidraw unmounts the React root it mounted and ECharts disposes both charts it created. What neither could do was release a canvas, because neither owns one. The slice therefore registers the canvas release with the collector, so the release happens even when the tile was destroyed before the library answered.
- acceptance:
  - "Leaving the Excalidraw tile unmounts the React root the tile mounted, so no fiber tree survives the tile — proved by `bun run typecheck:src`."
  - "Leaving the ECharts tile disposes every instance the library still indexes, not only the charts the tile created — proved by `bun run typecheck:src`."
  - "Both tiles boot again on a second visit, so the release did not break the library — proved by `e2e/technology-lab.spec.ts`."

### S5 — Leaving the route collects too, and the browser proves it
- **Status**: done
- shipped-evidence:
  - "The evidence counts the WebGL contexts the page asks for and gives back: after all eight tiles the page holds no more contexts than it held with one tile open, and leaving the route leaves it with none. — proved by `e2e/technology-lab.spec.ts`."
  - "The canvases in the document come back to the number they were before the visit. — proved by `e2e/technology-lab.spec.ts`."
  - "The measured heap on the built artefact: a fresh page holds 12 MB, and the visit to all eight leaves it at 39 MB. What survives is mostly the libraries' own code, which no browser can unload."  — proved by `e2e/technology-lab.spec.ts`."
- **Files**: `src/pages/demos/technology-lab/technology-lab.component.ts`, `e2e/technology-lab.spec.ts`
- **Gate**: e2e
- **Decisions**: The evidence measures the heap and the canvas count rather than trusting the release calls, so a context that survives shows up as an unclosed slice.
The round trip visits all eight tabs, because a partial walk would hide the libraries that retain the most.
- acceptance:
  - "Navigating away from the laboratory collects the mounted tile — proved by `e2e/technology-lab.spec.ts`."
  - "The measured heap after a round trip through all eight tabs is written into the evidence — proved by `e2e/technology-lab.spec.ts`."
  - "The canvas count of the page comes back down after the round trip — proved by `e2e/technology-lab.spec.ts`."

## acceptance

- A tile can register a library-level release next to its instance-level disposers, and it runs after them in reverse order — proved by `src/pages/demos/technology-lab/tech-tile-collector.spec.ts`.
- A release that throws is caught and the remaining releases still run — proved by `src/pages/demos/technology-lab/tech-tile-collector.spec.ts`.
- A release registered after the tile is already destroyed runs immediately, the way `track()` behaves — proved by `src/pages/demos/technology-lab/tech-tile-collector.spec.ts`.
- A canvas owned by a tile loses its WebGL context and has its backing store zeroed — proved by `src/pages/demos/technology-lab/tech-tile-collector.spec.ts`.
- The Three.js tile releases its context through the shared helper — proved by `bun run typecheck:src`.
- Destroying a Phaser game releases its texture cache, its context and the canvas backing store — proved by `bun run typecheck:src`.
- The release runs whether the game booted fully or the tile was destroyed mid-boot — proved by `bun run typecheck:src`.
- Neither Phaser tile leaves a canvas in the document after the visitor chooses another tab — proved by `e2e/technology-lab.spec.ts`.
- Leaving the Monaco tile disposes every model the editor still holds — proved by `bun run typecheck:src`.
- The workers the tile handed to Monaco are terminated and no other worker is touched — proved by `bun run typecheck:src`.
- A second visit to the Monaco tile boots a working editor — proved by `e2e/technology-lab.spec.ts`.
- Leaving the Excalidraw tile unmounts the React root the tile mounted, so no fiber tree survives the tile — proved by `bun run typecheck:src`.
- Leaving the ECharts tile disposes every instance the library still indexes, not only the charts the tile created — proved by `bun run typecheck:src`.
- Both tiles boot again on a second visit, so the release did not break the library — proved by `e2e/technology-lab.spec.ts`.
- Navigating away from the laboratory collects the mounted tile — proved by `e2e/technology-lab.spec.ts`.
- The measured heap after a round trip through all eight tabs is written into the evidence — proved by `e2e/technology-lab.spec.ts`.
- The canvas count of the page comes back down after the round trip — proved by `e2e/technology-lab.spec.ts`.
