/**
 * The world of the lunar rover.
 *
 * This file owns the rules and the geometry of the seventh arcade game, and
 * it owns them without a renderer: every position is a point of a
 * three-dimensional world, every collision is a distance in that world,
 * every bolt is aimed along a direction of that world, and the camera is a
 * perspective camera that projects that world onto the stage. The component
 * draws what this file computes, so the game is the same game whether the
 * picture is painted by a WebGL renderer or by the projection of a fallback.
 *
 * Nothing here is CSS: there is no `perspective`, no transform and no
 * keyframe in this game. The depth the visitor sees is the depth of the
 * world, divided by the distance to the camera.
 */

/** A point of the world, in metres. */
export interface IVector3 {
	readonly x: number;
	readonly y: number;
	readonly z: number;
}

/** A sphere of the world: the shape every collision of the game is made of. */
export interface ILunarSphere {
	readonly position: IVector3;
	readonly radius: number;
}

/** A point of the stage, from 0 on the left to 1 on the right and top to bottom. */
export interface IScreenPoint {
	readonly x: number;
	readonly y: number;
}

/** A step the rover takes: one press of a direction. */
export interface ILunarStep {
	readonly across: -1 | 0 | 1;
	readonly along: -1 | 0 | 1;
}

/** How the camera is asked to frame the plain. */
export interface ILunarView {
	readonly aspect: number;
	/** Reduced motion: the camera stops leaning with the rover. */
	readonly still?: boolean;
}

/** What a body of the field is. */
export type ILunarBodyKind = 'ore' | 'boulder';

/** A body that travels towards the rover along the plain. */
export interface ILunarBody {
	readonly id: number;
	readonly kind: ILunarBodyKind;
	readonly position: IVector3;
	/** How far the body has turned, in radians. */
	readonly spin: number;
}

/** A meteorite that falls on the plain from the sky. */
export interface ILunarMeteorite {
	readonly id: number;
	readonly origin: IVector3;
	/** Where it lands: the point of the ground under its fall. */
	readonly target: IVector3;
	readonly elapsedMs: number;
	readonly durationMs: number;
}

/** A bolt the rover has fired. */
export interface ILunarBolt {
	readonly id: number;
	readonly position: IVector3;
	readonly velocity: IVector3;
	readonly lifeMs: number;
}

/** What a burst of light is celebrating. */
export type ILunarBurstKind = 'ore' | 'boulder' | 'impact';

/** A burst of light where something happened. */
export interface ILunarBurst {
	readonly id: number;
	readonly position: IVector3;
	readonly kind: ILunarBurstKind;
	readonly ageMs: number;
}

export type ILunarPhase = 'ready' | 'running' | 'won' | 'lost';

/** What the game says about the last thing that happened. */
export type ILunarStatus =
	| 'ready'
	| 'running'
	| 'won'
	| 'lost'
	| 'hit'
	| 'ore'
	| 'boulder';

/** Everything the game knows. */
export interface ILunarRoverState {
	readonly phase: ILunarPhase;
	readonly status: ILunarStatus;
	readonly score: number;
	readonly lives: number;
	readonly ore: number;
	readonly shots: number;
	readonly elapsedMs: number;
	readonly cooldownMs: number;
	readonly spawnElapsedMs: number;
	readonly meteoriteElapsedMs: number;
	readonly spawnIndex: number;
	readonly meteoriteIndex: number;
	readonly nextId: number;
	/** The centre of the rover. */
	readonly rover: IVector3;
	readonly bodies: readonly ILunarBody[];
	readonly meteorites: readonly ILunarMeteorite[];
	readonly bolts: readonly ILunarBolt[];
	readonly bursts: readonly ILunarBurst[];
}

/** A perspective camera, and everything a projection needs from it. */
export interface ILunarCamera {
	readonly position: IVector3;
	readonly target: IVector3;
	/** The vertical field of view, in degrees. */
	readonly fovDeg: number;
	readonly aspect: number;
	readonly near: number;
	readonly far: number;
}

/** A point of the world as the camera sees it. */
export interface IProjectedPoint {
	/** Across the stage, from 0 on the left to 1 on the right. */
	readonly x: number;
	/** Down the stage, from 0 at the top to 1 at the bottom. */
	readonly y: number;
	/** How far along the view direction the point is, in metres. */
	readonly depth: number;
	readonly visible: boolean;
}

