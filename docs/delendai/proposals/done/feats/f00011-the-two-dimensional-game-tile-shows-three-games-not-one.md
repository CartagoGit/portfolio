---
id: f00011
title: "The two-dimensional game tile shows three games, not one"
kind: feat
status: done
type: proposal
track: portfolio-experience
date: 2026-12-14
delendai-version: 0.4.24
createdAt: 2026-12-14T02:25:44.067Z
---

# f00011 — The two-dimensional game tile shows three games, not one

## goal

Give the two-dimensional game tile three games instead of one. Today the tile shows a single game — catching the orbs — so the section that is supposed to demonstrate what Phaser is for shows a quarter of it. The visitor should be able to choose between three games that are nothing like each other, each with its own textures, its own rules and its own score.

## why

The tile ran a single game. Catching the orbs is a game, and it is the game's least interesting kind: move left, move right, the things fall, you catch some of them. A visitor who opens the tile sees one mechanic and no reason to believe the library is for more than that.\n\nThe other two tiles had already been pushed further — the three-dimensional one flies a ship over a ground that scrolls, and the motion tile runs a timeline with three chapters — so the two-dimensional one was the odd one out.\n\nThe three games are chosen so that they are nothing like each other. The catch asks for the pointer. The dodge asks for the space bar and for a jump. The shoot asks for a click and for accuracy. A visitor who cannot or will not use one of them has two others, and a visitor who reads all three sees three different shapes of game rather than one shape three times.\n\nWhat the library contributes is the same in all three: a scene that owns its own update loop, a game that owns the canvas, and textures that the code paints. Showing that three times is showing the library three times.

## non-goals

- A fourth game. Three is what a tile can show without turning into a catalogue, and each of them is a whole game.
- Downloading the assets. The textures are painted by the code, so the tile needs no network and no licence.
- Changing the three-dimensional tile, which shows a flight scene of its own.
- The games of the arcade, which are a different section with their own shell.

## slices

- global_gate: none

### S1 — The three games are a catalogue and the tile offers them
- **Status**: done
- **Files**: `src/pages/demos/technology-lab/tiles/phaser-2d-games.model.ts`, `src/pages/demos/technology-lab/tiles/phaser-2d-tile.component.ts`
- **Gate**: type
- **Decisions**: The catalogue of the three games lives in a file of its own, so the tile and the scenes agree on them without one knowing about the other.
- shipped-evidence:
  - "The catalogue declares the three games with their names, hints and scores, and the tile offers them in a selector. — proved by `bun run typecheck:src`."
  - "Commit d195db7 — the tile shows the selector and the chosen game is the one in front. — proved by `e2e/technology-lab.spec.ts`."
- acceptance:
  - "The catalogue declares the three games and their names, hints and scores — proved by `bun run typecheck:src`."
  - "The tile shows the selector and the chosen game is the one in front — proved by `e2e/technology-lab.spec.ts`."

### S2 — Three sets of textures and three scenes
- **Status**: done
- **Files**: `src/pages/demos/technology-lab/tiles/phaser-2d-textures.model.ts`, `src/pages/demos/technology-lab/tiles/phaser-2d-scenes.helper.ts`
- **Gate**: e2e
- **Decisions**: The three scenes are three scenes of one engine and not three engines: the scene manager starts one and stops the others, which is what Phaser is for, and three engines would have put three copies of the library in the page.
- shipped-evidence:
  - "The three scenes are three scenes of one engine: the manager starts one and stops the others, and each paints the shapes it needs. — proved by `e2e/technology-lab.spec.ts`."
  - "Commit d195db7 — the textures are painted into canvases of their own and registered as textures, with no downloaded asset. — proved by `bun run typecheck:src`."
- acceptance:
  - "The textures are painted into canvases of their own and registered as textures — proved by `bun run typecheck:src`."
  - "Each game paints the shapes it needs: the orbs, the ship, the blocks of a skyline, the runner, the targets and the shot — proved by `e2e/technology-lab.spec.ts`."
  - "The three scenes share one engine and the tile starts one and stops the others — proved by `e2e/technology-lab.spec.ts`."

### S3 — The browser proves the three games
- **Status**: done
- **Files**: `e2e/technology-lab.spec.ts`
- **Gate**: e2e
- **Decisions**: The evidence names the games by the name each of them carries, so a spec does not depend on the order of the buttons in the control row.
- shipped-evidence:
  - "Named browser evidence in `e2e/technology-lab.spec.ts` proves that the tile offers three games, that each one plays and that each measures a score that means something of its own."
  - "Commit d195db7 — the catch asks for the pointer, the dodge for a jump and the shoot for accuracy, and the three are nothing like each other. — proved by `e2e/technology-lab.spec.ts`."
- acceptance:
  - "The browser proves that the tile offers three games and that each one plays — proved by `e2e/technology-lab.spec.ts`."
  - "The browser proves that each game measures a score that means something of its own — proved by `e2e/technology-lab.spec.ts`."

### S4 — The three games speak the visitor's language
- **Status**: done
- **Files**: `src/lang/types.interface.ts`, `src/lang/en.translation.ts`, `src/lang/es.translation.ts`, `src/lang/fr.translation.ts`, `src/lang/de.translation.ts`, `src/lang/secondary-locales/ar.translation.ts`, `src/lang/secondary-locales/bn.translation.ts`, `src/lang/secondary-locales/hi.translation.ts`, `src/lang/secondary-locales/hr.translation.ts`, `src/lang/secondary-locales/id.translation.ts`, `src/lang/secondary-locales/it.translation.ts`, `src/lang/secondary-locales/ja.translation.ts`, `src/lang/secondary-locales/ko.translation.ts`, `src/lang/secondary-locales/pl.translation.ts`, `src/lang/secondary-locales/pt-pt.translation.ts`, `src/lang/secondary-locales/ru.translation.ts`, `src/lang/secondary-locales/tr.translation.ts`, `src/lang/secondary-locales/uk.translation.ts`, `src/lang/secondary-locales/zh-cn.translation.ts`
- **Gate**: type
- **Decisions**: The keys are declared in the locale interface, so a missing translation is a type error and never a blank on the page.
- shipped-evidence:
  - "The eight new keys reach all twenty shipped locales: eighteen carry them and the two that are derived from another locale — `zh-TW` from `zh-CN` and `pt-BR` from `pt-PT` — inherit them. — proved by `bun run test -- --watch=false`."
  - "The parity check finds no key that falls back to English. — proved by `bun run test -- --watch=false`."
- acceptance:
  - "The eight new keys reach all twenty shipped locales — proved by `bun run typecheck:src`."
  - "The parity check finds no key that falls back to English — proved by `bun run test -- --watch=false`."

## acceptance

- The catalogue declares the three games and their names, hints and scores — proved by `bun run typecheck:src`.
- The tile shows the selector and the chosen game is the one in front — proved by `e2e/technology-lab.spec.ts`.
- The textures are painted into canvases of their own and registered as textures — proved by `bun run typecheck:src`.
- Each game paints the shapes it needs: the orbs, the ship, the blocks of a skyline, the runner, the targets and the shot — proved by `e2e/technology-lab.spec.ts`.
- The three scenes share one engine and the tile starts one and stops the others — proved by `e2e/technology-lab.spec.ts`.
- The browser proves that the tile offers three games and that each one plays — proved by `e2e/technology-lab.spec.ts`.
- The browser proves that each game measures a score that means something of its own — proved by `e2e/technology-lab.spec.ts`.
- The eight new keys reach all twenty shipped locales — proved by `bun run typecheck:src`.
- The parity check finds no key that falls back to English — proved by `bun run test -- --watch=false`.
