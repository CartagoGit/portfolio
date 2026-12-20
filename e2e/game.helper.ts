import { expect, type Locator, type Page } from '@playwright/test';
import type {
	IArcadeGameId,
	IArcadePhase,
} from '../src/pages/demos/arcade/arcade.types';

/**
 * One harness for the games of the Demos route.
 *
 * Every spec that plays a game goes through here: the route is opened and
 * walked to its end, a game is chosen by the id its own tab publishes, the
 * game is driven with the keyboard or with the pointer, and the phase, the
 * score and the lives are read from the place the game publishes them. The
 * arcade games and the eight compact games answer in different places, so
 * each family has its own reader and both of them are here.
 */

/** The direction a player pushes on a control pad. */
export type IArcadeDirection = 'up' | 'down' | 'left' | 'right';

/** A key a player presses on an arcade game. */
export type IArcadeKey =
	| 'ArrowUp'
	| 'ArrowDown'
	| 'ArrowLeft'
	| 'ArrowRight'
	| 'Space'
	| 'Enter';

/**
 * The compact games the Demos route holds.
 *
 * The ids are the ones the tab strip publishes, so a spec switches a game
 * with the id the page itself uses.
 */
export type ICompactGameId =
	| 'reflex'
	| 'reaction'
	| 'memory'
	| 'dice'
	| 'rps'
	| 'color'
	| 'tap'
	| 'guess';

/**
 * The phase a compact game publishes.
 *
 * The eight compact games end in a result rather than in a win or a loss: a
 * reflex, a reaction, a memory, a dice, a rock-paper-scissors, a colour, a
 * tap and a guess each answer with a result of their own.
 */
export type ICompactPhase = 'ready' | 'running' | 'result';

/** Everything an arcade game publishes about itself. */
export interface IArcadeStatus {
	readonly phase: IArcadePhase;
	readonly score: number;
	readonly lives: number;
	readonly time: number;
	readonly status: string;
}

/** One value of the compact games' shared status bar. */
export interface IStatusBarStat {
	readonly label: string;
	readonly value: string;
}

/** A keyboard drive: the game that is played and the keys that are pressed. */
export interface IKeyboardDrive {
	readonly game: Locator;
	readonly keys: readonly IArcadeKey[];
}

/** The element each arcade game lives in. */
const ARCADE_GAME_HOSTS = {
	runner: 'app-runner-game',
	shooter: 'app-shooter-game',
	lanes: 'app-lane-rush-game',
	penalty: 'app-penalty-game',
	rpg: 'app-rpg-battle-game',
	maze: 'app-maze-collector-game',
} as const satisfies Record<IArcadeGameId, string>;

/** The element each compact game lives in. */
const COMPACT_GAME_HOSTS = {
	reflex: 'app-reflex-game',
	reaction: 'app-reaction-game',
	memory: 'app-memory-game',
	dice: 'app-dice-game',
	rps: 'app-rps-game',
	color: 'app-color-game',
	tap: 'app-tap-game',
	guess: 'app-guess-game',
} as const satisfies Record<ICompactGameId, string>;

/** The phases an arcade game reaches. */
const ARCADE_PHASES: readonly IArcadePhase[] = [
	'ready',
	'running',
	'won',
	'lost',
];

/** The phases a compact game reaches. */
const COMPACT_PHASES: readonly ICompactPhase[] = [
	'ready',
	'running',
	'result',
];

/**
 * Opens the Demos route and brings the whole page into view.
 *
 * The panels below the laboratory mount when they reach the viewport, so a
 * spec that never scrolls would be waiting for a panel that no visitor would
 * see either. The page is walked to its end, which is what a visitor does.
 */
export async function openDemos(page: Page): Promise<void> {
	await page.goto('/es/demos', { waitUntil: 'networkidle' });
	await expect(page.locator('html')).toHaveAttribute('lang', 'es');
	await walkToTheEnd(page);
	await expect(page.locator('app-arcade-games')).toBeVisible();
	await expect(page.locator('app-demo-games')).toBeVisible();
}

/**
 * Scrolls the page to its end the way a visitor does, one half viewport at a
 * time, reading the height again on every step because it grows as each
 * deferred panel mounts.
 */
export async function walkToTheEnd(page: Page): Promise<void> {
	const viewport = await page.evaluate(() => window.innerHeight);
	let height = await page.evaluate(() => document.body.scrollHeight);
	for (let top = 0; top <= height; top += Math.round(viewport / 2)) {
		await page.evaluate((y) => window.scrollTo(0, y), top);
		await page.waitForTimeout(250);
		height = await page.evaluate(() => document.body.scrollHeight);
	}
}

/**
 * Opens the arcade panel on a game and returns the element the game lives in.
 *
 * The tab is the way the page switches games, so the id of the game is the
 * id of its tab.
 */
export async function selectArcadeGame(
	page: Page,
	id: IArcadeGameId,
): Promise<Locator> {
	await page.locator(`#arcade-tab-${id}`).click();
	await expect(page.locator('.arcade-games__stage')).toHaveAttribute(
		'data-arcade-game',
		id,
	);
	const game = page.locator(ARCADE_GAME_HOSTS[id]);
	await expect(game).toBeAttached();
	await expect(game.locator('[arcade-stage]')).toBeVisible();
	return game;
}

/**
 * Starts an arcade game and waits until it is running.
 *
 * The start action moves the focus to the stage of the game, so the keys a
 * player presses reach the game itself.
 */
export async function startArcadeGame(game: Locator): Promise<void> {
	await game.locator('[data-arcade-action="start"]').click();
	await expect(game).toHaveAttribute('data-game-state', 'running');
}

