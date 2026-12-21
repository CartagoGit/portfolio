import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { expect, type Locator, type Page, test } from '@playwright/test';
import { EARTH_TEXTURE_CATEGORIES, EARTH_TEXTURE_OPTIONS, earthCategoryLabel, earthTextureLabel } from '../src/pages/home/hero-monitor/earth-texture.catalog';
import { PORTFOLIO_VERSION } from '../src/core/platform/version.constant';

const ROUTES = ['', 'work', 'lab', 'approach', 'knowledge', 'docker', 'demos', 'contact'] as const;
const VIEWPORTS = [
	{ name: 'desktop', width: 1440, height: 900 },
	{ name: 'laptop', width: 1024, height: 768 },
	{ name: 'tablet', width: 768, height: 1024 },
	{ name: 'tablet-landscape', width: 1024, height: 600 },
	{ name: 'smartphone', width: 390, height: 844 },
	{ name: 'small-touch', width: 320, height: 568 },
] as const;
const THEMES = ['dark', 'light', 'midnight', 'ocean', 'forest', 'sunset', 'solar', 'mono'] as const;
const LOCALES = [
	'en',
	'es',
	'fr',
	'de',
	'it',
	'pt-PT',
	'pt-BR',
	'ru',
	'uk',
	'pl',
	'hr',
	'tr',
	'ar',
	'hi',
	'bn',
	'zh-CN',
	'zh-TW',
	'ja',
	'ko',
	'id',
] as const;
/**
 * The device classes the audit names.
 *
 * The matrix measures every viewport of the portfolio, but the monitor, the
 * globe and the states are read at the four classes a visitor arrives with:
 * a desktop, a laptop, a tablet and a smartphone.
 */
const DEVICE_CLASSES = ['desktop', 'laptop', 'tablet', 'smartphone'] as const;
/** The theme the state audits read, so a failure always names one theme. */
const AUDIT_THEME = 'dark';
/** The preset whose texture is held to make the globe announce that it loads. */
const LOADING_PRESET = 'saturn';
/** The preset whose texture is refused to make the globe announce its failure. */
const FAILING_PRESET = 'mars';
/**
 * The request of a tile of the laboratory.
 *
 * The chunk of a tile is asked for by its own file name in the development
 * server and by an anonymous chunk in the production build, so the pattern
 * holds both.
 */
/**
 * The chunk of a technology tile.
 *
 * Only the chunk of the tile is held: a chunk that holds the whole
 * laboratory keeps the laboratory from ever mounting, and the state the
 * spec wants to read is a state of a mounted laboratory.
 */
const TILE_CHUNK =
	/(\/tiles\/[a-z0-9-]*-tile\.component)|(\/[a-z0-9-]*-tile\.component-[^/]*\.js)/;
const CAPTURE_ROOT = '.cache/visual-audit';
const E2E_BASE_URL = `http://localhost:${process.env['PORTFOLIO_E2E_PORT'] ?? '4410'}`;

async function captureVisual(page: Page, name: string): Promise<void> {
	if (process.env['VISUAL_AUDIT_CAPTURE'] !== '1') return;
	await mkdir(CAPTURE_ROOT, { recursive: true });
	const safeName = name.replace(/[^a-z0-9-]+/gi, '-').replace(/^-|-$/g, '').toLowerCase();
	await page.screenshot({ path: join(CAPTURE_ROOT, `${safeName}.png`), animations: 'disabled' });
}

async function openRoute(
	page: Page,
	options: {
		route?: (typeof ROUTES)[number];
		locale?: string;
		/** Walks the page to its end so the deferred panels mount. */
		mount?: boolean;
		/**
		 * When the navigation settles.
		 *
		 * The default waits for the network to fall quiet, which is the
		 * honest way to read a page that has finished loading. A spec that
		 * holds a request on purpose cannot wait for that: it opens the page
		 * as soon as the document is there and lets the request it holds
		 * decide when the page is ready.
		 */
		settle?: 'load' | 'domcontentloaded' | 'networkidle';
		/**
		 * Runs when the page is there and before the page is walked.
		 *
		 * A spec that holds a request needs the page to be alive before it
		 * holds anything: the bundles the page boots with must not be the
		 * ones that are held.
		 */
		afterLoad?: (page: Page) => Promise<void>;
		/**
		 * A request held from before the navigation.
		 *
		 * A deferred panel asks for its chunk as soon as the page is there,
		 * so a request that has to be held has to be held before the page
		 * navigates — not after it.
		 */
		beforeLoad?: (page: Page) => Promise<void>;
	} = {},
): Promise<void> {
	const route = options.route ?? '';
	const locale = options.locale ?? 'es';
	if (options.beforeLoad) await options.beforeLoad(page);
	await page.goto(`/${locale}${route ? `/${route}` : ''}`, {
		waitUntil: options.settle ?? 'networkidle',
	});
	await expect(page.locator('main')).toBeVisible({ timeout: 60_000 });
	await expect(page.locator('html')).toHaveAttribute('lang', locale, { timeout: 60_000 });
	if (options.afterLoad) await options.afterLoad(page);
	/*
	 * The demos route mounts its lower panels when they reach the viewport, so
	 * a spec that reads them has to arrive there the way a visitor does. The
	 * walk costs about fifteen seconds, so it is asked for explicitly instead of
	 * being paid on every visit to that route.
	 */
	if (options.mount) await walkToTheEnd(page);
}

/** Scrolls the page to its end the way a visitor does, one half viewport at a time. */
async function walkToTheEnd(page: Page): Promise<void> {
	const viewport = await page.evaluate(() => window.innerHeight);
	let height = await page.evaluate(() => document.body.scrollHeight);
	for (let top = 0; top <= height; top += Math.round(viewport / 2)) {
		await page.evaluate((y) => window.scrollTo(0, y), top);
		await page.waitForTimeout(250);
		height = await page.evaluate(() => document.body.scrollHeight);
	}
}

async function expectContained(page: Page, label: string): Promise<void> {
	const delta = await page.evaluate(
		() => document.documentElement.scrollWidth - document.documentElement.clientWidth,
	);
	expect(delta, `${label} must fit its viewport`).toBeLessThanOrEqual(0);
}

/** The capability options the approach page offers, in the order it shows them. */
const APPROACH_CAPABILITIES = [
	'product',
	'architecture',
	'mobile',
	'quality',
	'systems',
	'tooling',
] as const;

/** The widths the work grid is measured at. */
const CARD_WIDTHS = [1280, 1024, 768, 390] as const;

/** One measured box, in the coordinates of the viewport. */
interface IMeasuredBox {
	readonly x: number;
	readonly y: number;
	readonly width: number;
	readonly height: number;
	readonly left: number;
	readonly right: number;
	readonly top: number;
	readonly bottom: number;
}

async function readBox(locator: Locator): Promise<IMeasuredBox | null> {
	return locator.evaluate((element) => {
		const rect = element.getBoundingClientRect();
		return {
			x: rect.left,
			y: rect.top,
			width: rect.width,
			height: rect.height,
			left: rect.left,
			right: rect.right,
			top: rect.top,
			bottom: rect.bottom,
		};
	});
}

/** Reads the boxes of every element a locator matches. */
async function readBoxes(locator: Locator): Promise<IMeasuredBox[]> {
	return locator.evaluateAll((elements) =>
		elements.map((element) => {
			const rect = element.getBoundingClientRect();
			return {
				x: rect.left,
				y: rect.top,
				width: rect.width,
				height: rect.height,
				left: rect.left,
				right: rect.right,
				top: rect.top,
				bottom: rect.bottom,
			};
		}),
	);
}

/**
 * Waits for the geometry of a locator to settle and returns the box.
 *
 * A box read right after an action races the transitions the app animates
 * with — the mobile device grows over half a second — so a measurement has
 * to wait for the box to stop moving. The wait is bounded and it fails
 * loudly: it never answers with a default that would let an assertion pass
 * by accident.
 */
async function settledBox(locator: Locator, timeout = 15_000): Promise<IMeasuredBox> {
	let previous = await readBox(locator);
	await expect
		.poll(
			async () => {
				const current = await readBox(locator);
				const stable =
					current !== null &&
					previous !== null &&
					current.x === previous.x &&
					current.y === previous.y &&
					current.width === previous.width &&
					current.height === previous.height;
				previous = current;
				return stable;
			},
			{ timeout, message: 'the measured box stops moving' },
		)
		.toBe(true);
	if (!previous) throw new Error('the measured element is not in the page');
	return previous;
}

/**
 * Measures two elements once they have both stopped moving.
 *
 * The list of options and the panel beside it change together, so one of
 * them measured on its own reads a frame of the previous option.
 */
async function settledPair(
	page: Page,
	timeout = 15_000,
): Promise<[IMeasuredBox, IMeasuredBox]> {
	let previous: [IMeasuredBox, IMeasuredBox] | null = null;
	await expect
		.poll(
			async () => {
				const current = await readPair(page);
				const stable =
					current !== null &&
					previous !== null &&
					current[0].height === previous[0].height &&
					current[1].height === previous[1].height;
				previous = current;
				return stable;
			},
			{ timeout, message: 'the measured pair stops moving' },
		)
		.toBe(true);
	if (!previous) throw new Error('the measured pair is not in the page');
	return previous;
}

/** Reads the box of the option list and the box of the panel beside it. */
async function readPair(
	page: Page,
): Promise<[IMeasuredBox, IMeasuredBox] | null> {
	return page.evaluate(() => {
		const tabs = document.querySelector('.approach-page__tabs');
		const detail = document.querySelector('.approach-page__detail');
		if (!(tabs instanceof HTMLElement) || !(detail instanceof HTMLElement))
			return null;
		const box = (element: HTMLElement) => {
			const rect = element.getBoundingClientRect();
			return {
				x: rect.left,
				y: rect.top,
				width: rect.width,
				height: rect.height,
				left: rect.left,
				right: rect.right,
				top: rect.top,
				bottom: rect.bottom,
			};
		};
		return [box(tabs), box(detail)];
	});
}

