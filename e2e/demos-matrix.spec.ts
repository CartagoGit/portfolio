import { expect, type Locator, type Page, test } from '@playwright/test';
import type { IArcadeGameId } from '../src/pages/demos/arcade/arcade.types';
import type { ITechTileId } from '../src/pages/demos/technology-lab/technology-lab.catalog';
import {
	type ICompactGameId,
	openDemos,
	readArcadeStatus,
	readCompactPhase,
	readStatusBar,
	resetArcadeGame,
	selectArcadeGame,
	selectCompactGame,
	startArcadeGame,
} from './game.helper';
import {
	type ITileSurface,
	openTechnologyLab,
	openTile,
	readTileFailure,
	readTileSurface,
	waitForTileSurface,
} from './library.helper';

/**
 * The matrix of the Demos route.
 *
 * The route holds six arcade games, eight compact games and eight library
 * tiles, and every one of them is painted by the palette the visitor chose
 * and by the width they arrived with. This spec walks the whole route once
 * per palette and once per width, and it measures every surface with the
 * harness the rest of the suite measures with: the games are opened and read
 * through the games harness, the tiles through the laboratory harness, and
 * the pixels of every one of them come from `readTileSurface`, so a palette
 * that hides a surface and a width that squeezes one are both caught here.
 */

/** The eight palettes the portfolio ships. */
const THEMES = [
	'dark',
	'light',
	'midnight',
	'ocean',
	'forest',
	'sunset',
	'solar',
	'mono',
] as const;

/** The four widths the route is measured at. */
const VIEWPORTS = [
	{ name: 'desktop', width: 1440, height: 900 },
	{ name: 'laptop', width: 1024, height: 768 },
	{ name: 'tablet', width: 768, height: 1024 },
	{ name: 'phone', width: 390, height: 844 },
] as const;

/** The six arcade games of the route. */
const ARCADE_GAMES = [
	'runner',
	'shooter',
	'lanes',
	'penalty',
	'rpg',
	'maze',
] as const satisfies readonly IArcadeGameId[];

/** The eight compact games of the route. */
const COMPACT_GAMES = [
	'reflex',
	'reaction',
	'memory',
	'dice',
	'rps',
	'color',
	'tap',
	'guess',
] as const satisfies readonly ICompactGameId[];

/** The eight library tiles of the route. */
const TILES = [
	'three',
	'excalidraw',
	'monaco',
	'echarts',
	'd3',
	'gsap',
	'phaser2d',
	'phaser3d',
] as const satisfies readonly ITechTileId[];

/** The phases a compact game publishes. */
const COMPACT_PHASES = ['ready', 'running', 'result'] as const;

/**
 * The element every tile of the laboratory lives in.
 *
 * The stage holds one tile at a time, so the element is the way to tell the
 * tile that is arriving from the tile that is on its way out.
 */
const TILE_HOSTS: Record<ITechTileId, string> = {
	three: 'app-three-tile',
	excalidraw: 'app-excalidraw-tile',
	monaco: 'app-monaco-tile',
	echarts: 'app-echarts-tile',
	d3: 'app-d3-tile',
	gsap: 'app-gsap-tile',
	phaser2d: 'app-phaser-2d-tile',
	phaser3d: 'app-phaser-3d-tile',
};

/**
 * The surface every compact game paints on.
 *
 * The eight compact games are drawn with the DOM rather than with a canvas,
 * so the surface of each one is the board it plays on.
 */
const COMPACT_SURFACES: Record<ICompactGameId, string> = {
	reflex: '.reflex-game__grid',
	reaction: '.reaction-game__surface',
	memory: '.memory-game__grid',
	dice: '.dice-game__board',
	rps: '.rps-game__board',
	color: '.color-game__board',
	tap: '.tap-game__board',
	guess: '.guess-game__form',
};

/**
 * The smallest share of a surface that counts as painted.
 *
 * A surface that carries a handful of stray pixels is not a scene, so the
 * measure asks for a thousandth of the surface to differ from its
 * background. The measure of the harness is the one the laboratory uses, and
 * it never depends on the colours of the palette.
 */
const MIN_PAINTED_RATIO = 0.001;

/** How long a surface has to paint before the measure gives up. */
const PAINT_TIMEOUT = 20_000;

/** A surface to measure, and the name the measure reports it under. */
interface ISurfaceTarget {
	readonly label: string;
	readonly surface: Locator;
}

/**
 * Measures a surface and waits until it paints something.
 *
 * The wait is bounded, so a surface that never paints fails the spec with
 * the name of the palette and the width instead of hanging it.
 */
async function measurePaintedSurface(
	page: Page,
	target: ISurfaceTarget,
): Promise<ITileSurface> {
	const holder: { reading: ITileSurface } = {
		reading: { painted: false, paintedPixels: 0, totalPixels: 0 },
	};
	await target.surface.scrollIntoViewIfNeeded();
	await expect
		.poll(
			async () => {
				holder.reading = await readTileSurface(page, target.surface);
				return holder.reading.paintedPixels;
			},
			{
				message: `${target.label} must paint its surface`,
				timeout: PAINT_TIMEOUT,
				intervals: [250, 500, 1000, 2000],
			},
		)
		.toBeGreaterThan(0);
	return holder.reading;
}

/**
 * Says that a surface is not blank and that it paints a scene.
 *
 * A blank surface is one that carries nothing at all: no pixel of it
 * differs from its own background. A surface that paints a scene is one
 * where the painted pixels are more than a handful and more than a stray
 * fraction of the whole.
 */
