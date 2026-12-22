import { expect, type Page, test } from '@playwright/test';
import {
	EARTH_TEXTURE_OPTIONS,
	earthTextureLabel,
} from '../src/pages/home/hero-monitor/earth-texture.catalog';

const ROUTES = ['', 'work', 'lab', 'approach', 'knowledge', 'docker', 'demos', 'contact'] as const;

async function openSpanishRoute(
	page: Page,
	options: { route?: string; mount?: boolean } = {},
): Promise<void> {
	const route = options.route ?? '';
	await page.goto(`/es${route ? `/${route}` : ''}`, { waitUntil: 'networkidle' });
	await expect(page.locator('html')).toHaveAttribute('lang', 'es');
	/*
	 * The demos route mounts its lower panels when they reach the viewport, so
	 * a spec that reads them has to arrive there the way a visitor does: the
	 * page is walked to its end and the height is read again on every step,
	 * because it grows as each panel mounts. The walk costs about fifteen
	 * seconds, so it is asked for explicitly instead of being paid on every
	 * visit to that route.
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

async function expectNoHorizontalOverflow(page: Page, route: string): Promise<void> {
	const overflow = await page.evaluate(() =>
		Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth)
	);
	expect(overflow, `${route || 'home'} must not overflow horizontally`).toBe(0);
}

/** Parses an `rgba(r, g, b, a)` colour into its comparable channels. */
function parseRgba(value: string): readonly [number, number, number, number] {
	const channels = value.match(/[\d.]+/g)?.map(Number) ?? [];
	expect(channels.length, `unreadable colour: ${value}`).toBe(4);
	return [
		channels[0] ?? 0,
		channels[1] ?? 0,
		channels[2] ?? 0,
		Math.round((channels[3] ?? 0) * 1000) / 1000,
	];
}

test('S14-01 monitor preserves preview, destinations and section state', async ({ page }) => {
	await openSpanishRoute(page);
	await page.mouse.move(10, 10);
	await expect(page.locator('.header__nav a')).toHaveCount(8);
	await expect(page.locator('.hero-monitor__chart-switcher button span')).toHaveCount(14);
	const monitorFullscreen = page.locator('.hero-monitor__fullscreen');
	await expect(monitorFullscreen).toHaveText('');
	const fullscreenBounds = await monitorFullscreen.boundingBox();
	const chromeBounds = await page.locator('.hero-monitor__chrome').boundingBox();
	expect(fullscreenBounds).not.toBeNull();
	expect(chromeBounds).not.toBeNull();
	expect(fullscreenBounds!.x + fullscreenBounds!.width).toBeLessThanOrEqual(chromeBounds!.x + chromeBounds!.width);
	expect(fullscreenBounds!.y + fullscreenBounds!.height).toBeLessThanOrEqual(chromeBounds!.y + chromeBounds!.height);
	const restingTransform = await page.locator('.hero-monitor__interface').evaluate((element) => getComputedStyle(element).transform);
	expect(restingTransform).not.toBe('none');
	await page.locator('.hero-monitor__selector button').filter({ hasText: 'YamPdf' }).click();
	await expect(page.locator('.hero-monitor__preview h3')).toHaveText('YamPdf');
	const destinations = page.locator('.hero-monitor__destination-primary');
	expect(await destinations.count(), 'YamPdf exposes verified destinations').toBeGreaterThan(1);
	await expect(destinations.first().locator('b')).toHaveCSS('text-overflow', 'ellipsis');
	await expect(destinations.first().locator('span')).toHaveCSS('text-overflow', 'ellipsis');
	for (const href of await destinations.evaluateAll((links) => links.map((link) => link.getAttribute('href'))))
		expect(href, 'destination is HTTPS').toMatch(/^https:\/\//);

	await page.getByRole('button', { name: 'Tecnologías', exact: true }).click();
	await expect(page.locator('.hero-monitor__preview h3')).toHaveText('YamPdf');
	await expect(page.locator('.hero-monitor__selector')).toHaveAttribute('data-section', 'technologies');
	await expect.poll(() => page.locator('.hero-monitor__interface').evaluate((element) => {
		const matrix = new DOMMatrix(getComputedStyle(element).transform);
		return Math.max(Math.abs(matrix.m11 - 1), Math.abs(matrix.m22 - 1), Math.abs(matrix.m12), Math.abs(matrix.m21));
	})).toBeLessThan(.02);
});

test('S14-02 globe catalogue, token theme, stacking and return are stable', async ({ page }) => {
	await page.addInitScript(() => localStorage.setItem('cartago-theme', 'light'));
	await openSpanishRoute(page);
	await page.getByRole('button', { name: 'Abrir la Tierra interactiva' }).click();
	await expect(page.locator('app-hero-monitor')).toHaveClass(/app-hero-monitor--earth-front/);
	await expect(page.locator('.hero-monitor__earth-controls')).toHaveClass(/is-active/);

	await expect(page.getByRole('tab')).toHaveCount(6);
	const expectedCounts = [6, 10, 3, 5, 6, 3];
	let total = 0;
	for (let category = 0; category < expectedCounts.length; category += 1) {
		await page.locator('.hero-monitor__earth-categories button').nth(category).click();
		const buttons = page.locator('.hero-monitor__earth-textures button');
		await expect(buttons).toHaveCount(expectedCounts[category] ?? 0);
		total += await buttons.count();
	}
	expect(total, 'complete globe preset catalogue').toBe(33);

	const themeMatch = await page.evaluate(() => {
		const root = getComputedStyle(document.documentElement);
		return {
			scrim: getComputedStyle(document.querySelector('.hero-monitor__globe-scrim')!).backgroundColor,
			token: root.getPropertyValue('--scrim').trim(),
		};
	});
	// The browser serialises the computed colour, so `.76` becomes `0.76`.
	// Comparing the parsed channels proves the scrim uses the theme token.
	expect(parseRgba(themeMatch.scrim)).toEqual(parseRgba(themeMatch.token));

	await page.locator('.hero-monitor__globe-scrim').click({ position: { x: 8, y: 8 } });
	await expect(page.locator('.hero-monitor__earth-controls')).not.toHaveClass(/is-active/, { timeout: 2_000 });
	await expect(page.locator('app-hero-monitor')).not.toHaveClass(/app-hero-monitor--earth-front/, { timeout: 2_000 });
});

test('S14-03 Work exposes project identity, distinct visual modes and iconized chips', async ({ page }) => {
	await openSpanishRoute(page, { route: 'work' });
	const cards = page.locator('.work-page__card');
	await expect(cards).toHaveCount(6);
	await expect(cards.locator('h3')).toHaveText([
		'YamPdf', 'Tanit', 'QuickModel', 'Print CV', 'Steam Keys', 'Keyer',
	]);
	await expect(page.locator('app-work-project-visual .work-project-visual > div')).toHaveCount(6);
	const visualModes = await page.locator('app-work-project-visual .work-project-visual > div').evaluateAll((elements) =>
		elements.map((element) => [...element.classList].find((name) => name.startsWith('work-project-visual__')) ?? ''),
	);
	expect(new Set(visualModes).size).toBe(6);
	for (const card of await cards.all()) {
		await expect(card.locator('.work-page__identity img, .work-page__identity svg')).toHaveCount(1);
		/*
		 * A chip paints its mark, and a mark is either a picture or a
		 * path: the registry answers with the one the identity owns, and
		 * both paint the chip.
		 */
		expect(
				await card
						.locator(
							'.work-page__content li img, .work-page__content li svg path[d]',
						)
					.count(),
		).toBe(await card.locator('.work-page__content li').count());
	}
	await expect(page.locator('.work-page__experiment-grid app-evidence-card > a')).toHaveCount(4);
});

test('S14-04 route scroll, footer surfaces and back-to-top preserve locale/route', async ({ page }) => {
	await openSpanishRoute(page);
	await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
	await page.getByRole('link', { name: 'Proyectos', exact: true }).first().click();
	await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);

	await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
	const surfaces = await page.evaluate(() => {
		const footer = getComputedStyle(document.querySelector('app-shell-footer')!);
		const copyright = getComputedStyle(document.querySelector('.footer__copyright')!);
		const badge = getComputedStyle(document.querySelector('app-shell-footer .profile-links__badge')!);
		return {
			footer: { background: footer.backgroundColor, border: footer.borderTopWidth, shadow: footer.boxShadow },
			copyright: copyright.backgroundColor,
			badge: badge.backgroundColor,
		};
	});
	expect(surfaces.footer).toEqual({ background: 'rgba(0, 0, 0, 0)', border: '0px', shadow: 'none' });
	expect(surfaces.copyright).not.toBe('rgba(0, 0, 0, 0)');
	expect(surfaces.badge).not.toBe('rgba(0, 0, 0, 0)');
	await page.getByRole('button', { name: 'Volver arriba ↑' }).click();
	await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
	await expect(page).toHaveURL(/\/es\/work$/);
	await expect(page.locator('html')).toHaveAttribute('lang', 'es');
});

test('S14-05 global search traps and restores focus', async ({ page }) => {
	await openSpanishRoute(page, { route: 'lab' });
	const trigger = page.getByRole('button', { name: 'Abrir buscador del portafolio' });
	await trigger.click();
	const dialog = page.getByRole('dialog');
	await expect(dialog).toBeVisible();
	const input = dialog.locator('input[type="search"]');
	await expect(input).toBeFocused();
	await input.fill('Tetris');
	const lastCommand = dialog.locator('.command-palette__commands a').last();
	await expect(lastCommand).toBeVisible();
	await lastCommand.focus();
	await page.keyboard.press('Tab');
	await expect(dialog.locator('button')).toBeFocused();
	await page.keyboard.press('Escape');
	await expect(dialog).not.toBeVisible();
	await expect(trigger).toBeFocused();
});

test('S14-06 route tabs are keyboard usable and every mobile route stays contained', async ({ page }) => {
	// The demos route is opened twice — once for the tabs and once inside the
	// containment loop — and each opening walks the page to its end so the
	// lower panels mount. A walk is about ten seconds, so the default minute
	// is no longer enough for what this test actually proves.
	test.setTimeout(240_000);
	await openSpanishRoute(page, { route: 'approach' });
	await expect(page.locator('[role="tab"]')).toHaveCount(6);
	const firstTab = page.locator('[role="tab"]').first();
	await firstTab.focus();
	await page.keyboard.press('ArrowDown');
	await expect(page.locator('[role="tab"][aria-selected="true"]')).toHaveCount(1);

	await openSpanishRoute(page, { route: 'demos', mount: true });
	await expect(page.locator('app-demos-showcase [role="tab"]')).toHaveCount(6);
	await page.locator('app-demos-showcase [role="tab"]').first().focus();
	await page.keyboard.press('ArrowRight');
	await expect(page.locator('.showcase__stage')).toHaveAttribute('data-scene', 'flow');
	await expect(page.locator('.demo-games__tabs [role="tab"]')).toHaveCount(8);
	await page.getByRole('tab', { name: 'Reflejos', exact: true }).focus();
	await page.keyboard.press('ArrowRight');
	await expect(page.locator('.demo-games__stage')).toHaveAttribute('data-game', 'reaction');
	await page.getByRole('tab', { name: 'Memoria', exact: true }).click();
	await expect(page.locator('.memory-game__grid button')).toHaveCount(12);
	for (const [label, game, component] of [
		['Dados', 'dice', 'app-dice-game'],
		['Roca, papel', 'rps', 'app-rps-game'],
		['Colores', 'color', 'app-color-game'],
		['Toques', 'tap', 'app-tap-game'],
		['Adivina', 'guess', 'app-guess-game'],
	] as const) {
		await page.getByRole('tab', { name: label, exact: true }).click();
		await expect(page.locator('.demo-games__stage')).toHaveAttribute('data-game', game);
		await expect(page.locator(component)).toHaveCount(1);
	}

	await page.setViewportSize({ width: 390, height: 844 });
	for (const route of ROUTES) {
		await openSpanishRoute(page, { route });
		await expectNoHorizontalOverflow(page, route);
	}
});

test('S14-07 Contact stays viewport-sized with honest delivery and layered portrait effects', async ({ page }) => {
	await openSpanishRoute(page, { route: 'contact' });
	expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(768);
	await expect(page.locator('.contact-page__links a')).toHaveCount(4);
	await expect(page.locator('.contact-page__links img, .contact-page__links svg')).toHaveCount(4);
	await expect(page.locator('.contact-page__links a[href^="mailto:"]')).toHaveCount(0);
	await expect(page.locator('#contact-email')).toHaveAttribute('placeholder', 'tu@email.com');
	await expect(page.locator('#contact-message')).toHaveCSS('resize', 'none');
	await expect(page.locator('.contact-portrait__aura')).toHaveCount(1);
	await expect(page.locator('.contact-portrait__inner-aura')).toHaveCount(1);
	await expect(page.locator('.contact-portrait figcaption')).toHaveText('Mario Cabrero Volarich · Cartago · 2026');
	await expect(page.locator('.contact-portrait img')).toHaveCSS('transform', 'none');
	await page.locator('.contact-portrait__frame').hover();
	await expect(page.locator('.contact-portrait img')).toHaveCSS('transform', 'matrix(1.015, 0, 0, 1.015, 0, 0)');
	await expect(page.locator('.contact-portrait__inner-aura')).not.toHaveCSS('opacity', '0');
});

test('S2-01 downloaded meshes render, rotate, restore and remain recognisable', async ({ page }) => {
	const failures: string[] = [];
	page.on('requestfailed', (request) => failures.push(request.url()));
	await openSpanishRoute(page);
	await page.getByRole('button', { name: 'Abrir la Tierra interactiva' }).click();
	await page.getByRole('tab', { name: 'Figuras', exact: true }).click();
	const models = [
		['Mando', 'model-gamepad'],
		['Balón americano', 'model-football'],
		['Elefante tallado', 'model-elephant'],
		['Roca lunar', 'model-moon-rock'],
	] as const;
	for (const [label, style] of models) {
		await page.getByRole('button', { name: label, exact: true }).click();
		await expect(page.locator('app-earth-globe')).toHaveAttribute('data-texture-style', style);
		await expect(page.locator('app-earth-globe')).toHaveAttribute('data-render-state', 'ready');
		await expect(page.locator('app-earth-globe canvas')).toHaveClass(/is-active/);
		await expect(page.locator('.hero-monitor__earth-origin')).toContainText('Poly Haven CC0');
	}
	const figure = page.locator('app-earth-globe');
	await figure.focus();
	await page.keyboard.press('ArrowRight');
	await page.keyboard.press('ArrowUp');
	const box = await figure.boundingBox();
	expect(box).not.toBeNull();
	await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
	await page.mouse.down();
	await page.mouse.move(box!.x + box!.width * .7, box!.y + box!.height * .62, { steps: 4 });
	await page.mouse.up();
	await expect(figure).toHaveAttribute('data-render-state', 'ready');
	await page.locator('.hero-monitor__globe-scrim').click({ position: { x: 8, y: 8 } });
	await expect(figure).toHaveAttribute('data-texture-style', 'clouds');
	await page.getByRole('button', { name: 'Abrir la Tierra interactiva' }).click();
	await page.getByRole('tab', { name: 'Figuras', exact: true }).click();
	await page.getByRole('button', { name: 'Mando', exact: true }).click();
	await expect(figure).toHaveAttribute('data-render-state', 'ready');
	expect(failures).toEqual([]);
});

test('S2-02 a failed 3D asset exposes a labelled fallback instead of a blank canvas', async ({ page }) => {
	await page.route('**/images/globe/models/gamepad/**', (route) => route.abort());
	await openSpanishRoute(page);
	await page.getByRole('button', { name: 'Abrir la Tierra interactiva' }).click();
	await page.getByRole('tab', { name: 'Figuras', exact: true }).click();
	await page.getByRole('button', { name: 'Mando', exact: true }).click();
	await expect(page.locator('app-earth-globe')).toHaveAttribute('data-texture-style', 'model-gamepad');
	await expect(page.locator('app-earth-globe')).toHaveAttribute('data-render-state', 'error');
	await expect(page.locator('.earth-globe__status')).toContainText('No se pudo renderizar la figura 3D');
	await expect(page.locator('.earth-globe__status-fallback')).toHaveCount(1);
	await page.getByRole('button', { name: 'Balón americano', exact: true }).click();
	await expect(page.locator('app-earth-globe')).toHaveAttribute('data-render-state', 'ready');
});

test('S08-01 the globe panel reads as two different things at every width', async ({ page }) => {
	/*
	 * The panel has two levels: the categories, which are a navigation
	 * between kinds, and the textures, which are a gallery of things to
	 * choose. They have to look different, and a visitor has to be able to
	 * tell them apart without reading a label.
	 */
	for (const viewport of [
		{ name: 'desktop', width: 1440, height: 900 },
		{ name: 'laptop', width: 1024, height: 768 },
		{ name: 'tablet', width: 768, height: 1024 },
		{ name: 'phone', width: 390, height: 844 },
	] as const) {
		await page.setViewportSize({ width: viewport.width, height: viewport.height });
		await openSpanishRoute(page);
		await page.getByRole('button', { name: 'Abrir la Tierra interactiva' }).click();
		await expect(page.locator('.hero-monitor__earth-controls')).toHaveClass(/is-active/);
		await expect(page.locator('.hero-monitor__orb--one')).toHaveAttribute('data-depth', 'front');
		await page.waitForTimeout(700);

		const levels = await page.evaluate(() => {
			const box = (selector: string): DOMRect | null => {
				const element = document.querySelector(selector);
				return element ? element.getBoundingClientRect() : null;
			};
			const style = (selector: string, property: string): string => {
				const element = document.querySelector(selector);
				return element ? getComputedStyle(element).getPropertyValue(property) : '';
			};
			const categories = document.querySelector(
				'.hero-monitor__earth-categories button'
			) as HTMLElement | null;
			const texture = document.querySelector(
				'.hero-monitor__earth-textures button'
			) as HTMLElement | null;
			const categoriesBox = box('.hero-monitor__earth-categories');
			const texturesBox = box('.hero-monitor__earth-textures');
			return {
				categoryHeight: categories?.getBoundingClientRect().height ?? 0,
				textureHeight: texture?.getBoundingClientRect().height ?? 0,
				categoryRadius: style('.hero-monitor__earth-categories button', 'border-top-left-radius'),
				textureRadius: style('.hero-monitor__earth-textures button', 'border-top-left-radius'),
				categoryFont: style('.hero-monitor__earth-categories button', 'font-size'),
				textureFont: style('.hero-monitor__earth-textures button', 'font-size'),
				categoryGap: style('.hero-monitor__earth-categories', 'gap'),
				textureGap: style('.hero-monitor__earth-textures', 'row-gap'),
				levelsOverlap:
					categoriesBox && texturesBox
						? Math.min(categoriesBox.bottom, texturesBox.bottom) -
							Math.max(categoriesBox.top, texturesBox.top)
						: 0,
			};
		});

		expect(
			levels.levelsOverlap,
			`${viewport.name}: the levels do not overlap`
		).toBeLessThanOrEqual(0);
		expect(
			levels.categoryRadius,
			`${viewport.name}: the category has another shape than the texture`
		).not.toBe(levels.textureRadius);
		expect(
			levels.categoryFont,
			`${viewport.name}: the category has another type size than the texture`
		).not.toBe(levels.textureFont);
		expect(
			levels.categoryGap,
			`${viewport.name}: the category is packed tighter than the texture`
		).not.toBe(levels.textureGap);
		/*
		 * A phone gives both levels the same touch target, because a strip
		 * of navigation has to be as tappable as a gallery. Everywhere else
		 * the category is the smaller of the two.
		 */
		if (viewport.width > 540)
			expect(
				levels.categoryHeight,
				`${viewport.name}: the category is smaller than the texture`
			).toBeLessThan(levels.textureHeight);
		else
			expect(
				levels.categoryHeight,
				`${viewport.name}: both levels keep a touch target`
			).toBeGreaterThanOrEqual(44);
	}

	// The roles are unchanged: the row navigates between kinds, the items
	// are what they choose.
	await page.setViewportSize({ width: 1440, height: 900 });
	await openSpanishRoute(page);
	await page.getByRole('button', { name: 'Abrir la Tierra interactiva' }).click();
	await expect(page.locator('.hero-monitor__earth-controls')).toHaveClass(/is-active/);
	await expect(page.locator('.hero-monitor__earth-categories')).toHaveAttribute(
		'role',
		'tablist'
	);
	await expect(page.locator('.hero-monitor__earth-textures')).toHaveAttribute(
		'role',
		'tabpanel'
	);
});

test('S08-02 the panel header names what the visitor is dragging', async ({ page }) => {
	for (const viewport of [
		{ name: 'desktop', width: 1440, height: 900 },
		{ name: 'laptop', width: 1024, height: 768 },
		{ name: 'tablet', width: 768, height: 1024 },
		{ name: 'phone', width: 390, height: 844 },
	] as const) {
		await page.setViewportSize({ width: viewport.width, height: viewport.height });
		await openSpanishRoute(page);
		await page.getByRole('button', { name: 'Abrir la Tierra interactiva' }).click();
		await expect(page.locator('.hero-monitor__earth-controls')).toHaveClass(/is-active/);
		await expect(page.locator('.hero-monitor__orb--one')).toHaveAttribute('data-depth', 'front');
		await page.waitForTimeout(700);

		const header = page.locator('.hero-monitor__earth-drag-hint');
		const sphere = (await header.textContent())?.trim() ?? '';
		expect(sphere, `${viewport.name}: the header names the sphere`).toContain('esfera');
		await expect(header).toBeVisible();

		/*
		 * The header sits above the panel and never over a button: the kinds,
		 * the gallery and the origin are all below it.
		 */
		const layout = await page.evaluate(() => {
			const box = (selector: string): DOMRect | null => {
				const element = document.querySelector(selector);
				return element ? element.getBoundingClientRect() : null;
			};
			const overlap = (a: DOMRect | null, b: DOMRect | null): number =>
				a && b ? Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)) : 0;
			const hint = box('.hero-monitor__earth-drag-hint');
			return {
				aboveKinds: hint ? hint.bottom <= (box('.hero-monitor__earth-categories')?.top ?? 0) : false,
				overKinds: overlap(hint, box('.hero-monitor__earth-categories')),
				overGallery: overlap(hint, box('.hero-monitor__earth-textures')),
				overOrigin: overlap(hint, box('.hero-monitor__earth-origin')),
			};
		});
		expect(layout.overKinds, `${viewport.name}: the header clears the kinds`).toBe(0);
		expect(layout.overGallery, `${viewport.name}: the header clears the gallery`).toBe(0);
		expect(layout.overOrigin, `${viewport.name}: the header clears the origin`).toBe(0);

		/*
		 * A figure is dragged, not a sphere, so the sentence has to change when
		 * a figure opens.
		 */
		await page.getByRole('tab', { name: 'Figuras', exact: true }).click();
		await page.getByRole('button', { name: 'Mando', exact: true }).click();
		await expect(page.locator('app-earth-globe')).toHaveAttribute(
			'data-texture-style',
			'model-gamepad'
		);
		await page.waitForTimeout(700);
		const model = (await header.textContent())?.trim() ?? '';
		expect(model, `${viewport.name}: the header names the model`).toContain('modelo');
		expect(model, `${viewport.name}: the header changes with the figure`).not.toBe(
			sphere
		);

		/*
		 * The globe's accessible name is a name and not the sentence, so it
		 * does not change under the visitor.
		 */
		const label = await page.locator('app-earth-globe').getAttribute('aria-label');
		expect(label, `${viewport.name}: the globe is named`).toBeTruthy();
		expect(label, `${viewport.name}: the globe is named`).not.toContain('modelo');
	}
});