/**
 * Measures a set of rows once they have all stopped moving.
 *
 * The rows of an arrangement change together, so measuring them one by one
 * reads the first of them in the old arrangement and the last of them in the
 * new one. They are measured together, and the set is only accepted when two
 * readings in a row agree.
 */
async function settledBoxes(
	locator: Locator,
	timeout = 15_000,
): Promise<IMeasuredBox[]> {
	let previous: IMeasuredBox[] = [];
	await expect
		.poll(
			async () => {
				const current = await readBoxes(locator);
				const stable =
					current.length > 0 &&
					previous.length === current.length &&
					current.every((box, index) => {
						const before = previous[index];
						return (
							before !== undefined &&
							box.x === before.x &&
							box.y === before.y &&
							box.width === before.width &&
							box.height === before.height
						);
					});
				previous = current;
				return stable;
			},
			{ timeout, message: 'the measured rows stop moving' },
		)
		.toBe(true);
	return previous;
}

/**
 * Waits for the page to stop growing and returns its height.
 *
 * The height of the document is what the footer and the page-below-the-fold
 * answer with, so it is the number a visitor feels when an option changes.
 */
async function settledPageHeight(page: Page, timeout = 15_000): Promise<number> {
	let previous = await page.evaluate(() => document.body.scrollHeight);
	await expect
		.poll(
			async () => {
				const current = await page.evaluate(() => document.body.scrollHeight);
				const stable = current === previous;
				previous = current;
				return stable;
			},
			{ timeout, message: 'the page stops growing' },
		)
		.toBe(true);
	return previous;
}

async function expectAspectRatio(locator: Locator, expected: number): Promise<void> {
	await expect.poll(async () => {
		const box = await locator.boundingBox();
		return box ? box.width / box.height : 0;
	}).toBeCloseTo(expected, 1);
}

async function filesBelow(root: string): Promise<string[]> {
	const files: string[] = [];
	for (const entry of await readdir(root, { withFileTypes: true })) {
		const path = join(root, entry.name);
		if (entry.isDirectory()) files.push(...await filesBelow(path));
		else files.push(path);
	}
	return files;
}

/**
 * Holds a request until the audit releases it.
 *
 * The globe shows its loader only while a texture is on its way, and the
 * laboratory shows its label only while a chunk is on its way. A held
 * request turns both into a state that lasts exactly as long as the audit
 * needs it to, so the state is measured instead of hoped for: the release is
 * returned, and the caller lets the request through in a `finally`, so a
 * failed assertion never leaves the page waiting.
 */
async function holdRequest(
	page: Page,
	pattern: string | RegExp,
): Promise<() => Promise<void>> {
	let release: () => void = () => undefined;
	const gate = new Promise<void>((resolve) => {
		release = resolve;
	});
	await page.route(pattern, async (route) => {
		await gate;
		await route.continue();
	});
	return async () => {
		release();
		await gate;
	};
}

/**
 * The name a visual failure carries.
 *
 * A failure that only says "the monitor is broken" cannot be fixed. The key
 * names the route, the theme, the locale, the viewport, the device class,
 * the preset and the state the failure happened in, so the same failure can
 * be found again in the captures, in the manifest and in the code.
 */
function auditKey(dimensions: {
	readonly route?: string;
	readonly theme?: string;
	readonly locale?: string;
	readonly viewport?: string;
	readonly device?: string;
	readonly preset?: string;
	readonly state?: string;
}): string {
	return [
		`route=${dimensions.route ?? 'home'}`,
		`theme=${dimensions.theme ?? AUDIT_THEME}`,
		`locale=${dimensions.locale ?? 'es'}`,
		`viewport=${dimensions.viewport ?? '1440x900'}`,
		`device=${dimensions.device ?? 'desktop'}`,
		`preset=${dimensions.preset ?? 'clouds'}`,
		`state=${dimensions.state ?? 'ready'}`,
	].join(' ');
}

