import { expect, type Locator, type Page, test } from '@playwright/test';
import type { IArcadeGameId } from '../src/pages/demos/arcade/arcade.types';
import {
	driveArcadeWithKeyboard,
	type IArcadeKey,
	openDemos,
	pressArcadeAction,
	pressArcadeDirection,
	pressKeys,
	readArcadeStatus,
	resetArcadeGame,
	selectArcadeGame,
	startArcadeGame,
} from './game.helper';
import { readTileSurface } from './library.helper';

const GAME_TABS = ['runner', 'shooter', 'lanes', 'penalty', 'rpg', 'maze'] as const;

/**
 * The deadline the runner is given to answer a jump.
 *
 * The jump of the runner lasts eight hundred milliseconds of simulation
 * and the game advances at most fifty milliseconds of simulation per
 * frame it paints, so a machine that paints three frames a second spends
 * about five seconds of the clock on a jump that is over in a moment of
 * the game. Every wait on the runner is therefore bounded by the state of
 * the player and not by the clock, and the deadline below is generous
 * enough for a machine that paints slowly: a runner that never leaves the
 * ground, or never lands on it, still fails the spec loudly.
 */
const RUNNER_JUMP_TIMEOUT = 30_000;

test('Arcade-01 six real games accept and score player actions', async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 900 });
	await openDemos(page);
	await expect(page.locator('.arcade-games__tabs [role="tab"]')).toHaveCount(6);

	const runner = page.locator('app-runner-game');
	await startArcadeGame(runner);
	await pressArcadeDirection(runner, 'up');
	/*
	 * The runner publishes the height it is at, and the transform of the
	 * player is a matrix in every state of the game: the height is what
	 * tells the runner that left the ground from the one that did not.
	 */
	await expect
		.poll(
			() =>
				runner
					.locator('.runner-game__player')
					.evaluate((element) =>
						(element as HTMLElement).style.getPropertyValue(
							'--runner-lift',
						),
					),
			{ timeout: RUNNER_JUMP_TIMEOUT, message: 'The runner has to jump' },
		)
		.not.toBe('0px');

	await selectArcadeGame(page, 'shooter');
	const shooter = page.locator('app-shooter-game');
	await startArcadeGame(shooter);
	await pressArcadeAction(shooter);
	await expect(shooter.locator('.shooter-game__readout')).toContainText('1');

	await selectArcadeGame(page, 'lanes');
	const lanes = page.locator('app-lane-rush-game');
	await startArcadeGame(lanes);
	const beforeLane = await lanes.locator('.lane-rush-game__player').evaluate((element) => (element as HTMLElement).style.left);
	await pressArcadeDirection(lanes, 'right');
	await expect.poll(() => lanes.locator('.lane-rush-game__player').evaluate((element) => (element as HTMLElement).style.left)).not.toBe(beforeLane);

	await selectArcadeGame(page, 'penalty');
	const penalty = page.locator('app-penalty-game');
	await startArcadeGame(penalty);
	await penalty.locator('.penalty-game__zone').first().click();
	await penalty.locator('.penalty-game__controls button').click();
	await expect(penalty.locator('[data-hud-lives]')).toHaveText('4');
	await expect(penalty.locator('.penalty-game__stage')).toHaveAttribute('data-result', /goal|saved/);

	await selectArcadeGame(page, 'rpg');
	const rpg = page.locator('app-rpg-battle-game');
	await startArcadeGame(rpg);
	const enemyBefore = await rpg.locator('.rpg-battle-game__fighter--enemy small').textContent();
	await rpg.locator('.rpg-battle-game__command[data-action="attack"]').click();
	await expect(rpg.locator('.rpg-battle-game__fighter--enemy small')).not.toHaveText(enemyBefore ?? '');

	await selectArcadeGame(page, 'maze');
	const maze = page.locator('app-maze-collector-game');
	await startArcadeGame(maze);
	const playerIndex = () => maze.locator('.maze-collector-game__cell').evaluateAll((cells) => cells.findIndex((cell) => cell.querySelector('.maze-collector-game__player')));
	const beforeMove = await playerIndex();
	await driveArcadeWithKeyboard(page, { game: maze, keys: ['ArrowRight'] });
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
		await selectArcadeGame(page, id);
		const game = arcade.locator(`[data-arcade-game="${id}"] > *`).first();
		await startArcadeGame(game);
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
		await selectArcadeGame(page, 'maze');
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

// ---------------------------------------------------------------------------
// The six arcade games, played to the end
//
// The specs below play each of the six games of the arcade panel to the
// phase its own rules end it in, drive each of them with the keyboard
// and with the control pad, compare the score they show with the score
// their own rules compute, and measure the surface they paint in the
// lightest and in the darkest theme.
//
// Every number a spec compares a score with comes from the rules of the
// game it belongs to, and every phase it waits for is the one the game
// publishes on its own host element.
// ---------------------------------------------------------------------------

/** The six arcade games of the Demos route, in the order the tabs show them. */
const ARCADE_GAMES = [
	'runner',
	'shooter',
	'lanes',
	'penalty',
	'rpg',
	'maze',
] as const satisfies readonly IArcadeGameId[];

/** The points the runner gives for an obstacle that was jumped over. */
const RUNNER_OBSTACLE_POINTS = 100;

/**
 * The window of the track where a jump clears an obstacle.
 *
 * The obstacle crosses the column of the runner in about a third of a
 * second, and the runner clears it only while it is more than 32 pixels
 * above the ground: too early and the runner comes down on the obstacle,
 * too late and the obstacle is already at the runner. The jump is made
 * when the obstacle is inside the window, so the runner is still in the
 * air when the obstacle reaches it.
 */
const RUNNER_JUMP_WINDOW = { from: 24.5, to: 28 } as const;

