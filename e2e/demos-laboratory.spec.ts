import { expect, type Page, test } from '@playwright/test';

/**
 * Opens the Demos route and brings the whole page into view.
 *
 * The panels below the laboratory mount when they reach the viewport, so a
 * spec that never scrolls would be waiting for a panel that no visitor would
 * see either. The page is walked to its end, which is what a visitor does.
 */
async function openDemos(page: Page): Promise<void> {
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
	await expect(page.locator('app-demos-showcase')).toBeVisible();
	await expect(page.locator('app-demo-games')).toBeVisible();
}

test('Demos lab-01 every compact experience reacts to real input', async ({ page }) => {
	await openDemos(page);
	await page.locator('#demo-tab-reflex').click();
	const reflex = page.locator('app-reflex-game');
	// The action that starts the game is the icon in the panel header.
	await page.locator('app-demo-games .game-status__action').click();
	await reflex.locator('.reflex-game__grid button.is-target').click();
	// The score lives in the header of the panel, not inside the board.
	await expect(
		page.locator('app-demo-games .game-status__stat b').first(),
	).toContainText('1 / 10');

	await page.locator('#demo-tab-reaction').click();
	const reaction = page.locator('app-reaction-game');
	await reaction.locator('.reaction-game__surface').click();
	await reaction.locator('.reaction-game__surface').click();
	await expect(reaction.locator('.reaction-game')).toHaveAttribute('data-phase', 'result');

	await page.locator('#demo-tab-memory').click();
	const memory = page.locator('app-memory-game');
	await memory.locator('.memory-game__grid button').nth(0).click();
	await memory.locator('.memory-game__grid button').nth(1).click();
	await expect(
		page.locator('app-demo-games .game-status__stat b').first(),
	).toHaveText('1');

	await page.locator('#demo-tab-dice').click();
	const dice = page.locator('app-dice-game');
	await dice.locator('.dice-game__die').click();
	await expect(dice.locator('.dice-game__history span')).not.toHaveCount(0);

	await page.locator('#demo-tab-rps').click();
	const rps = page.locator('app-rps-game');
	await rps.locator('.rps-game__choices button').first().click();
	await expect(rps.locator('.rps-game')).toHaveAttribute('data-phase', 'result');
	// The second read-out is the round: the score of the game depends on
	// what the computer picks, and the round does not.
	await expect(
		page.locator('app-demo-games .game-status__stat b').nth(1),
	).toHaveText('1');

	await page.locator('#demo-tab-color').click();
	const color = page.locator('app-color-game');
	await page.locator('app-demo-games .game-status__action').click();
	const targetColor = await color.locator('.color-game__target').evaluate((element) => getComputedStyle(element).getPropertyValue('--target-color').trim());
	const choiceIndex = await color.locator('.color-game__options button').evaluateAll((buttons, colorValue) => buttons.findIndex((button) => getComputedStyle(button).getPropertyValue('--choice-color').trim() === colorValue), targetColor);
	await color.locator('.color-game__options button').nth(choiceIndex).click();
	await expect(
		page.locator('app-demo-games .game-status__stat b').first(),
	).toContainText('1 /');

	await page.locator('#demo-tab-tap').click();
	const tap = page.locator('app-tap-game');
	await tap.locator('.tap-game__board > button').click();
	await tap.locator('.tap-game__board > button').click();
	await expect(
		page.locator('app-demo-games .game-status__stat b').first(),
	).toHaveText(/1 \/ \d+/);

	await page.locator('#demo-tab-guess').click();
	const guess = page.locator('app-guess-game');
	await guess.locator('input').fill('25');
	await guess.locator('button[type="submit"]').click();
	await expect(
		page.locator('app-demo-games .game-status__stat b').first(),
	).toContainText('1 /');
});

test('Demos lab-02 all showcase scenes expose a changing readout and reset', async ({ page }) => {
	await openDemos(page);
	const showcase = page.locator('app-demos-showcase');
	const scenes = ['depth', 'flow', 'signal', 'latency', 'particles', 'orbits'] as const;
	for (const scene of scenes) {
		await page.locator(`#showcase-tab-${scene}`).click();
		const before = await page.locator('#showcase-scene-status strong').textContent();
		await showcase.getByRole('button', { name: 'Cambiar el experimento' }).click();
		await expect(page.locator('#showcase-scene-status strong')).not.toHaveText(before ?? '');
		await showcase.getByRole('button', { name: 'Reiniciar interacción' }).click();
		await expect(page.locator('.showcase__stage')).toHaveAttribute('data-scene', scene);
	}
});