test('visual truth: downloaded 3D attribution matches all local bytes and MD5 values', async () => {
	const modelRoot = join(process.cwd(), 'public', 'images', 'globe', 'models');
	const attribution = await readFile(join(process.cwd(), 'public', 'images', 'ATTRIBUTION.md'), 'utf8');
	const records = [...attribution.matchAll(/\| `([^`]+)` \| ([\d,]+) \| `([a-f0-9]{32})` \|/g)]
		.map((match) => ({
			path: match[1] ?? '',
			bytes: Number((match[2] ?? '').replaceAll(',', '')),
			md5: match[3] ?? '',
		}));
	const actualFiles = (await filesBelow(modelRoot)).map((path) => relative(modelRoot, path));
	expect(records).toHaveLength(20);
	expect(records.map(({ path }) => path).sort()).toEqual(actualFiles.sort());
	for (const record of records) {
		const bytes = await readFile(join(modelRoot, record.path));
		expect(bytes.byteLength, `${record.path} bytes`).toBe(record.bytes);
		expect(createHash('md5').update(bytes).digest('hex'), `${record.path} MD5`).toBe(record.md5);
	}
});

for (const viewport of VIEWPORTS) {

	test(`visual truth: ${viewport.name} contains every route and exposes no broken assets`, async ({ page }) => {
		test.setTimeout(90_000);
		await page.setViewportSize({ width: viewport.width, height: viewport.height });
		for (const route of ROUTES) {
			await openRoute(page, { route });
			await expectContained(page, `${viewport.name}/${route || 'home'}`);
			await captureVisual(page, `route-${viewport.name}-${route || 'home'}`);
			const body = (await page.locator('body').innerText()).trim();
			expect(body, `${viewport.name}/${route || 'home'} has unresolved UI keys`).not.toMatch(/(?:pages|content)\.[a-z]/i);
			const brokenImages = await page.locator('img').evaluateAll((images) =>
				images
					.map((image) => image as HTMLImageElement)
					.filter((image) => image.complete && image.naturalWidth === 0)
					.map((image) => image.getAttribute('src')),
			);
			expect(brokenImages, `${viewport.name}/${route || 'home'} has broken images`).toEqual([]);
		}
	});
}

test('the composition contract is what every route draws at the four widths', async ({ page }) => {
		test.setTimeout(240_000);
		const widths = [
			{ name: 'desktop', width: 1440, height: 900 },
			{ name: 'laptop', width: 1024, height: 768 },
			{ name: 'tablet', width: 768, height: 1024 },
			{ name: 'smartphone', width: 390, height: 844 },
		] as const;
		/*
		 * The frame of every route, the heading block that consumes the
		 * columns, and the section grid that consumes the gap. A route that
		 * declares no heading grid has no heading grid to read the columns,
		 * and a route that declares no section grid has no gap to read.
		 */
		const routes: ReadonlyArray<{
			readonly route: (typeof ROUTES)[number];
			readonly frame: string;
			readonly heading?: string;
			readonly grid?: string;
		}> = [
			{ route: '', frame: '.portfolio', heading: '.hero', grid: '.hero' },
			{ route: 'work', frame: '.work-page', heading: '.work-page__heading', grid: '.work-page__heading' },
			{ route: 'lab', frame: '.lab-page', heading: '.lab-page__heading', grid: '.lab-page__heading' },
			{ route: 'approach', frame: '.approach-page', grid: '.approach-page__experience' },
			{ route: 'knowledge', frame: '.knowledge-page', heading: '.knowledge-page__heading', grid: '.knowledge-page__heading' },
			{ route: 'docker', frame: '.docker-page', heading: '.docker-page__heading', grid: '.docker-page__heading' },
			{ route: 'demos', frame: '.demos-page' },
			{ route: 'contact', frame: '.contact-page', heading: '.contact-page', grid: '.contact-page' },
		];

		for (const viewport of widths) {
			await page.setViewportSize({ width: viewport.width, height: viewport.height });
			for (const entry of routes) {
				await openRoute(page, { route: entry.route });
				const where = `${viewport.name}/${entry.route || 'home'}`;

				/* No route overflows horizontally at any of the four widths. */
				await expectContained(page, where);

				const frame = page.locator(entry.frame).first();
				if ((await frame.count()) === 0) continue;

				/*
				 * The padding of the frame is the contract's parameter, so the
				 * frame reads it: changing the parameter changes the padding. A
				 * route that declared its own padding would not move.
				 */
				const padding = await frame.evaluate((node) => {
					const before = getComputedStyle(node).padding;
					node.style.setProperty('--page-pad', '0px');
					const after = getComputedStyle(node).padding;
					node.style.removeProperty('--page-pad');
					return { before, after };
				});
				expect(padding.after, `${where} does not read --page-pad`).toBe('0px');
				expect(padding.before, `${where} draws no padding at all`).not.toBe('0px');

				if (entry.heading) {
					const heading = page.locator(entry.heading).first();
					if ((await heading.count()) > 0) {
						/*
						 * The columns of the heading are the contract's parameter
						 * too, and the same proof answers for it: two equal halves
						 * are the value the parameter asked for, and the route
						 * draws it.
						 */
						const columns = await heading.evaluate((node) => {
							const before = getComputedStyle(node).gridTemplateColumns;
							node.style.setProperty(
								'--heading-columns',
								'minmax(0, 1fr) minmax(0, 1fr)',
							);
							const after = getComputedStyle(node).gridTemplateColumns;
							node.style.removeProperty('--heading-columns');
							return { before, after };
						});
						const tracks = columns.after.split(' ').filter(Boolean);
						expect(tracks, `${where} draws no heading columns`).toHaveLength(2);
						/*
						 * Two equal halves of the same content box, to the pixel
						 * the browser rounds them to. The halves are declared with
						 * `minmax(0, 1fr)` because a bare `1fr` keeps the automatic
						 * minimum of its items, and an item wider than the surface
						 * would then take the whole track.
						 */
						const widths = tracks.map((track) => Number.parseFloat(track));
						expect(
							Math.abs((widths[0] ?? 0) - (widths[1] ?? 0)),
							`${where} does not read --heading-columns: ${columns.after}`,
						).toBeLessThan(1);
						expect(columns.after, `${where} keeps its own columns`).not.toBe(
							columns.before,
						);
					}
				}

				if (entry.grid) {
					const grid = page.locator(entry.grid).first();
					if ((await grid.count()) > 0) {
						/* And the gap between the sections is the third parameter. */
						const gap = await grid.evaluate((node) => {
							const before = getComputedStyle(node).gap;
							node.style.setProperty('--section-gap', '42px');
							const after = getComputedStyle(node).gap;
							node.style.removeProperty('--section-gap');
							return { before, after };
						});
						expect(gap.after, `${where} does not read --section-gap`).toBe('42px');
						expect(gap.before, `${where} draws no gap at all`).not.toBe('42px');
					}
				}
			}
		}
});

test('visual truth: all themes keep monitor and globe controls in the active token system', async ({ browser }) => {
	test.setTimeout(360_000);
	const themeTokens = new Set<string>();
	for (const theme of THEMES) {
		const context = await browser.newContext({
			baseURL: E2E_BASE_URL,
			viewport: { width: 1280, height: 900 },
		});
		const themePage = await context.newPage();
		await themePage.bringToFront();
		try {
			await themePage.addInitScript((id) => localStorage.setItem('cartago-theme', id), theme);
			await openRoute(themePage);
			await expect(themePage.locator('html')).toHaveAttribute('data-theme', theme);
			const activeTokens = await themePage.evaluate(() => {
				const root = getComputedStyle(document.documentElement);
				const control = getComputedStyle(document.querySelector('.hero-monitor__technology-toggle')!);
				const chrome = getComputedStyle(document.querySelector('.hero-monitor__chrome')!);
				const probe = document.createElement('span');
				probe.style.backgroundColor = root.getPropertyValue('--surface-2').trim();
				document.body.append(probe);
				const expectedSurface = getComputedStyle(probe).backgroundColor;
				probe.remove();
				return {
					primary: root.getPropertyValue('--cyan').trim(),
					surface: root.getPropertyValue('--surface').trim(),
					controlColor: control.color,
					controlBackground: control.backgroundColor,
					chromeBackground: chrome.backgroundColor,
					expectedSurface,
				};
			});
			expect(activeTokens.primary).not.toBe('');
			expect(activeTokens.surface).not.toBe('');
			expect(activeTokens.controlColor).not.toBe('rgba(0, 0, 0, 0)');
			expect(activeTokens.controlBackground).not.toBe('rgba(0, 0, 0, 0)');
			expect(activeTokens.chromeBackground).toBe(activeTokens.expectedSurface);
			themeTokens.add(`${activeTokens.primary}/${activeTokens.surface}`);
			await themePage.locator('.hero-monitor__selector button').filter({ hasText: 'YamPdf' }).click();
			await expect(themePage.locator('.hero-monitor__preview h3')).toHaveText('YamPdf');
			await captureVisual(themePage, `theme-${theme}-monitor`);
			await themePage.getByRole('button', { name: 'Gráficas', exact: true }).click();
			await themePage.getByRole('button', { name: 'Abrir la Tierra interactiva' }).click();
			await expect(themePage.locator('.hero-monitor__earth-controls')).toHaveClass(/is-active/);
			await expect(themePage.locator('.hero-monitor__orb--one')).toHaveCSS('z-index', '1001');
			await expect(themePage.locator('.hero-monitor__globe-scrim')).toHaveCSS('z-index', '1000');
			const figuresTab = themePage.getByRole('tab', { name: earthCategoryLabel('es', 'figures'), exact: true });
			await figuresTab.click();
			await expect(figuresTab).toHaveAttribute('aria-selected', 'true');
			await expect(themePage.getByRole('button', { name: 'Mando', exact: true })).toHaveCount(1);
			for (const option of EARTH_TEXTURE_OPTIONS.filter(({ id }) => id.startsWith('model-'))) {
				await themePage.getByRole('button', { name: earthTextureLabel('es', option.id), exact: true }).click();
				await expect(themePage.locator('app-earth-globe')).toHaveAttribute('data-texture-style', option.id);
				await expect(themePage.locator('app-earth-globe')).toHaveAttribute('data-render-state', 'ready');
				await expect(themePage.locator('app-earth-globe canvas')).toHaveCSS('opacity', '1', { timeout: 10_000 });
				await captureVisual(themePage, `theme-${theme}-${option.id}`);
			}
			await themePage.locator('.hero-monitor__globe-scrim').click({ position: { x: 8, y: 8 } });
		} finally {
			await context.close();
		}
	}
	expect(themeTokens.size).toBe(THEMES.length);
});

test('visual truth: all 33 globe presets render in every device class', async ({ page }) => {
	test.setTimeout(720_000);
	for (const viewport of VIEWPORTS) {
		await page.setViewportSize({ width: viewport.width, height: viewport.height });
		await openRoute(page);
		await page.getByRole('button', { name: 'Abrir la Tierra interactiva' }).click();
		await expect(page.locator('.hero-monitor__earth-controls')).toHaveClass(/is-active/);
		await expect(page.locator('.hero-monitor__orb--one')).toHaveCSS('z-index', '1001');
		await expect(page.locator('.hero-monitor__globe-scrim')).toHaveCSS('z-index', '1000');
		for (const category of EARTH_TEXTURE_CATEGORIES) {
			await page.getByRole('tab', { name: earthCategoryLabel('es', category), exact: true }).click();
			for (const option of EARTH_TEXTURE_OPTIONS.filter((entry) => entry.category === category)) {
				const presetButton = page.getByRole('button', { name: earthTextureLabel('es', option.id), exact: true });
				await presetButton.focus();
				await presetButton.press('Enter');
				await expect(page.locator('app-earth-globe')).toHaveAttribute('data-texture-style', option.id);
				await expect(page.locator('app-earth-globe')).toHaveAttribute('data-render-state', 'ready');
				await expect(page.locator('app-earth-globe canvas')).toHaveCSS('opacity', '1');
				const canvasBox = await page.locator('app-earth-globe canvas').boundingBox();
				expect(canvasBox, `${viewport.name}/${option.id} canvas`).not.toBeNull();
				expect(canvasBox!.width).toBeGreaterThan(0);
				expect(canvasBox!.height).toBeGreaterThan(0);
				await captureVisual(page, `preset-${viewport.name}-${option.id}`);
			}
		}
		await page.locator('.hero-monitor__globe-scrim').click({ position: { x: 8, y: 8 } });
		await expect(page.locator('app-earth-globe')).toHaveAttribute('data-texture-style', 'clouds');
	}
});

test('visual truth: the globe and the bottom panel keep out of each other', async ({ page }) => {
	test.setTimeout(240_000);
	/*
	 * The globe and the bottom panel are two fixed boxes in two coordinate
	 * systems, so nothing but a declared band keeps them from meeting. The
	 * panel's own rows have to hold as well: the origin and the hint were
	 * painted over the texture buttons, and the textures could not be read.
	 */
	for (const viewport of [
		{ name: 'desktop', width: 1280, height: 900 },
		{ name: 'laptop', width: 1366, height: 768 },
		{ name: 'short', width: 1280, height: 600 },
		{ name: 'tablet', width: 800, height: 600 },
		{ name: 'phone', width: 390, height: 844 },
	] as const) {
		await page.setViewportSize({ width: viewport.width, height: viewport.height });
		await openRoute(page);
		await page.locator('.hero-monitor__fullscreen').click();
		await expect(page.locator('app-hero-monitor')).toHaveClass(/app-hero-monitor--fullscreen/);
		await page.getByRole('button', { name: 'Abrir la Tierra interactiva' }).click();
		await expect(page.locator('.hero-monitor__earth-controls')).toHaveClass(/is-active/);
		/*
		 * The globe travels to the front over half a second and the box
		 * moves with it, so the measurement has to wait for the journey to
		 * end and not for a number of milliseconds: the box that is read
		 * has to be the one the visitor is left looking at.
		 */
		await expect(page.locator('.hero-monitor__orb--one')).toHaveAttribute('data-depth', 'front');
		await page.waitForTimeout(700);

		const layout = await page.evaluate(() => {
			const box = (selector: string): DOMRect | null => {
				const element = document.querySelector(selector);
				return element ? element.getBoundingClientRect() : null;
			};
			const overlap = (a: DOMRect | null, b: DOMRect | null): number => {
				if (!a || !b) return 0;
				return Math.max(
					0,
					Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)
				);
			};
			const panel = document.querySelector(
				'.hero-monitor__earth-controls'
			) as HTMLElement;
			return {
				globeOverPanel: overlap(
					box('.hero-monitor__orb--one'),
					box('.hero-monitor__earth-controls')
				),
				originOverTextures: overlap(
					box('.hero-monitor__earth-origin'),
					box('.hero-monitor__earth-textures')
				),
				hintOverTextures: overlap(
					box('.hero-monitor__earth-drag-hint'),
					box('.hero-monitor__earth-textures')
				),
				originOverHint: overlap(
					box('.hero-monitor__earth-origin'),
					box('.hero-monitor__earth-drag-hint')
				),
				panelClipped: panel.scrollHeight > panel.clientHeight + 1,
			};
		});

		expect(layout.globeOverPanel, `${viewport.name}: the globe clears the panel`).toBe(0);
		expect(layout.originOverTextures, `${viewport.name}: the origin clears the textures`).toBe(0);
		expect(layout.hintOverTextures, `${viewport.name}: the hint clears the textures`).toBe(0);
		expect(layout.originOverHint, `${viewport.name}: the origin clears the hint`).toBe(0);
		expect(layout.panelClipped, `${viewport.name}: the panel shows all of itself`).toBe(false);
		await captureVisual(page, `panel-${viewport.name}`);
	}
});

test('visual truth: interactive product surfaces keep an explicit fullscreen exit path', async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 900 });
	await openRoute(page);
	await expect(page.locator('.hero-monitor__fullscreen')).toHaveCount(1);
	await page.locator('.hero-monitor__fullscreen').click();
	await expect(page.locator('app-hero-monitor')).toHaveClass(/app-hero-monitor--fullscreen/);
	await expect(page.locator('.hero-monitor__fullscreen')).toHaveAttribute('aria-pressed', 'true');
	await expectAspectRatio(page.locator('.hero-monitor__interface'), 8 / 5);
	const monitorLogicalSize = await page.locator('.hero-monitor__interface').evaluate((element) => ({
		width: (element as HTMLElement).offsetWidth,
		height: (element as HTMLElement).offsetHeight,
	}));
	expect(monitorLogicalSize).toEqual({ width: 780, height: 488 });
	await expect.poll(async () => page.locator('.hero-monitor__interface').evaluate((element) => {
		const style = getComputedStyle(element);
		const matrix = new DOMMatrix(style.transform);
		const expected = Number(style.getPropertyValue('--monitor-fullscreen-scale'));
		return Math.max(
			Math.abs(matrix.a - expected),
			Math.abs(matrix.d - expected),
			Math.abs(matrix.b),
			Math.abs(matrix.c),
		);
	})).toBeLessThan(0.001);
	await page.mouse.move(2, 2);
	await page.waitForTimeout(800);
	await expect(page.locator('.hero-monitor')).toHaveClass(/hero-monitor--expanded/);
	await expect.poll(async () => page.locator('.hero-monitor__interface').evaluate((element) => {
		const style = getComputedStyle(element);
		const matrix = new DOMMatrix(style.transform);
		const expected = Number(style.getPropertyValue('--monitor-fullscreen-scale'));
		return Math.max(
			Math.abs(matrix.a - expected),
			Math.abs(matrix.d - expected),
			Math.abs(matrix.b),
			Math.abs(matrix.c),
		);
	})).toBeLessThan(0.001);
	const closeButton = page.locator('.hero-monitor__fullscreen');
	await expect(closeButton).toBeInViewport();
	const closeBox = await closeButton.boundingBox();
	expect(closeBox ? closeBox.y + closeBox.height : 900).toBeLessThanOrEqual(844);
	await page.keyboard.press('Escape');
	await expect(page.locator('app-hero-monitor')).not.toHaveClass(/app-hero-monitor--fullscreen/);
	await expect(page.locator('app-shell-header')).not.toHaveCSS('visibility', 'hidden');
	await page.locator('.hero-monitor__fullscreen').click();
	await page.locator('.hero-monitor__fullscreen').click();
	await openRoute(page, { route: 'demos', mount: true });
	await expect(page.locator('app-demos-showcase app-panel-fullscreen')).toHaveCount(1);
	await expect(page.locator('app-demos-showcase app-panel-fullscreen .panel-shell__utility svg')).toHaveCount(1);
	await page.locator('app-demos-showcase app-panel-fullscreen .panel-shell__utility').click();
	await expectAspectRatio(page.locator('.showcase__fullscreen-frame'), 16 / 9);
	await page.keyboard.press('Escape');
	await expect(page.locator('app-demo-games app-panel-fullscreen .panel-shell__utility svg')).toHaveCount(1);
	await page.locator('app-demo-games app-panel-fullscreen .panel-shell__utility').click();
	await expectAspectRatio(page.locator('.demo-games__fullscreen-frame'), 8 / 5);
	await page.keyboard.press('Escape');
	await openRoute(page, { route: 'lab' });
	// The signal gallery is gone; the Lab keeps its dashboard and its seven
	// experiments.
	await expect(page.locator('.lab-page__signal-gallery')).toHaveCount(0);
	await expect(page.locator('.lab-page__signal-card')).toHaveCount(0);
	await expect(page.locator('.lab-page__experiment-grid > * [data-fullscreen-control="panel"]')).toHaveCount(7);
	await expect(page.locator('app-lab-dashboard [data-fullscreen-control="panel"]')).toHaveCount(1);
	await page.locator('.lab-page__experiment-grid > * [data-fullscreen-control="panel"]').first().click();
	// The panel that opens is the playground itself: the directive isolates
	// the host it is on.
	await expectAspectRatio(
		page.locator('.lab-page__experiment-grid > *').first(),
		8 / 5,
	);
	await page.keyboard.press('Escape');
});

test('visual truth: Approach expands one capability and explains six distinct interactions', async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 900 });
	await openRoute(page, { route: 'approach' });
	const tabs = page.locator('.approach-page__tabs button');
	await expect(tabs).toHaveCount(6);
	/*
	 * The selection no longer changes a tab's size: since the background that
	 * travels along the column was introduced, the selected tab is told apart
	 * by that background and by its state, and the six tabs share one height so
	 * the column does not jump when the visitor moves through it.
	 */
	const heights = await tabs.evaluateAll((elements) => elements.map((element) => element.getBoundingClientRect().height));
	expect(new Set(heights.map((height) => Math.round(height))).size, 'the six tabs share one height').toBe(1);
	await expect(tabs.first()).toHaveAttribute('aria-selected', 'true');
	await expect(tabs.first()).toHaveClass(/is-active/);
	await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'false');
	for (const capability of ['product', 'architecture', 'mobile', 'quality', 'systems', 'tooling']) {
		await page.locator(`#capability-tab-${capability}`).click();
		await expect(page.locator('.approach-page__detail')).toHaveAttribute('data-capability', capability);
		await expect(page.locator(`.approach-page__playground[data-interaction="${capability}"]`)).toBeVisible();
		await expect(page.locator('.approach-page__detail-heading .approach-page__detail-icon svg')).toBeVisible();
		await expect(page.locator('.approach-page__tabs button[aria-selected="true"]')).toHaveCount(1);
	}
});