/** The half width of the strip of plain the rover may drive on. */
export const LUNAR_FIELD_HALF_WIDTH = 6;

/** The nearest and the farthest the rover may drive along the plain. */
export const LUNAR_ROVER_NEAR_Z = 3;
export const LUNAR_ROVER_FAR_Z = -3;

/** How far one press of a direction moves the rover, in metres. */
export const LUNAR_ROVER_STEP = 1.2;

/** Where bodies appear, and where they are gone. */
export const LUNAR_SPAWN_Z = -46;
export const LUNAR_DESPAWN_Z = 7;

/** How fast bodies travel towards the rover, in metres per second. */
export const LUNAR_BODY_SPEED = 9;

/** How fast a body turns, in radians per second. */
export const LUNAR_SPIN_RATE = 1.6;

/** The radius of the rover's collision sphere, and the height of its centre. */
export const LUNAR_ROVER_RADIUS = 0.9;
export const LUNAR_ROVER_CENTRE_Y = 0.55;

/** The radius of an ore crystal and the height it floats at. */
export const LUNAR_ORE_RADIUS = 0.55;
export const LUNAR_ORE_HEIGHT = 0.7;

/** The radius of a boulder and the height of its centre. */
export const LUNAR_BOULDER_RADIUS = 0.85;
export const LUNAR_BOULDER_HEIGHT = 0.85;

/** The radius, the speed and the life of a bolt. */
export const LUNAR_BOLT_RADIUS = 0.18;
export const LUNAR_BOLT_SPEED = 26;
export const LUNAR_BOLT_LIFE_MS = 1_400;
export const LUNAR_BOLT_COOLDOWN_MS = 220;

/** The radius of a meteorite and how long its fall lasts. */
export const LUNAR_METEORITE_RADIUS = 0.7;
export const LUNAR_METEORITE_DURATION_MS = 1_500;

/** How often a body appears, and how often a meteorite falls. */
export const LUNAR_SPAWN_INTERVAL_MS = 900;
export const LUNAR_METEORITE_INTERVAL_MS = 2_600;

/** How long a burst of light stays on the plain. */
export const LUNAR_BURST_LIFE_MS = 620;

/** The rules of a round. */
export const LUNAR_GOAL_ORE = 10;
export const LUNAR_LIVES = 3;
export const LUNAR_TIME_LIMIT_MS = 60_000;
export const LUNAR_ORE_POINTS = 100;
export const LUNAR_BOULDER_POINTS = 50;
export const LUNAR_METEORITE_POINTS = 25;
export const LUNAR_BONUS = 500;

/** Where the cannon of the rover sits, against the centre of the rover. */
const MUZZLE_OFFSET: IVector3 = { x: 0, y: 0.24, z: -0.95 };

/**
 * The bodies the plain sends, in the order it sends them.
 *
 * The pattern is fixed, so a round is the same round on every machine: the
 * visitor who learns where the ore comes from learns the game, and the
 * specs can compute the score the rules give.
 */
const BODY_PATTERN: ReadonlyArray<readonly [number, ILunarBodyKind]> = [
	[0, 'ore'],
	[-4, 'boulder'],
	[3, 'ore'],
	[-2, 'boulder'],
	[4, 'ore'],
	[0, 'boulder'],
	[-3, 'ore'],
	[2, 'boulder'],
	[1, 'ore'],
	[-5, 'boulder'],
	[5, 'ore'],
	[-1, 'boulder'],
];

/** Where the meteorites land, in the order they fall. */
const METEORITE_PATTERN: ReadonlyArray<readonly [number, number]> = [
	[-4, -9],
	[3, -4],
	[0, -14],
	[-2, 0],
	[4, -7],
	[-5, 2],
	[1, -11],
	[2, 1],
];

/** The bodies the plain already holds when a round starts. */
const INITIAL_BODIES: ReadonlyArray<readonly [number, number, ILunarBodyKind]> =
	[
		[3, -16, 'ore'],
		[-3, -24, 'boulder'],
		[-1, -32, 'ore'],
	];

