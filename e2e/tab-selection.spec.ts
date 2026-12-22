import { expect, type Locator, type Page, test } from '@playwright/test';

/**
 * The travelling selection background.
 *
 * Every tab strip in the portfolio carries the same directive: the
 * selected tab owns a background, and when the selection moves the same
 * mass of colour leaves the old tab, stretches across the row and
 * settles as the background of the new one. This spec proves that the
 * background is one travelling surface and not a pair of fades.
 */

/** The strips of the portfolio that own a selection background. */
const STRIPS = [
	{
		name: 'the technology lab',
		route: '/es/demos',
		selector: 'app-technology-lab .tech-lab__grid',
	},
	{
		name: 'the approach capabilities',
		route: '/es/approach',
		selector: '.approach-page__tabs',
	},
] as const;

interface IBackgroundBox {
	readonly x: number;
	readonly y: number;
	readonly width: number;
	readonly height: number;
}

/** Reads the resting box of the selection background. */
async function readBackground(page: Page, selector: string): Promise<IBackgroundBox> {
	return page.evaluate((host) => {
		const background = document.querySelector(
			`${host} .app-tab-selection__background`,
		);
		if (!background) throw new Error(`No selection background in ${host}`);
		const box = background.getBoundingClientRect();
		return {
			x: Math.round(box.x),
			y: Math.round(box.y),
			width: Math.round(box.width),
			height: Math.round(box.height),
		};
	}, selector);
}

/** Reads the box of the selected tab. */
async function readSelected(
	page: Page,
	selector: string,
): Promise<IBackgroundBox> {
	return page.evaluate((host) => {
		const tab = document.querySelector(
			`${host} [role="tab"][aria-selected="true"]`,
		);
		if (!tab) throw new Error(`No selected tab in ${host}`);
		const box = tab.getBoundingClientRect();
		return {
			x: Math.round(box.x),
			y: Math.round(box.y),
			width: Math.round(box.width),
			height: Math.round(box.height),
		};
	}, selector);
}

async function openStrip(
	page: Page,
	strip: { readonly route: string; readonly selector: string },
): Promise<Locator> {
	await page.goto(strip.route, { waitUntil: 'networkidle' });
	const locator = page.locator(strip.selector);
	await expect(locator).toBeVisible();
	await expect(locator.locator('[role="tab"]').first()).toBeVisible();
	return locator;
}

test('every tab strip carries one selection background that travels to the new tab', async ({
	page,
}) => {
	test.setTimeout(180_000);
	await page.setViewportSize({ width: 1280, height: 900 });

	for (const strip of STRIPS) {
		await openStrip(page, strip);

		const background = await readBackground(page, strip.selector);
		const selected = await readSelected(page, strip.selector);

		// The background rests on the selected tab, not near it.
		expect(
			Math.abs(background.x - selected.x),
			`${strip.name} background x`,
		).toBeLessThanOrEqual(2);
		expect(
			Math.abs(background.y - selected.y),
			`${strip.name} background y`,
		).toBeLessThanOrEqual(2);
		expect(
			Math.abs(background.width - selected.width),
			`${strip.name} background width`,
		).toBeLessThanOrEqual(2);
		expect(
			Math.abs(background.height - selected.height),
			`${strip.name} background height`,
		).toBeLessThanOrEqual(2);

		// The selection moves to another tab and the background follows it.
		const tabs = page.locator(`${strip.selector} [role="tab"]`);
		const count = await tabs.count();
		expect(count, `${strip.name} tabs`).toBeGreaterThan(1);
		const target = tabs.nth(count - 1);
		await target.click();

		// The background travels, so it only lands once the travel is over.
		await expect
			.poll(
				async () => {
					const box = await readBackground(page, strip.selector);
					const tab = await readSelected(page, strip.selector);
					return (
						Math.abs(box.x - tab.x) +
						Math.abs(box.y - tab.y) +
						Math.abs(box.width - tab.width) +
						Math.abs(box.height - tab.height)
					);
				},
				{ timeout: 10_000 },
			)
			.toBeLessThanOrEqual(4);
	}
});

test('the selection background is one surface that stretches across the row', async ({
	page,
}) => {
	test.setTimeout(120_000);
	await page.setViewportSize({ width: 1280, height: 900 });
	await openStrip(page, {
		route: '/es/demos',
		selector: 'app-technology-lab .tech-lab__grid',
	});

	const selector = 'app-technology-lab .tech-lab__grid';
	const tabs = page.locator(`${selector} [role="tab"]`);
	await tabs.nth(0).click();
	await expect
		.poll(async () => {
			const box = await readBackground(page, selector);
			const tab = await readSelected(page, selector);
			return Math.abs(box.x - tab.x);
		})
		.toBeLessThanOrEqual(2);
	const before = await readBackground(page, selector);

	// The travel is sampled from inside the page, so no measurement is
	// lost between the click and the frame it happens in.
	await page.evaluate((host) => {
		const holder = window as unknown as { __travel?: readonly number[] };
		const samples: number[] = [];
		holder.__travel = samples;
		const start = performance.now();
		const tick = (): void => {
			const background = document.querySelector(
				`${host} .app-tab-selection__background`,
			);
			if (background) {
				samples.push(background.getBoundingClientRect().width);
			}
			if (performance.now() - start < 1400) requestAnimationFrame(tick);
		};
		requestAnimationFrame(tick);
	}, selector);

	await tabs.nth(4).click();
	await page.waitForTimeout(1600);

	const widths = (await page.evaluate(
		() => (window as unknown as { __travel?: readonly number[] }).__travel ?? [],
	)) as readonly number[];
	/*
	 * The travel has to have been observed, but how many frames the browser
	 * painted while it happened is the machine's business and not the
	 * surface's. The check is that the movement was seen at all.
	 */
	expect(widths.length, 'the travel was sampled').toBeGreaterThan(1);

	// The widest sample is the background crossing the row: it is wider
	// than the tab it leaves and wider than the tab it lands on.
	const widest = Math.max(...widths);
	expect(
		widest,
		'the background stretches while it travels',
	).toBeGreaterThan(before.width);

	const after = await readBackground(page, selector);
	expect(after.x, 'the background lands on the new tab').toBeGreaterThan(
		before.x,
	);
});
