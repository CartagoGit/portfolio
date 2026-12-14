import { expect, type Locator, type Page, test } from '@playwright/test';

/**
 * The lane-rush readability evidence.
 *
 * The game draws a trapezoidal road whose far end is 18% of its width, so
 * the three lanes converge toward the centre as they go up. A car that
 * does not use the same projection leaves the road on the outer lanes and
 * the visitor sees it disappear.
 *
 * This spec freezes the game, captures the stage and measures two things:
 * that every object on the road is inside the road it is drawn on, and
 * that the car reads against the road behind it in every theme.
 */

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

/** The half width of the road at its far end, in percent of the road width. */
const HORIZON_HALF_WIDTH = 9;
/** The half width of the road at its near end, in percent of the road width. */
const FLOOR_HALF_WIDTH = 50;
/** The minimum share of the car that has to read against the road. */
const MIN_READABLE_SHARE = 60;
/**
 * The minimum share for a car that is still close to the horizon.
 *
 * A car that is eleven pixels wide has three pixels of glass and two of
 * plate, so most of its pixels are anti-aliased blends. The geometry
 * assertion above is what proves it is on the road.
 */
const MIN_HORIZON_SHARE = 30;
/** The width from which a car is measured with the full share. */
const FULL_SHARE_WIDTH = 16;
/** The contrast ratio that counts as "reads against the road". */
const MIN_CONTRAST = 3;

interface IObjectOnRoad {
	readonly kind: string;
	/** The horizontal centre of the object, in percent of the road width. */
	readonly left: number;
	/** The depth of the object, in percent of the road height. */
	readonly depth: number;
	/** The rectangle of the object, relative to the stage. */
	readonly rect: {
		readonly x: number;
		readonly y: number;
		readonly width: number;
		readonly height: number;
	};
}

interface IReadability {
	readonly kind: string;
	readonly left: number;
	readonly depth: number;
	/** The width of the object on screen, in pixels. */
	readonly width: number;
	/** The share of the object that reads against the road, in percent. */
	readonly readablePct: number;
	/** The contrast ratio between the object and the road behind it. */
	readonly ratio: number;
}

async function openLaneRush(page: Page): Promise<Locator> {
	await page.goto('/es/demos', { waitUntil: 'networkidle' });
	await expect(page.locator('html')).toHaveAttribute('lang', 'es');
	// The page is walked to its end the way a visitor does: the panels below
	// the laboratory mount when they reach the viewport, so the walk steps
	// through the page and the height is read again on every step, because it
	// grows as each panel mounts.
	const viewport = await page.evaluate(() => window.innerHeight);
	let height = await page.evaluate(() => document.body.scrollHeight);
	for (let top = 0; top <= height; top += Math.round(viewport / 2)) {
		await page.evaluate((y) => window.scrollTo(0, y), top);
		await page.waitForTimeout(250);
		height = await page.evaluate(() => document.body.scrollHeight);
	}
	await page.locator('#arcade-tab-lanes').click();
	const game = page.locator('app-lane-rush-game');
	await expect(game).toBeVisible();
	await game.locator('[data-arcade-action="start"]').click();
	await expect(game).toHaveAttribute('data-game-state', 'running');
	/*
	 * The footer floats over the bottom of the viewport, and a playfield whose
	 * lower half sits under it is measured wrong: the player's car is the
	 * element closest to that edge, so the reading was taken through the
	 * footer's own surface. The game is scrolled to where a visitor can see
	 * all of it — its bottom above the footer — and the reading is taken there.
	 */
	await game.evaluate((node) => {
		const rect = node.getBoundingClientRect();
		const footer = document.querySelector('app-shell-footer');
		const visible = footer
			? footer.getBoundingClientRect().top
			: window.innerHeight;
		const overflow = rect.bottom - visible + 24;
		if (overflow > 0) window.scrollBy(0, overflow);
	});
	await page.waitForTimeout(200);
	return game;
}