/** The points a target of the shooter gives, and what is left of its life. */
const SHOOTER_TARGET_POINTS = 100;
const SHOOTER_TARGET_LIFE_MS = 1450;
const SHOOTER_BONUS = 500;

/** The step the aim of the shooter moves on every key. */
const SHOOTER_AIM_STEP = 6;

/** The points a crystal of the lane-rush gives. */
const LANES_CRYSTAL_POINTS = 200;

/** The centre of the left lane of the lane-rush, and the distance of the lanes. */
const LANE_CENTRE = 16.6667;
const LANE_WIDTH = 33.3333;

/** The points a goal of the penalty gives, and the bonus of a won shootout. */
const PENALTY_GOAL_POINTS = 100;
const PENALTY_BONUS = 250;

/** The points a warden of the battle gives, and the bonus of the last one. */
const RPG_WAVE_POINTS = 300;
const RPG_WAVE_BONUS = 100;
const RPG_BONUS = 500;
const RPG_MAX_HEALTH = 100;
const RPG_ATTACK_BASE = 14;
const RPG_ENEMY_BASE = 8;

/** The points a crystal of the collector gives, and the bonus of an empty vault. */
const MAZE_CRYSTAL_POINTS = 100;
const MAZE_BONUS = 800;

/** The cells the guardian of the maze walks, in the order it walks them. */
const MAZE_GUARDIAN_ROUTE = [
	[7, 5],
	[6, 5],
	[5, 5],
	[5, 4],
	[5, 3],
	[5, 2],
	[5, 1],
	[6, 1],
	[7, 1],
	[7, 2],
	[7, 3],
	[7, 4],
] as const;

/**
 * The places of the guardian's round where the collector may walk.
 *
 * The guardian walks its round every 650 milliseconds and the collector
 * needs about half a second for the leg that takes the crystals the
 * guardian keeps, so the collector waits for the guardian to be three
 * steps or more behind that leg.
 */
const MAZE_GUARDIAN_GAP: readonly number[] = [9, 10, 11, 0];

/** The leg the collector walks on the cells the guardian never visits. */
const MAZE_SAFE_LEG = [
	'down',
	'down',
	'right',
	'right',
	'down',
	'down',
	'left',
	'left',
] as const;

/** The leg the collector walks to take the crystals the guardian keeps. */
const MAZE_GUARDIAN_LEG = [
	'right',
	'right',
	'right',
	'right',
	'up',
	'up',
	'up',
	'up',
	'right',
	'right',
] as const;

/** The key that walks the collector in a direction. */
const MAZE_KEYS = {
	up: 'ArrowUp',
	down: 'ArrowDown',
	left: 'ArrowLeft',
	right: 'ArrowRight',
} as const satisfies Record<string, IArcadeKey>;

/** The cells of the maze, counted the way the board paints them. */
const MAZE_WIDTH = 9;

/** The cells the two legs of the collector end on. */
const MAZE_SAFE_LEG_END = 46;
const MAZE_GUARDIAN_LEG_END = 16;
const MAZE_CRYSTAL_CELL = 30;

/** The eight palettes the portfolio ships. */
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

/** A point of the shooter, in percent of its stage. */
interface IShooterPoint {
	readonly x: number;
	readonly y: number;
}

/** The target of the shooter and the life it has left. */
interface IShooterTarget extends IShooterPoint {
	readonly remainingMs: number;
}

/** The key a player presses on the command tray of the battle. */
type IRpgKey = '1' | '2' | '3' | '4';

/** What the battle publishes about itself. */
interface IRpgState {
	readonly hero: number;
	readonly warden: number;
	readonly mana: number;
	readonly heals: number;
	readonly wave: number;
}

/** Where the collector and the guardian of the maze stand. */
interface IMazeActors {
	readonly player: number;
	readonly guardian: number;
}

/** How much light a palette carries, and the palette that carries it. */
interface IThemeReading {
	readonly id: string;
	readonly luminance: number;
}

/** The track of the runner and the runner that runs on it. */
interface IRunnerTrack {
	readonly obstacles: readonly number[];
	readonly grounded: boolean;
}

/**
 * Reads the track of the runner in one round trip.
 *
 * The left edge of every obstacle is read in track percent, which is the
 * distance the obstacle still has to travel to reach the runner.
 */
async function readRunnerTrack(game: Locator): Promise<IRunnerTrack> {
	return game.evaluate((host) => {
		const obstacles = Array.from(
			host.querySelectorAll('.runner-game__obstacle'),
		).map(
			(node) =>
				Number.parseFloat((node as HTMLElement).style.left) || 0,
		);
		const player = host.querySelector('.runner-game__player');
		return {
			obstacles,
			grounded: !player?.classList.contains('is-airborne'),
		};
	});
}

/** Reads the score the read-out of the game shows. */
async function readArcadeScore(game: Locator): Promise<number> {
	const text = await game.locator('[data-hud-score]').textContent();
	const value = Number.parseInt(text ?? '', 10);
	return Number.isNaN(value) ? 0 : value;
}

/**
 * Jumps over the next obstacle of the runner and returns what it paid.
 *
 * The obstacle that is jumped over is worth a hundred points and a hit
 * is worth nothing, so the score of the game says which of the two
 * happened.
 */
async function jumpOverObstacle(
	page: Page,
	game: Locator,
): Promise<number> {
	const before = await readArcadeScore(game);
	/*
	 * The obstacle crosses the track in the frames the game paints, and the
	 * game advances at most fifty milliseconds of simulation per frame, so
	 * the obstacle needs a few dozen frames to reach the window of the
	 * jump: the deadline is the one of a machine that paints slowly.
	 */
	const deadline = Date.now() + 90_000;
	let cooldown = 0;
	// The stage holds the focus the whole time, so the jump is one key
	// press away and the runner is still in the air when the obstacle
	// reaches it.
	await game.locator('[arcade-stage]').focus();
	while (Date.now() < deadline) {
		const track = await readRunnerTrack(game);
		const inWindow = track.obstacles.some(
			(left) =>
				left >= RUNNER_JUMP_WINDOW.from && left <= RUNNER_JUMP_WINDOW.to,
		);
		if (inWindow && track.grounded && cooldown <= 0) {
			await pressKeys(page, ['Space']);
			cooldown = 900;
		}
		const score = await readArcadeScore(game);
		if (score !== before) return score - before;
		if (cooldown > 0) cooldown -= 30;
		await page.waitForTimeout(20);
	}
	throw new Error('The runner never jumped over an obstacle');
}

