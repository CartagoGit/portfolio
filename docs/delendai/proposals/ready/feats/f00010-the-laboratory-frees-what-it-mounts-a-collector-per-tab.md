---
id: f00010
title: "The laboratory frees what it mounts: a collector per tab"
kind: feat
status: ready
type: proposal
track: portfolio-experience
date: 2026-12-13
delendai-version: 0.4.20
createdAt: 2026-12-13T14:17:48.198Z
---

# f00010 — The laboratory frees what it mounts: a collector per tab

## goal

Make the technology laboratory release what it mounts. Today a visitor who looks at all eight tiles carries every library with them for the rest of the session: measured in the browser, the heap goes from 66 MB to 197 MB and never comes back, and returning to the first tile finds 130 MB still held. Every tab change and every departure from the route has to run a collector that gives the previous tile's memory back.

## why

Each tile already destroys its own instance: every resource is registered with `track()` and the disposers run when the tile is destroyed. The measurement says that is not enough. A fresh page holds 66 MB; after a round trip through one tile and back, the page still holds more than it did, and the amount depends on the library. Measured per library, with a forced collection before every reading: Phaser 2D retains 41 MB, Phaser 3D retains 41 MB, Monaco retains 42 MB, Excalidraw retains 25 MB, ECharts retains 23 MB, while D3 and GSAP retain 3 MB each, which is the size of their own code. Visiting all eight leaves the page at 197 MB and it stays there.\n\nThat is the whole complaint about the route. A visitor who explores the laboratory — which is what the section asks them to do — pays for every library they looked at, on every page they read afterwards, and a WebGL context that is never lost counts against the browser's limit on live contexts. The tiles are swapped correctly; what they leave behind is not.\n\nThe difference between D3 and Monaco is the shape of the fix. D3 has no global state: the tile's own nodes go away and the module is what remains. Monaco, Phaser, Excalidraw and ECharts each keep registries, workers, contexts or roots outside the instance the tile was given, and destroying the instance does not empty them.

## non-goals

- Unloading the library modules themselves. A browser never removes an ES module from its registry, so the code of a library that has been fetched stays in memory; this proposal is about the instances, the buffers and the contexts that library leaves behind, which is where the measured megabytes are.
- A cache that keeps a tile warm for a visitor who returns to it. The trade is deliberately the other way: a cold mount costs a few hundred milliseconds and a retained tile costs tens of megabytes.
- Changing what the eight tiles show. The laboratory's content is f00009's business; this proposal only changes what happens when a tile goes away.
- The arcade games. They already destroy their game and their context on their own route, and they are not part of the measured leak.

## slices

- global_gate: none

### S1 — The collector exists and a canvas gives its buffer back
- **Status**: pending
- **Files**: `new:src/pages/demos/technology-lab/tech-tile-collector.registry.ts`, `new:src/pages/demos/technology-lab/canvas-release.helper.ts`, `src/pages/demos/technology-lab/tech-tile.directive.ts`, `src/pages/demos/technology-lab/tiles/three-tile.component.ts`, `new:src/pages/demos/technology-lab/tech-tile-collector.spec.ts`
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
- **Status**: pending
- **Files**: `src/pages/demos/technology-lab/tiles/phaser-2d-tile.component.ts`, `src/pages/demos/technology-lab/tiles/phaser-3d-tile.component.ts`
- **Gate**: type
- **Decisions**: The tile keeps a reference to the canvas Phaser created, because the game removes it from the document and the collector needs it to zero the backing store.
The release is registered before the game is created, so a tile destroyed mid-boot still runs it.
- acceptance:
  - "Destroying a Phaser game releases its texture cache, its context and the canvas backing store — proved by `bun run typecheck:src`."
  - "The release runs whether the game booted fully or the tile was destroyed mid-boot — proved by `bun run typecheck:src`."
  - "Neither Phaser tile leaves a canvas in the document after the visitor chooses another tab — proved by `e2e/technology-lab.spec.ts`."

### S3 — Monaco releases its models and terminates its workers
- **Status**: pending
- **Files**: `src/pages/demos/technology-lab/tiles/monaco-tile.component.ts`, `src/pages/demos/technology-lab/tiles/monaco.loader.ts`
- **Gate**: type
- **Decisions**: The loader records every worker it hands out and the collector terminates exactly those, never a worker it did not create.
The collector disposes the models the tile created first and then sweeps the library's registry for strays.
- acceptance:
  - "Leaving the Monaco tile disposes every model the editor still holds — proved by `bun run typecheck:src`."
  - "The workers the tile handed to Monaco are terminated and no other worker is touched — proved by `bun run typecheck:src`."
  - "A second visit to the Monaco tile boots a working editor — proved by `e2e/technology-lab.spec.ts`."

### S4 — Excalidraw unmounts its root and ECharts drops its registry
- **Status**: pending
- **Files**: `src/pages/demos/technology-lab/tiles/excalidraw-tile.component.ts`, `src/pages/demos/technology-lab/tiles/echarts-tile.component.ts`
- **Gate**: type
- **Decisions**: The tile keeps the React root it mounted so the collector can unmount it, because the library does not unmount it on its own.
The ECharts collector sweeps the library's own registry rather than only the charts the tile created.
- acceptance:
  - "Leaving the Excalidraw tile unmounts the React root the tile mounted — proved by `bun run typecheck:src`."
  - "Leaving the ECharts tile disposes every instance the library still indexes — proved by `bun run typecheck:src`."
  - "Both tiles boot again on a second visit — proved by `e2e/technology-lab.spec.ts`."

### S5 — Leaving the route collects too, and the browser proves it
- **Status**: pending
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
- Leaving the Excalidraw tile unmounts the React root the tile mounted — proved by `bun run typecheck:src`.
- Leaving the ECharts tile disposes every instance the library still indexes — proved by `bun run typecheck:src`.
- Both tiles boot again on a second visit — proved by `e2e/technology-lab.spec.ts`.
- Navigating away from the laboratory collects the mounted tile — proved by `e2e/technology-lab.spec.ts`.
- The measured heap after a round trip through all eight tabs is written into the evidence — proved by `e2e/technology-lab.spec.ts`.
- The canvas count of the page comes back down after the round trip — proved by `e2e/technology-lab.spec.ts`.