function expectPainted(reading: ITileSurface, label: string): void {
	expect(
		reading.totalPixels,
		`${label} must have pixels to measure`,
	).toBeGreaterThan(0);
	expect(reading.paintedPixels, `${label} must not be blank`).toBeGreaterThan(
		0,
	);
	expect(reading.painted, `${label} must paint its surface`).toBe(true);
	expect(
		reading.paintedPixels / reading.totalPixels,
		`${label} must paint more than a stray pixel`,
	).toBeGreaterThanOrEqual(MIN_PAINTED_RATIO);
}

/**
 * Measures the six arcade games of the route.
 *
 * Every game is started, so the surface that is measured is the one a player
 * would see, and the read-out of the shell says that the game is alive.
 */
async function measureArcadeGames(page: Page, label: string): Promise<void> {
	for (const id of ARCADE_GAMES) {
		const game = await selectArcadeGame(page, id);
		await startArcadeGame(game);
		const status = await readArcadeStatus(game);
		expect(
			status.phase,
			`${label}/${id} must leave the ready phase`,
		).not.toBe('ready');
		const reading = await measurePaintedSurface(page, {
			label: `${label}/${id}`,
			surface: game.locator('[arcade-stage]'),
		});
		expectPainted(reading, `${label}/${id}`);
		await resetArcadeGame(game);
	}
}

/**
 * Measures the eight compact games of the route.
 *
 * Every game publishes its own phase and the header publishes the read-out
 * of the game of the moment, and the surface that is measured is the board
 * the game plays on.
 */
async function measureCompactGames(page: Page, label: string): Promise<void> {
	for (const id of COMPACT_GAMES) {
		const game = await selectCompactGame(page, id);
		const phase = await readCompactPhase(game);
		expect(
			COMPACT_PHASES,
			`${label}/${id} must publish a phase of its own`,
		).toContain(phase);
		const stats = await readStatusBar(page);
		expect(
			stats.length,
			`${label}/${id} must publish its read-out`,
		).toBeGreaterThan(0);
		const reading = await measurePaintedSurface(page, {
			label: `${label}/${id}`,
			surface: game.locator(COMPACT_SURFACES[id]).first(),
		});
		expectPainted(reading, `${label}/${id}`);
	}
}

/**
 * Measures the eight library tiles of the route.
 *
 * The laboratory is opened through its own harness, so the reader of the
 * drawing buffer of a WebGL tile is installed before the page loads, and
 * every tile is opened by the id its tab publishes. The stage holds one tile
 * at a time and the tile that is leaving stays on the stage until the chunk
 * of the tile that is arriving has arrived, so the measure waits for the
 * tile that is leaving to be gone before it reads the pixels of the one
 * that is here. A tile that names a failure is a tile that did not paint, so
 * the failure is read before the pixels are.
 */
async function measureTiles(page: Page, label: string): Promise<void> {
	const lab = await openTechnologyLab(page);
	let leaving: ITechTileId | null = null;
	for (const id of TILES) {
		await openTile(page, id);
		if (leaving !== null && leaving !== id) {
			await expect(
				lab.locator(TILE_HOSTS[leaving]),
				`${label}/${id} must replace ${leaving}`,
			).toHaveCount(0, { timeout: 90_000 });
		}
		await expect(
			lab.locator(TILE_HOSTS[id]),
			`${label}/${id} must mount its tile`,
		).toBeAttached({ timeout: 90_000 });
		const surface = await waitForTileSurface(lab, id);
		await expect
			.poll(
				async () => {
					const failure = await readTileFailure(lab);
					const loading = await lab
						.locator('.tech-tile-status')
						.count();
					if (failure.failed) {
						return `failed: ${failure.library} ${failure.reason}`.trim();
					}
					return loading > 0 ? 'loading' : 'ready';
				},
				{
					message: `${label}/${id} must settle its library`,
					timeout: 60_000,
					intervals: [250, 500, 1000, 2000],
				},
			)
			.toBe('ready');
		const failure = await readTileFailure(lab);
		expect(
			failure.failed,
			`${label}/${id} must not fail: ${failure.library} ${failure.reason}`,
		).toBe(false);
		const reading = await measurePaintedSurface(page, {
			label: `${label}/${id}`,
			surface,
		});
		expectPainted(reading, `${label}/${id}`);
		leaving = id;
	}
}

/**
 * Says that the route does not overflow horizontally.
 *
 * The route is wider than the viewport when a panel paints outside of it,
 * and a visitor on a phone would have to scroll sideways to see it.
 */
async function expectNoHorizontalOverflow(
	page: Page,
	label: string,
): Promise<void> {
	const overflow = await page.evaluate(
		() =>
			document.documentElement.scrollWidth -
			document.documentElement.clientWidth,
	);
	expect(
		overflow,
		`${label} must not overflow horizontally`,
	).toBeLessThanOrEqual(0);
}

test.describe('the Demos route is measured in every theme and at every width', () => {
	for (const viewport of VIEWPORTS) {
		for (const theme of THEMES) {
			test(`${theme} at ${viewport.name} paints every game and every tile`, async ({
				page,
			}) => {
				test.setTimeout(300_000);
				await page.setViewportSize({
					width: viewport.width,
					height: viewport.height,
				});
				await page.addInitScript(
					(id) => window.localStorage.setItem('cartago-theme', id),
					theme,
				);
				const label = `${theme}/${viewport.name}`;

				// The fourteen games of the route.
				await openDemos(page);
				await expect(page.locator('html')).toHaveAttribute(
					'data-theme',
					theme,
				);
				await measureArcadeGames(page, label);
				await measureCompactGames(page, label);
				await expectNoHorizontalOverflow(page, label);

				// The eight libraries of the route.
				await measureTiles(page, label);
				await expect(page.locator('html')).toHaveAttribute(
					'data-theme',
					theme,
				);
				await expectNoHorizontalOverflow(page, label);
			});
		}
	}
});