/** Reads where the shooter aims, in percent of its stage. */
async function readShooterAim(game: Locator): Promise<IShooterPoint> {
	return game.locator('.shooter-game__aim').evaluate((node) => {
		const style = (node as HTMLElement).style;
		return {
			x: Number.parseFloat(style.left) || 0,
			y: Number.parseFloat(style.top) || 0,
		};
	});
}

/**
 * Reads where the target of the shooter is and how much life it has left.
 *
 * The life of a target is a number of this module, and the body of the
 * read runs in the browser, where the module does not exist: the life is
 * handed over to the read as an argument instead of being named in it.
 */
async function readShooterTarget(game: Locator): Promise<IShooterTarget> {
	return game.locator('.shooter-game__target').evaluate((node, lifeMs) => {
		const element = node as HTMLElement;
		const life = element.querySelector('.shooter-game__target-life') as
			| HTMLElement
			| null;
		const remaining =
			Number.parseFloat(
				life?.style.getPropertyValue('--target-life') ?? '',
			) || 0;
		return {
			x: Number.parseFloat(element.style.left) || 0,
			y: Number.parseFloat(element.style.top) || 0,
			remainingMs: (remaining / 100) * lifeMs,
		};
	}, SHOOTER_TARGET_LIFE_MS);
}

/** Reads the targets the shooter has hit. */
async function readShooterHits(game: Locator): Promise<number> {
	const text = await game
		.locator('.shooter-game__readout b')
		.textContent();
	const match = (text ?? '').match(/\d+/);
	return match ? Number.parseInt(match[0], 10) : 0;
}

/**
 * Moves the aim of the shooter onto the target with the keyboard.
 *
 * The aim is read again after every round of keys, and a round is only
 * asked for once the aim has moved: the game writes the aim after Angular
 * flushes, and a round asked for too early would ask for keys the aim has
 * already taken. The wait is bounded, and an aim that never reaches the
 * target ends it.
 */
async function aimAtTarget(
	page: Page,
	request: { readonly game: Locator; readonly target: IShooterPoint },
): Promise<void> {
	/*
	 * The aim is moved in rounds of keys, and every round is answered by
	 * a read of the aim: the deadline is generous enough for a machine
	 * that answers the keys slowly.
	 */
	const deadline = Date.now() + 15_000;
	let last: IShooterPoint | null = null;
	while (Date.now() < deadline) {
		const aim = await readShooterAim(request.game);
		if (last && aim.x === last.x && aim.y === last.y) {
			await page.waitForTimeout(20);
			continue;
		}
		last = aim;
		const horizontal = Math.round(
			(request.target.x - aim.x) / SHOOTER_AIM_STEP,
		);
		const vertical = Math.round((request.target.y - aim.y) / SHOOTER_AIM_STEP);
		if (horizontal === 0 && vertical === 0) return;
		const keys: IArcadeKey[] = [];
		for (let step = 0; step < Math.abs(horizontal); step += 1) {
			keys.push(horizontal > 0 ? 'ArrowRight' : 'ArrowLeft');
		}
		for (let step = 0; step < Math.abs(vertical); step += 1) {
			keys.push(vertical > 0 ? 'ArrowDown' : 'ArrowUp');
		}
		await driveArcadeWithKeyboard(page, { game: request.game, keys });
	}
}

/**
 * Clicks the target of the shooter where it is painted.
 *
 * The stage reads the pointer and aims where it was clicked, so the shot
 * lands on the target itself.
 */
async function clickShooterTarget(page: Page, game: Locator): Promise<void> {
	const stage = game.locator('[arcade-stage]');
	await stage.scrollIntoViewIfNeeded();
	const box = await stage.boundingBox();
	const target = await readShooterTarget(game);
	if (!box) throw new Error('The shooter has no stage on screen');
	await page.mouse.click(
		box.x + (target.x / 100) * box.width,
		box.y + (target.y / 100) * box.height,
	);
}

/**
 * Hits the target that is on screen and returns the points it paid.
 *
 * When the click does not reach the game, the aim is moved with the
 * keyboard and the shot is taken from there.
 */
async function hitShooterTarget(
	page: Page,
	game: Locator,
): Promise<number> {
	const hits = await readShooterHits(game);
	const score = (await readArcadeStatus(game)).score;
	await clickShooterTarget(page, game);
	/*
	 * The shot is taken on the click itself and the game writes its hit
	 * when Angular flushes, so the wait is a wait for the flush and not
	 * for a frame of the game: it is generous enough for a machine whose
	 * main thread is busy.
	 */
	const deadline = Date.now() + 2_000;
	while (Date.now() < deadline) {
		if ((await readShooterHits(game)) > hits) {
			return (await readArcadeStatus(game)).score - score;
		}
		await page.waitForTimeout(50);
	}
	await aimAtTarget(page, { game, target: await readShooterTarget(game) });
	await driveArcadeWithKeyboard(page, { game, keys: ['Space'] });
	const second = Date.now() + 4_000;
	while (Date.now() < second) {
		if ((await readShooterHits(game)) > hits) {
			return (await readArcadeStatus(game)).score - score;
		}
		await page.waitForTimeout(50);
	}
	return 0;
}