test('S08-03 exactly one control closes the globe', async ({ page }) => {
	await openSpanishRoute(page);
	await page.getByRole('button', { name: 'Abrir la Tierra interactiva' }).click();
	await expect(page.locator('.hero-monitor__earth-controls')).toHaveClass(/is-active/);
	await expect(page.locator('.hero-monitor__orb--one')).toHaveAttribute('data-depth', 'front');
	await page.waitForTimeout(700);

	/*
	 * The panel used to carry a close button, the scrim behind the sphere was
	 * a labelled close control of its own, and the fullscreen toggle was a
	 * third way out. The scrim is the one control that remains, and it has to
	 * be reachable with the keyboard.
	 */
	const closers = await page.evaluate(() => {
		const named = (selector: string): readonly string[] =>
			[...document.querySelectorAll(selector)]
				.filter((element) => {
					const label = element.getAttribute('aria-label') ?? '';
					return /cerrar|close/i.test(label);
				})
				.map((element) => element.className);
		return {
			scrim: named('.hero-monitor__globe-scrim'),
			panel: named('.hero-monitor__earth-controls button'),
			fullscreen: named('.hero-monitor__fullscreen'),
			scrimTabIndex: document
				.querySelector('.hero-monitor__globe-scrim')
				?.getAttribute('tabindex'),
		};
	});
	expect(closers.scrim, 'the scrim closes the globe').toHaveLength(1);
	expect(closers.panel, 'the panel carries no close control').toHaveLength(0);
	expect(
		closers.fullscreen,
		'the fullscreen toggle is not a way out of the globe'
	).toHaveLength(0);
	expect(
		closers.scrimTabIndex,
		'the one control is reachable with the keyboard'
	).toBe('0');

	// And it really closes the globe.
	await page.locator('.hero-monitor__globe-scrim').click({ position: { x: 8, y: 8 } });
	await expect(
		page.locator('.hero-monitor__earth-controls.is-active')
	).toHaveCount(0);
});

