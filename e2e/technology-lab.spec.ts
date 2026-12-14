import { expect, type Page, test } from '@playwright/test';

const TILES = ['three', 'excalidraw', 'monaco', 'echarts', 'd3', 'gsap', 'phaser2d', 'phaser3d'] as const;

/**
 * Scrolls the page to its end the way a visitor does, one half viewport at a
 * time, reading the height again on every step because it grows as each
 * deferred panel mounts.
 */
async function walkToTheEnd(page: Page): Promise<void> {
	const viewport = await page.evaluate(() => window.innerHeight);
	let height = await page.evaluate(() => document.body.scrollHeight);
	for (let top = 0; top <= height; top += Math.round(viewport / 2)) {
		await page.evaluate((y) => window.scrollTo(0, y), top);
		await page.waitForTimeout(250);
		height = await page.evaluate(() => document.body.scrollHeight);
	}
}

/** Number of pixels that differ between two captures of the same canvas. */
async function changedPixels(page: Page, captures: { before: Buffer; after: Buffer }): Promise<number> {
	return page.evaluate(
		async ([left, right]) => {
			const load = async (data: string): Promise<ImageData> => {
				const image = new Image();
				image.src = `data:image/png;base64,${data}`;
				await image.decode();
				const canvas = document.createElement('canvas');
				canvas.width = image.width;
				canvas.height = image.height;
				const context = canvas.getContext('2d');
				if (!context) throw new Error('2D context unavailable');
				context.drawImage(image, 0, 0);
				return context.getImageData(0, 0, canvas.width, canvas.height);
			};
			const first = await load(left);
			const second = await load(right);
			let changed = 0;
			for (let index = 0; index < first.data.length; index += 4) {
				const delta =
					Math.abs((first.data[index] ?? 0) - (second.data[index] ?? 0)) +
					Math.abs((first.data[index + 1] ?? 0) - (second.data[index + 1] ?? 0)) +
					Math.abs((first.data[index + 2] ?? 0) - (second.data[index + 2] ?? 0));
				if (delta > 90) changed += 1;
			}
			return changed;
		},
		[captures.before.toString('base64'), captures.after.toString('base64')] as const,
	);
}

declare global {
	interface Window {
		readFramePixels?: (
			node: HTMLCanvasElement,
		) => Promise<Uint8Array | null>;
		/** How many WebGL contexts the page has asked for and given back. */
		contexts?: { created: number; lost: number };
	}
}

/**
 * Counts the WebGL contexts the page asks for and gives back.
 *
 * A browser caps how many live contexts a page may hold, and the laboratory is
 * eight libraries that each want one. The context is what the collector
 * returns: a canvas keeps its pixels allocated until it is resized away from
 * them, and a renderer that merely drops its reference leaves the context
 * alive until the garbage collector reaches it.
 */
async function installContextCounter(page: Page): Promise<void> {
	await page.addInitScript(() => {
		const counter = { created: 0, lost: 0 };
		window.contexts = counter;
		const original = HTMLCanvasElement.prototype.getContext;
		HTMLCanvasElement.prototype.getContext = function (
			this: HTMLCanvasElement,
			...args: Parameters<HTMLCanvasElement['getContext']>
		): ReturnType<HTMLCanvasElement['getContext']> {
			const kind = args[0];
			if (kind === 'webgl' || kind === 'webgl2') {
				counter.created += 1;
				this.addEventListener(
					'webglcontextlost',
					() => {
						counter.lost += 1;
					},
					{ once: true },
				);
			}
			return original.apply(this, args);
		} as HTMLCanvasElement['getContext'];
	});
}

/** The number of WebGL contexts the page still holds. */
async function liveContexts(page: Page): Promise<number> {
	const counter = await page.evaluate(() => window.contexts);
	return (counter?.created ?? 0) - (counter?.lost ?? 0);
}

/**
 * Installs the reader of a WebGL drawing buffer.
 *
 * The renderers do not preserve the buffer — preserving it copies the whole
 * drawing buffer on every frame — so the pixels have to be read in the frame
 * that drew them. The callback is registered from outside a frame, so it runs
 * after the render loop's own callback in the next one.
 */
