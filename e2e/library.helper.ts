import { expect, type Locator, type Page } from '@playwright/test';
import type { ITechTileId } from '../src/pages/demos/technology-lab/technology-lab.catalog';
import { walkToTheEnd } from './game.helper';

/**
 * One harness for the tiles of the technology laboratory.
 *
 * The eight tiles are proved by the library doing the work, so the helpers
 * here open a tile by the id its tab publishes, wait for the surface it
 * paints, read the pixels of that surface and say whether it is blank, and
 * read the failure, the retry and the fullscreen action a tile shows.
 */

/** The surface each tile paints. */
const TILE_SURFACES = {
	three: '.tech-tile__canvas',
	excalidraw: '.excalidraw',
	monaco: '.monaco-editor',
	echarts: '.tech-tile__canvas canvas',
	d3: 'svg.tech-tile__canvas',
	gsap: '.tech-tile__scene',
	phaser2d: '.tech-tile__canvas-host canvas',
	phaser3d: '.tech-tile__canvas--below',
} as const satisfies Record<ITechTileId, string>;

/**
 * How many pixels of a surface have to differ from its background before the
 * surface counts as painted.
 */
const MIN_PAINTED_PIXELS = 16;

/**
 * The colour distance two pixels have to differ by to count as painted.
 *
 * The background is the most frequent colour of the surface, so the painted
 * scene is everything that differs from it, and the measure does not depend
 * on the theme of the page.
 */
const PAINT_DELTA = 24;

/** What the pixels of a surface say about it. */
export interface ITileSurface {
	readonly painted: boolean;
	readonly paintedPixels: number;
	readonly totalPixels: number;
}

/** The failure a tile shows, if it shows one. */
export interface ITileFailure {
	readonly failed: boolean;
	readonly library: string;
	readonly reason: string;
	readonly retryLabel: string;
}

/** The fullscreen action of the laboratory. */
export interface ITileFullscreen {
	readonly action: Locator;
	readonly pressed: boolean;
	readonly label: string;
}

declare global {
	interface Window {
		/**
		 * Reads the pixels of a WebGL drawing buffer.
		 *
		 * The renderers do not preserve the buffer, so the pixels have to be
		 * read in the frame that drew them. The callback is registered from
		 * outside a frame, so it runs after the render loop's own callback in
		 * the next one.
		 */
		readTileFramePixels?: (
			node: HTMLCanvasElement,
		) => Promise<Uint8Array | null>;
	}
}

/**
 * Opens the Demos route and walks it to its end, so the laboratory is
 * mounted with every tile of it.
 */
export async function openTechnologyLab(page: Page): Promise<Locator> {
	await installTileFrameReader(page);
	await page.goto('/es/demos', { waitUntil: 'networkidle' });
	await expect(page.locator('html')).toHaveAttribute('lang', 'es');
	await walkToTheEnd(page);
	const lab = page.locator('app-technology-lab');
	await expect(lab).toBeVisible();
	return lab;
}

/**
 * Installs the reader of a WebGL drawing buffer.
 *
 * It has to be installed before the page loads, because a drawing buffer is
 * only readable in the frame that drew it.
 */
export async function installTileFrameReader(page: Page): Promise<void> {
	await page.addInitScript(() => {
		window.readTileFramePixels = (node: HTMLCanvasElement) =>
			new Promise<Uint8Array | null>((resolve) => {
				requestAnimationFrame(() => {
					const context =
						node.getContext('webgl2') ?? node.getContext('webgl');
					if (!context) {
						resolve(null);
						return;
					}
					const pixels = new Uint8Array(
						node.width * node.height * 4,
					);
					context.readPixels(
						0,
						0,
						node.width,
						node.height,
						context.RGBA,
						context.UNSIGNED_BYTE,
						pixels,
					);
					resolve(pixels);
				});
			});
	});
}

/**
 * Opens a tile of the laboratory and waits until it is mounted.
 *
 * The tab is the way the page switches tiles, so the id of the tile is the
 * id of its tab.
 */
export async function openTile(page: Page, id: ITechTileId): Promise<Locator> {
	const lab = page.locator('app-technology-lab');
	await lab.locator(`#tech-tab-${id}`).click();
	await expect(
		lab.locator('.tech-lab__stage .tech-tile'),
		`${id} must mount its tile`,
	).toBeVisible({ timeout: 90_000 });
	return lab;
}

/**
 * Waits until the surface of a tile is on screen and returns it.
 *
 * The surfaces are the ones the library itself paints: a canvas for the
 * renderers, the editor for Monaco, the drawing for Excalidraw, the graph
 * for D3 and the scene for GSAP.
 */
export async function waitForTileSurface(
	lab: Locator,
	id: ITechTileId,
): Promise<Locator> {
	const surface = lab
		.locator(`.tech-lab__stage ${TILE_SURFACES[id]}`)
		.first();
	await expect(surface, `${id} must paint its surface`).toBeVisible({
		timeout: 90_000,
	});
	return surface;
}