test('S08-05 no region of Pluto is a flat colour', async ({ page }) => {
	await page.addInitScript(() =>
		window.localStorage.setItem('cartago-theme', 'dark')
	);
	await openSpanishRoute(page);
	await page.getByRole('button', { name: 'Abrir la Tierra interactiva' }).click();
	await expect(page.locator('.hero-monitor__earth-controls')).toHaveClass(/is-active/);
	await page.getByRole('tab', { name: 'Planetas', exact: true }).click();
	await page.getByRole('button', { name: 'Plut\u00f3n', exact: true }).click();
	const figure = page.locator('app-earth-globe');
	await expect(figure).toHaveAttribute('data-texture-style', 'pluto');
	await expect(figure).toHaveAttribute('data-render-state', 'ready');
	await expect(figure).toHaveAttribute('data-depth', 'front');
	await page.waitForTimeout(900);
	await figure.focus();

	/*
	 * The body is swept so every longitude faces the visitor once, and the
	 * pale pixels are counted in every frame. The mask painted a shape of a
	 * constant colour over the surface and it reached 12752 pale pixels; the
	 * heart that comes from the New Horizons mosaic reaches 2880.
	 */
	let palest = 0;
	for (let step = 0; step < 26; step += 1) {
		await page.keyboard.press('ArrowLeft');
		await page.waitForTimeout(120);
		const shot = (
			await page.locator('.earth-globe__canvas').screenshot()
		).toString('base64');
		const pale = await page.evaluate(async (data) => {
			const image = new Image();
			image.src = `data:image/png;base64,${data}`;
			await image.decode();
			const surface = document.createElement('canvas');
			surface.width = image.width;
			surface.height = image.height;
			const context = surface.getContext('2d');
			if (!context) return 0;
			context.drawImage(image, 0, 0);
			const pixels = context.getImageData(
				0,
				0,
				surface.width,
				surface.height
			).data;
			let count = 0;
			for (let index = 0; index < pixels.length; index += 4) {
				if ((pixels[index + 3] ?? 0) <= 8) continue;
				const red = pixels[index] ?? 0;
				const green = pixels[index + 1] ?? 0;
				const blue = pixels[index + 2] ?? 0;
				if (
					Math.abs(red - 199) < 26 &&
					Math.abs(green - 194) < 26 &&
					Math.abs(blue - 168) < 26
				)
					count += 1;
			}
			return count;
		}, shot);
		palest = Math.max(palest, pale);
	}

	expect(
		palest,
		'no region of Pluto is painted as a flat colour'
	).toBeLessThan(6000);
});