/** Restarts an arcade game and waits until it is ready again. */
export async function resetArcadeGame(game: Locator): Promise<void> {
	await game.locator('[data-arcade-action="reset"]').click();
	await expect(game).toHaveAttribute('data-game-state', 'ready');
}

/** Reads the phase an arcade game is in. */
export async function readArcadePhase(game: Locator): Promise<IArcadePhase> {
	const phase = await game.getAttribute('data-game-state');
	if (isOneOf(phase, ARCADE_PHASES)) return phase;
	throw new Error(
		`The arcade game published an unknown phase: ${phase ?? 'none'}`,
	);
}

/**
 * Reads everything the arcade game publishes about itself.
 *
 * The read-out of the shell is the game's own state: the phase, the score,
 * the lives and the time come from the same place the game writes them.
 */
export async function readArcadeStatus(game: Locator): Promise<IArcadeStatus> {
	return {
		phase: await readArcadePhase(game),
		score: await readArcadeHudNumber(game, 'score'),
		lives: await readArcadeHudNumber(game, 'lives'),
		time: await readArcadeHudNumber(game, 'time'),
		status: await readText(game.locator('[data-hud-status]')),
	};
}

/**
 * Drives an arcade game with the keyboard.
 *
 * The stage of the game holds the focus, so the keys reach the game the way
 * they reach it when a player plays.
 */
export async function driveArcadeWithKeyboard(
	page: Page,
	drive: IKeyboardDrive,
): Promise<void> {
	await drive.game.locator('[arcade-stage]').focus();
	for (const key of drive.keys) {
		await page.keyboard.press(key);
	}
}

/** Presses the keys a player presses, wherever the focus already is. */
export async function pressKeys(
	page: Page,
	keys: readonly string[],
): Promise<void> {
	for (const key of keys) {
		await page.keyboard.press(key);
	}
}

/** Presses a direction of the control pad with the pointer. */
export async function pressArcadeDirection(
	game: Locator,
	direction: IArcadeDirection,
): Promise<void> {
	await game
		.locator(`.arcade-control-pad__direction--${direction}`)
		.click();
}

/** Presses the action of the control pad with the pointer. */
export async function pressArcadeAction(game: Locator): Promise<void> {
	await game.locator('.arcade-control-pad__action').click();
}

/** Clicks a target of a game with the pointer. */
export async function clickGameTarget(
	game: Locator,
	selector: string,
): Promise<void> {
	await game.locator(selector).first().click();
}

/**
 * Opens the compact games panel on a game and returns the element the game
 * lives in.
 */
export async function selectCompactGame(
	page: Page,
	id: ICompactGameId,
): Promise<Locator> {
	await page.locator(`#demo-tab-${id}`).click();
	await expect(page.locator('.demo-games__stage')).toHaveAttribute(
		'data-game',
		id,
	);
	await expect(page.locator(`#demo-panel-${id}`)).toBeVisible();
	const game = page.locator(COMPACT_GAME_HOSTS[id]);
	await expect(game).toBeAttached();
	return game;
}

/** Reads the phase a compact game is in. */
export async function readCompactPhase(game: Locator): Promise<ICompactPhase> {
	const phase = await game
		.locator('[data-phase]')
		.first()
		.getAttribute('data-phase');
	if (isOneOf(phase, COMPACT_PHASES)) return phase;
	throw new Error(
		`The compact game published an unknown phase: ${phase ?? 'none'}`,
	);
}

/**
 * Starts the compact game, or starts it over when it has begun.
 *
 * The action of the header is one control: it starts the game when it has
 * not begun and it starts it over when it has.
 */
export async function pressCompactGameAction(page: Page): Promise<void> {
	await page.locator('app-demo-games .game-status__action').click();
}

/**
 * Reads the values of the shared status bar.
 *
 * The eight compact games publish a different set of values, so the bar is
 * read as the whole list of label and value pairs: the score, the lives and
 * the round sit where the game of the moment puts them, and the state is
 * always the last one.
 */
export async function readStatusBar(
	page: Page,
): Promise<readonly IStatusBarStat[]> {
	const stats = page.locator('app-demo-games .game-status__stat');
	const count = await stats.count();
	const values: IStatusBarStat[] = [];
	for (let index = 0; index < count; index += 1) {
		const stat = stats.nth(index);
		values.push({
			label: await readText(stat.locator('small')),
			value: await readText(stat.locator('b')),
		});
	}
	return values;
}

/** Reads one value of the shared status bar, by its position. */
export async function readStatusBarValue(
	page: Page,
	index: number,
): Promise<string> {
	const stats = await readStatusBar(page);
	return stats[index]?.value ?? '';
}

/** Reads the state the shared status bar publishes, which is its last value. */
export async function readStatusBarState(page: Page): Promise<string> {
	const stats = await readStatusBar(page);
	return stats.at(-1)?.value ?? '';
}

/** Reads the text of the first match of a locator, or nothing at all. */
async function readText(locator: Locator): Promise<string> {
	if ((await locator.count()) === 0) return '';
	return ((await locator.first().textContent()) ?? '').trim();
}

/** Says whether a value is one of the values the page publishes. */
function isOneOf<T extends string>(
	value: string | null,
	options: readonly T[],
): value is T {
	if (value === null) return false;
	return options.some((option) => option === value);
}

/** Reads a number of the read-out of the arcade shell. */
async function readArcadeHudNumber(
	game: Locator,
	name: 'score' | 'lives' | 'time',
): Promise<number> {
	const text = await readText(game.locator(`[data-hud-${name}]`));
	const value = Number.parseInt(text, 10);
	return Number.isNaN(value) ? 0 : value;
}