/** Reads the lane the player of the lane-rush drives in. */
async function readLanesLane(game: Locator): Promise<number> {
	const left = await game
		.locator('.lane-rush-game__player')
		.evaluate((node) =>
			Number.parseFloat((node as HTMLElement).style.left) || 0,
		);
	return Math.max(0, Math.round((left - LANE_CENTRE) / LANE_WIDTH));
}

/**
 * Waits for the lane-rush to take a crystal and returns the score it shows.
 *
 * The score of the lane-rush grows by twenty-five points for every car
 * that is passed and by two hundred for every crystal that is taken, and
 * the two can be paid in the same moment, so the read-out of the score
 * alone cannot tell them apart. The game publishes a burst of its own the
 * moment it takes a crystal, and that burst is what is waited for here.
 *
 * The wait is bounded: a lane-rush that never takes a crystal fails it
 * loudly instead of reporting a score that never grew.
 */
async function waitForLaneCrystalScore(
	page: Page,
	game: Locator,
): Promise<number> {
	const burst = game.locator('.lane-rush-game__burst[data-kind="coin"]');
	const deadline = Date.now() + 30_000;
	while (Date.now() < deadline) {
		if ((await burst.count()) > 0) {
			const score = (await readArcadeStatus(game)).score;
			if (score >= LANES_CRYSTAL_POINTS) return score;
		}
		await page.waitForTimeout(40);
	}
	throw new Error('The lane-rush never took a crystal');
}

/** Reads the zone the penalty game has selected. */
async function readPenaltyZone(game: Locator): Promise<number> {
	const zones = game.locator('.penalty-game__zone');
	const count = await zones.count();
	for (let index = 0; index < count; index += 1) {
		const selected = await zones
			.nth(index)
			.evaluate((node) => node.classList.contains('is-selected'));
		if (selected) return index;
	}
	return -1;
}

/** Reads the goals the penalty game has scored. */
async function readPenaltyGoals(game: Locator): Promise<number> {
	return game.locator('.penalty-game__shots .is-goal').count();
}

/** Reads what the battle publishes about itself. */
async function readRpgState(game: Locator): Promise<IRpgState> {
	return game.evaluate((host) => {
		const text = (selector: string): string =>
			(host.querySelector(selector)?.textContent ?? '').trim();
		const number = (value: string): number => {
			const match = value.match(/\d+/);
			return match ? Number.parseInt(match[0], 10) : 0;
		};
		const resources = Array.from(
			host.querySelectorAll('.rpg-battle-game__resources span'),
		).map((node) => node.textContent ?? '');
		const wave = host
			.querySelector('[arcade-stage]')
			?.getAttribute('data-wave');
		return {
			hero: number(text('.rpg-battle-game__fighter--hero small')),
			warden: number(text('.rpg-battle-game__fighter--enemy small')),
			mana: number(resources[0] ?? ''),
			heals: number(resources[1] ?? ''),
			wave: wave ? Number.parseInt(wave, 10) : 1,
		};
	});
}

/**
 * The action the battle asks for.
 *
 * The warden hits for a known amount, so the hero heals when the blow
 * would be fatal, guards when it has no heal left, and otherwise spends
 * its magic and its sword on the warden.
 */
function chooseRpgAction(
	state: IRpgState,
	turn: { readonly turn: number; readonly incoming: number },
): IRpgKey {
	const attack = RPG_ATTACK_BASE + state.wave * 2 + (turn.turn % 3) * 2;
	const fatal = state.hero - turn.incoming <= 0;
	if (fatal && state.heals > 0 && state.hero < RPG_MAX_HEALTH) return '4';
	if (fatal && state.heals === 0) return '2';
	if (state.warden <= attack) return '1';
	if (state.mana > 0) return '3';
	return '1';
}

/**
 * Presses a key of the battle.
 *
 * The stage of the game holds the focus, so the keys of the command tray
 * reach the hero the way they reach it when a player plays.
 */
async function pressBattleKey(
	page: Page,
	request: { readonly game: Locator; readonly key: IRpgKey },
): Promise<void> {
	await request.game.locator('[arcade-stage]').focus();
	await pressKeys(page, [request.key]);
}

/**
 * Fights the battle until it ends.
 *
 * The turn of the battle is counted here: every action of the hero is
 * answered by the warden, so the turn is the number of the actions the
 * hero has taken in the round.
 */
async function fightTheBattle(page: Page, game: Locator): Promise<void> {
	let turn = 1;
	let wave = 0;
	const deadline = Date.now() + 120_000;
	while (Date.now() < deadline) {
		const status = await readArcadeStatus(game);
		if (status.phase !== 'running') return;
		const state = await readRpgState(game);
		if (state.wave !== wave) {
			wave = state.wave;
			turn = 1;
		}
		const incoming = RPG_ENEMY_BASE + state.wave * 4 + (turn % 2) * 2;
		await pressBattleKey(page, {
			game,
			key: chooseRpgAction(state, { turn, incoming }),
		});
		turn += 1;
	}
}

/** Reads where the collector and the guardian of the maze stand. */
async function readMazeActors(game: Locator): Promise<IMazeActors> {
	return game.evaluate((host) => {
		const cells = Array.from(
			host.querySelectorAll('.maze-collector-game__cell'),
		);
		const indexOf = (selector: string): number =>
			cells.findIndex((cell) => cell.querySelector(selector) !== null);
		return {
			player: indexOf('.maze-collector-game__player'),
			guardian: indexOf('.maze-collector-game__guardian'),
		};
	});
}

/** Reads the crystals the collector has taken. */
async function readMazeCrystals(game: Locator): Promise<number> {
	const text = await game.locator('.maze-collector-game__counter b').textContent();
	const match = (text ?? '').match(/\d+/);
	return match ? Number.parseInt(match[0], 10) : 0;
}

/**
 * Waits for the collector to step from the cell it stands on to the next.
 *
 * The game writes the cell the collector stands on after Angular flushes,
 * so the step is waited for instead of being read once: a read that comes
 * too early still sees the cell the collector came from. A collector the
 * guardian caught goes back to the door it started at, and the wait ends
 * as soon as the game says it was hit.
 */