test('S08-04 a brand turns with the body when the visitor drags', async ({ page }) => {
	/*
	 * The artwork used to be sampled in screen space, so it stayed exactly
	 * where it was while the body turned under the visitor's drag: the two
	 * frames were pixel for pixel the same. It is now placed by the body's
	 * own point, so the artwork moves with the body.
	 */
	await page.addInitScript(() =>
		window.localStorage.setItem('cartago-theme', 'dark')
	);
	await openSpanishRoute(page);
	await page.getByRole('button', { name: 'Abrir la Tierra interactiva' }).click();
	await expect(page.locator('.hero-monitor__earth-controls')).toHaveClass(/is-active/);
	await page.getByRole('tab', { name: 'Marca y caras', exact: true }).click();
	await page.getByRole('button', { name: 'Logotipo Cartago', exact: true }).click();
	const figure = page.locator('app-earth-globe');
	await expect(figure).toHaveAttribute('data-texture-style', 'cartago-mark');
	await expect(figure).toHaveAttribute('data-render-state', 'ready');
	await expect(figure).toHaveAttribute('data-depth', 'front');
	await page.waitForTimeout(900);

	const canvas = page.locator('.earth-globe__canvas');
	const before = (await canvas.screenshot()).toString('base64');
	const box = await figure.boundingBox();
	expect(box).not.toBeNull();
	await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
	await page.mouse.down();
	await page.mouse.move(box!.x + box!.width * 0.72, box!.y + box!.height * 0.6, {
		steps: 8,
	});
	await page.mouse.up();
	await page.waitForTimeout(1000);
	const after = (await canvas.screenshot()).toString('base64');

	const share = await page.evaluate(async ([left, right]) => {
		const load = async (data: string): Promise<HTMLImageElement> => {
			const image = new Image();
			image.src = `data:image/png;base64,${data}`;
			await image.decode();
			return image;
		};
		const [first, second] = await Promise.all([load(left), load(right)]);
		const surface = document.createElement('canvas');
		surface.width = first.width;
		surface.height = first.height;
		const context = surface.getContext('2d');
		if (!context) return 0;
		context.drawImage(first, 0, 0);
		const before = context.getImageData(
			0,
			0,
			surface.width,
			surface.height
		).data;
		context.clearRect(0, 0, surface.width, surface.height);
		context.drawImage(second, 0, 0);
		const after = context.getImageData(
			0,
			0,
			surface.width,
			surface.height
		).data;
		let changed = 0;
		let painted = 0;
		for (let index = 0; index < before.length; index += 4) {
			if ((before[index + 3] ?? 0) <= 8 && (after[index + 3] ?? 0) <= 8)
				continue;
			painted += 1;
			const difference =
				Math.abs((before[index] ?? 0) - (after[index] ?? 0)) +
				Math.abs((before[index + 1] ?? 0) - (after[index + 1] ?? 0)) +
				Math.abs((before[index + 2] ?? 0) - (after[index + 2] ?? 0));
			if (difference > 60) changed += 1;
		}
		return painted ? changed / painted : 0;
	}, [before, after] as const);

	/*
	 * The artwork that stayed flat changed nothing at all: the share was
	 * zero. An artwork that turns with the body moves most of itself.
	 */
	expect(
		share,
		'the artwork turns with the body instead of staying flat'
	).toBeGreaterThan(0.15);
});

