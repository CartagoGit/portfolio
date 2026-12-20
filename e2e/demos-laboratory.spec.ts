import { expect, type Locator, type Page, test } from '@playwright/test';
import {
	type ICompactGameId,
	openDemos as openDemosRoute,
	pressCompactGameAction,
	readCompactPhase,
	readStatusBar,
	readStatusBarState,
	readStatusBarValue,
	selectCompactGame,
} from './game.helper';

/**
 * Opens the Demos route and brings the whole page into view.
 *
 * The harness opens the route and walks it to its end, so every panel of the
 * route is mounted, and the showcase is asserted here because the four
 * showcase specs need it.
 */
async function openDemos(page: Page): Promise<void> {
	await openDemosRoute(page);
	await expect(page.locator('app-demos-showcase')).toBeVisible();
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

/*
 * The eight compact games.
 *
 * The games are proved the same way: the action of the header starts the
 * game, the game is played to its end with the game's own controls, the
 * read-out of the header is compared with the state the game computes, and
 * the action of the header starts the game over.
 */

/** The state the header publishes while a game waits for the visitor. */
const READY_STATE = 'Listo para jugar';
/** The state the header publishes while a game is being played. */
const RUNNING_STATE = 'Partida en curso';
/** The state the header publishes when a game is over and won. */
const WON_STATE = 'Victoria';
/** The state the header publishes when a game is over and lost. */
const LOST_STATE = 'Fin de la partida';
/** The state the header publishes when the dice are on the table. */
const ROLLED_STATE = 'Gol';
/** The targets a reflex round holds. */
const REFLEX_TARGETS = 10;
/** The choices a colour round holds. */
const COLOR_CHOICES = 5;
/** The cards a memory board holds. */
const MEMORY_CARDS = 12;
/** The attempts a guess holds. */
const GUESS_ATTEMPTS = 7;
/** The touch floor every control of a game keeps. */
const TOUCH_FLOOR = 44;

/** One value the header has to publish, by the index of the stat. */
interface IExpectedValue {
	readonly index: number;
	readonly value: string | RegExp;
}

/**
 * One of the eight compact games, and how it is played to its end.
 *
 * The cases are built by a factory, so the readings a game collects while it
 * is played belong to the spec that plays it.
 */
interface ICompactGameCase {
	/** The id the tab strip publishes for the game. */
	readonly id: ICompactGameId;
	/**
	 * The phase the action of the header leaves the game in.
	 *
	 * Four of the games begin on the action of the header and four begin on
	 * their own controls, so the action leaves the first four in 'running'
	 * and the last four in a fresh 'ready'.
	 */
	readonly startsIn: 'ready' | 'running';
	/** Plays the game to its end state with the game's own controls. */
	readonly play: (page: Page, game: Locator) => Promise<void>;
	/** Asserts that the game holds no progress any more. */
	readonly assertFresh: (page: Page, game: Locator) => Promise<void>;
	/**
	 * The state the game computes when it is over, read from the game's own
	 * DOM.
	 */
	readonly overState: (game: Locator) => Promise<string>;
	/**
	 * The values the header has to publish when the game is over: the index
	 * of the stat and the value the game computes for it.
	 */
	readonly overValues: (
		page: Page,
		game: Locator,
	) => Promise<readonly IExpectedValue[]>;
}

/** Reads the text of a node, with its whitespace collapsed. */
function normalize(text: string | null): string {
	return (text ?? '').replace(/\s+/g, ' ').trim();
}

/**
 * Reads the state a game publishes in its own status line.
 *
 * Every compact game publishes the state of the moment in the line it shows
 * under its own board, and the header publishes the same state next to the
 * title, so the two are read the same way.
 */
async function readOwnState(
	game: Locator,
	id: ICompactGameId,
): Promise<string> {
	const status = game.locator(`.${id}-game__status`);
	const line = normalize(await status.textContent());
	const detail = normalize(await status.locator('strong').textContent());
	if (detail && line.startsWith(detail)) return detail;
	return (line.replace(detail, '').split('·')[0] ?? '').trim();
}

/**
 * Reads the goal a game is played to, which the header publishes first.
 *
 * The tap game and the dice count their rounds, and both write the goal in
 * the first value of the read-out.
 */
async function readGoal(page: Page): Promise<number> {
	const value = await readStatusBarValue(page, 0);
	const goal = Number.parseInt(value.split('/')[1] ?? '', 10);
	return Number.isNaN(goal) ? 0 : goal;
}

/**
 * The eight compact games, and how each one of them is played to its end.
 *
 * Every game is played with its own controls, the read-out of the header is
 * compared with what the game computed, and the state the game publishes in
 * its own DOM is compared with the header too.
 */
function compactGameCases(): readonly ICompactGameCase[] {
	let reflexHits = 0;
	let memoryMoves = 0;
	let tapGoal = 0;
	return [
		{
			id: 'reflex',
			startsIn: 'running',
			play: async (page, game) => {
				const score = page
					.locator('app-demo-games .game-status__stat b')
					.first();
				for (let hit = 1; hit <= REFLEX_TARGETS; hit += 1) {
					await game
						.locator('.reflex-game__grid button.is-target')
						.click();
					await expect(score).toHaveText(`${hit} / ${REFLEX_TARGETS}`);
				}
				reflexHits = REFLEX_TARGETS;
				await expect(game.locator('.reflex-game')).toHaveAttribute(
					'data-phase',
					'result',
				);
			},
			assertFresh: async (page) => {
				await expect(
					page.locator('app-demo-games .game-status__stat b').first(),
				).toHaveText(`0 / ${REFLEX_TARGETS}`);
			},
			overState: async () => WON_STATE,
			overValues: async () => [
				{ index: 0, value: `${reflexHits} / ${REFLEX_TARGETS}` },
				{ index: 2, value: '0' },
				{ index: 3, value: WON_STATE },
			],
		},
		{
			id: 'reaction',
			startsIn: 'running',
			play: async (page, game) => {
				const surface = game.locator('.reaction-game__surface');
				await expect(surface).toHaveAttribute('data-cue', 'go', {
					timeout: 20_000,
				});
				await surface.click();
				await expect(game.locator('.reaction-game')).toHaveAttribute(
					'data-phase',
					'result',
				);
			},
			assertFresh: async (page, game) => {
				await expect(
					game.locator('.reaction-game__surface'),
				).toHaveAttribute('data-cue', /waiting|go/);
				await expect(
					game.locator('.reaction-game__status strong'),
				).toHaveText('—');
			},
			overState: async (game) => {
				const cue = await game
					.locator('.reaction-game__surface')
					.getAttribute('data-cue');
				return cue === 'complete' ? WON_STATE : LOST_STATE;
			},
			overValues: async (page, game) => [
				{
					index: 1,
					value: normalize(
						await game
							.locator('.reaction-game__status strong')
							.textContent(),
					),
				},
				{ index: 2, value: WON_STATE },
			],
		},
		{
			id: 'memory',
			startsIn: 'ready',
			play: async (page, game) => {
				const cards = game.locator('.memory-game__grid button');
				const open = game.locator('.memory-game__grid button.is-open');
				const seen = new Map<number, number[]>();
				const reveal = async (index: number): Promise<number> => {
					await cards.nth(index).click();
					// The card shows its value while it is open, and the pair
					// closes on its own a moment later.
					const span = cards.nth(index).locator('span');
					await expect(span).toHaveText(/[1-6]/);
					return Number.parseInt(normalize(await span.textContent()), 10);
				};
				for (let index = 0; index < MEMORY_CARDS; index += 2) {
					const first = await reveal(index);
					const second = await reveal(index + 1);
					const known = seen.get(first) ?? [];
					known.push(index);
					seen.set(first, known);
					const other = seen.get(second) ?? [];
					other.push(index + 1);
					seen.set(second, other);
					memoryMoves += 1;
					await expect(open).toHaveCount(0);
				}
				for (const indexes of seen.values()) {
					const first = indexes[0];
					const second = indexes[1];
					if (first === undefined || second === undefined) continue;
					const classes =
						(await cards.nth(first).getAttribute('class')) ?? '';
					if (classes.includes('is-matched')) continue;
					await reveal(first);
					await reveal(second);
					memoryMoves += 1;
					await expect(open).toHaveCount(0);
				}
				await expect(game.locator('.memory-game')).toHaveAttribute(
					'data-phase',
					'result',
				);
			},
			assertFresh: async (page, game) => {
				await expect(
					page.locator('app-demo-games .game-status__stat b').first(),
				).toHaveText('0');
				await expect(
					game.locator('.memory-game__grid button.is-matched'),
				).toHaveCount(0);
			},
			overState: async () => WON_STATE,
			overValues: async () => [
				{ index: 0, value: String(memoryMoves) },
				{ index: 1, value: '6 / 6' },
				{ index: 2, value: String(memoryMoves) },
				{ index: 3, value: WON_STATE },
			],
		},
		{
			id: 'dice',
			startsIn: 'ready',
			play: async (page, game) => {
				await game.locator('.dice-game__die').click();
				await expect(game.locator('.dice-game')).toHaveAttribute(
					'data-phase',
					'result',
				);
			},
			assertFresh: async (page, game) => {
				await expect(
					page.locator('app-demo-games .game-status__stat b').first(),
				).toHaveText('0');
				await expect(
					game.locator('.dice-game__history span'),
				).toHaveCount(0);
			},
			overState: async () => ROLLED_STATE,
			overValues: async (page, game) => {
				const value = normalize(
					await game.locator('.dice-game__status strong').textContent(),
				);
				return [
					{ index: 0, value: '1' },
					{ index: 1, value: `${value}.0` },
					{ index: 2, value: ROLLED_STATE },
				];
			},
		},
		{
			id: 'rps',
			startsIn: 'ready',
			play: async (page, game) => {
				await game.locator('.rps-game__choices button').first().click();
				await expect(game.locator('.rps-game')).toHaveAttribute(
					'data-phase',
					'result',
				);
			},
			assertFresh: async (page) => {
				await expect(
					page.locator('app-demo-games .game-status__stat b').first(),
				).toHaveText('0');
				await expect(
					page.locator('app-demo-games .game-status__stat b').nth(1),
				).toHaveText('0');
			},
			overState: async (game) => {
				const line = normalize(
					await game.locator('.rps-game__status').textContent(),
				);
				return line.includes('Gana el ordenador.') ? LOST_STATE : WON_STATE;
			},
			overValues: async (page, game) => {
				const line = normalize(
					await game.locator('.rps-game__status').textContent(),
				);
				const lost = line.includes('Gana el ordenador.');
				const drawn = line.includes('Empate.');
				return [
					{ index: 0, value: lost || drawn ? '0' : '1' },
					{ index: 2, value: lost ? '1 / 0' : drawn ? '0 / 1' : '0 / 0' },
					{ index: 3, value: lost ? LOST_STATE : WON_STATE },
				];
			},
		},
		{
			id: 'color',
			startsIn: 'running',
			play: async (page, game) => {
				const options = game.locator('.color-game__options button');
				for (let round = 1; round <= COLOR_CHOICES; round += 1) {
					const target = await game
						.locator('.color-game__target')
						.evaluate((element) =>
							getComputedStyle(element)
								.getPropertyValue('--target-color')
								.trim(),
						);
					const index = await options.evaluateAll(
						(buttons, color) =>
							buttons.findIndex(
								(button) =>
									getComputedStyle(button)
										.getPropertyValue('--choice-color')
										.trim() === color,
							),
						target,
					);
					expect(
						index,
						`the colour of the round ${round} must be on the board`,
					).toBeGreaterThanOrEqual(0);
					await options.nth(index).click();
					await expect(
						game.locator('.color-game__status'),
					).toContainText('Acertado.');
				}
				await expect(game.locator('.color-game')).toHaveAttribute(
					'data-phase',
					'result',
				);
			},
			assertFresh: async (page) => {
				await expect(
					page.locator('app-demo-games .game-status__stat b').first(),
				).toHaveText(`0 / ${COLOR_CHOICES}`);
			},
			overState: async () => WON_STATE,
			overValues: async () => [
				{ index: 0, value: `${COLOR_CHOICES} / ${COLOR_CHOICES}` },
				{ index: 1, value: String(COLOR_CHOICES) },
				{ index: 3, value: WON_STATE },
			],
		},
		{
			id: 'tap',
			startsIn: 'running',
			play: async (page, game) => {
				tapGoal = await readGoal(page);
				for (let tap = 1; tap <= tapGoal; tap += 1) {
					await game.locator('.tap-game__board > button').click();
				}
				await expect(
					game.locator('.tap-game__board > button i'),
				).toHaveAttribute('style', /--tap-progress:\s*100/);
				await expect(game.locator('.tap-game')).toHaveAttribute(
					'data-phase',
					'result',
				);
			},
			assertFresh: async (page) => {
				await expect(
					page.locator('app-demo-games .game-status__stat b').first(),
				).toHaveText(/^0 \/ \d+$/);
			},
			overState: async () => WON_STATE,
			overValues: async () => [
				{ index: 0, value: `${tapGoal} / ${tapGoal}` },
				{ index: 3, value: WON_STATE },
			],
		},
		{
			id: 'guess',
			startsIn: 'ready',
			play: async (page, game) => {
				const attempts = page
					.locator('app-demo-games .game-status__stat b')
					.first();
				for (let attempt = 1; attempt <= GUESS_ATTEMPTS; attempt += 1) {
					const range = await readStatusBarValue(page, 1);
					const bounds = range.match(/\d+/g)?.map(Number) ?? [1, 50];
					const low = bounds[0] ?? 1;
					const high = bounds[1] ?? 50;
					await game
						.locator('input')
						.fill(String(Math.floor((low + high) / 2)));
					await game.locator('button[type="submit"]').click();
					await expect(attempts).toHaveText(
						`${attempt} / ${GUESS_ATTEMPTS}`,
					);
					const phase = await game
						.locator('.guess-game')
						.getAttribute('data-phase');
					if (phase === 'result') break;
				}
				await expect(game.locator('.guess-game')).toHaveAttribute(
					'data-phase',
					'result',
				);
			},
			assertFresh: async (page) => {
				await expect(
					page.locator('app-demo-games .game-status__stat b').first(),
				).toHaveText(`0 / ${GUESS_ATTEMPTS}`);
			},
			overState: async (game) => {
				const state = await game
					.locator('.guess-game__feedback')
					.getAttribute('data-state');
				return state === 'correct' ? WON_STATE : LOST_STATE;
			},
			overValues: async (page, game) => {
				const feedback = normalize(
					await game.locator('.guess-game__feedback').textContent(),
				);
				const remaining = Number.parseInt(
					feedback.match(/(\d+)\s*\/\s*7\s*$/)?.[1] ?? '0',
					10,
				);
				return [
					{
						index: 0,
						value: `${GUESS_ATTEMPTS - remaining} / ${GUESS_ATTEMPTS}`,
					},
					{ index: 2, value: WON_STATE },
				];
			},
		},
	];
}

test('Demos lab-05 every compact game is played to its end and the header starts it and starts it over', async ({ page }) => {
	test.setTimeout(240_000);
	await openDemos(page);
	for (const gameCase of compactGameCases()) {
		const game = await selectCompactGame(page, gameCase.id);
		// The game waits for the visitor.
		expect(
			await readCompactPhase(game),
			`${gameCase.id} waits for the visitor`,
		).toBe('ready');
		expect(
			await readStatusBarState(page),
			`${gameCase.id} says so in the header`,
		).toBe(READY_STATE);
		// The action of the header starts the game.
		await pressCompactGameAction(page);
		expect(
			await readCompactPhase(game),
			`${gameCase.id} starts on the action of the header`,
		).toBe(gameCase.startsIn);
		expect(
			await readStatusBarState(page),
			`${gameCase.id} says so in the header`,
		).toBe(gameCase.startsIn === 'running' ? RUNNING_STATE : READY_STATE);
		// The game is played to its end with its own controls.
		await gameCase.play(page, game);
		expect(
			await readCompactPhase(game),
			`${gameCase.id} reaches its end`,
		).toBe('result');
		// The action of the header starts it over.
		await pressCompactGameAction(page);
		expect(
			await readCompactPhase(game),
			`${gameCase.id} starts over`,
		).toBe(gameCase.startsIn);
		await gameCase.assertFresh(page, game);
		// And the game is played to its end again.
		await gameCase.play(page, game);
		expect(
			await readCompactPhase(game),
			`${gameCase.id} reaches its end again`,
		).toBe('result');
	}
});

test('Demos lab-06 the read-out of the header is the state every game computes', async ({ page }) => {
	test.setTimeout(240_000);
	await openDemos(page);
	for (const gameCase of compactGameCases()) {
		const game = await selectCompactGame(page, gameCase.id);
		await pressCompactGameAction(page);
		await gameCase.play(page, game);
		expect(
			await readCompactPhase(game),
			`${gameCase.id} reaches its end`,
		).toBe('result');
		// The read-out of the header is the state the game computes.
		const state = await gameCase.overState(game);
		expect(
			await readStatusBarState(page),
			`${gameCase.id} publishes the state it computed`,
		).toBe(state);
		// The game's own DOM agrees with the header.
		expect(
			await readOwnState(game, gameCase.id),
			`${gameCase.id} agrees with the header`,
		).toBe(state);
		// And the rest of the read-out is what the game computed.
		const values = (await readStatusBar(page)).map((stat) => stat.value);
		for (const expected of await gameCase.overValues(page, game)) {
			const actual = values[expected.index] ?? '';
			if (expected.value instanceof RegExp) {
				expect(
					actual,
					`${gameCase.id} publishes its stat ${expected.index}`,
				).toMatch(expected.value);
			} else {
				expect(
					actual,
					`${gameCase.id} publishes its stat ${expected.index}`,
				).toBe(expected.value);
			}
		}
	}
});

test('Demos lab-07 every compact game stays contained at 390 px with 44 px controls', async ({ page }) => {
	test.setTimeout(240_000);
	await page.setViewportSize({ width: 390, height: 844 });
	await openDemos(page);
	for (const gameCase of compactGameCases()) {
		const game = await selectCompactGame(page, gameCase.id);
		// The route does not overflow the viewport.
		const overflow = await page.evaluate(
			() =>
				document.documentElement.scrollWidth -
				document.documentElement.clientWidth,
		);
		expect(
			overflow,
			`${gameCase.id} must not overflow the viewport`,
		).toBeLessThanOrEqual(0);
		// The game stays inside its own panel.
		const contained = await game.evaluate(
			(element) => element.scrollWidth - element.clientWidth,
		);
		expect(
			contained,
			`${gameCase.id} must stay inside its panel`,
		).toBeLessThanOrEqual(0);
		// Every control of the game is at least 44 px.
		const controls = game.locator('button:visible, input:visible');
		const sizes = await controls.evaluateAll((elements) =>
			elements.map((element) => {
				const bounds = element.getBoundingClientRect();
				return { width: bounds.width, height: bounds.height };
			}),
		);
		expect(
			sizes.length,
			`${gameCase.id} must expose a control`,
		).toBeGreaterThan(0);
		for (const size of sizes) {
			expect(
				size.width,
				`${gameCase.id} keeps its controls 44 px wide`,
			).toBeGreaterThanOrEqual(TOUCH_FLOOR);
			expect(
				size.height,
				`${gameCase.id} keeps its controls 44 px tall`,
			).toBeGreaterThanOrEqual(TOUCH_FLOOR);
		}
		// The action of the header is a control of the game too.
		const action = page.locator('app-demo-games .game-status__action');
		await expect(action, `${gameCase.id} keeps the action of the header`).toBeVisible();
		const actionSize = await action.evaluate((element) => {
			const bounds = element.getBoundingClientRect();
			return { width: bounds.width, height: bounds.height };
		});
		expect(
			actionSize.width,
			`${gameCase.id} keeps the action of the header 44 px wide`,
		).toBeGreaterThanOrEqual(TOUCH_FLOOR);
		expect(
			actionSize.height,
			`${gameCase.id} keeps the action of the header 44 px tall`,
		).toBeGreaterThanOrEqual(TOUCH_FLOOR);
	}
});