test('visual truth: priority routes stay contained in all twenty deep locales', async ({ page }) => {
	/*
	 * Eighty routes, each one a fresh page. The walk that mounts the deferred
	 * panels is not paid here: the containment of a route is decided by its
	 * layout, not by the panels that load when the visitor scrolls to them.
	 */
	test.setTimeout(600_000);
	await page.setViewportSize({ width: 390, height: 844 });
	for (const locale of LOCALES) {
		for (const route of ['approach', 'demos', 'docker', 'contact'] as const) {
			await openRoute(page, { locale, route });
			await expectContained(page, `${locale}/${route}`);
			await expect(page.locator('.route-stage')).not.toContainText(/pages\.\w+\./);
			await captureVisual(page, `locale-${locale}-${route}`);
		}
	}
});

test('S16-01 mobile monitor and globe controls are readable and touchable', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await openRoute(page);
	const monitor = page.locator('app-hero-monitor');
	await monitor.scrollIntoViewIfNeeded();
	const monitorTargets = monitor.locator('.hero-monitor__selector button, .hero-monitor__platform-row > a, .hero-monitor__platform-row > button, .hero-monitor__chart-switcher button');
	const targetHeights = await monitorTargets.evaluateAll((elements) => elements.map((element) => element.getBoundingClientRect().height));
	expect(Math.min(...targetHeights)).toBeGreaterThanOrEqual(44);
	const labelSizes = await monitor.locator('.hero-monitor__selector button span, .hero-monitor__chart-switcher button span, .hero-monitor__technology-toggle span').evaluateAll((elements) => elements.map((element) => Number.parseFloat(getComputedStyle(element).fontSize)));
	expect(Math.min(...labelSizes)).toBeGreaterThanOrEqual(12);
	await expectContained(page, 'S16/mobile monitor');

	await page.getByRole('button', { name: 'Abrir la Tierra interactiva' }).click();
	const controls = page.locator('.hero-monitor__earth-controls.is-active');
	await expect(controls).toBeVisible();
	const controlHeights = await controls.locator('button:visible').evaluateAll((elements) => elements.map((element) => element.getBoundingClientRect().height));
	expect(Math.min(...controlHeights)).toBeGreaterThanOrEqual(44);
	await page.getByRole('tab', { name: 'Planetas', exact: true }).click();
	await page.getByRole('button', { name: 'Saturno', exact: true }).click();
	await expect(page.locator('app-earth-globe')).toHaveAttribute('data-texture-style', 'saturn');
	await page.locator('.hero-monitor__globe-scrim').click({ position: { x: 8, y: 8 } });
	await expect(controls).toHaveCount(0);
});

test('initial theme follows the browser colour scheme until the visitor chooses one', async ({ browser }) => {
	for (const scheme of ['light', 'dark'] as const) {
		const context = await browser.newContext({
			baseURL: E2E_BASE_URL,
			viewport: { width: 1280, height: 900 },
			colorScheme: scheme,
		});
		const page = await context.newPage();
		await page.bringToFront();
		try {
			await openRoute(page);
			await expect(page.locator('html')).toHaveAttribute('data-theme', scheme === 'light' ? 'light' : 'dark');
			expect(await page.evaluate(() => window.localStorage.getItem('cartago-theme'))).toBeNull();

			await page.getByRole('button', { name: 'Abrir menú de temas' }).click();
			// Theme order is fixed by THEMES: dark, light, midnight, ocean, …
			await page.locator('.header__theme-menu [role="option"]').nth(3).click();
			await expect(page.locator('html')).toHaveAttribute('data-theme', 'ocean');
			expect(await page.evaluate(() => window.localStorage.getItem('cartago-theme'))).toBe('ocean');

			await page.reload({ waitUntil: 'networkidle' });
			await expect(page.locator('html')).toHaveAttribute('data-theme', 'ocean');
		} finally {
			await context.close();
		}
	}
});