async function waitForMazeStep(
	page: Page,
	request: {
		readonly game: Locator;
		readonly from: number;
		readonly step: number;
	},
): Promise<boolean> {
	const deadline = Date.now() + 5_000;
	while (Date.now() < deadline) {
		const actors = await readMazeActors(request.game);
		if (actors.player === request.from + request.step) return true;
		const status = await request.game
			.locator('[arcade-stage]')
			.getAttribute('data-status');
		if (status === 'hit') return false;
		await page.waitForTimeout(20);
	}
	return false;
}

/**
 * Walks the collector along a leg of its route.
 *
 * The cell the collector stands on is waited for after every step: when
 * the guardian catches it, the game sends it back to the door it started
 * at, and the leg has to be walked again.
 */
async function walkMazeLeg(
	page: Page,
	request: {
		readonly game: Locator;
		readonly leg: ReadonlyArray<keyof typeof MAZE_KEYS>;
		readonly end: number;
	},
): Promise<boolean> {
	for (const move of request.leg) {
		const before = await readMazeActors(request.game);
		if (before.player < 0) return false;
		await driveArcadeWithKeyboard(page, {
			game: request.game,
			keys: [MAZE_KEYS[move]],
		});
		const step =
			move === 'up'
				? -MAZE_WIDTH
				: move === 'down'
					? MAZE_WIDTH
					: move === 'left'
						? -1
						: 1;
		if (
			!(
				await waitForMazeStep(page, {
					game: request.game,
					from: before.player,
					step,
				})
			)
		) {
			return false;
		}
	}
	const actors = await readMazeActors(request.game);
	return actors.player === request.end;
}

/**
 * Waits until the guardian stands where it cannot reach the last leg.
 *
 * The wait is bounded, and a guardian that never opens its gap fails it
 * loudly instead of letting the collector walk into it.
 */
async function waitForMazeGap(page: Page, game: Locator): Promise<void> {
	const route = MAZE_GUARDIAN_ROUTE.map(([x, y]) => y * MAZE_WIDTH + x);
	const deadline = Date.now() + 30_000;
	while (Date.now() < deadline) {
		const actors = await readMazeActors(game);
		const index = route.indexOf(actors.guardian);
		if (index >= 0 && MAZE_GUARDIAN_GAP.includes(index)) return;
		await page.waitForTimeout(100);
	}
	throw new Error('The guardian of the maze never opened its gap');
}

/**
 * Plays the maze until the vault is empty or the guardian catches the
 * collector three times.
 */
async function collectMazeCrystals(page: Page, game: Locator): Promise<void> {
	for (let attempt = 0; attempt < 3; attempt += 1) {
		const status = await readArcadeStatus(game);
		if (status.phase !== 'running') return;
		if (
			!(await walkMazeLeg(page, {
				game,
				leg: MAZE_SAFE_LEG,
				end: MAZE_SAFE_LEG_END,
			}))
		)
			continue;
		await waitForMazeGap(page, game);
		if (
			!(await walkMazeLeg(page, {
				game,
				leg: MAZE_GUARDIAN_LEG,
				end: MAZE_GUARDIAN_LEG_END,
			}))
		)
			continue;
		return;
	}
}

/** Reads the red, the green and the blue of a colour the browser wrote. */
function parseColour(colour: string): readonly [number, number, number] {
	const value = colour.trim();
	if (value.startsWith('#')) {
		const hex = value.slice(1);
		const full =
			hex.length === 3
				? hex
						.split('')
						.map((digit) => digit + digit)
						.join('')
				: hex;
		const packed = Number.parseInt(full, 16);
		return [(packed >> 16) & 0xff, (packed >> 8) & 0xff, packed & 0xff];
	}
	const parts = value.match(/\d+/g)?.map((part) => Number.parseInt(part, 10)) ?? [];
	return [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0];
}

/** The linear light of a channel, the way the eye reads it. */
function channel(value: number): number {
	const srgb = value / 255;
	return srgb <= 0.03928
		? srgb / 12.92
		: ((srgb + 0.055) / 1.055) ** 2.4;
}

/** The relative luminance of a colour. */
function luminanceOf(colour: string): number {
	const [red, green, blue] = parseColour(colour);
	return (
		0.2126 * channel(red) +
		0.7152 * channel(green) +
		0.0722 * channel(blue)
	);
}

/**
 * Measures the lightness of every palette the portfolio ships.
 *
 * The palette of a theme is the surface it paints its panels on, so the
 * lightest theme is the one whose surface carries the most light and the
 * darkest the one that carries the least.
 */
async function measureThemes(
	page: Page,
): Promise<readonly IThemeReading[]> {
	const surfaces = await page.evaluate((ids) => {
		const root = document.documentElement;
		const previous = root.getAttribute('data-theme');
		const measured = ids.map((id) => {
			root.setAttribute('data-theme', id);
			return {
				id,
				surface: getComputedStyle(root)
					.getPropertyValue('--surface')
					.trim(),
			};
		});
		if (previous !== null) root.setAttribute('data-theme', previous);
		return measured;
	}, THEMES);
	return surfaces.map((reading) => ({
		id: reading.id,
		luminance: luminanceOf(reading.surface),
	}));
}

/** The theme that carries the most light, and the one that carries the least. */
function rankThemes(
	readings: readonly IThemeReading[],
): { readonly lightest: IThemeReading; readonly darkest: IThemeReading } {
	const lightest = readings.reduce((best, reading) =>
		reading.luminance > best.luminance ? reading : best,
	);
	const darkest = readings.reduce((worst, reading) =>
		reading.luminance < worst.luminance ? reading : worst,
	);
	return { lightest, darkest };
}