/**
 * Reads the pixels of the surface of a tile and says whether it painted
 * anything.
 *
 * A canvas is read from the drawing buffer, because a renderer that does not
 * preserve it has to be read in the frame that drew it, and any other surface
 * is read from the capture of the page.
 */
export async function readTileSurface(
	page: Page,
	surface: Locator,
): Promise<ITileSurface> {
	const handle = await surface.elementHandle();
	if (!handle) return { painted: false, paintedPixels: 0, totalPixels: 0 };
	const capture = await surface.screenshot();
	const reading = await page.evaluate(
		async (input: {
			element: HTMLElement | SVGElement;
			image: string;
			delta: number;
		}): Promise<{ painted: number; total: number }> => {
			let pixels: Uint8ClampedArray | Uint8Array | null = null;
			if (input.element instanceof HTMLCanvasElement) {
				const context = input.element.getContext('2d');
				pixels = context
					? context.getImageData(
							0,
							0,
							input.element.width,
							input.element.height,
						).data
					: ((await window.readTileFramePixels?.(input.element)) ??
						null);
			}
			if (!pixels) {
				const image = new Image();
				image.src = `data:image/png;base64,${input.image}`;
				await image.decode();
				const canvas = document.createElement('canvas');
				canvas.width = image.width;
				canvas.height = image.height;
				const context = canvas.getContext('2d');
				if (!context) return { painted: 0, total: 0 };
				context.drawImage(image, 0, 0);
				pixels = context.getImageData(
					0,
					0,
					canvas.width,
					canvas.height,
				).data;
			}
			const data = pixels;
			if (!data) return { painted: 0, total: 0 };
			const counts = new Map<string, number>();
			for (let index = 0; index < data.length; index += 4) {
				const key = `${data[index]},${data[index + 1]},${data[index + 2]}`;
				counts.set(key, (counts.get(key) ?? 0) + 1);
			}
			let background = '';
			let most = 0;
			for (const [key, total] of counts) {
				if (total > most) {
					most = total;
					background = key;
				}
			}
			const [red, green, blue] = background
				.split(',')
				.map((value) => Number(value) || 0) as [number, number, number];
			let painted = 0;
			for (let index = 0; index < data.length; index += 4) {
				const delta =
					Math.abs((data[index] ?? 0) - red) +
					Math.abs((data[index + 1] ?? 0) - green) +
					Math.abs((data[index + 2] ?? 0) - blue);
				if (delta > input.delta) painted += 1;
			}
			return { painted, total: data.length / 4 };
		},
		{
			element: handle,
			image: capture.toString('base64'),
			delta: PAINT_DELTA,
		},
	);
	return {
		painted: reading.painted >= MIN_PAINTED_PIXELS,
		paintedPixels: reading.painted,
		totalPixels: reading.total,
	};
}

/**
 * Reads the failure a tile shows, if it shows one.
 *
 * A tile that cannot load its library names the library and the reason and
 * offers a retry, and a tile that never mounted says so at the level of the
 * panel itself.
 */
export async function readTileFailure(lab: Locator): Promise<ITileFailure> {
	const tileError = lab.locator('.tech-tile-status.is-error');
	const panelError = lab.locator('.tech-lab__status.is-error');
	const failed =
		(await tileError.count()) > 0 || (await panelError.count()) > 0;
	return {
		failed,
		library: await readText(
			lab.locator(
				'.tech-tile-status.is-error .tech-tile-status__title, .tech-lab__status.is-error .tech-lab__status-title',
			),
		),
		reason: await readText(lab.locator('.tech-tile-status__reason')),
		retryLabel: await readText(
			lab.locator('.tech-tile-status__retry, .tech-lab__retry'),
		),
	};
}

/** Presses the retry a tile offers after a failure. */
export async function retryTile(lab: Locator): Promise<void> {
	await lab
		.locator('.tech-tile-status__retry, .tech-lab__retry')
		.first()
		.click();
}

/** Reads the fullscreen action of the laboratory. */
export async function readTileFullscreen(
	lab: Locator,
): Promise<ITileFullscreen> {
	const action = lab.locator('app-panel-fullscreen .panel-shell__utility');
	const pressed = await action.getAttribute('aria-pressed');
	return {
		action,
		pressed: pressed === 'true',
		label: (await action.getAttribute('aria-label')) ?? '',
	};
}

/** Opens or closes the fullscreen surface of the laboratory. */
export async function toggleTileFullscreen(lab: Locator): Promise<void> {
	await lab.locator('app-panel-fullscreen .panel-shell__utility').click();
}

/** Reads the text of the first match of a locator, or nothing at all. */
async function readText(locator: Locator): Promise<string> {
	if ((await locator.count()) === 0) return '';
	return ((await locator.first().textContent()) ?? '').trim();
}