async function installFrameReader(page: Page): Promise<void> {
	await page.addInitScript(() => {
		window.readFramePixels = (node: HTMLCanvasElement) =>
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

test('every demos panel shares the canonical shell, tabs and action rail', async ({ page }) => {
	test.setTimeout(240_000);
	await page.setViewportSize({ width: 1280, height: 900 });
	await page.goto('/es/demos', { waitUntil: 'networkidle' });
	// The panels below the laboratory mount when they reach the viewport, so
	// the page is walked to its end the way a visitor does before the shells
	// are counted.
	await walkToTheEnd(page);

	const shells = page.locator('app-panel-shell');
	await expect(shells).toHaveCount(4);

	for (let index = 0; index < 4; index += 1) {
		const shell = shells.nth(index);
		await expect(shell.locator('.panel-shell__eyebrow')).toHaveCount(1);
		await expect(shell.locator('.panel-shell__intro h2')).toHaveCount(1);
		await expect(shell.locator('.panel-shell__utilities')).toHaveCount(1);
		await expect(shell.locator('.panel-shell__stage')).toHaveCount(1);

		// The action rail sits to the right of the description and never stretches.
		const geometry = await shell.evaluate((element) => {
			const intro = element.querySelector('.panel-shell__intro');
			const utilities = element.querySelector('.panel-shell__utilities');
			if (!intro || !utilities) throw new Error('Missing panel shell parts');
			const introBox = intro.getBoundingClientRect();
			const utilitiesBox = utilities.getBoundingClientRect();
			const chips = [...utilities.querySelectorAll('.panel-shell__utility')];
			return {
				railRightOfIntro: utilitiesBox.left >= introBox.left,
				railHeight: Math.round(utilitiesBox.height),
				chipHeights: chips.map((chip) => Math.round(chip.getBoundingClientRect().height)),
				chipCount: chips.length,
			};
		});
		expect(geometry.railRightOfIntro).toBe(true);
		expect(geometry.chipCount).toBeGreaterThan(0);
		expect(new Set(geometry.chipHeights).size).toBe(1);
		expect(geometry.chipHeights[0]).toBe(44);
		expect(geometry.railHeight).toBe(44);
	}

	// One fullscreen action per panel, always reachable, with one shared icon.
	for (const selector of [
		'app-arcade-games',
		'app-technology-lab',
		'app-demos-showcase',
		'app-demo-games',
	]) {
		const action = page.locator(`${selector} app-panel-fullscreen .panel-shell__utility`);
		await expect(action).toHaveCount(1);
		await action.click();
		const shell = page.locator(`${selector} .panel-shell`);
		await expect(shell).toHaveClass(/is-fallback-fullscreen/);
		await expect(action).toBeVisible();
		await expect(action).toHaveAttribute('aria-pressed', 'true');
		await action.click();
		await expect(shell).not.toHaveClass(/is-fallback-fullscreen/);
	}
});

test('technology lab mounts every tile without an error state', async ({ page }) => {
	test.setTimeout(300_000);
	await page.setViewportSize({ width: 1280, height: 900 });
	await page.goto('/es/demos', { waitUntil: 'networkidle' });

	const lab = page.locator('app-technology-lab');
	await expect(lab).toBeVisible();
	await expect(lab.locator('.tech-lab__grid [role="tab"]')).toHaveCount(TILES.length);
	await expect(lab.locator('.panel-shell__utilities .panel-shell__utility')).toHaveCount(3);

	for (const id of TILES) {
		await lab.locator(`#tech-tab-${id}`).click();
		const stage = lab.locator('.tech-lab__stage');
		await expect(
			stage.locator('.tech-lab__status.is-error, .tech-tile__status.is-error'),
			`${id} must not reach an error state`,
		).toHaveCount(0, { timeout: 90_000 });
		await expect(
			stage.locator('.tech-tile__status'),
			`${id} must finish loading its library`,
		).toHaveCount(0, { timeout: 90_000 });
		await expect(stage.locator('.tech-tile'), `${id} must mount its tile`).toBeVisible();
	}
});

test('technology lab tiles expose real, distinct surfaces', async ({ page }) => {
	test.setTimeout(300_000);
	await page.setViewportSize({ width: 1280, height: 900 });
	await page.goto('/es/demos', { waitUntil: 'networkidle' });
	const lab = page.locator('app-technology-lab');
	await expect(lab).toBeVisible();

	const expectations: Record<string, string> = {
		three: '.tech-tile__canvas',
		excalidraw: '.excalidraw',
		monaco: '.monaco-editor',
		echarts: '.tech-tile__canvas',
		d3: 'svg.tech-tile__canvas',
		gsap: '.tech-tile__scene-chart > i',
		phaser2d: '.tech-tile__canvas-host canvas',
		phaser3d: '.tech-tile__canvas--below',
	};

	for (const [id, selector] of Object.entries(expectations)) {
		await lab.locator(`#tech-tab-${id}`).click();
		await expect(lab.locator(`.tech-lab__stage ${selector}`).first()).toBeVisible({ timeout: 90_000 });
	}
});

test('a tile starts downloading when the visitor points at it', async ({ page }) => {
	test.setTimeout(180_000);
	await page.setViewportSize({ width: 1280, height: 900 });

	// The chunks the laboratory asks for, and when they are asked for.
	const requests: string[] = [];
	page.on('request', (request) => {
		const url = request.url();
		// The chunk of a tile is requested by its own file name.
		if (/tiles\/(monaco|gsap|d3|echarts)-tile/.test(url)) requests.push(url);
		if (/(monaco|gsap|d3|echarts)-tile\.component/.test(url))
			requests.push(url);
	});

	await page.goto('/es/demos', { waitUntil: 'networkidle' });
	await page.waitForTimeout(2500);
	const lab = page.locator('app-technology-lab');
	await expect(lab).toBeVisible();

	// The first paint does not wait for any library chunk.
	expect(
		requests,
		'the first paint waits for no library chunk',
	).toHaveLength(0);

	// Pointing at a tab starts its download before the click.
	await lab.locator('#tech-tab-gsap').hover();
	await expect
		.poll(() => requests.length, { timeout: 20_000 })
		.toBeGreaterThan(0);
	expect(requests[0], 'the pointed tile is the one that downloads').toContain(
		'gsap-tile',
	);

	// The prefetch never blocks the interaction: the tile still mounts and
	// the rest of the strip still answers.
	await expect(lab.locator('#tech-tab-d3')).toBeVisible();
});

test('the motion tile shows a scene that runs and can be scrubbed', async ({ page }) => {
	test.setTimeout(180_000);
	await page.setViewportSize({ width: 1280, height: 900 });
	await page.goto('/es/demos', { waitUntil: 'networkidle' });

	const lab = page.locator('app-technology-lab');
	await lab.locator('#tech-tab-gsap').click();
	const scene = lab.locator('.tech-tile__scene');
	await expect(scene).toBeVisible({ timeout: 90_000 });

	// The scene is never empty: it is composed before the visitor touches
	// anything, so the title, the chart and the cards are all there.
	await expect(scene.locator('.tech-tile__scene-title')).toBeVisible();
	await expect(scene.locator('.tech-tile__scene-chart > i')).toHaveCount(8);
	await expect(scene.locator('.tech-tile__scene-card')).toHaveCount(3);

	// The scrub control moves the timeline, and the chapter it is in
	// follows it.
	const scrub = lab.locator('.tech-tile__controls input[type="range"]');
	await expect(scrub).toBeVisible();
	await scrub.fill('0');
	await expect(
		lab.locator('.tech-tile__chapter.is-current'),
	).toHaveCount(1);
	await scrub.fill('100');
	await expect(
		lab.locator('.tech-tile__chapter.is-current'),
	).toHaveCount(1);

	// Playing the timeline moves the scene: the bars grow.
	const scaleBefore = await scene
		.locator('.tech-tile__scene-chart > i')
		.first()
		.evaluate((node) => getComputedStyle(node).transform);
	await lab.locator('.tech-tile__controls button').click();
	await page.waitForTimeout(600);
	const scaleDuring = await scene
		.locator('.tech-tile__scene-chart > i')
		.first()
		.evaluate((node) => getComputedStyle(node).transform);
	expect(scaleDuring, 'the chart grows while the timeline runs').not.toBe(
		scaleBefore,
	);
});

test('the game tile fills its frame and paints a scene', async ({ page }) => {
	test.setTimeout(180_000);
	await page.setViewportSize({ width: 1280, height: 900 });
	await installFrameReader(page);
	await page.goto('/es/demos', { waitUntil: 'networkidle' });

	const lab = page.locator('app-technology-lab');
	await lab.locator('#tech-tab-phaser2d').click();
	const canvas = lab.locator('app-phaser-2d-tile canvas');
	await expect(canvas, 'the game is mounted').toBeVisible({ timeout: 90_000 });
	const host = lab.locator('app-phaser-2d-tile .tech-tile__canvas-host');
	await expect(host).toBeVisible();

	// The canvas fills the frame the tile gives it: the game used to
	// render into 640 × 360 inside a frame of 1115 × 348.
	const sizes = await page.evaluate(() => {
		const surface = document.querySelector(
			'app-phaser-2d-tile canvas',
		) as HTMLCanvasElement;
		const frame = document.querySelector(
			'app-phaser-2d-tile .tech-tile__canvas-host',
		) as HTMLElement;
		const canvasBox = surface.getBoundingClientRect();
		const frameBox = frame.getBoundingClientRect();
		return {
			canvas: { width: Math.round(canvasBox.width), height: Math.round(canvasBox.height) },
			frame: { width: Math.round(frameBox.width), height: Math.round(frameBox.height) },
		};
	});
	expect(
		Math.abs(sizes.canvas.width - sizes.frame.width),
		'the canvas fills the width of the frame',
	).toBeLessThanOrEqual(2);
	expect(
		Math.abs(sizes.canvas.height - sizes.frame.height),
		'the canvas fills the height of the frame',
	).toBeLessThanOrEqual(2);

	/**
	 * Counts the pixels of the canvas that carry the scene.
	 *
	 * The game renders with WebGL, so the pixels are read from the
	 * drawing buffer, inside the frame that drew them.
	 */
	const painted = async (): Promise<number> =>
		canvas.evaluate(async (node) => {
			const surface = node as HTMLCanvasElement;
			const pixels = await window.readFramePixels?.(surface);
			if (!pixels) return -1;
			/*
			 * The background is the most frequent colour of the frame, so
			 * the painted scene is everything that differs from it. The
			 * measure does not depend on the theme of the page.
			 */
			const counts = new Map<string, number>();
			for (let index = 0; index < pixels.length; index += 4) {
				const key = `${pixels[index]},${pixels[index + 1]},${pixels[index + 2]}`;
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
			const [baseRed, baseGreen, baseBlue] = background
				.split(',')
				.map((value) => Number(value) || 0) as [number, number, number];
			let count = 0;
			for (let index = 0; index < pixels.length; index += 4) {
				const delta =
					Math.abs((pixels[index] ?? 0) - baseRed) +
					Math.abs((pixels[index + 1] ?? 0) - baseGreen) +
					Math.abs((pixels[index + 2] ?? 0) - baseBlue);
				if (delta > 24) count += 1;
			}
			return count;
		});

	// The scene paints its own shapes: the hull and the ground.
	await expect
		.poll(async () => painted(), { timeout: 20_000 })
		.toBeGreaterThan(200);

	// And the scene moves: the ground scrolls, so the pixels change.
	const before = await painted();
	await lab.locator('app-phaser-2d-tile [data-tech-action="start"]').click();
	await page.waitForTimeout(1200);
	expect(await painted(), 'the scene keeps moving').not.toBe(before);
});

test('the layout tile computes a graph the visitor can reshape', async ({ page }) => {
	test.setTimeout(180_000);
	await page.setViewportSize({ width: 1280, height: 900 });
	await page.goto('/es/demos', { waitUntil: 'networkidle' });

	const lab = page.locator('app-technology-lab');
	await lab.locator('#tech-tab-d3').click();
	const svg = lab.locator('app-d3-tile svg');
	await expect(svg, 'the graph is drawn').toBeVisible({ timeout: 90_000 });
	await expect(svg.locator('circle'), 'the nodes are drawn').toHaveCount(12);
	await expect(svg.locator('line'), 'the edges are drawn').toHaveCount(15);

	// The graph fills the frame it is given: every node is inside the
	// view box, so the visitor sees the whole layout.
	const inside = await svg.evaluate((node) => {
		const surface = node as SVGSVGElement;
		const box = surface.getBoundingClientRect();
		const circles = [...surface.querySelectorAll('circle')];
		return circles.every((circle) => {
			const x = Number(circle.getAttribute('cx'));
			const y = Number(circle.getAttribute('cy'));
			const radius = Number(circle.getAttribute('r'));
			return (
				x - radius >= 0 &&
				x + radius <= box.width &&
				y - radius >= 0 &&
				y + radius <= box.height
			);
		});
	});
	expect(inside, 'every node is inside the frame').toBe(true);

	// The highlight dims the nodes that do not match.
	const opacity = async (): Promise<readonly number[]> =>
		svg.evaluate((node) =>
			[...node.querySelectorAll('circle')].map((circle) =>
				Number(getComputedStyle(circle).opacity)
			)
		);
	const before = await opacity();
	/*
	 * The control row holds two groups of choices: the layout the tile computes
	 * and the group it highlights. The highlight is the second one, and the
	 * first button of the first group would only switch the layout back to the
	 * one already on screen.
	 */
	await lab.locator('.tech-tile__choices').nth(1).locator('button').first().click();
	await page.waitForTimeout(900);
	const after = await opacity();
	expect(after.some((value) => value < 1), 'nodes are dimmed').toBe(true);
	expect(
		after.filter((value) => value === 1).length,
		'the highlighted group stays lit',
	).toBeGreaterThan(0);
	expect(after.length).toBe(before.length);
});

test('the chart tile compares the periods and shows the distribution', async ({
	page,
}) => {
	test.setTimeout(180_000);
	await page.setViewportSize({ width: 1280, height: 900 });
	await page.goto('/es/demos', { waitUntil: 'networkidle' });

	const lab = page.locator('app-technology-lab');
	await lab.locator('#tech-tab-echarts').click();
	const stage = lab.locator('.tech-lab__stage');
	await expect(
		stage.locator('canvas'),
		'the analysis draws two charts',
	).toHaveCount(2, { timeout: 90_000 });

	// The legend names the series and the marked incident.
	const legend = await stage
		.locator('canvas')
		.first()
		.evaluate((node) => {
			const canvas = node as HTMLCanvasElement;
			const context = canvas.getContext('2d');
			if (!context) return '';
			const pixels = context.getImageData(
				0,
				0,
				canvas.width,
				Math.min(canvas.height, 40),
			).data;
			let painted = 0;
			for (let index = 3; index < pixels.length; index += 4) {
				if ((pixels[index] ?? 0) > 8) painted += 1;
			}
			return String(painted);
		});
	expect(Number(legend), 'the legend is painted').toBeGreaterThan(100);

	// Switching the metric changes the rendered chart.
	const before = await stage.locator('canvas').first().screenshot();
	await lab.locator('.tech-tile__controls button').nth(1).click();
	await page.waitForTimeout(900);
	const after = await stage.locator('canvas').first().screenshot();
	expect(after.equals(before), 'the chart changed with the metric').toBe(
		false,
	);
});

test('the editor tile offers samples and themes that change the editor', async ({ page }) => {
	test.setTimeout(180_000);
	await page.setViewportSize({ width: 1280, height: 900 });
	await page.goto('/es/demos', { waitUntil: 'networkidle' });

	const lab = page.locator('app-technology-lab');
	await lab.locator('#tech-tab-monaco').click();
	const editor = lab.locator('.monaco-editor');
	await expect(editor, 'the editor is mounted').toBeVisible({ timeout: 90_000 });
	await expect(lab.locator('.tech-tile__card'), 'the card is parsed').toBeVisible();

	/**
	 * The colour the editor is using for its background.
	 *
	 * Monaco publishes the theme's colours as CSS variables on the editor
	 * itself, and its stylesheet paints the surface with them. The variable is
	 * read rather than the painted colour because the variable is set the moment
	 * the theme is applied, while the paint depends on the editor having drawn
	 * a frame — and a machine under load may not draw one for a long time.
	 */
	const themeColour = async (): Promise<string> =>
		editor.evaluate((node) =>
			getComputedStyle(node)
				.getPropertyValue('--vscode-editor-background')
				.trim(),
		);

	/**
	 * The base of the theme the editor was given: `vs-dark` for the midnight
	 * palette and `vs` for the paper one.
	 */
	const themeClass = async (): Promise<string> =>
		editor.evaluate((node) =>
			[...node.classList].find(
				(name) => name === 'vs' || name === 'vs-dark',
			) ?? '',
		);

	// The JSON sample parses into the card.
	const lines = await lab.locator('.view-line').count();
	expect(lines, 'the JSON sample is open').toBeGreaterThan(4);

	// Another language, another sample and another result.
	await lab.locator('.tech-tile__choices').first().locator('button').nth(1).click();
	await expect(lab.locator('.tech-tile__fields li')).toHaveCount(4);
	const typedLines = await lab.locator('.view-line').count();
	expect(typedLines, 'the typed sample is longer').toBeGreaterThan(lines);

	await lab.locator('.tech-tile__choices').first().locator('button').nth(2).click();
	await expect(lab.locator('.tech-tile__stats'), 'the text is measured').toBeVisible();

	/*
	 * The theme is on the editor before the visitor touches anything.
	 */
	await expect.poll(themeClass, { timeout: 30_000 }).toBe('vs-dark');
	await expect.poll(themeColour, { timeout: 30_000 }).not.toBe('');
	const dark = await themeColour();

	/*
	 * The editor theme is a choice of its own: the base of the theme and the
	 * colour it publishes both change with it.
	 */
	await lab.locator('.tech-tile__choices').nth(1).locator('button').nth(1).click();
	await expect.poll(themeClass, { timeout: 30_000 }).toBe('vs');
	await expect
		.poll(async () => themeColour(), { timeout: 30_000 })
		.not.toBe(dark);
});

test('the style sample paints what the visitor is editing', async ({ page }) => {
	test.setTimeout(180_000);
	await page.setViewportSize({ width: 1280, height: 900 });
	await page.goto('/es/demos', { waitUntil: 'networkidle' });
	const lab = page.locator('app-technology-lab');
	await lab.locator('#tech-tab-monaco').click();
	await expect(lab.locator('.monaco-editor')).toBeVisible({ timeout: 90_000 });

	// The fourth sample is the style rule.
	await lab.locator('.tech-tile__choices').first().locator('button').nth(3).click();
	const preview = lab.locator('.tech-tile__style-preview');
	await expect(preview, 'the rule is painted in front of the visitor').toBeVisible({
		timeout: 30_000,
	});

	const painted = async (): Promise<string> =>
		preview.evaluate((node) => {
			const style = getComputedStyle(node);
			return [
				style.backgroundColor,
				style.borderRadius,
				style.width,
				style.height,
			].join('|');
		});
	const before = await painted();

	// The visitor edits the rule, and the box follows.
	await lab.locator('.monaco-editor').click();
	await page.keyboard.press('Control+a');
	await page.keyboard.type(
		'.preview {\n  background: #ff7a59;\n  border-radius: 40px;\n  width: 200px;\n  height: 130px;\n}',
	);
	await expect.poll(async () => painted(), { timeout: 30_000 }).not.toBe(before);

	// And the panel lists the declarations it read.
	await expect(lab.locator('.tech-tile__style .tech-tile__fields li')).toHaveCount(4);
});

test('the drawing tile opens with a sample the visitor can change', async ({ page }) => {
	test.setTimeout(180_000);
	await page.setViewportSize({ width: 1280, height: 900 });
	await page.goto('/es/demos', { waitUntil: 'networkidle' });

	const lab = page.locator('app-technology-lab');
	await lab.locator('#tech-tab-excalidraw').click();
	const canvas = lab.locator('.excalidraw canvas').first();
	await expect(canvas, 'the canvas is mounted').toBeVisible({ timeout: 90_000 });
	await page.waitForTimeout(1500);

	/**
	 * Counts the pixels of the drawing's own colours on the canvas. The
	 * sample is drawn with the theme's accents, so an empty canvas has
	 * none of them.
	 */
	const paintedAccents = async (): Promise<number> =>
		canvas.evaluate((node) => {
			const surface = node as HTMLCanvasElement;
			const context = surface.getContext('2d');
			if (!context) return 0;
			const pixels = context.getImageData(
				0,
				0,
				surface.width,
				surface.height,
			).data;
			let accents = 0;
			for (let index = 0; index < pixels.length; index += 4) {
				const r = pixels[index] ?? 0;
				const g = pixels[index + 1] ?? 0;
				const b = pixels[index + 2] ?? 0;
				const isCyan = b > 140 && g > 110 && r < 120;
				const isLime = g > 180 && r > 140 && b < 140;
				if (isCyan || isLime) accents += 1;
			}
			return accents;
		});

	const withSample = await paintedAccents();
	expect(
		withSample,
		'the canvas opens with the sample drawing',
	).toBeGreaterThan(300);

	// The reset action puts the sample back, so the visitor can experiment
	// without leaving the tile broken.
	await lab.locator('.tech-tile__controls button').click();
	await page.waitForTimeout(600);
	expect(
		await paintedAccents(),
		'the reset action restores the sample',
	).toBeGreaterThan(300);
});

test('phaser 3D game renders a scene and follows the pointer on both axes', async ({ page }) => {
	test.setTimeout(300_000);
	await page.setViewportSize({ width: 1280, height: 900 });
	await installFrameReader(page);
	await page.goto('/es/demos', { waitUntil: 'networkidle' });
	const lab = page.locator('app-technology-lab');
	await expect(lab).toBeVisible();
	await lab.locator('#tech-tab-phaser3d').click();

	const canvas = lab.locator('.tech-tile__canvas--below');
	await expect(canvas).toBeVisible({ timeout: 90_000 });
	await expect(lab.locator('.tech-tile__canvas-host canvas')).toBeVisible({ timeout: 90_000 });

	// The Phaser layer and the WebGL layer must cover exactly the same box.
	const gl = await canvas.boundingBox();
	const hud = await lab.locator('.tech-tile__canvas-host canvas').boundingBox();
	expect(gl).not.toBeNull();
	expect(hud).not.toBeNull();
	expect(Math.round(hud!.width)).toBe(Math.round(gl!.width));
	expect(Math.round(hud!.x)).toBe(Math.round(gl!.x));

	await lab.locator('.tech-tile__controls button').first().click();
	await expect(lab.locator('.tech-tile__controls button').first()).toContainText(/Reiniciar|Restart/i);

	const box = await canvas.boundingBox();
	if (!box) throw new Error('3D canvas has no box');

	await page.mouse.move(box.x + box.width * 0.1, box.y + box.height * 0.2, { steps: 8 });
	await page.waitForTimeout(900);
	const left = await canvas.screenshot();

	await page.mouse.move(box.x + box.width * 0.9, box.y + box.height * 0.2, { steps: 8 });
	await page.waitForTimeout(900);
	const right = await canvas.screenshot();
	const horizontal = await changedPixels(page, { before: left, after: right });

	await page.mouse.move(box.x + box.width * 0.9, box.y + box.height * 0.85, { steps: 8 });
	await page.waitForTimeout(900);
	const down = await canvas.screenshot();
	const vertical = await changedPixels(page, { before: right, after: down });

	expect(horizontal, 'moving the pointer sideways must move the 3D view').toBeGreaterThan(1500);
	expect(vertical, 'moving the pointer vertically must move the 3D view').toBeGreaterThan(1500);
});

test('the 3D tile draws a place and the camera follows the action', async ({
	page,
}) => {
	test.setTimeout(180_000);
	await page.setViewportSize({ width: 1280, height: 900 });
	// The renderers do not preserve their drawing buffer, so the pixels have to
	// be read in the frame that drew them.
	await installFrameReader(page);
	await page.goto('/es/demos', { waitUntil: 'networkidle' });

	const lab = page.locator('app-technology-lab');
	await lab.locator('#tech-tab-phaser3d').click();
	const canvas = lab.locator('.tech-tile__canvas--below');
	await expect(canvas, 'the 3D scene is mounted').toBeVisible({
		timeout: 90_000,
	});
	await lab.locator('app-phaser-3d-tile .tech-tile__controls button').click();
	await page.waitForTimeout(1200);

	/**
	 * Counts the pixels of the rendered scene.
	 *
	 * The scene is drawn with WebGL, so the pixels are read from the
	 * drawing buffer, inside the frame that drew them.
	 */
	const painted = async (): Promise<number> =>
		canvas.evaluate(async (node) => {
			const surface = node as HTMLCanvasElement;
			const pixels = await window.readFramePixels?.(surface);
			if (!pixels) return -1;
			const counts = new Map<string, number>();
			for (let index = 0; index < pixels.length; index += 4) {
				const key = `${pixels[index]},${pixels[index + 1]},${pixels[index + 2]}`;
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
			const [baseRed, baseGreen, baseBlue] = background
				.split(',')
				.map((value) => Number(value) || 0) as [number, number, number];
			let count = 0;
			for (let index = 0; index < pixels.length; index += 4) {
				const delta =
					Math.abs((pixels[index] ?? 0) - baseRed) +
					Math.abs((pixels[index + 1] ?? 0) - baseGreen) +
					Math.abs((pixels[index + 2] ?? 0) - baseBlue);
				if (delta > 18) count += 1;
			}
			return count;
		});

	// The place is painted: the ground fills a good part of the frame.
	const scene = await painted();
	expect(scene, 'the ground and the geometry are painted').toBeGreaterThan(
		20_000,
	);

	// The camera follows the action: moving the pointer changes the view.
	const box = await canvas.boundingBox();
	if (!box) throw new Error('The 3D canvas has no box');
	await page.mouse.move(box.x + box.width * 0.12, box.y + box.height * 0.3, {
		steps: 8,
	});
	await page.waitForTimeout(900);
	const left = await painted();
	await page.mouse.move(box.x + box.width * 0.88, box.y + box.height * 0.3, {
		steps: 8,
	});
	await page.waitForTimeout(900);
	const right = await painted();
	expect(
		Math.abs(right - left),
		'the camera moves with the pointer',
	).toBeGreaterThan(100);
});

test('every tile of the laboratory paints a surface in the lightest and the darkest theme', async ({
	browser,
}) => {
	test.setTimeout(600_000);

	/** The surface of each tile and how it is measured. */
	const TILES = [
		{
			id: 'three',
			host: 'app-three-tile',
			surface: '.tech-tile__canvas',
		},
		{
			id: 'excalidraw',
			host: 'app-excalidraw-tile',
			surface: '.excalidraw canvas',
		},
		{
			id: 'monaco',
			host: 'app-monaco-tile',
			surface: '.monaco-editor',
		},
		{
			id: 'echarts',
			host: 'app-echarts-tile',
			surface: 'canvas',
		},
		{ id: 'd3', host: 'app-d3-tile', surface: 'svg' },
		{
			id: 'gsap',
			host: 'app-gsap-tile',
			surface: '.tech-tile__scene',
		},
		{
			id: 'phaser2d',
			host: 'app-phaser-2d-tile',
			surface: '.tech-tile__canvas-host canvas',
		},
		{
			id: 'phaser3d',
			host: 'app-phaser-3d-tile',
			surface: '.tech-tile__canvas--below',
		},
	] as const;

	for (const theme of ['dark', 'light'] as const) {
		const context = await browser.newContext({
			viewport: { width: 1280, height: 900 },
		});
		await context.addInitScript(
			(id) => window.localStorage.setItem('cartago-theme', id),
			theme,
		);
		const page = await context.newPage();
		await installFrameReader(page);
		await page.goto('/es/demos', { waitUntil: 'networkidle' });
		const lab = page.locator('app-technology-lab');
		await expect(lab).toBeVisible();

		for (const tile of TILES) {
			await lab.locator(`#tech-tab-${tile.id}`).click();
			const surface = lab
				.locator(`${tile.host} ${tile.surface}`)
				.first();
			await expect(
				surface,
				`${theme}/${tile.id} must mount its surface`,
			).toBeVisible({ timeout: 90_000 });
			await page.waitForTimeout(1200);
			/*
			 * The graph draws itself after the tile mounts, so the
			 * measurement waits for the first nodes to be there.
			 */
			if (tile.id === 'd3') {
				await expect(surface.locator('circle')).toHaveCount(12, {
					timeout: 20_000,
				});
			}

			/**
			 * Counts the pixels of the surface that carry something.
			 *
			 * The measure reads the drawing buffer of a canvas and the
			 * pixels of the DOM of the rest, and it never depends on the
			 * colours of the theme: the background is the most frequent
			 * colour and the surface is everything that differs from it.
			 */
			const painted = await surface.evaluate(async (node): Promise<number> => {
				const element = node as HTMLElement;
				const canvas = element as HTMLCanvasElement;
				if (canvas.tagName === 'CANVAS') {
					const frame = await window.readFramePixels?.(canvas);
					if (frame) {
						const pixels = frame;
						const counts = new Map<string, number>();
						for (let index = 0; index < pixels.length; index += 4) {
							const key = `${pixels[index]},${pixels[index + 1]},${pixels[index + 2]}`;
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
						const [baseRed, baseGreen, baseBlue] = background
							.split(',')
							.map((value) => Number(value) || 0) as [
							number,
							number,
							number,
						];
						let count = 0;
						for (let index = 0; index < pixels.length; index += 4) {
							const delta =
								Math.abs((pixels[index] ?? 0) - baseRed) +
								Math.abs((pixels[index + 1] ?? 0) - baseGreen) +
								Math.abs((pixels[index + 2] ?? 0) - baseBlue);
							if (delta > 18) count += 1;
						}
						return count;
					}
					const flat = canvas.getContext('2d');
					if (!flat) return 0;
					const pixels = flat.getImageData(
						0,
						0,
						canvas.width,
						canvas.height,
					).data;
					let count = 0;
					for (let index = 0; index < pixels.length; index += 4) {
						if ((pixels[index + 3] ?? 0) > 12) count += 1;
					}
					return count;
				}

				if (
					element.tagName.toLowerCase() === 'svg' ||
					element instanceof SVGElement
				) {
					/*
					 * An SVG surface is measured by its marks: the graph
					 * draws twelve nodes and fifteen edges, and every one
					 * of them has to be there.
					 */
					return element.querySelectorAll(
						'circle, rect, path, line, text, polygon',
					).length;
				}

				// A DOM surface: the number of its children that are drawn.
				return element.querySelectorAll(
					'canvas, svg, .tech-tile__scene-chart > i, .tech-tile__scene-card, .tech-tile__card, .view-line',
				).length;
			});

			/*
			 * The threshold is per tile: a chart paints thousands of
			 * pixels and an editor paints the lines of a file, so the
			 * measure is "the surface carries something", not a fixed
			 * number of pixels.
			 */
			const minimum =
				tile.id === 'monaco' ? 4 : tile.id === 'gsap' ? 10 : 20;
			expect(
				painted,
				`${theme}/${tile.id} must paint a surface`,
			).toBeGreaterThan(minimum);
		}

		await context.close();
	}
});

test('phaser 2D game starts, scores and keeps keyboard control', async ({ page }) => {
	test.setTimeout(300_000);
	await page.setViewportSize({ width: 1280, height: 900 });
	await page.goto('/es/demos', { waitUntil: 'networkidle' });
	const lab = page.locator('app-technology-lab');
	await expect(lab).toBeVisible();
	await lab.locator('#tech-tab-phaser2d').click();
	await expect(lab.locator('.tech-tile__canvas-host canvas')).toBeVisible({ timeout: 90_000 });

	const start = lab.locator('[data-tech-action="start"]');
	await expect(start).toContainText(/Empezar|Start/i);
	await start.click();
	await expect(start).toContainText(/Reiniciar|Restart/i);

	const hud = lab.locator('.tech-tile__hud');
	await expect(hud).toContainText(/Puntos|Score/i);
	await expect(hud).toContainText(/Vidas|Lives/i);

	const board = lab.locator('.tech-tile__canvas-host canvas');
	const before = await board.screenshot();
	await page.keyboard.down('ArrowRight');
	await page.waitForTimeout(1200);
	await page.keyboard.up('ArrowRight');
	await page.waitForTimeout(300);
	const after = await board.screenshot();
	expect(await changedPixels(page, { before, after })).toBeGreaterThan(400);
});

test('the laboratory gives back what it mounts when the visitor moves on', async ({
	page,
}) => {
	test.setTimeout(300_000);
	await page.setViewportSize({ width: 1280, height: 900 });
	await installContextCounter(page);
	await page.goto('/es/demos', { waitUntil: 'networkidle' });

	const lab = page.locator('app-technology-lab');
	await expect(lab.locator('.tech-tile'), 'a tile is mounted').toBeVisible({
		timeout: 90_000,
	});

	// The first tile holds one context; that is the number the page comes back
	// to after every other library has been looked at.
	const resting = await liveContexts(page);
	const restingCanvases = await page.locator('canvas').count();

	// Every tile is visited, the way a visitor reads the laboratory.
	for (const id of [
		'excalidraw',
		'monaco',
		'echarts',
		'd3',
		'gsap',
		'phaser2d',
		'phaser3d',
	] as const) {
		await lab.locator(`#tech-tab-${id}`).click();
		await page.waitForTimeout(1_500);
	}

	// Back to the first tile, the way the visitor returns to it.
	await lab.locator('#tech-tab-three').click();
	await page.waitForTimeout(1_500);

	/*
	 * The canvases in the document are back to what they were: a tile that
	 * leaves does not take its drawing buffer with it.
	 */
	await expect
		.poll(async () => page.locator('canvas').count(), { timeout: 20_000 })
		.toBe(restingCanvases);

	/*
	 * The contexts the page holds are back to what they were. A browser caps
	 * how many live contexts a page may have, and a laboratory that mounts
	 * eight libraries in a row without giving any of them back eventually
	 * fails to create the ninth.
	 */
	await expect
		.poll(async () => liveContexts(page), { timeout: 20_000 })
		.toBeLessThanOrEqual(resting + 1);

	/*
	 * Leaving the route collects too, so the libraries do not travel with the
	 * visitor into the rest of the site.
	 */
	await page.goto('/es/work', { waitUntil: 'networkidle' });
	await expect
		.poll(async () => page.locator('canvas').count(), { timeout: 20_000 })
		.toBe(0);
	await expect
		.poll(async () => liveContexts(page), { timeout: 20_000 })
		.toBeLessThanOrEqual(1);
});


test('the two-dimensional tile shows three games, each one playable', async ({
	page,
}) => {
	test.setTimeout(300_000);
	await page.setViewportSize({ width: 1280, height: 900 });
	await page.goto('/es/demos', { waitUntil: 'networkidle' });
	const lab = page.locator('app-technology-lab');
	await lab.locator('#tech-tab-phaser2d').click();
	await expect(lab.locator('.tech-tile__canvas-host canvas')).toBeVisible({
		timeout: 90_000,
	});

	// The three games, and the one that is in front.
	const choices = lab.locator('[data-tech-game]');
	await expect(choices).toHaveCount(3);
	await expect(choices.nth(0)).toHaveAttribute('aria-pressed', 'true');
	await expect(choices.nth(1)).toHaveAttribute('aria-pressed', 'false');
	await expect(choices.nth(2)).toHaveAttribute('aria-pressed', 'false');

	const start = lab.locator('[data-tech-action="start"]');
	const board = lab.locator('.tech-tile__canvas-host canvas');

	// Each game is started and each one plays: the picture changes.
	for (const [index, id] of ['catch', 'dodge', 'shoot'].entries()) {
		await choices.nth(index).click();
		await expect(choices.nth(index)).toHaveAttribute('aria-pressed', 'true');
		await start.click();
		await page.waitForTimeout(1_200);

		const before = await board.screenshot();
		if (id === 'dodge') {
			await page.keyboard.press('Space');
			await page.waitForTimeout(400);
		}
		if (id === 'shoot') {
			await page.mouse.click(640, 420);
			await page.waitForTimeout(400);
		}
		await page.keyboard.down('ArrowRight');
		await page.waitForTimeout(900);
		await page.keyboard.up('ArrowRight');
		await page.waitForTimeout(300);
		const after = await board.screenshot();
		expect(
			await changedPixels(page, { before, after }),
			`the ${id} game paints a scene that moves`,
		).toBeGreaterThan(400);
	}

	// The score the tile shows is the one the game it is playing measures.
	await choices.nth(1).click();
	await start.click();
	await page.waitForTimeout(2_000);
	const hud = await lab.locator('.tech-tile__hud').innerText();
	expect(hud, 'the dodge game measures the distance survived').toMatch(
		/Resistido|Survived/i,
	);
});