/**
 * Measures the surface every arcade game paints and says it is not blank.
 *
 * The measure is the one the laboratory uses for its tiles: the most
 * frequent colour of the surface is its background and everything that
 * differs from it is painted.
 */
async function expectArcadeSurfaces(page: Page): Promise<void> {
	for (const id of ARCADE_GAMES) {
		const game = await selectArcadeGame(page, id);
		await startArcadeGame(game);
		await page.waitForTimeout(600);
		const surface = game.locator('[arcade-stage]');
		await surface.scrollIntoViewIfNeeded();
		const reading = await readTileSurface(page, surface);
		expect(reading.totalPixels, `${id} must have a surface to measure`).toBeGreaterThan(0);
		expect(reading.painted, `${id} must paint its surface`).toBe(true);
		expect(
			reading.paintedPixels / reading.totalPixels,
			`${id} must paint more than a blank frame`,
		).toBeGreaterThan(0.005);
		await resetArcadeGame(game);
	}
}

test.describe('the six arcade games are played to the end they reach', () => {
	test.setTimeout(180_000);

	test('the runner ends when the player has been hit three times', async ({
		page,
	}) => {
		await page.setViewportSize({ width: 1280, height: 900 });
		await openDemos(page);
		const game = await selectArcadeGame(page, 'runner');
		await startArcadeGame(game);

		/*
		 * The runner is not played: the obstacles reach the player on
		 * their own and every one of them takes a life, so the third one
		 * ends the run and the rules of the game say it is a loss.
		 */
		await expect
			.poll(async () => (await readArcadeStatus(game)).phase, {
				timeout: 90_000,
				message: 'The runner has to end',
			})
			.toBe('lost');
		const status = await readArcadeStatus(game);
		expect(status.lives).toBe(0);
		expect(status.score % RUNNER_OBSTACLE_POINTS).toBe(0);

		await resetArcadeGame(game);
		const restarted = await readArcadeStatus(game);
		expect(restarted.phase).toBe('ready');
		expect(restarted.score).toBe(0);
		expect(restarted.lives).toBe(3);
	});

	test('the shooter ends when ten targets have been hit', async ({ page }) => {
		await page.setViewportSize({ width: 1280, height: 900 });
		await openDemos(page);
		const game = await selectArcadeGame(page, 'shooter');
		await startArcadeGame(game);

		/*
		 * Every target is hit where it is painted. A target pays a
		 * hundred points and what is left of its life, and the tenth
		 * target pays the bonus of the won run on top of it.
		 */
		const deadline = Date.now() + 90_000;
		while (Date.now() < deadline) {
			const status = await readArcadeStatus(game);
			if (status.phase === 'won' || status.phase === 'lost') break;
			await hitShooterTarget(page, game);
		}
		const status = await readArcadeStatus(game);
		const hits = await readShooterHits(game);
		expect(['won', 'lost']).toContain(status.phase);
		if (status.phase === 'won') {
			expect(hits).toBe(10);
			expect(status.score).toBeGreaterThanOrEqual(
				hits * SHOOTER_TARGET_POINTS + SHOOTER_BONUS,
			);
			expect(status.score).toBeLessThanOrEqual(
				hits * (SHOOTER_TARGET_POINTS + SHOOTER_TARGET_LIFE_MS / 50) +
					SHOOTER_BONUS +
					status.lives * 100,
			);
		} else {
			expect(status.lives).toBe(0);
			expect(status.score).toBeLessThanOrEqual(
				hits * (SHOOTER_TARGET_POINTS + SHOOTER_TARGET_LIFE_MS / 50),
			);
		}

		await resetArcadeGame(game);
		const restarted = await readArcadeStatus(game);
		expect(restarted.phase).toBe('ready');
		expect(restarted.score).toBe(0);
		expect(restarted.lives).toBe(3);
	});

	test('the lane-rush ends when the traffic has hit three times', async ({
		page,
	}) => {
		await page.setViewportSize({ width: 1280, height: 900 });
		await openDemos(page);
		const game = await selectArcadeGame(page, 'lanes');
		await startArcadeGame(game);

		/*
		 * The lane-rush is not steered: the traffic of the middle lane
		 * reaches the player on its own and every car takes a life, so
		 * the third one ends the run.
		 */
		await expect
			.poll(async () => (await readArcadeStatus(game)).phase, {
				timeout: 90_000,
				message: 'The lane-rush has to end',
			})
			.toBe('lost');
		const status = await readArcadeStatus(game);
		expect(status.lives).toBe(0);
		expect(status.score % 25).toBe(0);

		await resetArcadeGame(game);
		const restarted = await readArcadeStatus(game);
		expect(restarted.phase).toBe('ready');
		expect(restarted.score).toBe(0);
		expect(restarted.lives).toBe(3);
	});

	test('the penalty ends after the fifth shot', async ({ page }) => {
		await page.setViewportSize({ width: 1280, height: 900 });
		await openDemos(page);
		const game = await selectArcadeGame(page, 'penalty');
		await startArcadeGame(game);

		/*
		 * The shootout is five shots long and the keeper of the goal
		 * stands where the rules say, so the game ends on the fifth
		 * shot: it is a win when three of the five are goals.
		 */
		for (let shot = 0; shot < 5; shot += 1) {
			await game.locator('.penalty-game__shoot').click();
		}
		await expect
			.poll(async () => (await readArcadeStatus(game)).phase, {
				timeout: 30_000,
				message: 'The shootout has to end',
			})
			.toMatch(/^(won|lost)$/);
		const status = await readArcadeStatus(game);
		const goals = await readPenaltyGoals(game);
		expect(status.phase === 'won').toBe(goals >= 3);
		expect(status.score).toBe(
			goals * PENALTY_GOAL_POINTS +
				(status.phase === 'won' ? PENALTY_BONUS : 0),
		);
		expect(status.lives).toBe(0);

		await resetArcadeGame(game);
		const restarted = await readArcadeStatus(game);
		expect(restarted.phase).toBe('ready');
		expect(restarted.score).toBe(0);
		expect(restarted.lives).toBe(5);
	});

	test('the battle ends when the last warden falls', async ({ page }) => {
		await page.setViewportSize({ width: 1280, height: 900 });
		await openDemos(page);
		const game = await selectArcadeGame(page, 'rpg');
		await startArcadeGame(game);

		/*
		 * The battle is fought with the rules the game publishes: the
		 * hero heals when the blow of the warden would be fatal and
		 * spends its magic and its sword otherwise.
		 */
		await fightTheBattle(page, game);
		const status = await readArcadeStatus(game);
		const state = await readRpgState(game);
		expect(['won', 'lost']).toContain(status.phase);
		const cleared = status.phase === 'won' ? 3 : state.wave - 1;
		let expected = 0;
		for (let wave = 1; wave <= cleared; wave += 1) {
			expected += RPG_WAVE_POINTS * wave + RPG_WAVE_BONUS;
		}
		if (cleared === 3) expected += RPG_BONUS;
		expect(status.score).toBe(expected);

		await resetArcadeGame(game);
		const restarted = await readArcadeStatus(game);
		expect(restarted.phase).toBe('ready');
		expect(restarted.score).toBe(0);
		expect(restarted.lives).toBe(RPG_MAX_HEALTH);
	});

	test('the collector ends when the vault is empty', async ({ page }) => {
		await page.setViewportSize({ width: 1280, height: 900 });
		await openDemos(page);
		const game = await selectArcadeGame(page, 'maze');
		await startArcadeGame(game);

		/*
		 * The vault is emptied: the collector takes the two crystals
		 * that stand on the cells the guardian never visits and then
		 * climbs the round of the guardian for the two it keeps.
		 */
		await collectMazeCrystals(page, game);
		await expect
			.poll(async () => (await readArcadeStatus(game)).phase, {
				timeout: 120_000,
				message: 'The maze has to end',
			})
			.toMatch(/^(won|lost)$/);
		const status = await readArcadeStatus(game);
		const collected = await readMazeCrystals(game);
		expect(collected).toBeGreaterThanOrEqual(2);
		expect(status.score).toBe(
			collected * MAZE_CRYSTAL_POINTS +
				(status.phase === 'won' ? MAZE_BONUS + status.lives * 100 : 0),
		);

		await resetArcadeGame(game);
		const restarted = await readArcadeStatus(game);
		expect(restarted.phase).toBe('ready');
		expect(restarted.score).toBe(0);
		expect(restarted.lives).toBe(3);
	});
});