test('monitor header keeps the intrinsic banner ratio without covering the controls', async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 900 });
	await openRoute(page);
	const monitor = page.locator('app-hero-monitor');
	const header = monitor.locator('.hero-monitor__header');
	await monitor.scrollIntoViewIfNeeded();
	await monitor.hover();
	const desktop = await header.evaluate((element) => {
		const motion = element.querySelector<HTMLElement>('.hero-monitor__motion-control');
		const banner = element.querySelector<HTMLElement>('.hero-monitor__banner-link');
		const image = element.querySelector<HTMLImageElement>('.hero-monitor__banner');
		const rail = element.querySelector<HTMLElement>('.hero-monitor__platform-rail');
		if (!motion || !banner || !image || !rail) throw new Error('Missing monitor header geometry');
		return {
			bannerRatio: image.offsetWidth / image.offsetHeight,
			motionRight: motion.offsetLeft + motion.offsetWidth,
			bannerLeft: banner.offsetLeft,
			bannerRight: banner.offsetLeft + banner.offsetWidth,
			railLeft: rail.offsetLeft,
			railClientWidth: rail.clientWidth,
			railScrollWidth: rail.scrollWidth,
		};
	});
	expect(desktop.bannerRatio).toBeCloseTo(1023 / 300, 2);
	expect(desktop.motionRight).toBeLessThanOrEqual(desktop.bannerLeft);
	expect(desktop.bannerRight).toBeLessThanOrEqual(desktop.railLeft);
	expect(desktop.railScrollWidth).toBeLessThanOrEqual(desktop.railClientWidth);

	await monitor.locator('.hero-monitor__platform-row > a').first().click();
	const detail = monitor.locator('.hero-monitor__preview-detail');
	await expect(detail).toContainText('LinkedIn es un destino público');
	expect((await detail.innerText()).length).toBeGreaterThan(140);
	const typography = await monitor.evaluate((element) => {
		const status = element.querySelector<HTMLElement>('.hero-monitor__preview-status');
		const copy = element.querySelector<HTMLElement>('.hero-monitor__preview-detail');
		if (!status || !copy) throw new Error('Missing monitor preview typography');
		return {
			status: Number.parseFloat(getComputedStyle(status).fontSize),
			copy: Number.parseFloat(getComputedStyle(copy).fontSize),
		};
	});
	expect(typography.status).toBeLessThan(typography.copy * 0.8);

	await page.setViewportSize({ width: 390, height: 844 });
	const mobile = await header.evaluate((element) => {
		const banner = element.querySelector<HTMLElement>('.hero-monitor__banner-link');
		const image = element.querySelector<HTMLImageElement>('.hero-monitor__banner');
		const rail = element.querySelector<HTMLElement>('.hero-monitor__platform-rail');
		if (!banner || !image || !rail) throw new Error('Missing mobile monitor header geometry');
		return {
			bannerRatio: image.offsetWidth / image.offsetHeight,
			bannerBottom: banner.offsetTop + banner.offsetHeight,
			railTop: rail.offsetTop,
		};
	});
	expect(mobile.bannerRatio).toBeCloseTo(1023 / 300, 2);
	expect(mobile.railTop).toBeGreaterThanOrEqual(mobile.bannerBottom);
	await captureVisual(page, 'monitor-header-intrinsic-mobile');
});

test('visual truth: coarse touch input remains direct at 320px', async ({ browser }) => {
	test.setTimeout(120_000);
	const context = await browser.newContext({
		baseURL: E2E_BASE_URL,
		viewport: { width: 320, height: 568 },
		hasTouch: true,
		isMobile: true,
	});
	const page = await context.newPage();
	await page.bringToFront();
	try {
		await page.addInitScript(() => localStorage.setItem('cartago-theme', 'ocean'));
		await openRoute(page);
		await page.getByRole('button', { name: 'Abrir la Tierra interactiva' }).tap();
		await expect(page.locator('.hero-monitor__earth-controls')).toHaveClass(/is-active/);
		await expect(page.locator('.hero-monitor__orb--one')).toHaveCSS('z-index', '1001');
		await expect(page.locator('.hero-monitor__globe-scrim')).toHaveCSS('z-index', '1000');
		const figuresTab = page.getByRole('tab', { name: earthCategoryLabel('es', 'figures'), exact: true });
		await figuresTab.click();
		await expect(figuresTab).toHaveAttribute('aria-selected', 'true');
		await expect(page.getByRole('button', { name: 'Mando', exact: true })).toHaveCount(1);
		for (const option of EARTH_TEXTURE_OPTIONS.filter(({ id }) => id.startsWith('model-'))) {
			await page.getByRole('button', { name: earthTextureLabel('es', option.id), exact: true }).tap();
			await expect(page.locator('app-earth-globe')).toHaveAttribute('data-texture-style', option.id);
			await expect(page.locator('app-earth-globe')).toHaveAttribute('data-render-state', 'ready');
		}
		const figureBox = await page.locator('app-earth-globe').boundingBox();
		expect(figureBox).not.toBeNull();
		const touch = await context.newCDPSession(page);
		const start = { x: figureBox!.x + figureBox!.width * .45, y: figureBox!.y + figureBox!.height * .5 };
		await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [start] });
		await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: start.x + 35, y: start.y + 15 }] });
		await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
		await expect(page.locator('app-earth-globe')).toHaveAttribute('data-render-state', 'ready');
		await captureVisual(page, 'coarse-touch-320-globe-model');
		await page.locator('.hero-monitor__globe-scrim').tap({ position: { x: 8, y: 8 } });
		await expect(page.locator('app-hero-monitor')).not.toHaveClass(/hero-monitor-host--earth-front/, { timeout: 2_000 });
		await expect(page.locator('app-earth-globe')).toHaveAttribute('data-texture-style', 'clouds');
		/*
		 * The reset is a state of its own: the touch that leaves the globe
		 * has to leave the Earth behind, and the capture shows what the
		 * visitor is left looking at.
		 */
		await captureVisual(page, 'coarse-touch-320-globe-reset');
		await page.getByRole('button', { name: 'Abrir la Tierra interactiva' }).tap();
		await page.getByRole('tab', { name: 'Planetas', exact: true }).tap();
		await page.getByRole('button', { name: 'Saturno', exact: true }).tap();
		await expect(page.locator('app-earth-globe')).toHaveAttribute('data-texture-style', 'saturn');
		await page.locator('.hero-monitor__globe-scrim').tap({ position: { x: 8, y: 8 } });

		await openRoute(page, { route: 'demos', mount: true });
		await page.locator('#showcase-tab-flow').tap();
		await page.locator('app-demos-showcase').getByRole('button', { name: 'Cambiar el experimento' }).tap();
		await expect(page.locator('.showcase__stage')).toHaveAttribute('data-scene', 'flow');
		await page.locator('#demo-tab-dice').tap();
		await page.locator('.dice-game__die').tap();
		await expect(page.locator('.dice-game__history span')).not.toHaveCount(0);
		await page.locator('#arcade-tab-penalty').tap();
		const penalty = page.locator('app-penalty-game');
		await penalty.locator('[data-arcade-action="start"]').tap();
		await penalty.locator('.penalty-game__controls button').tap();
		await expect(penalty.locator('[data-hud-lives]')).toHaveText('4');
		await expectContained(page, '320px/coarse-touch/demos');
		await captureVisual(page, 'coarse-touch-320-demos-penalty');
	} finally {
		await context.close();
	}
});

test('visual truth: the live page names the version it was built from', async ({
	page,
}) => {
	await page.setViewportSize({ width: 1280, height: 900 });
	await openRoute(page);

	/*
	 * The version of the page is the version of the repository, and the
	 * footer says so. A visitor who finds a defect has to be able to name the
	 * build they are looking at, and a maintainer has to be able to tell two
	 * visits apart.
	 */
	const version = await page
		.locator('.footer__version')
		.getAttribute('data-version');
	expect(version, 'the footer names the version').toBeTruthy();
	expect(version).toBe(PORTFOLIO_VERSION);

	// And the page carries it in its own metadata, so a crawler sees it too.
	const meta = await page
		.locator('meta[name="portfolio-version"]')
		.getAttribute('content');
	expect(meta, 'the page carries the version').toBe(PORTFOLIO_VERSION);

	/*
	 * The version is announced, not advertised: it sits under the name, it is
	 * dim, and it costs the footer nothing. A version that pushed the footer
	 * down would move the whole page for a detail nobody reads.
	 */
	const footer = await page.evaluate(() => {
		const element = document.querySelector('.footer') as HTMLElement;
		const versionElement = document.querySelector(
			'.footer__version'
		) as HTMLElement;
		const copyright = document.querySelector(
			'.footer__copyright'
		) as HTMLElement;
		const withVersion = element.getBoundingClientRect().height;
		versionElement.style.display = 'none';
		const withoutVersion = element.getBoundingClientRect().height;
		versionElement.style.display = '';
		const versionBox = versionElement.getBoundingClientRect();
		const copyrightBox = copyright.getBoundingClientRect();
		return {
			rows: getComputedStyle(element).gridTemplateRows.split(' ').length,
			withVersion,
			withoutVersion,
			opacity: Number(getComputedStyle(versionElement).opacity),
			underTheName: versionBox.top >= copyrightBox.top,
			insideTheCopyright: versionBox.bottom <= copyrightBox.bottom + 1,
			visible: versionBox.height > 0,
		};
	});
	expect(footer.rows, 'the footer is one row').toBe(1);
	expect(
		footer.withVersion,
		'the version does not change the height of the footer'
	).toBe(footer.withoutVersion);
	expect(footer.visible, 'the version is rendered').toBe(true);
	expect(footer.underTheName, 'the version sits under the name').toBe(true);
	expect(
		footer.insideTheCopyright,
		'the version stays inside the copyright'
	).toBe(true);
	expect(
		footer.opacity,
		'the version is dim, so it does not stand out'
	).toBeGreaterThan(0.2);
	expect(footer.opacity, 'the version is dim, so it does not stand out').toBeLessThan(0.6);
});
/*
 * The evidence for proposal f00007 — the work grid, the home badges, the
 * approach page's geometry and the navigation order — lives in this file, so
 * the proposal is proved in one place instead of in a line per slice.
 */

test('S6-01 the work grid and the home badges put YamPdf first', async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 900 });
	await openRoute(page, { route: 'work' });
	await expect(page.locator('.work-page__card').first()).toBeVisible();
	const gridOrder = await page
		.locator('.work-page__card h3')
		.evaluateAll((cards) => cards.map((card) => card.textContent?.trim() ?? ''));
	expect(gridOrder.length, 'the work grid renders projects').toBeGreaterThan(0);
	expect(gridOrder[0], 'the work grid opens with YamPdf').toBe('YamPdf');

	await openRoute(page);
	const badges = page.locator(
		'.home-intro app-profile-links .profile-links__section--projects .profile-links__badge',
	);
	await expect(badges.first()).toBeVisible();
	const badgeOrder = await badges.evaluateAll((items) =>
		items.map((badge) => (badge.textContent?.trim() ?? '').replace('API Source ', '')),
	);
	expect(badgeOrder.length, 'the home badges render projects').toBeGreaterThan(0);
	expect(badgeOrder[0], 'the home badges open with YamPdf').toBe('YamPdf');
	expect(
		badgeOrder,
		'the grid and the badges read one curated order',
	).toEqual(gridOrder);
});