/** How far above its landing point a meteorite starts, and how far behind. */
const METEORITE_ORIGIN_OFFSET: IVector3 = { x: -5, y: 18, z: -7 };

export function addVector(a: IVector3, b: IVector3): IVector3 {
	return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}

export function subtractVector(a: IVector3, b: IVector3): IVector3 {
	return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

export function scaleVector(a: IVector3, factor: number): IVector3 {
	return { x: a.x * factor, y: a.y * factor, z: a.z * factor };
}

export function dotVector(a: IVector3, b: IVector3): number {
	return a.x * b.x + a.y * b.y + a.z * b.z;
}

export function crossVector(a: IVector3, b: IVector3): IVector3 {
	return {
		x: a.y * b.z - a.z * b.y,
		y: a.z * b.x - a.x * b.z,
		z: a.x * b.y - a.y * b.x,
	};
}

export function lengthVector(a: IVector3): number {
	return Math.sqrt(dotVector(a, a));
}

/** The direction of a vector, or the forward direction when it has none. */
export function normalizeVector(a: IVector3): IVector3 {
	const length = lengthVector(a);
	if (length < 1e-6) return { x: 0, y: 0, z: -1 };
	return scaleVector(a, 1 / length);
}

/** The distance between two points of the world. */
export function distanceBetween(a: IVector3, b: IVector3): number {
	return lengthVector(subtractVector(a, b));
}

/**
 * Whether two spheres of the world touch.
 *
 * Every collision of the game is this one test: the rover against a body, a
 * bolt against a boulder, a meteorite against the rover. The height of each
 * sphere is part of the distance, so a bolt that passes over a boulder
 * misses it and a meteorite that lands beside the rover leaves it alone.
 */
export function spheresTouch(a: ILunarSphere, b: ILunarSphere): boolean {
	return distanceBetween(a.position, b.position) < a.radius + b.radius;
}

/** The rover as the sphere every collision measures against. */
export function roverSphere(state: ILunarRoverState): ILunarSphere {
	return { position: state.rover, radius: LUNAR_ROVER_RADIUS };
}

/** The radius of a body of the field. */
export function bodyRadius(kind: ILunarBodyKind): number {
	return kind === 'ore' ? LUNAR_ORE_RADIUS : LUNAR_BOULDER_RADIUS;
}

/** The height a body of the field floats at. */
export function bodyHeight(kind: ILunarBodyKind): number {
	return kind === 'ore' ? LUNAR_ORE_HEIGHT : LUNAR_BOULDER_HEIGHT;
}

/** Where the muzzle of the cannon is, for a rover at a position. */
export function lunarMuzzle(rover: IVector3): IVector3 {
	return addVector(rover, MUZZLE_OFFSET);
}

/** Where a meteorite is, at this moment of its fall. */
export function meteoritePosition(meteorite: ILunarMeteorite): IVector3 {
	const travel = subtractVector(meteorite.target, meteorite.origin);
	return addVector(meteorite.origin, scaleVector(travel, meteoriteProgress(meteorite)));
}

/** How far the fall of a meteorite has come, from 0 to 1. */
export function meteoriteProgress(meteorite: ILunarMeteorite): number {
	return Math.min(
		1,
		Math.max(0, meteorite.elapsedMs / meteorite.durationMs)
	);
}

/** The state a round starts from, before the visitor starts it. */
export function createLunarState(): ILunarRoverState {
	return {
		phase: 'ready',
		status: 'ready',
		score: 0,
		lives: LUNAR_LIVES,
		ore: 0,
		shots: 0,
		elapsedMs: 0,
		cooldownMs: 0,
		spawnElapsedMs: 0,
		meteoriteElapsedMs: 0,
		spawnIndex: 0,
		meteoriteIndex: 0,
		nextId: INITIAL_BODIES.length,
		rover: { x: 0, y: LUNAR_ROVER_CENTRE_Y, z: 0 },
		bodies: INITIAL_BODIES.map(([x, z, kind], index) => ({
			id: index,
			kind,
			position: { x, y: bodyHeight(kind), z },
			spin: 0,
		})),
		meteorites: [],
		bolts: [],
		bursts: [],
	};
}

/** The state of a round that is being played. */
export function startLunarState(): ILunarRoverState {
	return { ...createLunarState(), phase: 'running', status: 'running' };
}

/** How many seconds the round still has. */
export function lunarSecondsLeft(state: ILunarRoverState): number {
	return Math.max(
		0,
		Math.ceil((LUNAR_TIME_LIMIT_MS - state.elapsedMs) / 1000)
	);
}

/**
 * Moves the rover one step along the plain.
 *
 * A press is a step, so a keyboard, a control pad and a finger all move the
 * rover the same distance: the game does not decide how far a player gets
 * by how long they hold a key down.
 */
export function moveLunarRover(
	state: ILunarRoverState,
	step: ILunarStep
): ILunarRoverState {
	if (state.phase !== 'running') return state;
	const x = Math.min(
		LUNAR_FIELD_HALF_WIDTH,
		Math.max(
			-LUNAR_FIELD_HALF_WIDTH,
			state.rover.x + step.across * LUNAR_ROVER_STEP
		)
	);
	const z = Math.min(
		LUNAR_ROVER_NEAR_Z,
		Math.max(
			LUNAR_ROVER_FAR_Z,
			state.rover.z + step.along * LUNAR_ROVER_STEP
		)
	);
	return { ...state, rover: { x, y: state.rover.y, z } };
}

/**
 * Fires a bolt from the cannon.
 *
 * Without an aim the bolt flies straight down the plain, which is what the
 * keyboard and the control pad give. With an aim — the point of the ground
 * the pointer is over — the bolt flies at that point, at the height a
 * boulder floats at, so a finger aims in the world and not on the stage.
 */
export function fireLunarBolt(
	state: ILunarRoverState,
	aim?: IVector3
): ILunarRoverState {
	if (state.phase !== 'running' || state.cooldownMs > 0) return state;
	const muzzle = lunarMuzzle(state.rover);
	const target = aim
		? { x: aim.x, y: LUNAR_BOULDER_HEIGHT, z: aim.z }
		: { x: muzzle.x, y: muzzle.y, z: muzzle.z - 1 };
	const direction = normalizeVector(subtractVector(target, muzzle));
	return {
		...state,
		shots: state.shots + 1,
		cooldownMs: LUNAR_BOLT_COOLDOWN_MS,
		nextId: state.nextId + 1,
		bolts: [
			...state.bolts,
			{
				id: state.nextId,
				position: muzzle,
				velocity: scaleVector(direction, LUNAR_BOLT_SPEED),
				lifeMs: LUNAR_BOLT_LIFE_MS,
			},
		],
	};
}

/**
 * Advances the round by one step of the simulation.
 *
 * The step is fixed, so the round ends the same way on every machine: what
 * a slow machine loses is frames, not game time.
 */
export function stepLunarState(
	state: ILunarRoverState,
	deltaMs: number
): ILunarRoverState {
	if (state.phase !== 'running') return state;
	const elapsed = Math.max(0, deltaMs);
	const seconds = elapsed / 1000;
	const elapsedMs = state.elapsedMs + elapsed;
	let score = state.score;
	let lives = state.lives;
	let ore = state.ore;
	let status: ILunarStatus = 'running';
	let nextId = state.nextId;
	const bursts: ILunarBurst[] = [];
	const rover = roverSphere(state);

	// The bolts fly.
	const bolts: ILunarBolt[] = [];
	for (const bolt of state.bolts) {
		const lifeMs = bolt.lifeMs - elapsed;
		if (lifeMs <= 0) continue;
		bolts.push({
			...bolt,
			position: addVector(bolt.position, scaleVector(bolt.velocity, seconds)),
			lifeMs,
		});
	}

	// The bodies travel towards the rover.
	const travelling: ILunarBody[] = [];
	for (const body of state.bodies) {
		travelling.push({
			...body,
			position: {
				x: body.position.x,
				y: body.position.y,
				z: body.position.z + LUNAR_BODY_SPEED * seconds,
			},
			spin: body.spin + LUNAR_SPIN_RATE * seconds,
		});
	}

	// A bolt that touches a boulder destroys it.
	const survivors: ILunarBolt[] = [];
	const shattered = new Set<number>();
	for (const bolt of bolts) {
		const boulder = travelling.find(
			(body) =>
				body.kind === 'boulder' &&
				!shattered.has(body.id) &&
				spheresTouch(
					{ position: bolt.position, radius: LUNAR_BOLT_RADIUS },
					{ position: body.position, radius: LUNAR_BOULDER_RADIUS }
				)
		);
		if (!boulder) {
			survivors.push(bolt);
			continue;
		}
		shattered.add(boulder.id);
		score += LUNAR_BOULDER_POINTS;
		status = 'boulder';
		bursts.push({
			id: nextId,
			position: boulder.position,
			kind: 'boulder',
			ageMs: 0,
		});
		nextId += 1;
	}

	// The rover touches what reaches it.
	const bodies: ILunarBody[] = [];
	for (const body of travelling) {
		if (shattered.has(body.id)) continue;
		if (body.position.z > LUNAR_DESPAWN_Z) continue;
		if (
			spheresTouch(
				{ position: body.position, radius: bodyRadius(body.kind) },
				rover
			)
		) {
			if (body.kind === 'ore') {
				ore += 1;
				score += LUNAR_ORE_POINTS;
				status = 'ore';
			} else {
				lives -= 1;
				status = 'hit';
			}
			bursts.push({
				id: nextId,
				position: body.position,
				kind: body.kind === 'ore' ? 'ore' : 'impact',
				ageMs: 0,
			});
			nextId += 1;
			continue;
		}
		bodies.push(body);
	}

	// The meteorites land.
	const meteorites: ILunarMeteorite[] = [];
	for (const meteorite of state.meteorites) {
		const fallenMs = meteorite.elapsedMs + elapsed;
		if (fallenMs < meteorite.durationMs) {
			meteorites.push({ ...meteorite, elapsedMs: fallenMs });
			continue;
		}
		if (
			spheresTouch(
				{
					position: meteorite.target,
					radius: LUNAR_METEORITE_RADIUS,
				},
				rover
			)
		) {
			lives -= 1;
			status = 'hit';
		} else {
			score += LUNAR_METEORITE_POINTS;
		}
		bursts.push({
			id: nextId,
			position: meteorite.target,
			kind: 'impact',
			ageMs: 0,
		});
		nextId += 1;
	}

	// The bursts that were already burning grow old.
	for (const burst of state.bursts) {
		const ageMs = burst.ageMs + elapsed;
		if (ageMs < LUNAR_BURST_LIFE_MS) bursts.push({ ...burst, ageMs });
	}

	// The plain sends the next body.
	let spawnElapsedMs = state.spawnElapsedMs + elapsed;
	let spawnIndex = state.spawnIndex;
	if (spawnElapsedMs >= LUNAR_SPAWN_INTERVAL_MS) {
		spawnElapsedMs %= LUNAR_SPAWN_INTERVAL_MS;
		const pattern = BODY_PATTERN[spawnIndex % BODY_PATTERN.length];
		if (pattern) {
			bodies.push({
				id: nextId,
				kind: pattern[1],
				position: {
					x: pattern[0],
					y: bodyHeight(pattern[1]),
					z: LUNAR_SPAWN_Z,
				},
				spin: 0,
			});
			nextId += 1;
		}
		spawnIndex += 1;
	}

	// The sky drops the next meteorite.
	let meteoriteElapsedMs = state.meteoriteElapsedMs + elapsed;
	let meteoriteIndex = state.meteoriteIndex;
	if (meteoriteElapsedMs >= LUNAR_METEORITE_INTERVAL_MS) {
		meteoriteElapsedMs %= LUNAR_METEORITE_INTERVAL_MS;
		const landing =
			METEORITE_PATTERN[meteoriteIndex % METEORITE_PATTERN.length];
		if (landing) {
			const target = { x: landing[0], y: 0, z: landing[1] };
			meteorites.push({
				id: nextId,
				origin: addVector(target, METEORITE_ORIGIN_OFFSET),
				target,
				elapsedMs: 0,
				durationMs: LUNAR_METEORITE_DURATION_MS,
			});
			nextId += 1;
		}
		meteoriteIndex += 1;
	}

	// The round ends when the rules say it does.
	let phase: ILunarPhase = 'running';
	if (lives <= 0) {
		phase = 'lost';
	} else if (ore >= LUNAR_GOAL_ORE) {
		score += LUNAR_BONUS + lives * 100;
		phase = 'won';
	} else if (elapsedMs >= LUNAR_TIME_LIMIT_MS) {
		phase = 'lost';
	}
	if (phase !== 'running') status = phase;

	return {
		phase,
		status,
		score,
		lives: Math.max(0, lives),
		ore,
		shots: state.shots,
		elapsedMs,
		cooldownMs: Math.max(0, state.cooldownMs - elapsed),
		spawnElapsedMs,
		meteoriteElapsedMs,
		spawnIndex,
		meteoriteIndex,
		nextId,
		rover: state.rover,
		bodies,
		meteorites,
		bolts: survivors,
		bursts,
	};
}

/**
 * The camera that watches the rover.
 *
 * It stands behind and above the rover and looks down the plain, so the
 * visitor sees the depth of the field: the bodies are small and far away
 * where they appear and large where they arrive. It follows the rover
 * across the plain and leans with it, which is what makes the scene move
 * when the player moves.
 */
export function lunarCamera(
	state: ILunarRoverState,
	view: ILunarView
): ILunarCamera {
	const rover = state.rover;
	const still = view.still === true;
	return {
		position: {
			x: still ? 0 : rover.x * 0.45,
			y: 4.2,
			z: rover.z + 9.5,
		},
		target: {
			x: still ? 0 : rover.x * 0.5,
			y: 0.6,
			z: rover.z - 7,
		},
		fovDeg: 55,
		aspect: view.aspect > 0 ? view.aspect : 1,
		near: 0.1,
		far: 220,
	};
}

/** The axes the camera looks along. */
interface ICameraAxes {
	readonly forward: IVector3;
	readonly right: IVector3;
	readonly up: IVector3;
}

function cameraAxes(camera: ILunarCamera): ICameraAxes {
	const forward = normalizeVector(
		subtractVector(camera.target, camera.position)
	);
	const right = normalizeVector(crossVector(forward, { x: 0, y: 1, z: 0 }));
	const up = crossVector(right, forward);
	return { forward, right, up };
}

/** How much of the stage one metre at one metre of depth covers. */
function focalLength(camera: ILunarCamera): number {
	return 1 / Math.tan((camera.fovDeg * Math.PI) / 360);
}

/**
 * Projects a point of the world onto the stage.
 *
 * The point is moved into the space of the camera, divided by its depth —
 * which is the whole of perspective — and mapped onto the stage. A boulder
 * twice as far away lands half as far from the centre of the view and
 * covers a quarter of the area, and the same function tells the fallback
 * painter where to put everything.
 */
export function projectPoint(
	point: IVector3,
	camera: ILunarCamera
): IProjectedPoint {
	const { forward, right, up } = cameraAxes(camera);
	const offset = subtractVector(point, camera.position);
	const depth = dotVector(offset, forward);
	if (depth <= camera.near) return { x: 0.5, y: 0.5, depth, visible: false };
	const focal = focalLength(camera);
	const across = (dotVector(offset, right) / depth) * focal;
	const rising = (dotVector(offset, up) / depth) * focal;
	return {
		x: (across / camera.aspect + 1) / 2,
		y: (1 - rising) / 2,
		depth,
		visible: true,
	};
}

/**
 * The point of the ground a point of the stage points at.
 *
 * The stage is walked backwards: the pixel becomes a direction in the space
 * of the camera, the direction becomes a ray, and the ray meets the plain.
 * This is the targeting of the game: a finger on the stage names a place in
 * the world, and the bolt flies there.
 */
export function groundPointAt(
	camera: ILunarCamera,
	point: IScreenPoint
): IVector3 | null {
	const { forward, right, up } = cameraAxes(camera);
	const focal = focalLength(camera);
	const across = ((point.x * 2 - 1) * camera.aspect) / focal;
	const rising = (1 - point.y * 2) / focal;
	const direction = normalizeVector(
		addVector(
			addVector(forward, scaleVector(right, across)),
			scaleVector(up, rising)
		)
	);
	if (direction.y > -1e-6) return null;
	const distance = -camera.position.y / direction.y;
	if (distance <= 0) return null;
	return addVector(camera.position, scaleVector(direction, distance));
}