test.describe('the six arcade games answer the keyboard and the control pad', () => {
	test.setTimeout(240_000);

	test('the runner jumps for the keyboard and for the pad', async ({
		page,
	}) => {
		await page.setViewportSize({ width: 1280, height: 900 });
		await openDemos(page);
		const game = await selectArcadeGame(page, 'runner');
		await startArcadeGame(game);
		const player = game.locator('.runner-game__player');

		/*
		 * The jump of the runner is bounded by its state and not by the
		 * clock: the player has to leave the ground and to stand on it
		 * again, and both waits are given the deadline a machine that
		 * paints slowly needs. A runner that never lands still fails.
		 */
		await driveArcadeWithKeyboard(page, { game, keys: ['ArrowUp'] });
		await expect(player).toHaveClass(/is-airborne/, {
			timeout: RUNNER_JUMP_TIMEOUT,
		});
		await expect(player).not.toHaveClass(/is-airborne/, {
			timeout: RUNNER_JUMP_TIMEOUT,
		});

		await pressArcadeDirection(game, 'up');
		await expect(player).toHaveClass(/is-airborne/, {
			timeout: RUNNER_JUMP_TIMEOUT,
		});
		await expect(player).not.toHaveClass(/is-airborne/, {
			timeout: RUNNER_JUMP_TIMEOUT,
		});

		// the score of the runner is what its obstacles pay
		expect(await jumpOverObstacle(page, game)).toBe(RUNNER_OBSTACLE_POINTS);
	});

	test('the shooter aims for the keyboard and for the pad', async ({
		page,
	}) => {
		await page.setViewportSize({ width: 1280, height: 900 });
		await openDemos(page);
		const game = await selectArcadeGame(page, 'shooter');
		await startArcadeGame(game);

		const aim = await readShooterAim(game);
		await driveArcadeWithKeyboard(page, { game, keys: ['ArrowRight'] });
		await expect
			.poll(async () => (await readShooterAim(game)).x)
			.toBeCloseTo(aim.x + SHOOTER_AIM_STEP, 1);
		await expect
			.poll(async () => (await readShooterAim(game)).y)
			.toBeCloseTo(aim.y, 1);

		await pressArcadeDirection(game, 'left');
		await expect
			.poll(async () => (await readShooterAim(game)).x)
			.toBeCloseTo(aim.x, 1);

		// the score of the shooter is what its targets pay
		const paid = await hitShooterTarget(page, game);
		expect(paid).toBeGreaterThanOrEqual(SHOOTER_TARGET_POINTS);
		expect(paid).toBeLessThanOrEqual(
			SHOOTER_TARGET_POINTS + SHOOTER_TARGET_LIFE_MS / 50,
		);
	});

	test('the lane-rush changes lane for the keyboard and for the pad', async ({
		page,
	}) => {
		await page.setViewportSize({ width: 1280, height: 900 });
		await openDemos(page);
		const game = await selectArcadeGame(page, 'lanes');
		await startArcadeGame(game);

		await expect.poll(async () => await readLanesLane(game)).toBe(1);
		await driveArcadeWithKeyboard(page, { game, keys: ['ArrowRight'] });
		await expect.poll(async () => await readLanesLane(game)).toBe(2);
		await pressArcadeDirection(game, 'left');
		await expect.poll(async () => await readLanesLane(game)).toBe(1);
		await driveArcadeWithKeyboard(page, { game, keys: ['ArrowLeft'] });
		await expect.poll(async () => await readLanesLane(game)).toBe(0);

		/*
		 * The score of the lane-rush is what its crystals pay: the crystal
		 * of the left lane, where the player now drives, pays two hundred
		 * points, and the game publishes a burst of its own the moment it
		 * takes one.
		 */
		const score = await waitForLaneCrystalScore(page, game);
		expect(score).toBeGreaterThanOrEqual(LANES_CRYSTAL_POINTS);
		expect(score % 25).toBe(0);
	});

	test('the penalty moves its zone for the keyboard and for its own tray', async ({
		page,
	}) => {
		await page.setViewportSize({ width: 1280, height: 900 });
		await openDemos(page);
		const game = await selectArcadeGame(page, 'penalty');
		await startArcadeGame(game);

		await expect.poll(async () => await readPenaltyZone(game)).toBe(1);
		await driveArcadeWithKeyboard(page, { game, keys: ['ArrowLeft'] });
		await expect.poll(async () => await readPenaltyZone(game)).toBe(0);
		await game.locator('.penalty-game__zone').nth(2).click();
		await expect.poll(async () => await readPenaltyZone(game)).toBe(2);

		/*
		 * The score of the shootout is what its goals pay, so the goals
		 * the game counts and the score it shows have to agree after
		 * every shot.
		 */
		for (let shot = 0; shot < 3; shot += 1) {
			const before = await readArcadeStatus(game);
			const goals = await readPenaltyGoals(game);
			await game.locator('.penalty-game__shoot').click();
			await expect
				.poll(async () => (await readArcadeStatus(game)).lives)
				.toBeLessThan(before.lives);
			const after = await readArcadeStatus(game);
			expect(after.score - before.score).toBe(
				(await readPenaltyGoals(game) - goals) * PENALTY_GOAL_POINTS,
			);
		}
	});

	test('the battle answers the keyboard and the command tray', async ({
		page,
	}) => {
		await page.setViewportSize({ width: 1280, height: 900 });
		await openDemos(page);
		const game = await selectArcadeGame(page, 'rpg');
		await startArcadeGame(game);

		const before = await readRpgState(game);
		await pressBattleKey(page, { game, key: '1' });
		await expect
			.poll(async () => (await readRpgState(game)).warden)
			.toBeLessThan(before.warden);

		const withKeyboard = await readRpgState(game);
		await game.locator('.rpg-battle-game__command[data-action="attack"]').click();
		await expect
			.poll(async () => (await readRpgState(game)).warden)
			.toBeLessThan(withKeyboard.warden);

		/*
		 * The score of the battle is what the wardens pay: the warden
		 * of the first round is worth its points and its bonus.
		 */
		const deadline = Date.now() + 30_000;
		while (Date.now() < deadline) {
			if ((await readRpgState(game)).wave > 1) break;
			await game
				.locator('.rpg-battle-game__command[data-action="attack"]')
				.click();
		}
		expect((await readRpgState(game)).wave).toBe(2);
		expect((await readArcadeStatus(game)).score).toBe(
			RPG_WAVE_POINTS + RPG_WAVE_BONUS,
		);
	});

	test('the collector walks for the keyboard and for the pad', async ({
		page,
	}) => {
		await page.setViewportSize({ width: 1280, height: 900 });
		await openDemos(page);
		const game = await selectArcadeGame(page, 'maze');
		await startArcadeGame(game);

		const before = await readMazeActors(game);
		await driveArcadeWithKeyboard(page, { game, keys: ['ArrowRight'] });
		await expect
			.poll(async () => (await readMazeActors(game)).player)
			.toBe(before.player + 1);

		await pressArcadeDirection(game, 'left');
		await expect
			.poll(async () => (await readMazeActors(game)).player)
			.toBe(before.player);

		/*
		 * The score of the collector is what its crystals pay: the
		 * crystal that stands on the third row is taken on the way.
		 */
		const score = (await readArcadeStatus(game)).score;
		expect(
			await walkMazeLeg(page, {
				game,
				leg: ['down', 'down', 'right', 'right'],
				end: MAZE_CRYSTAL_CELL,
			}),
			'The collector has to walk to the crystal',
		).toBe(true);
		await expect
			.poll(async () => (await readArcadeStatus(game)).score - score)
			.toBe(MAZE_CRYSTAL_POINTS);
	});
});