test('S6-02 the cards are measured at four widths and the trailing card is centred in its row', async ({ page }) => {
	test.setTimeout(180_000);
	for (const width of CARD_WIDTHS) {
		await page.setViewportSize({ width, height: 900 });
		await openRoute(page, { route: 'work' });
		await expect(page.locator('.work-page__card').first()).toBeVisible();
		/*
		 * The grid owns the columns, so the grid's own box settles only when
		 * the cards inside it have settled. The measurement is then one read
		 * of one layout, and every card is measured against the same frame.
		 */
		await settledBox(page.locator('.work-page__grid'));
		const measured = await page.evaluate(() => {
			const grid = document.querySelector('.work-page__grid');
			if (!grid) throw new Error('the work grid is not in the page');
			const gridRect = grid.getBoundingClientRect();
			const cards = [...document.querySelectorAll('.work-page__card')].map((card) => {
				const rect = card.getBoundingClientRect();
				return {
					name: card.querySelector('h3')?.textContent?.trim() ?? '',
					left: rect.left,
					right: rect.right,
					top: Math.round(rect.top),
					width: rect.width,
					height: rect.height,
				};
			});
			return {
				grid: { left: gridRect.left, right: gridRect.right },
				cards,
				columns: getComputedStyle(grid)
					.gridTemplateColumns.split(' ')
					.filter(Boolean).length,
				overflow:
					document.documentElement.scrollWidth -
					document.documentElement.clientWidth,
			};
		});
		expect(measured.cards.length, `${width}: the grid renders cards`).toBeGreaterThan(0);

		const rows = new Map<number, typeof measured.cards>();
		for (const card of measured.cards) {
			const row = rows.get(card.top);
			if (row) row.push(card);
			else rows.set(card.top, [card]);
		}
		const rowList = [...rows.values()];
		expect(rowList.length, `${width}: the grid has rows`).toBeGreaterThan(0);
		for (const [index, row] of rowList.entries()) {
			const first = row[0];
			const last = row.at(-1);
			if (!first || !last) throw new Error('the measured row is empty');
			/*
			 * The rule of the grid is one: a row is centred in the columns.
			 * A full row shows it as two equal margins and a lone trailing
			 * card shows it as one card in the middle — the same rule, read
			 * from the row that is short.
			 */
			expect(
				Math.abs(
					first.left - measured.grid.left - (measured.grid.right - last.right),
				),
				`${width}: row ${index} is centred in the grid`,
			).toBeLessThanOrEqual(1);
			expect(
				new Set(row.map((card) => Math.round(card.height))).size,
				`${width}: row ${index} shares one height`,
			).toBe(1);
			expect(
				row.length,
				`${width}: row ${index} holds at most one column of cards`,
			).toBeLessThanOrEqual(measured.columns);
		}

		const trailingRow = rowList.at(-1);
		if (!trailingRow) throw new Error('the grid has no trailing row');
		if (trailingRow.length === 1) {
			const trailing = trailingRow[0];
			if (!trailing) throw new Error('the trailing row is empty');
			expect(
				Math.abs(
					(trailing.left + trailing.right) / 2 -
						(measured.grid.left + measured.grid.right) / 2,
				),
				`${width}: the trailing card is centred in its row`,
			).toBeLessThanOrEqual(1);
		}

		for (const card of measured.cards) {
			expect(
				card.left,
				`${width}: ${card.name} starts inside the grid`,
			).toBeGreaterThanOrEqual(measured.grid.left - 1);
			expect(
				card.right,
				`${width}: ${card.name} ends inside the grid`,
			).toBeLessThanOrEqual(measured.grid.right + 1);
		}
		expect(
			measured.overflow,
			`${width}: no card overflows the page sideways`,
		).toBeLessThanOrEqual(0);
	}
});

test('S6-03 the two approach panels share one height for every option', async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 900 });
	await openRoute(page, { route: 'approach' });
	await expect(page.locator('.approach-page__tabs button')).toHaveCount(6);
	for (const capability of APPROACH_CAPABILITIES) {
		await page.locator(`#capability-tab-${capability}`).click();
		await expect(page.locator('.approach-page__detail')).toHaveAttribute(
			'data-capability',
			capability,
		);
		/*
		 * The list and the panel are measured together: the panel grows
		 * into its height when the option changes, and a panel measured
		 * while it still grows reads a frame of the old option.
		 */
		const [tabs, detail] = await settledPair(page);
		expect(
			Math.abs(tabs.height - detail.height),
			`${capability}: the option list and the panel share one height`,
		).toBeLessThanOrEqual(1);
	}
});

test('S6-03 the approach page keeps one height between its options (waits for S3)', async ({ page }) => {
	/*
	 * The interaction panel has a minimum height and no height of its own, so
	 * an option whose content is taller than the minimum grows the panel and
	 * pushes the footer down. Slice S3 owns that rule; until it lands this
	 * assertion is expected to fail, and it fails loudly the moment the
	 * height is fixed.
	 */
	await page.setViewportSize({ width: 1280, height: 900 });
	await openRoute(page, { route: 'approach' });
	await expect(page.locator('.approach-page__tabs button')).toHaveCount(6);
	const heights: number[] = [];
	for (const capability of APPROACH_CAPABILITIES) {
		await page.locator(`#capability-tab-${capability}`).click();
		await expect(page.locator('.approach-page__detail')).toHaveAttribute(
			'data-capability',
			capability,
		);
		heights.push(await settledPageHeight(page));
	}
	expect(
		new Set(heights).size,
		`the page height does not change between options (${heights.join(', ')})`,
	).toBe(1);
});

test('S6-04 the flow scene measures its step row and its button', async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 900 });
	await openRoute(page, { route: 'approach' });
	await page.locator('#capability-tab-product').click();
	await expect(page.locator('.approach-page__playground')).toHaveAttribute(
		'data-interaction',
		'product',
	);
	const steps = page.locator('.approach-page__workflow span');
	await expect(steps).toHaveCount(4);
	const stepHeights = await steps.evaluateAll((elements) =>
		elements.map((element) => element.getBoundingClientRect().height),
	);
	expect(
		new Set(stepHeights.map((height) => Math.round(height))).size,
		'the four steps share one height',
	).toBe(1);
	const row = await settledBox(page.locator('.approach-page__workflow'));
	const button = await settledBox(page.locator('.approach-page__playground > button'));
	expect(row.width, 'the step row has a width').toBeGreaterThan(0);
	expect(row.height, 'the step row has a height').toBeGreaterThan(0);
	expect(button.width, 'the button has a width').toBeGreaterThan(0);
	expect(button.height, 'the button has a height').toBeGreaterThan(0);
});

test('S6-04 the step row of the flow scene shares the height of its button (waits for S3)', async ({ page }) => {
	/*
	 * The steps carry a minimum height of their own next to a button of
	 * another one, so the row does not read as one line. Slice S3 owns that
	 * rule; until it lands this assertion is expected to fail, and it fails
	 * loudly the moment the row is one line.
	 */
	await page.setViewportSize({ width: 1280, height: 900 });
	await openRoute(page, { route: 'approach' });
	await page.locator('#capability-tab-product').click();
	await expect(page.locator('.approach-page__playground')).toHaveAttribute(
		'data-interaction',
		'product',
	);
	const row = await settledBox(page.locator('.approach-page__workflow'));
	const button = await settledBox(page.locator('.approach-page__playground > button'));
	expect(
		Math.abs(row.height - button.height),
		`the step row (${row.height}px) and the button (${button.height}px) share one height`,
	).toBeLessThanOrEqual(1);
});

test('S6-05 the mobile playground measures the device each width shows', async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 900 });
	await openRoute(page, { route: 'approach' });
	await page.locator('#capability-tab-mobile').click();
	await expect(page.locator('.approach-page__playground')).toHaveAttribute(
		'data-interaction',
		'mobile',
	);
	const picker = page.locator('.approach-page__viewport-picker button');
	await expect(picker).toHaveCount(3);
	const widths: number[] = [];
	for (const viewport of ['390', '768', '1280'] as const) {
		await picker.filter({ hasText: new RegExp(`^${viewport}$`) }).click();
		await expect(page.locator('.approach-page__device')).toHaveAttribute(
			'data-viewport',
			viewport,
		);
		const device = await settledBox(page.locator('.approach-page__device'));
		const playground = await settledBox(page.locator('.approach-page__playground'));
		expect(device.width, `the ${viewport} device has a width`).toBeGreaterThan(0);
		expect(device.height, `the ${viewport} device has a height`).toBeGreaterThan(0);
		expect(
			device.left,
			`the ${viewport} device stays inside the playground`,
		).toBeGreaterThanOrEqual(playground.left - 1);
		expect(
			device.right,
			`the ${viewport} device stays inside the playground`,
		).toBeLessThanOrEqual(playground.right + 1);
		widths.push(device.width);
	}
	expect(widths[0] ?? 0, 'the widths grow with the viewport').toBeLessThan(widths[1] ?? 0);
	expect(widths[1] ?? 0, 'the widths grow with the viewport').toBeLessThan(widths[2] ?? 0);
});