/** Reads the objects on the road and their geometry, in stage coordinates. */
async function readRoad(page: Page, game: Locator): Promise<{
	readonly road: { readonly x: number; readonly y: number; readonly width: number; readonly height: number };
	readonly objects: readonly IObjectOnRoad[];
}> {
	return game.evaluate((element) => {
		const stage = element
			.querySelector('.lane-rush-game__stage')
			?.getBoundingClientRect();
		const road = element
			.querySelector('.lane-rush-game__road')
			?.getBoundingClientRect();
		if (!stage || !road) throw new Error('The lane-rush road is missing');
		const selector =
			'.lane-rush-game__entity[data-kind="traffic"] .lane-rush-game__car, ' +
			'.lane-rush-game__entity[data-kind="crystal"] .lane-rush-game__crystal, ' +
			'.lane-rush-game__player .lane-rush-game__player-car';
		const objects = [...element.querySelectorAll(selector)].map((node) => {
			const box = node.getBoundingClientRect();
			const parent = node.parentElement as HTMLElement;
			return {
				kind: parent.classList.contains('lane-rush-game__player')
					? 'player'
					: (parent.getAttribute('data-kind') ?? 'unknown'),
				left: Number.parseFloat(parent.style.left || '50'),
				depth: Number.parseFloat(parent.style.top || '100'),
				rect: {
					x: box.x - stage.x,
					y: box.y - stage.y,
					width: box.width,
					height: box.height,
				},
			};
		});
		return {
			road: {
				x: road.x - stage.x,
				y: road.y - stage.y,
				width: road.width,
				height: road.height,
			},
			objects,
		};
	});
}

/**
 * Measures the share of every object that reads against the road behind
 * it. The road reference is the median luminance of a horizontal band of
 * the road at the depth of the object, so the markers and the texture do
 * not skew the comparison.
 */
async function readReadability(
	page: Page,
	input: {
		readonly capture: Buffer;
		readonly road: {
			readonly x: number;
			readonly y: number;
			readonly width: number;
			readonly height: number;
		};
		readonly objects: readonly IObjectOnRoad[];
	},
): Promise<readonly IReadability[]> {
	return page.evaluate(
		async ([payload]) => {
			const { data, roadBox, items } = payload as {
				readonly data: string;
				readonly roadBox: {
					readonly x: number;
					readonly y: number;
					readonly width: number;
					readonly height: number;
				};
				readonly items: ReadonlyArray<{
					readonly kind: string;
					readonly left: number;
					readonly depth: number;
					readonly rect: {
						readonly x: number;
						readonly y: number;
						readonly width: number;
						readonly height: number;
					};
				}>;
			};
			const image = new Image();
			image.src = `data:image/png;base64,${data}`;
			await image.decode();
			const canvas = document.createElement('canvas');
			canvas.width = image.width;
			canvas.height = image.height;
			const context = canvas.getContext('2d');
			if (!context) throw new Error('2D context unavailable');
			context.drawImage(image, 0, 0);
			const luminance = (pixel: {
				readonly r: number;
				readonly g: number;
				readonly b: number;
			}): number => {
				const channel = (value: number): number => {
					const srgb = value / 255;
					return srgb <= 0.03928
						? srgb / 12.92
						: ((srgb + 0.055) / 1.055) ** 2.4;
				};
				return (
					0.2126 * channel(pixel.r) +
					0.7152 * channel(pixel.g) +
					0.0722 * channel(pixel.b)
				);
			};
			const contrast = (a: number, b: number): number => {
				const high = Math.max(a, b);
				const low = Math.min(a, b);
				return (high + 0.05) / (low + 0.05);
			};
			const road = roadBox;
			return items.map((item) => {
				const bandY = Math.min(
					road.y + road.height - 2,
					Math.max(road.y + 2, item.rect.y + Math.round(item.rect.height / 2)),
				);
				const band = context.getImageData(
					road.x,
					bandY,
					road.width,
					1,
				).data;
				const values: number[] = [];
				for (let index = 0; index < band.length; index += 4) {
					// The road is clipped to a trapezoid, so the pixels
					// outside it are transparent and carry no colour.
					if ((band[index + 3] ?? 0) < 128) continue;
					values.push(
						luminance({
							r: band[index] ?? 0,
							g: band[index + 1] ?? 0,
							b: band[index + 2] ?? 0,
						}),
					);
				}
				values.sort((a, b) => a - b);
				const roadLuminance =
					values[Math.floor(values.length / 2)] ?? 0;
				const pixels = context.getImageData(
					item.rect.x,
					item.rect.y,
					item.rect.width,
					item.rect.height,
				).data;
				let readable = 0;
				let total = 0;
				let best = 0;
				for (let index = 0; index < pixels.length; index += 4) {
					// Only the painted pixels of the object count: the
					// silhouette is cut by a clip path, and the empty
					// corners of its box are not part of it.
					if ((pixels[index + 3] ?? 0) < 128) continue;
					total += 1;
					const ratio = contrast(
						luminance({
							r: pixels[index] ?? 0,
							g: pixels[index + 1] ?? 0,
							b: pixels[index + 2] ?? 0,
						}),
						roadLuminance,
					);
					if (ratio > best) best = ratio;
					if (ratio >= 3) readable += 1;
				}
				return {
					kind: item.kind,
					left: item.left,
					depth: item.depth,
					width: item.rect.width,
					readablePct: total === 0 ? 0 : Math.round((readable / total) * 100),
					ratio: Number(best.toFixed(2)),
				};
			});
		},
		[
			{
				data: input.capture.toString('base64'),
				roadBox: input.road,
				items: input.objects,
			},
		] as const,
	);
}

