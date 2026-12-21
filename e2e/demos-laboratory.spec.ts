import { expect, type Locator, type Page, test } from '@playwright/test';
import {
	type ICompactGameId,
	type ICompactPhase,
	openDemos as openDemosRoute,
	pressCompactGameAction,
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
	// The game counts a hit only while it runs, so the wait for the phase
	// is the wait for the board to accept the click.
	await expectCompactPhase(reflex, {
		phase: 'running',
		message: 'the reflex game runs after the action of the header',
	});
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
	const firstCard = memory.locator('.memory-game__grid button').nth(0);
	await firstCard.click();
	// The game publishes in the label of a card that it is open, so the wait
	// is the wait for the click to have been taken.
	await expect(firstCard).toHaveAttribute('aria-label', MEMORY_OPEN_LABEL, {
		timeout: READ_TIMEOUT,
	});
	await memory.locator('.memory-game__grid button').nth(1).click();
	// The move the game counted is published in the read-out of the header.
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
	// The action of the header picks the colour of the round, so the wait
	// for the phase is the wait for the colour to be the one of the round.
	await expectCompactPhase(color, {
		phase: 'running',
		message: 'the colour game runs after the action of the header',
	});
	const targetColor = await color.locator('.color-game__target').evaluate((element) => getComputedStyle(element).getPropertyValue('--target-color').trim());
	const choiceIndex = await color.locator('.color-game__options button').evaluateAll((buttons, colorValue) => buttons.findIndex((button) => getComputedStyle(button).getPropertyValue('--choice-color').trim() === colorValue), targetColor);
	await color.locator('.color-game__options button').nth(choiceIndex).click();
	await expect(
		page.locator('app-demo-games .game-status__stat b').first(),
	).toContainText('1 /');

	await page.locator('#demo-tab-tap').click();
	const tap = page.locator('app-tap-game');
	await tap.locator('.tap-game__board > button').click();
	// The first tap starts the game, and the game publishes its phase.
	await expect(tap.locator('[data-phase]').first()).toHaveAttribute(
		'data-phase',
		'running',
	);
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

test('Demos lab-02 the flow of the showcase can be held and let go', async ({ page }) => {
		await openDemos(page);
		await page.locator('#showcase-tab-flow').click();
		const flow = page.locator('.showcase__flow');
		const pause = page.locator('.showcase__pause');

		// The flow runs until the control holds it.
		await expect(flow).not.toHaveAttribute('data-paused', 'true');
		await expect(pause).toHaveAttribute('aria-pressed', 'false');
		await expect(pause).toHaveText('Pausar');

		await pause.click();
		await expect(flow).toHaveAttribute('data-paused', 'true');
		await expect(pause).toHaveAttribute('aria-pressed', 'true');
		await expect(pause).toHaveText('Continuar');

		// The motion is really held: the animation of the paths is paused.
		const held = await flow
			.locator('path')
			.first()
			.evaluate((node) => getComputedStyle(node).animationPlayState);
		expect(held).toBe('paused');

		// And it goes on again from the same place.
		await pause.click();
		await expect(flow).not.toHaveAttribute('data-paused', 'true');
		await expect(pause).toHaveAttribute('aria-pressed', 'false');
		const running = await flow
			.locator('path')
			.first()
			.evaluate((node) => getComputedStyle(node).animationPlayState);
		expect(running).toBe('running');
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
/**
 * The label a memory card publishes while it is open.
 *
 * The game writes in the label of a card that it is open and the value it
 * holds, so the label is the state the game keeps, and it is what the play
 * waits for after a click.
 */
const MEMORY_OPEN_LABEL = /^Carta abierta (\d)$/;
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
 * How long a waiting read waits for the page to publish what it asserts.
 *
 * The page publishes its state through Angular, so a value read right after
 * an action can still be the one the action replaced. Every read that
 * follows an action waits for the page to publish the new value, with this
 * deadline, and it fails with the name of the wait when the deadline passes.
 */
const READ_TIMEOUT = 15_000;

/** A phase a compact game has to publish, and the name of the wait. */
interface IExpectedPhase {
	/** The phase the game has to publish. */
	readonly phase: ICompactPhase;
	/** The name of the wait, written in the failure. */
	readonly message: string;
}

/** A value the header has to publish, and the name of the wait. */
interface IExpectedText {
	/** The value the header has to publish. */
	readonly value: string | RegExp;
	/** The name of the wait, written in the failure. */
	readonly message: string;
}

/** A value of the read-out of the header, by its position. */
interface IExpectedStat extends IExpectedText {
	/** The position of the value in the read-out of the header. */
	readonly index: number;
}

/** A pattern a value has to match, and the name of the wait. */
interface IWaitedValue {
	/** The pattern the value has to match. */
	readonly pattern: RegExp;
	/** The name of the wait, written in the failure. */
	readonly message: string;
}

/** A pattern a value of the read-out of the header has to match. */
interface IWaitedStat extends IWaitedValue {
	/** The position of the value in the read-out of the header. */
	readonly index: number;
}

/** The state a game has to publish in its own status line. */
interface IExpectedState {
	/** The game whose own status line is read. */
	readonly id: ICompactGameId;
	/** The state the game has to publish. */
	readonly state: string;
	/** The name of the wait, written in the failure. */
	readonly message: string;
}

/**
 * Waits for a compact game to publish a phase.
 *
 * The phase is an attribute of the game, so the wait is the attribute
 * assertion of Playwright, which repeats itself until the deadline passes.
 */
async function expectCompactPhase(
	game: Locator,
	expected: IExpectedPhase,
): Promise<void> {
	await expect(
		game.locator('[data-phase]').first(),
		expected.message,
	).toHaveAttribute('data-phase', expected.phase, { timeout: READ_TIMEOUT });
}

/**
 * The locator of a value of the read-out of the header, by its position.
 */
function statusBarValue(page: Page, index: number): Locator {
	return page.locator('app-demo-games .game-status__stat b').nth(index);
}

/**
 * The locator of the state of the read-out of the header, its last value.
 */
function statusBarState(page: Page): Locator {
	return page.locator('app-demo-games .game-status__stat b').last();
}

/**
 * Waits for a value of the read-out of the header to publish what it holds.
 *
 * A string is matched with the assertion of Playwright, which normalizes the
 * whitespace of the text, and a pattern is matched against the trimmed text,
 * because the page writes the value with the whitespace of its template.
 */
async function expectText(
	value: Locator,
	expected: IExpectedText,
): Promise<void> {
	if (expected.value instanceof RegExp) {
		await waitText(value, {
			pattern: expected.value,
			message: expected.message,
		});
		return;
	}
	await expect(value, expected.message).toHaveText(expected.value, {
		timeout: READ_TIMEOUT,
	});
}

/**
 * Waits for a value to match a pattern and reads it.
 *
 * The read is repeated until the value matches the pattern, so a value the
 * page has not published yet is never read as if it were published. The
 * wait fails with the name of the wait when the deadline passes.
 */
async function waitText(
	value: Locator,
	expected: IWaitedValue,
): Promise<string> {
	let text = '';
	await expect
		.poll(
			async () => {
				text = ((await value.textContent()) ?? '').trim();
				return expected.pattern.test(text);
			},
			{ timeout: READ_TIMEOUT, message: expected.message },
		)
		.toBe(true);
	return text;
}

/**
 * Waits for the read-out of the header to publish a value.
 */
async function expectStatusBarValue(
	page: Page,
	expected: IExpectedStat,
): Promise<void> {
	await expectText(statusBarValue(page, expected.index), expected);
}

/**
 * Waits for the state of the read-out of the header, which is its last value.
 */
async function expectStatusBarState(
	page: Page,
	expected: IExpectedText,
): Promise<void> {
	await expectText(statusBarState(page), expected);
}

/**
 * Waits for a value of the read-out of the header and reads it.
 */
async function waitStatusBarValue(
	page: Page,
	expected: IWaitedStat,
): Promise<string> {
	return await waitText(statusBarValue(page, expected.index), {
		pattern: expected.pattern,
		message: expected.message,
	});
}

/**
 * Waits for a game to publish a state in its own status line.
 */
async function expectOwnState(
	game: Locator,
	expected: IExpectedState,
): Promise<void> {
	await expect
		.poll(async () => await readOwnState(game, expected.id), {
			timeout: READ_TIMEOUT,
			message: expected.message,
		})
		.toBe(expected.state);
}

/**
 * Reads how much the document overflows its viewport.
 */
async function readOverflow(page: Page): Promise<number> {
	return await page.evaluate(
		() =>
			document.documentElement.scrollWidth -
			document.documentElement.clientWidth,
	);
}

/**
 * Reads the smallest side of a set of controls, in pixels.
 *
 * A control that is not laid out yet has no size, and a set with no control
 * at all reads zero, so the wait fails instead of passing by accident.
 */
async function readSmallestSide(
	controls: Locator,
	side: 'width' | 'height',
): Promise<number> {
	const sizes = await controls.evaluateAll(
		(elements, key) =>
			elements.map((element) => {
				const bounds = element.getBoundingClientRect();
				return key === 'width' ? bounds.width : bounds.height;
			}),
		side,
	);
	if (sizes.length === 0) return 0;
	return sizes.reduce(
		(smallest, size) => Math.min(smallest, size),
		Number.POSITIVE_INFINITY,
	);
}

/**
 * Reads one side of an element, in pixels.
 */
async function readSide(
	element: Locator,
	side: 'width' | 'height',
): Promise<number> {
	return await element.evaluate((node, key) => {
		const bounds = node.getBoundingClientRect();
		return key === 'width' ? bounds.width : bounds.height;
	}, side);
}

/**
 * Reads the goal a game is played to, which the header publishes first.
 *
 * The tap game counts its taps, and it writes the goal in the first value of
 * the read-out. The read waits for a fresh game, so the goal is never the
 * one of the round before, and it fails loudly when the header publishes no
 * goal at all.
 */
async function readGoal(page: Page): Promise<number> {
	const value = await waitStatusBarValue(page, {
		index: 0,
		pattern: /^0 \/ \d+$/,
		message: 'the tap game publishes the goal of the round',
	});
	const goal = Number.parseInt(value.split('/')[1]?.trim() ?? '', 10);
	if (Number.isNaN(goal) || goal <= 0) {
		throw new Error(`The tap game published an unreadable goal: ${value}`);
	}
	return goal;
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
				const matchedCards = game.locator(
					'.memory-game__grid button.is-matched',
				);
				const openCards = game.locator(
					'.memory-game__grid button.is-open',
				);
				const counted = page
					.locator('app-demo-games .game-status__stat b')
					.first();
				// The cards the game has matched, and the value it published
				// for every card the play opened.
				const matched = new Set<number>();
				const values = new Map<number, number>();

				/**
				 * Opens a card and reads the value the game publishes for it.
				 *
				 * The game writes in the label of a card that it is open and
				 * the value it holds, and it writes the value again in the
				 * label of a card it has matched, so the value is read from
				 * the page itself, in the browser, the moment the game
				 * publishes it: a card the game refuses to open never
				 * publishes a value, and the play fails instead of going on
				 * with a card the game did not open.
				 */
				const openCard = async (index: number): Promise<number> => {
					await cards.nth(index).click();
					const value = await page.evaluate(
						async ({
							position,
							deadline,
						}: {
							position: number;
							deadline: number;
						}) => {
							while (Date.now() < deadline) {
								const card = document.querySelectorAll(
									'app-memory-game .memory-game__grid button',
								)[position];
								const match = card
									? /^Carta (?:abierta|emparejada) (\d)$/.exec(
											card.getAttribute('aria-label') ?? '',
										)
									: null;
								if (match?.[1]) return Number(match[1]);
								await new Promise((resolve) => {
									setTimeout(resolve, 25);
								});
							}
							return null;
						},
						{ position: index, deadline: Date.now() + READ_TIMEOUT },
					);
					if (value === null) {
						throw new Error(
							`The memory game did not open the card ${index}`,
						);
					}
					values.set(index, value);
					return value;
				};

				/** The card the play has never opened. */
				const firstUnopened = (): number | undefined => {
					for (let index = 0; index < MEMORY_CARDS; index += 1) {
						if (!values.has(index) && !matched.has(index)) {
							return index;
						}
					}
					return undefined;
				};

				/** The card the play knows that holds a value. */
				const twinOf = (
					value: number,
					except: number,
				): number | undefined => {
					for (const [index, known] of values) {
						if (index === except) continue;
						if (known === value && !matched.has(index)) return index;
					}
					return undefined;
				};

				// The game is fresh: it has counted no move and it has
				// matched no card. The moves of the round are counted from
				// zero, because a round is played more than once.
				memoryMoves = 0;
				await expect(
					counted,
					'the memory game holds no move of the round before',
				).toHaveText('0', { timeout: READ_TIMEOUT });
				await expect(
					matchedCards,
					'the memory game has matched no card of the round before',
				).toHaveCount(0, { timeout: READ_TIMEOUT });

				while (matched.size < MEMORY_CARDS) {
					// The game has no pair open: the play never clicks a card
					// while the game waits to close one, so a click is never
					// swallowed by the guard of the game.
					await expect(
						openCards,
						'the memory game closes the pair it opened',
					).toHaveCount(0, { timeout: READ_TIMEOUT });
					const first = firstUnopened();
					if (first === undefined) break;
					// The first card of the pair is one the play never
					// opened.
					const value = await openCard(first);
					// The second card is the twin the play already knows,
					// when the value the card holds is one the play has
					// seen, and a card the play never opened otherwise.
					const second = twinOf(value, first) ?? firstUnopened();
					if (second === undefined) {
						throw new Error(
							`The memory game has no card left to pair with the card ${first}`,
						);
					}
					const other = await openCard(second);
					memoryMoves += 1;
					// The game counts a move when it forms the pair, so the
					// wait for the counter is the wait for the pair to have
					// been played.
					await expect(
						counted,
						'the memory game counts the move of the pair',
					).toHaveText(String(memoryMoves), { timeout: READ_TIMEOUT });
					if (value === other) {
						// The game publishes the match in the count of the
						// cards it matched, and it closes the pair with it.
						await expect(
							matchedCards,
							'the memory game matches the pair the play opened',
						).toHaveCount(matched.size + 2, { timeout: READ_TIMEOUT });
						matched.add(first);
						matched.add(second);
					}
				}
				// Every card has been opened: the cards the game has not
				// matched wait for their twin, and the play opens a twin
				// with the card that waits for it.
				const groups = new Map<number, number[]>();
				for (const [index, value] of values) {
					if (matched.has(index)) continue;
					const group = groups.get(value) ?? [];
					group.push(index);
					groups.set(value, group);
				}
				for (const group of groups.values()) {
					const first = group[0];
					const second = group[1];
					if (first === undefined || second === undefined) continue;
					await openCard(first);
					await openCard(second);
					memoryMoves += 1;
					await expect(
						counted,
						'the memory game counts the move of the pair',
					).toHaveText(String(memoryMoves), { timeout: READ_TIMEOUT });
					await expect(
						matchedCards,
						'the memory game matches the pair the play opened',
					).toHaveCount(matched.size + 2, { timeout: READ_TIMEOUT });
					matched.add(first);
					matched.add(second);
				}
				// The game matched the twelve cards of the board before it
				// ended.
				await expect(
					matchedCards,
					'the memory game matches the twelve cards of the board',
				).toHaveCount(MEMORY_CARDS, { timeout: READ_TIMEOUT });
				await expect(
					game.locator('.memory-game'),
					'the memory game reaches its end',
				).toHaveAttribute('data-phase', 'result', {
					timeout: READ_TIMEOUT,
				});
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
					/*
					 * The message of the board is transient: the next round replaces
					 * it as soon as it is answered. The round counter is not, so the
					 * assertion waits for the round to be counted.
					 */
					await expect
							.poll(async () => {
								const rounds = await page
										.locator('app-demo-games .game-status__stat b')
										.allTextContents();
								return (rounds[1] ?? '').trim();
							})
					.toBe(String(round));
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
					// The game publishes the taps of the round in the read-out
					// of the header, so the wait is the wait for the tap to
					// have been taken.
					await expect(
						page.locator('app-demo-games .game-status__stat b').first(),
					).toHaveText(`${tap} / ${tapGoal}`);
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
				await expectStatusBarValue(page, {
					index: 0,
					value: /^0 \/ \d+$/,
					message: 'the tap game holds no tap of the round before',
				});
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
					const range = await waitStatusBarValue(page, {
						index: 1,
						pattern: /^\d+—\d+$/,
						message: 'the guess game publishes the range of the secret',
					});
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
		await expectCompactPhase(game, {
			phase: 'ready',
			message: `${gameCase.id} waits for the visitor`,
		});
		await expectStatusBarState(page, {
			value: READY_STATE,
			message: `${gameCase.id} says so in the header`,
		});
		// The action of the header starts the game.
		await pressCompactGameAction(page);
		await expectCompactPhase(game, {
			phase: gameCase.startsIn,
			message: `${gameCase.id} starts on the action of the header`,
		});
		await expectStatusBarState(page, {
			value: gameCase.startsIn === 'running' ? RUNNING_STATE : READY_STATE,
			message: `${gameCase.id} says so in the header`,
		});
		// The game is played to its end with its own controls.
		await gameCase.play(page, game);
		await expectCompactPhase(game, {
			phase: 'result',
			message: `${gameCase.id} reaches its end`,
		});
		// The action of the header starts it over.
		await pressCompactGameAction(page);
		await expectCompactPhase(game, {
			phase: gameCase.startsIn,
			message: `${gameCase.id} starts over`,
		});
		await gameCase.assertFresh(page, game);
		// And the game is played to its end again.
		await gameCase.play(page, game);
		await expectCompactPhase(game, {
			phase: 'result',
			message: `${gameCase.id} reaches its end again`,
		});
	}
});

test('Demos lab-06 the read-out of the header is the state every game computes', async ({ page }) => {
	test.setTimeout(240_000);
	await openDemos(page);
	for (const gameCase of compactGameCases()) {
		const game = await selectCompactGame(page, gameCase.id);
		// The action of the header starts the game, and the wait for the
		// phase is the wait for the game to accept its own controls.
		await pressCompactGameAction(page);
		await expectCompactPhase(game, {
			phase: gameCase.startsIn,
			message: `${gameCase.id} starts on the action of the header`,
		});
		await gameCase.play(page, game);
		await expectCompactPhase(game, {
			phase: 'result',
			message: `${gameCase.id} reaches its end`,
		});
		// The read-out of the header is the state the game computes.
		const state = await gameCase.overState(game);
		await expectStatusBarState(page, {
			value: state,
			message: `${gameCase.id} publishes the state it computed`,
		});
		// The game's own DOM agrees with the header.
		await expectOwnState(game, {
			id: gameCase.id,
			state,
			message: `${gameCase.id} agrees with the header`,
		});
		// And the rest of the read-out is what the game computed.
		for (const expected of await gameCase.overValues(page, game)) {
			await expectStatusBarValue(page, {
				index: expected.index,
				value: expected.value,
				message: `${gameCase.id} publishes its stat ${expected.index}`,
			});
		}
	}
});

test('Demos lab-07 every compact game stays contained at 390 px with 44 px controls', async ({ page }) => {
	test.setTimeout(240_000);
	await page.setViewportSize({ width: 390, height: 844 });
	await openDemos(page);
	for (const gameCase of compactGameCases()) {
		const game = await selectCompactGame(page, gameCase.id);
		// The game is in view before it is measured.
		await expect(game).toBeVisible();
		// The route does not overflow the viewport.
		await expect
			.poll(async () => await readOverflow(page), {
				timeout: READ_TIMEOUT,
				message: `${gameCase.id} must not overflow the viewport`,
			})
			.toBeLessThanOrEqual(0);
		// The game stays inside its own panel.
		await expect
			.poll(
				async () =>
					await game.evaluate(
						(element) => element.scrollWidth - element.clientWidth,
					),
				{
					timeout: READ_TIMEOUT,
					message: `${gameCase.id} must stay inside its panel`,
				},
			)
			.toBeLessThanOrEqual(0);
		// Every control of the game is at least 44 px.
		const controls = game.locator('button:visible, input:visible');
		await expect
			.poll(async () => await controls.count(), {
				timeout: READ_TIMEOUT,
				message: `${gameCase.id} must expose a control`,
			})
			.toBeGreaterThan(0);
		await expect
			.poll(async () => await readSmallestSide(controls, 'width'), {
				timeout: READ_TIMEOUT,
				message: `${gameCase.id} keeps its controls 44 px wide`,
			})
			.toBeGreaterThanOrEqual(TOUCH_FLOOR);
		await expect
			.poll(async () => await readSmallestSide(controls, 'height'), {
				timeout: READ_TIMEOUT,
				message: `${gameCase.id} keeps its controls 44 px tall`,
			})
			.toBeGreaterThanOrEqual(TOUCH_FLOOR);
		// The action of the header is a control of the game too.
		const action = page.locator('app-demo-games .game-status__action');
		await expect(action, `${gameCase.id} keeps the action of the header`).toBeVisible();
		await expect
			.poll(async () => await readSide(action, 'width'), {
				timeout: READ_TIMEOUT,
				message: `${gameCase.id} keeps the action of the header 44 px wide`,
			})
			.toBeGreaterThanOrEqual(TOUCH_FLOOR);
		await expect
			.poll(async () => await readSide(action, 'height'), {
				timeout: READ_TIMEOUT,
				message: `${gameCase.id} keeps the action of the header 44 px tall`,
			})
			.toBeGreaterThanOrEqual(TOUCH_FLOOR);
	}
});
