import { expect, type Locator, type Page, test } from '@playwright/test';

const GAME_TABS = ['runner', 'shooter', 'lanes', 'penalty', 'rpg', 'maze'] as const;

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
	await expect(page.locator('app-arcade-games')).toBeVisible();
}

async function selectGame(page: Page, id: (typeof GAME_TABS)[number]): Promise<void> {
	await page.locator(`#arcade-tab-${id}`).click();
	await expect(page.locator('.arcade-games__stage')).toHaveAttribute('data-arcade-game', id);
}

async function startGame(game: Locator): Promise<void> {
	await game.locator('[data-arcade-action="start"]').click();
	await expect(game).toHaveAttribute('data-game-state', 'running');
	await expect(game.locator('[arcade-stage]')).toBeFocused();
}

test('Arcade-01 six real games accept and score player actions', async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 900 });
	await openDemos(page);
	await expect(page.locator('.arcade-games__tabs [role="tab"]')).toHaveCount(6);

	const runner = page.locator('app-runner-game');
	await startGame(runner);
	await runner.locator('.runner-game__controls button').click();
	await expect.poll(() => runner.locator('.runner-game__player').evaluate((element) => getComputedStyle(element).transform)).not.toBe('none');

	await selectGame(page, 'shooter');
	const shooter = page.locator('app-shooter-game');
	await startGame(shooter);
	await shooter.locator('.shooter-game__controls button').click();
	await expect(shooter.locator('.shooter-game__readout')).toContainText('1');

	await selectGame(page, 'lanes');
	const lanes = page.locator('app-lane-rush-game');
	await startGame(lanes);
	const beforeLane = await lanes.locator('.lane-rush-game__player').evaluate((element) => (element as HTMLElement).style.left);
	await lanes.locator('.lane-rush-game__controls button').last().click();
	await expect.poll(() => lanes.locator('.lane-rush-game__player').evaluate((element) => (element as HTMLElement).style.left)).not.toBe(beforeLane);

	await selectGame(page, 'penalty');
	const penalty = page.locator('app-penalty-game');
	await startGame(penalty);
	await penalty.locator('.penalty-game__zone').first().click();
	await penalty.locator('.penalty-game__controls button').click();
	await expect(penalty.locator('[data-hud-lives]')).toHaveText('4');
	await expect(penalty.locator('.penalty-game__stage')).toHaveAttribute('data-result', /goal|saved/);

	await selectGame(page, 'rpg');
	const rpg = page.locator('app-rpg-battle-game');
	await startGame(rpg);
	const enemyBefore = await rpg.locator('.rpg-battle-game__fighter--enemy small').textContent();
	await rpg.locator('.rpg-battle-game__controls button').first().click();
	await expect(rpg.locator('.rpg-battle-game__fighter--enemy small')).not.toHaveText(enemyBefore ?? '');

	await selectGame(page, 'maze');
	const maze = page.locator('app-maze-collector-game');
	await startGame(maze);
	const playerIndex = () => maze.locator('.maze-collector-game__cell').evaluateAll((cells) => cells.findIndex((cell) => cell.querySelector('.maze-collector-game__player')));
	const beforeMove = await playerIndex();
	await page.keyboard.press('ArrowRight');
	await expect.poll(playerIndex).not.toBe(beforeMove);
});

test('Arcade-02 mobile fullscreen keeps all six control sets usable', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await openDemos(page);
	const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
	expect(overflow).toBeLessThanOrEqual(0);

	await page.locator('app-arcade-games app-panel-fullscreen .panel-shell__utility').click();
	const arcade = page.locator('app-arcade-games .panel-shell');
	await expect(arcade).toHaveClass(/is-fallback-fullscreen/);
	for (const id of GAME_TABS) {
		await selectGame(page, id);
		const game = arcade.locator(`[data-arcade-game="${id}"] > *`).first();
		await game.locator('[data-arcade-action="start"]').click();
		await expect(game.locator('[arcade-stage]')).toBeFocused();
		const controls = game.locator('[arcade-actions] button:visible');
		if (await controls.count()) {
			const sizes = await controls.evaluateAll((buttons) => buttons.map((button) => {
				const bounds = button.getBoundingClientRect();
				return { width: bounds.width, height: bounds.height };
			}));
			for (const size of sizes) {
				expect(size.width).toBeGreaterThanOrEqual(44);
				expect(size.height).toBeGreaterThanOrEqual(44);
			}
		}
		await game.locator('[data-arcade-action="reset"]').click();
	}
	await page.keyboard.press('Escape');
	await expect(arcade).not.toHaveClass(/is-fallback-fullscreen/);
});

interface IMazeCellBox {
	readonly x: number;
	readonly y: number;
	readonly width: number;
	readonly height: number;
}

/**
 * The geometry of the board, read from the DOM.
 *
 * The cells come back in the order the grid paints them, so the first one
 * is the top-left corner and the tenth is the first cell of the second row.
 */
async function mazeCells(page: Page): Promise<readonly IMazeCellBox[]> {
	return page.locator('.maze-collector-game__cell').evaluateAll((cells) =>
		cells.map((cell) => {
			const bounds = cell.getBoundingClientRect();
			return {
				x: bounds.x,
				y: bounds.y,
				width: bounds.width,
				height: bounds.height,
			};
		})
	);
}

function overlappingCells(cells: readonly IMazeCellBox[]): number {
	let overlaps = 0;
	for (let first = 0; first < cells.length; first += 1) {
		for (let second = first + 1; second < cells.length; second += 1) {
			const a = cells[first];
			const b = cells[second];
			if (!a || !b) continue;
			const sharesX = a.x < b.x + b.width && b.x < a.x + a.width;
			const sharesY = a.y < b.y + b.height && b.y < a.y + a.height;
			if (sharesX && sharesY) overlaps += 1;
		}
	}
	return overlaps;
}

test('Arcade-03 the maze keeps a constant grid at every width', async ({ page }) => {
	test.setTimeout(180_000);
	for (const viewport of [
		{ width: 1280, height: 900 },
		{ width: 390, height: 844 },
		{ width: 320, height: 640 },
	]) {
		await page.setViewportSize(viewport);
		await openDemos(page);
		await selectGame(page, 'maze');
		const maze = page.locator('app-maze-collector-game');
		await expect(maze.locator('.maze-collector-game__cell')).toHaveCount(63);

		const cells = await mazeCells(page);
		const first = cells[0];
		expect(first).toBeDefined();
		for (const cell of cells) {
			expect(Math.abs(cell.width - (first?.width ?? 0))).toBeLessThanOrEqual(1);
			expect(Math.abs(cell.height - (first?.height ?? 0))).toBeLessThanOrEqual(1);
		}
		expect(overlappingCells(cells)).toBe(0);

		const playerInside = await maze
			.locator('.maze-collector-game__player')
			.evaluate((player) => {
				const cell = player.closest('.maze-collector-game__cell');
				if (!cell) return false;
				const figure = player.getBoundingClientRect();
				const bounds = cell.getBoundingClientRect();
				return (
					figure.x >= bounds.x - 1 &&
					figure.x <= bounds.x + bounds.width + 1 &&
					figure.y >= bounds.y - 1 &&
					figure.y <= bounds.y + bounds.height + 1
				);
			});
		expect(playerInside).toBe(true);
	}
});