test('S6-05 the mobile playground offers the portrait arrangement and its three rows are measured (waits for S3)', async ({ page }) => {
	/*
	 * The playground shows a picker of widths and one device, so the visitor
	 * never sees the three portrait phones together. Slice S3 owns the second
	 * named arrangement; until it lands this assertion is expected to fail,
	 * and it fails loudly the moment the arrangement is there.
	 */
	await page.setViewportSize({ width: 1280, height: 900 });
	await openRoute(page, { route: 'approach' });
	await page.locator('#capability-tab-mobile').click();
	await expect(page.locator('.approach-page__playground')).toHaveAttribute(
		'data-interaction',
		'mobile',
	);
	/*
	 * The switch is looked for by what it offers the visitor — a control whose
	 * name says it stacks the phones. The search is wide on purpose: the
	 * slice that lands it owns the wording.
	 */
	const arrangement = page.locator('.approach-page__playground button').filter({
		hasText: /portrait|vertical|stack|pila|apilad|retrato|apaisado/i,
	});
	await expect(
		arrangement.first(),
		'the mobile playground offers a portrait arrangement',
	).toBeVisible();
	await arrangement.first().click();
	const rows = page.locator('.approach-page__playground [data-viewport]');
	await expect(rows, 'the portrait arrangement shows three rows').toHaveCount(3);
		/*
		 * The three rows are measured together: the arrangement changes all
		 * of them at once, so a row that is measured while the others are
		 * still moving reads a frame of the old arrangement.
		 */
	const boxes: IMeasuredBox[] = await settledBoxes(rows);
	for (const [index, box] of boxes.entries()) {
		expect(box.width, `row ${index} has a width`).toBeGreaterThan(0);
		expect(box.height, `row ${index} has a height`).toBeGreaterThan(0);
		if (index === 0) continue;
		const previous = boxes[index - 1];
		if (!previous) throw new Error('the measured row is empty');
		expect(box.top, `row ${index} sits below row ${index - 1}`).toBeGreaterThanOrEqual(
			previous.bottom - 1,
		);
		expect(
			Math.abs(box.width - previous.width),
			`row ${index} shares the width of row ${index - 1}`,
		).toBeLessThanOrEqual(1);
		expect(
			Math.abs(box.height - previous.height),
			`row ${index} shares the height of row ${index - 1}`,
		).toBeLessThanOrEqual(1);
	}
});

test('S6-06 the header and the home page put Demos immediately after Projects', async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 900 });
	await openRoute(page);
	const headerLabels = await page
		.locator('.header__nav a')
		.evaluateAll((links) => links.map((link) => link.textContent?.trim() ?? ''));
	const projects = headerLabels.indexOf('Proyectos');
	expect(projects, 'the header names the projects page').toBeGreaterThanOrEqual(0);
	expect(
		headerLabels[projects + 1],
		'the header puts Demos immediately after Projects',
	).toBe('Demos');

	const entries = await page
		.locator('.home-intro__actions a')
		.evaluateAll((links) =>
			links.map((link) => ({
				href: link.getAttribute('href') ?? '',
				label: link.textContent?.trim() ?? '',
			})),
		);
	const work = entries.findIndex((entry) => entry.href.endsWith('/work'));
	expect(work, 'the home page offers the projects page').toBeGreaterThanOrEqual(0);
	expect(
		entries[work + 1]?.href,
		'the home page puts Demos immediately after Projects',
	).toContain('/demos');
	expect(
		entries[work + 1]?.label,
		'the home page names the demos entry',
	).toContain('demos');

	await page.setViewportSize({ width: 390, height: 844 });
	await openRoute(page);
	await expect(page.locator('.home-intro__actions a').first()).toBeVisible();
	const narrow = await page
		.locator('.home-intro__actions a')
		.evaluateAll((links) => links.map((link) => link.getAttribute('href') ?? ''));
	const narrowWork = narrow.findIndex((href) => href.endsWith('/work'));
	expect(
		narrowWork,
		'the home page offers the projects page at 390px',
	).toBeGreaterThanOrEqual(0);
	expect(narrow[narrowWork + 1], 'the order holds at 390px').toContain('/demos');
});


/* ------------------------------------------------------------------------ *
 * The states: every state is measured, none of them is assumed.
 *
 * A state that no spec observes does not exist for the audit. The globe
 * shows its loader only while a texture is on its way and its fallback
 * only while a texture fails; the laboratory shows its label only while a
 * chunk is on its way. The state that had no observation at all is the
 * loading one, so it is observed by holding the request the state waits
 * for: the audit holds the request and lets it through when the state has
 * been measured, so the state lasts as long as the audit needs it and not a
 * millisecond more.
 * ------------------------------------------------------------------------ */

/** The viewports the state audits read, in the order of the matrix. */
const STATE_VIEWPORTS = VIEWPORTS.filter(({ name }) =>
	(DEVICE_CLASSES as readonly string[]).includes(name),
);

test('visual truth: every monitor state and every icon is captured at the four device classes', async ({ page }) => {
	test.setTimeout(900_000);
	await page.addInitScript(
		(theme) => localStorage.setItem('cartago-theme', theme),
		AUDIT_THEME,
	);
	for (const viewport of STATE_VIEWPORTS) {
		const key = (state: string): string =>
			auditKey({
				viewport: `${viewport.width}x${viewport.height}`,
				device: viewport.name,
				state,
			});
		await page.setViewportSize({ width: viewport.width, height: viewport.height });
		await openRoute(page);
		const monitor = page.locator('app-hero-monitor');
		await monitor.scrollIntoViewIfNeeded();

		/*
		 * The icons of the monitor: the images of the platforms and the
		 * glyphs of the controls. An icon that does not paint is an icon the
		 * visitor cannot read, and an icon without a box is an icon that
		 * takes no room and cannot be reached.
		 */
		const icons = await monitor.evaluate((host) => {
			const images = [...host.querySelectorAll('img')];
			const glyphs = [...host.querySelectorAll('svg')];
			const box = (element: Element): { width: number; height: number } => {
				const rect = element.getBoundingClientRect();
				return { width: rect.width, height: rect.height };
			};
			return {
				images: images.length,
				glyphs: glyphs.length,
				broken: images
					.filter((image) => image.complete && image.naturalWidth === 0)
					.map((image) => image.getAttribute('src') ?? ''),
				imagesWithoutBox: images.filter(
					(image) => box(image).width <= 0 || box(image).height <= 0,
				).length,
				glyphsWithoutBox: glyphs.filter(
					(glyph) => box(glyph).width <= 0 || box(glyph).height <= 0,
				).length,
			};
		});
		expect(icons.broken, `${key('icons')}: the monitor has no broken image`).toEqual([]);
		expect(icons.images, `${key('icons')}: the monitor shows its images`).toBeGreaterThan(0);
		expect(icons.glyphs, `${key('icons')}: the monitor shows its glyphs`).toBeGreaterThan(0);
		expect(
			icons.imagesWithoutBox,
			`${key('icons')}: every image of the monitor has a box`,
		).toBe(0);
		expect(
			icons.glyphsWithoutBox,
			`${key('icons')}: every glyph of the monitor has a box`,
		).toBe(0);
		await captureVisual(page, `state-monitor-${viewport.name}-icons`);

		// the dashboard: the chart the monitor opens with
		await expect(monitor.locator('.hero-monitor__chart')).toBeVisible();
		await captureVisual(page, `state-monitor-${viewport.name}-dashboard`);

		/*
		 * The technologies: the pointer opens the section and the preview.
		 * The option is looked for by the name it carries, so the wait is
		 * for the option to be there and not for a section to have changed:
		 * a section that has changed still shows the options of the old one
		 * for a frame, and a click on those opens the wrong preview.
		 */
		await monitor.locator('.hero-monitor__technology-toggle').click();
		const technologyOption = monitor.locator('.hero-monitor__selector button', {
			hasText: /^\s*Angular\s*$/,
		});
		await expect(technologyOption).toBeVisible();
		await technologyOption.click();
		await expect(monitor.locator('.hero-monitor__preview').first()).toBeVisible();
		await expect(monitor.locator('.hero-monitor__preview').first()).toHaveAttribute(
			'data-kind',
			'technology',
		);
		await captureVisual(page, `state-monitor-${viewport.name}-technology`);

		// the projects: the same section, the other way round
		await monitor.locator('.hero-monitor__technology-toggle').click();
		const projectOption = monitor.locator('.hero-monitor__selector button', {
			hasText: /^\s*YamPdf\s*$/,
		});
		await expect(projectOption).toBeVisible();
		await projectOption.click();
		await expect(monitor.locator('.hero-monitor__preview').first()).toBeVisible();
		await expect(monitor.locator('.hero-monitor__preview').first()).toHaveAttribute(
			'data-kind',
			'project',
		);
		await captureVisual(page, `state-monitor-${viewport.name}-project`);

		// the globe: the figure the monitor opens with
		await page.getByRole('button', { name: 'Abrir la Tierra interactiva' }).click();
		await expect(page.locator('app-earth-globe')).toHaveAttribute(
			'data-render-state',
			'ready',
		);
		await captureVisual(page, `state-monitor-${viewport.name}-earth`);
		await page.locator('.hero-monitor__globe-scrim').click({ position: { x: 8, y: 8 } });
	}
});