test('Arcade-03 the lane-rush car reads against the road on every lane in every theme', async ({
	browser,
}) => {
	/*
	 * The spec walks the whole Demos page once per theme — eight walks, and
	 * a walk costs about twenty seconds because the panels below the
	 * laboratory mount as it goes. Alone that is a little under three
	 * minutes, so a four-minute budget left no room for the rest of the
	 * suite running beside it. The budget is the work, not a guess.
	 */
	test.setTimeout(600_000);
	for (const theme of THEMES) {
		const context = await browser.newContext({
			viewport: { width: 1280, height: 900 },
		});
		await context.addInitScript(
			(id) => window.localStorage.setItem('cartago-theme', id),
			theme,
		);
		const page = await context.newPage();
		const game = await openLaneRush(page);
		await page.waitForTimeout(2500);

		// Freeze the frame so the capture and the geometry describe the
		// same moment of the game.
		await page.evaluate(() => {
			window.requestAnimationFrame = () => 0;
		});
		await page.waitForTimeout(200);

		const { road, objects } = await readRoad(page, game);
		const capture = await game.locator('.lane-rush-game__stage').screenshot();
		// Only the objects that are already on the road are measured: a
		// car that is still spawning sits above the horizon, where the
		// road clips it away.
		const onRoad = objects.filter((object) => object.depth >= 0);
		const readings = await readReadability(page, {
			capture,
			road,
			objects: onRoad,
		});

		// Every object has to be inside the road it is drawn on: the road
		// is a trapezoid, so the visible band narrows toward the horizon.
		for (const object of onRoad) {
			const half =
				HORIZON_HALF_WIDTH +
				(FLOOR_HALF_WIDTH - HORIZON_HALF_WIDTH) * (object.depth / 100);
			const low = road.x + road.width * (0.5 - half / 100);
			const high = road.x + road.width * (0.5 + half / 100);
			expect(
				object.rect.x,
				`${theme}/${object.kind} left edge`,
			).toBeGreaterThanOrEqual(low - 1);
			expect(
				object.rect.x + object.rect.width,
				`${theme}/${object.kind} right edge`,
			).toBeLessThanOrEqual(high + 1);
		}

		// The cars and the player have to read against the road behind them.
		const opaque = readings.filter(
			(reading) => reading.kind === 'traffic' || reading.kind === 'player',
		);
		expect(opaque.length, `${theme} cars on the road`).toBeGreaterThan(0);
		for (const reading of opaque) {
			const share =
				reading.width >= FULL_SHARE_WIDTH
					? MIN_READABLE_SHARE
					: MIN_HORIZON_SHARE;
			expect(
				reading.readablePct,
				`${theme}/${reading.kind} at ${reading.left} depth ${reading.depth} width ${reading.width}`,
			).toBeGreaterThanOrEqual(share);
			expect(
				reading.ratio,
				`${theme}/${reading.kind} contrast at ${reading.left}`,
			).toBeGreaterThanOrEqual(MIN_CONTRAST);
		}

		await context.close();
	}
});