test('S08-06 the catalogue owns no removed entry and no name repeats 3D', async ({ page }) => {
	await openSpanishRoute(page);
	await page.getByRole('button', { name: 'Abrir la Tierra interactiva' }).click();
	await expect(page.locator('.hero-monitor__earth-controls')).toHaveClass(/is-active/);

	/*
	 * The rugby entry left the catalogue, so no kind offers it and no name
	 * says "3D" for something the visitor is already looking at in three
	 * dimensions.
	 */
	const labels = await page
		.locator('.hero-monitor__earth-categories button')
		.evaluateAll((elements) =>
			elements.map((element) => element.textContent?.trim() ?? '')
		);
	expect(labels.length, 'the panel still offers every kind').toBe(6);

	const catalogue = {
		count: EARTH_TEXTURE_OPTIONS.length,
		ids: EARTH_TEXTURE_OPTIONS.map(({ id }) => id),
		names: EARTH_TEXTURE_OPTIONS.map(({ id }) =>
			earthTextureLabel('es', id)
		),
	};
	expect(catalogue.count, 'the catalogue owns 33 presets').toBe(33);
	expect(
		catalogue.ids,
		'the removed entry is not in the catalogue'
	).not.toContain('rugby');
	expect(
		catalogue.names.filter((name) => name.includes('3D')),
		'no name repeats that the figure is three dimensional'
	).toEqual([]);

	await page.locator('.hero-monitor__earth-categories button').filter({ hasText: 'Figuras' }).click();
	await expect(page.locator('.hero-monitor__earth-textures button')).toHaveCount(6);
	await page.locator('.hero-monitor__earth-categories button').filter({ hasText: 'Pelotas' }).click();
	await expect(page.locator('.hero-monitor__earth-textures button')).toHaveCount(5);
});