test('visual truth: the globe announces its loading and its failure at every device class', async ({ page }) => {
	test.setTimeout(900_000);
	await page.addInitScript(
		(theme) => localStorage.setItem('cartago-theme', theme),
		AUDIT_THEME,
	);
	for (const viewport of STATE_VIEWPORTS) {
		const key = (state: string): string =>
			auditKey({
				viewport: `${viewport.width}x${viewport.height}`,
				device: viewport.name,
				preset: LOADING_PRESET,
				state,
			});
		await page.setViewportSize({ width: viewport.width, height: viewport.height });
		await openRoute(page);

		/*
		 * The texture of the preset never arrives until the audit lets it
		 * through. The loader of the globe is then on screen for as long as
		 * the audit measures it, and the state is read from the state the
		 * globe publishes, not from a screenshot.
		 */
		const release = await holdRequest(page, `**/images/globe/${LOADING_PRESET}-4k.webp`);
		try {
			await page.getByRole('button', { name: 'Abrir la Tierra interactiva' }).click();
			await expect(page.locator('app-earth-globe')).toHaveAttribute(
				'data-render-state',
				'ready',
			);
			await page.getByRole('tab', { name: 'Planetas', exact: true }).click();
			await page.getByRole('button', { name: 'Saturno', exact: true }).click();
			await expect(
				page.locator('app-earth-globe'),
				`${key('loading')}: the globe says that it is loading`,
			).toHaveAttribute('data-render-state', 'loading');
			await expect(page.locator('app-earth-globe')).toHaveAttribute('aria-busy', 'true');
			await expect(
				page.locator('.earth-globe__status-loader'),
				`${key('loading')}: the loader of the globe is on screen`,
			).toBeVisible();
			const animation = await page
				.locator('.earth-globe__status-loader')
				.evaluate((element) => getComputedStyle(element).animationName);
			expect(
				animation,
				`${key('loading')}: the loader of the globe spins`,
			).not.toBe('none');
			await captureVisual(page, `state-globe-${viewport.name}-loading`);
		} finally {
			await release();
		}
		await expect(
			page.locator('app-earth-globe'),
			`${key('ready')}: the globe is ready when the texture arrives`,
		).toHaveAttribute('data-render-state', 'ready');

		/*
		 * The failure: the server refuses the texture of the next preset, so
		 * the globe has to name the failure instead of showing an empty
		 * canvas.
		 */
		await page.route(`**/images/globe/${FAILING_PRESET}-4k.webp`, (route) =>
			route.fulfill({ status: 404, body: '' }),
		);
		await page.getByRole('button', { name: 'Marte', exact: true }).click();
		await expect(
			page.locator('app-earth-globe'),
			`${key('error')}: the globe says that it failed`,
		).toHaveAttribute('data-render-state', 'error');
		await expect(
			page.locator('.earth-globe__status.is-error'),
			`${key('error')}: the globe shows its failure`,
		).toBeVisible();
		await expect(
			page.locator('.earth-globe__status-fallback'),
			`${key('error')}: the globe draws the fallback`,
		).toBeVisible();
		await captureVisual(page, `state-globe-${viewport.name}-error`);
		await page.unroute(`**/images/globe/${FAILING_PRESET}-4k.webp`);

		// the reset: the globe returns to the Earth it opened with
		await page.locator('.hero-monitor__globe-scrim').click({ position: { x: 8, y: 8 } });
		await expect(
			page.locator('app-earth-globe'),
			`${key('reset')}: the globe returns to the Earth`,
		).toHaveAttribute('data-texture-style', 'clouds');
	}
});

test('visual truth: the laboratory names the library it is loading and the one that failed', async ({ page }) => {
	test.setTimeout(600_000);
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.addInitScript(
		(theme) => localStorage.setItem('cartago-theme', theme),
		AUDIT_THEME,
	);

	/*
	 * The chunk of the tile is held while the page is alive, so the label of
	 * the laboratory is on screen long enough to be read. The route is
	 * registered after the page has booted: the bundles the page starts
	 * with are not the ones under audit.
	 */
	let release: (() => Promise<void>) | undefined;
	try {
		/*
		 * The chunk of the tile is held from before the navigation: the
		 * laboratory mounts as soon as the page is there and asks for the
		 * chunk of the tile right away, so a chunk that is already on its
		 * way cannot be held.
		 */
		await openRoute(page, {
			route: 'demos',
			mount: true,
			settle: 'domcontentloaded',
			beforeLoad: async (target) => {
				release = await holdRequest(target, TILE_CHUNK);
			},
			afterLoad: async (target) => {
				await expect(target.locator('app-shell-header')).toBeVisible({
					timeout: 60_000,
				});
			},
		});
		await expect(
			page.locator('.tech-lab__status'),
			auditKey({ route: 'demos', state: 'loading' }) +
				': the laboratory says that it is loading',
		).toBeVisible();
		await expect(page.locator('.tech-lab__status')).toContainText('Three.js');
		await expect(page.locator('.tech-lab__status.is-error')).toHaveCount(0);
		await captureVisual(page, 'state-tilelab-loading');
	} finally {
		await release?.();
	}
	await expect(page.locator('.tech-tile')).toBeVisible({ timeout: 120_000 });
	await expect(page.locator('.tech-lab__status')).toHaveCount(0);

	/*
	 * The reset of the laboratory: the tile has to paint again after the
	 * action, not disappear.
	 */
	const resetAction = page.locator('app-technology-lab .panel-shell__utility').nth(1);
	await expect(resetAction).toBeVisible();
	await expect(resetAction).toHaveAttribute('aria-label', 'Reiniciar');
	await resetAction.click();
	await expect(page.locator('app-technology-lab .tech-tile')).toBeVisible();
	await captureVisual(page, 'state-tilelab-reset');

	/*
	 * The failure: the chunk never arrives, so the laboratory has to name
	 * the library that failed and offer the retry.
	 */
	await openRoute(page, {
		route: 'demos',
		mount: true,
		settle: 'domcontentloaded',
			beforeLoad: async (target) => {
				await target.route(TILE_CHUNK, (route) => route.abort('failed'));
			},
		afterLoad: async (target) => {
			await expect(target.locator('app-shell-header')).toBeVisible({
				timeout: 60_000,
			});
		},
	});
	await expect(
		page.locator('.tech-lab__status.is-error'),
		auditKey({ route: 'demos', state: 'error' }) +
			': the laboratory says which library failed',
	).toBeVisible();
	await expect(page.locator('.tech-lab__status.is-error')).toContainText('Three.js');
	await expect(
		page.locator('.tech-lab__retry'),
		auditKey({ route: 'demos', state: 'error' }) + ': the laboratory offers the retry',
	).toBeVisible();
	await captureVisual(page, 'state-tilelab-error');
});

test('visual truth: the loading state is announced even when the motion is reduced', async ({ browser }) => {
	test.setTimeout(600_000);
	for (const viewport of [
		{ name: 'desktop', width: 1440, height: 900 },
		{ name: 'smartphone', width: 390, height: 844 },
	] as const) {
		const context = await browser.newContext({
			baseURL: E2E_BASE_URL,
			viewport: { width: viewport.width, height: viewport.height },
			reducedMotion: 'reduce',
		});
		const page = await context.newPage();
		await page.bringToFront();
		const key = auditKey({
			viewport: `${viewport.width}x${viewport.height}`,
			device: viewport.name,
			preset: LOADING_PRESET,
			state: 'loading',
		});
		try {
			await page.addInitScript(
				(theme) => localStorage.setItem('cartago-theme', theme),
				AUDIT_THEME,
			);
			await openRoute(page);
			const release = await holdRequest(page, `**/images/globe/${LOADING_PRESET}-4k.webp`);
			try {
				await page.getByRole('button', { name: 'Abrir la Tierra interactiva' }).click();
				await expect(page.locator('app-earth-globe')).toHaveAttribute(
					'data-render-state',
					'ready',
				);
				await page.getByRole('tab', { name: 'Planetas', exact: true }).click();
				await page.getByRole('button', { name: 'Saturno', exact: true }).click();
				await expect(page.locator('app-earth-globe')).toHaveAttribute(
					'data-render-state',
					'loading',
				);
				await expect(
					page.locator('.earth-globe__status-loader'),
					`${key}: the loader of the globe is on screen`,
				).toBeVisible();
				/*
				 * The state is still announced, but nothing travels: the
				 * loader does not spin and the canvas does not move. A
				 * visitor who asked for less motion still has to be told
				 * that the globe is on its way.
				 */
				const animation = await page
					.locator('.earth-globe__status-loader')
					.evaluate((element) => getComputedStyle(element).animationName);
				expect(animation, `${key}: the loader of the globe does not spin`).toBe('none');
				const transition = await page
					.locator('app-earth-globe canvas')
					.evaluate(
						(element) =>
							Number.parseFloat(getComputedStyle(element).transitionDuration),
					);
				expect(
					transition,
					`${key}: the canvas of the globe does not travel`,
				).toBeLessThanOrEqual(0.001);
				await captureVisual(page, `state-reduced-motion-${viewport.name}`);
			} finally {
				await release();
			}
		} finally {
			await context.close();
		}
	}
});

test('visual truth: the controls of the monitor answer the pointer and the keyboard', async ({ page }) => {
	test.setTimeout(300_000);
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.addInitScript(
		(theme) => localStorage.setItem('cartago-theme', theme),
		AUDIT_THEME,
	);
	await openRoute(page);
	await page.getByRole('button', { name: 'Abrir la Tierra interactiva' }).click();
	await expect(page.locator('app-earth-globe')).toHaveAttribute(
		'data-render-state',
		'ready',
	);

	/*
	 * The control under the three inputs is a preset that is not the one on
	 * screen: the selected preset wears its own colour, so its style cannot
	 * change while it is hovered or focused.
	 */
	const control = page.locator('.hero-monitor__earth-textures button').nth(1);
	const readControl = async (): Promise<{
		background: string;
		border: string;
		transform: string;
	}> =>
		control.evaluate((element) => {
			const style = getComputedStyle(element);
			return {
				background: style.backgroundColor,
				border: style.borderColor,
				transform: style.transform,
			};
		});
	const key = (state: string): string =>
		auditKey({ viewport: '1440x900', device: 'desktop', state });

	await page.mouse.move(0, 0);
	await expect
		.poll(async () => (await readControl()).transform, {
			message: `${key('resting')}: the control is at rest`,
		})
		.toBe('none');
	const resting = await readControl();

	// the pointer
	await control.hover();
	await expect
		.poll(async () => (await readControl()).background, {
			message: `${key('hover')}: the pointer is visible on the control`,
		})
		.not.toBe(resting.background);
	/*
	 * The frame of the control changes with a transition of its own, so the
	 * border is waited for: reading it right after the background changed
	 * reads the border of the frame the control is leaving.
	 */
	await expect
		.poll(async () => (await readControl()).border, {
			message: `${key('hover')}: the pointer changes the frame of the control`,
		})
		.not.toBe(resting.border);

	// the keyboard: the focus has to be visible as well
	await page.keyboard.press('Tab');
	await control.focus();
	await expect(control).toBeFocused();
	await expect
		.poll(async () => (await readControl()).background, {
			message: `${key('focus')}: the focus is visible on the control`,
		})
		.not.toBe(resting.background);

	// the press: the control is pressed while the pointer is down
	await control.hover();
	await page.mouse.down();
	await expect
		.poll(async () => (await readControl()).transform, {
			message: `${key('press')}: the press is visible on the control`,
		})
		.not.toBe('none');
	await page.mouse.up();
	await expect
		.poll(async () => (await readControl()).transform, {
			message: `${key('release')}: the press is over`,
		})
		.toBe('none');
});