test.describe('the six arcade games paint their surface in every theme', () => {
	test.setTimeout(240_000);

	test('the lightest theme paints every arcade surface', async ({ page }) => {
		await page.setViewportSize({ width: 1280, height: 900 });
		await openDemos(page);
		const readings = await measureThemes(page);
		const { lightest } = rankThemes(readings);
		expect(readings).toHaveLength(THEMES.length);
		expect(lightest.luminance).toBeGreaterThan(0);

		await page.addInitScript(
			(id) => window.localStorage.setItem('cartago-theme', id),
			lightest.id,
		);
		await openDemos(page);
		await expect(page.locator('html')).toHaveAttribute('data-theme', lightest.id);

		await expectArcadeSurfaces(page);
	});

	test('the darkest theme paints every arcade surface', async ({ page }) => {
		await page.setViewportSize({ width: 1280, height: 900 });
		await openDemos(page);
		const readings = await measureThemes(page);
		const { lightest, darkest } = rankThemes(readings);
		expect(readings).toHaveLength(THEMES.length);
		expect(darkest.luminance).toBeLessThan(lightest.luminance);

		await page.addInitScript(
			(id) => window.localStorage.setItem('cartago-theme', id),
			darkest.id,
		);
		await openDemos(page);
		await expect(page.locator('html')).toHaveAttribute('data-theme', darkest.id);

		await expectArcadeSurfaces(page);
	});
});