test('S5-01 the home page and the header put Demos immediately after Projects', async ({ page }) => {
	await openSpanishRoute(page);

	const headerLabels = await page
		.locator('.header__nav a')
		.evaluateAll((links) => links.map((link) => link.textContent?.trim() ?? ''));
	const projects = headerLabels.indexOf('Proyectos');
	expect(projects, 'the header names the projects page').toBeGreaterThanOrEqual(0);
	expect(
		headerLabels[projects + 1],
		'the header puts Demos immediately after Projects'
	).toBe('Demos');

	const actions = await page
		.locator('.home-intro__actions a')
		.evaluateAll((links) =>
			links.map((link) => ({
				href: link.getAttribute('href'),
				label: link.textContent?.trim() ?? '',
			}))
		);
	expect(actions.map((action) => action.href)).toEqual([
		'/es/work',
		'/es/demos',
		'/es/contact',
	]);
	expect(actions[0]?.label, 'the projects action keeps its label').toContain('Ver trabajo');
	expect(actions[1]?.label, 'the demos action names the demos').toContain('Ver demos');
	expect(actions[2]?.label, 'the contact action keeps its label').toContain('Hablemos');

	await page.locator('.home-intro__actions a[href="/es/demos"]').click();
	await expect(page).toHaveURL(/\/es\/demos/);
	await expect(page.locator('.header__nav a.is-active').first()).toHaveText('Demos');

	await page.setViewportSize({ width: 390, height: 844 });
	await openSpanishRoute(page);
	await expect(page.locator('.home-intro__actions a')).toHaveCount(3);
	expect(
		await page
			.locator('.home-intro__actions a')
			.evaluateAll((links) => links.map((link) => link.getAttribute('href'))),
		'the order holds at 390px'
	).toEqual(['/es/work', '/es/demos', '/es/contact']);
	await expectNoHorizontalOverflow(page, '');
});