test('Demos lab-02 every showcase scene changes its own surface', async ({ page }) => {
	test.setTimeout(180_000);
	await openDemos(page);
	const showcase = page.locator('app-demos-showcase');
	await showcase.scrollIntoViewIfNeeded();
	const scenes = ['depth', 'flow', 'signal', 'latency', 'particles', 'orbits'] as const;

	/**
	 * Counts the pixels of the scene that changed between two captures.
	 *
	 * The scene is drawn with CSS, so the pixels are read from the two
	 * captures of the surface itself.
	 */
	const changedPixels = async (
		before: Buffer,
		after: Buffer,
	): Promise<number> =>
		page.evaluate(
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
				const [first, second] = await Promise.all([
					load(left),
					load(right),
				]);
				let changed = 0;
				for (let index = 0; index < first.data.length; index += 4) {
					const delta =
						Math.abs((first.data[index] ?? 0) - (second.data[index] ?? 0)) +
						Math.abs((first.data[index + 1] ?? 0) - (second.data[index + 1] ?? 0)) +
						Math.abs((first.data[index + 2] ?? 0) - (second.data[index + 2] ?? 0));
					if (delta > 40) changed += 1;
				}
				return changed;
			},
			[before.toString('base64'), after.toString('base64')] as const,
		);

	for (const scene of scenes) {
		await page.locator(`#showcase-tab-${scene}`).click();
		await page.waitForTimeout(600);
		const surface = showcase.locator('.showcase__visual').first();
		await expect(surface, `${scene} must paint a surface`).toBeVisible();
		const before = await surface.screenshot();
		await showcase.getByRole('button', { name: 'Cambiar el experimento' }).click();
		await page.waitForTimeout(800);
		const after = await surface.screenshot();
		expect(
			await changedPixels(before, after),
			`${scene} must change when the visitor acts`,
		).toBeGreaterThan(300);
	}
});

test('Demos lab-03 mobile controls remain visible in fullscreen', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await openDemos(page);
	await page.locator('app-demo-games app-panel-fullscreen .panel-shell__utility').click();
	const shell = page.locator('app-demo-games .panel-shell');
	await expect(shell).toHaveClass(/is-fallback-fullscreen/);
	const stage = page.locator('.demo-games__stage');
	const buttons = stage.locator('.demo-games__panel:not([hidden]) button:visible');
	const sizes = await buttons.evaluateAll((elements) => elements.map((element) => {
		const bounds = element.getBoundingClientRect();
		return { width: bounds.width, height: bounds.height };
	}));
	for (const size of sizes) {
		expect(size.width).toBeGreaterThanOrEqual(44);
		expect(size.height).toBeGreaterThanOrEqual(44);
	}
	await page.keyboard.press('Escape');
	await expect(shell).not.toHaveClass(/is-fallback-fullscreen/);
});

test('Demos lab-04 every showcase scene exposes a control the visitor drives', async ({ page }) => {
	test.setTimeout(180_000);
	await openDemos(page);
	const showcase = page.locator('app-demos-showcase');
	await showcase.scrollIntoViewIfNeeded();
	const scenes = ['depth', 'flow', 'signal', 'latency', 'particles', 'orbits'] as const;

	for (const scene of scenes) {
		await page.locator(`#showcase-tab-${scene}`).click();
		await page.waitForTimeout(400);
		const parameters = showcase.locator('.showcase__parameter');
		expect(
			await parameters.count(),
			`${scene} must expose a control`,
		).toBeGreaterThan(0);

		// Every control carries a name the visitor can read.
		const names = await parameters.evaluateAll((controls) =>
			controls.map((control) => {
				const label = control.querySelector('label, .showcase__parameter-name');
				const input = control.querySelector('input, button');
				const text = label?.textContent?.trim() ?? '';
				const aria = input?.getAttribute('aria-label')?.trim() ?? '';
				return text || aria;
			}),
		);
		for (const name of names) {
			expect(name.length, `${scene} must name its control`).toBeGreaterThan(0);
		}

		// The slider of the scene is reachable with the keyboard, and
		// moving it changes what the scene reports.
		const slider = parameters.locator('input[type="range"]').first();
		await expect(slider, `${scene} must expose a slider`).toHaveCount(1);
		await slider.focus();
		const readout = showcase.locator('.showcase__status strong');
		const before = await readout.textContent();
		await page.keyboard.press('ArrowRight');
		await expect(
			readout,
			`${scene} must report the control the visitor moved`,
		).not.toHaveText(before ?? '');
	}
});
