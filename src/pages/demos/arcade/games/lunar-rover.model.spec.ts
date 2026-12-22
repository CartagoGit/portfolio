import { describe, expect, it } from 'vitest';
import {
	fireLunarBolt,
	groundPointAt,
	type ILunarBody,
	type ILunarRoverState,
	LUNAR_BODY_SPEED,
	LUNAR_BOLT_COOLDOWN_MS,
	LUNAR_BONUS,
	LUNAR_BOULDER_HEIGHT,
	LUNAR_BOULDER_POINTS,
	LUNAR_GOAL_ORE,
	LUNAR_ORE_POINTS,
	LUNAR_ROVER_CENTRE_Y,
	lunarCamera,
	moveLunarRover,
	projectPoint,
	spheresTouch,
	startLunarState,
	stepLunarState,
} from './lunar-rover.model';

/** One step of the simulation, the one the loop of the arcade runs on. */
const STEP_MS = 1000 / 60;

/** A body of the field, standing where the test wants it. */
function body(spec: {
	readonly id: number;
	readonly kind: ILunarBody['kind'];
	readonly x: number;
	readonly y: number;
	readonly z: number;
}): ILunarBody {
	return {
		id: spec.id,
		kind: spec.kind,
		position: { x: spec.x, y: spec.y, z: spec.z },
		spin: 0,
	};
}

/** A running round that holds nothing but what the test puts in it. */
function emptyRound(state: Partial<ILunarRoverState> = {}): ILunarRoverState {
	return {
		...startLunarState(),
		bodies: [],
		meteorites: [],
		bolts: [],
		bursts: [],
		...state,
	};
}

describe('lunar rover collisions', () => {
	it('touches a boulder only when the two spheres meet in three dimensions', () => {
		const rover = {
			position: { x: 0, y: LUNAR_ROVER_CENTRE_Y, z: 0 },
			radius: 0.9,
		};
		// Directly above the rover: the same column, the same depth, no touch.
		expect(
			spheresTouch({ position: { x: 0, y: 5, z: 0 }, radius: 0.85 }, rover)
		).toBe(false);
		// Beside it, in the same column of the plain.
		expect(
			spheresTouch(
				{
					position: { x: 0, y: LUNAR_BOULDER_HEIGHT, z: -0.6 },
					radius: 0.85,
				},
				rover
			)
		).toBe(true);
		// Two metres down the plain: out of reach.
		expect(
			spheresTouch(
				{
					position: { x: 0, y: LUNAR_BOULDER_HEIGHT, z: -2 },
					radius: 0.85,
				},
				rover
			)
		).toBe(false);
	});

	it('takes a life when a boulder reaches the rover', () => {
		const state = emptyRound({
			bodies: [
				body({ id: 1, kind: 'boulder', x: 0, y: LUNAR_BOULDER_HEIGHT, z: -0.4 }),
			],
		});
		const next = stepLunarState(state, STEP_MS);
		expect(next.lives).toBe(state.lives - 1);
		expect(next.status).toBe('hit');
		expect(next.bodies).toEqual([]);
	});

	it('leaves the rover alone when a boulder passes over it', () => {
		const state = emptyRound({
			bodies: [body({ id: 1, kind: 'boulder', x: 0, y: 5, z: -0.4 })],
		});
		const next = stepLunarState(state, STEP_MS);
		expect(next.lives).toBe(state.lives);
		expect(next.bodies).toHaveLength(1);
	});

	it('collects ore that reaches the rover and scores it', () => {
		const state = emptyRound({
			bodies: [body({ id: 1, kind: 'ore', x: 0, y: 0.7, z: -0.4 })],
		});
		const next = stepLunarState(state, STEP_MS);
		expect(next.ore).toBe(1);
		expect(next.score).toBe(LUNAR_ORE_POINTS);
		expect(next.status).toBe('ore');
	});

	it('lands a meteorite on the rover and takes a life', () => {
		const state = emptyRound({
			meteorites: [
				{
					id: 9,
					origin: { x: -5, y: 18, z: -7 },
					target: { x: 0, y: 0, z: 0 },
					elapsedMs: 1_400,
					durationMs: 1_500,
				},
			],
		});
		const next = stepLunarState(state, 200);
		expect(next.lives).toBe(state.lives - 1);
		expect(next.meteorites).toEqual([]);
		expect(next.bursts).toHaveLength(1);
	});
});

describe('lunar rover targeting', () => {
	it('destroys the boulder a bolt is aimed at', () => {
		let state = emptyRound({
			bodies: [
				body({ id: 1, kind: 'boulder', x: 0, y: LUNAR_BOULDER_HEIGHT, z: -12 }),
			],
		});
		state = fireLunarBolt(state, { x: 0, y: 0, z: -12 });
		expect(state.bolts).toHaveLength(1);
		expect(state.shots).toBe(1);
		let shattered = false;
		for (let step = 0; step < 60 && !shattered; step += 1) {
			const next = stepLunarState(state, STEP_MS);
			shattered = next.bodies.length === 0;
			state = next;
		}
		expect(shattered).toBe(true);
		expect(state.score).toBe(LUNAR_BOULDER_POINTS);
		expect(state.status).toBe('boulder');
	});

	it('leaves the boulder alone when the bolt is aimed somewhere else', () => {
		let state = emptyRound({
			bodies: [
				body({ id: 1, kind: 'boulder', x: 0, y: LUNAR_BOULDER_HEIGHT, z: -12 }),
			],
		});
		state = fireLunarBolt(state, { x: 6, y: 0, z: -12 });
		for (let step = 0; step < 30; step += 1)
			state = stepLunarState(state, STEP_MS);
		expect(state.bodies.map((entry) => entry.id)).toEqual([1]);
		expect(state.score).toBe(0);
		expect(state.lives).toBe(startLunarState().lives);
	});

	it('flies the bolt along the direction the aim names', () => {
		const state = fireLunarBolt(emptyRound(), { x: 4, y: 0, z: -10 });
		const bolt = state.bolts[0];
		expect(bolt).toBeDefined();
		// The aim is a place of the world, so the bolt travels towards it.
		expect(bolt?.velocity.x).toBeGreaterThan(0);
		expect(bolt?.velocity.z).toBeLessThan(0);
		expect(
			Math.hypot(
				bolt?.velocity.x ?? 0,
				bolt?.velocity.y ?? 0,
				bolt?.velocity.z ?? 0
			)
		).toBeCloseTo(26, 3);
	});

	it('refuses a second bolt until the cannon has cooled', () => {
		const first = fireLunarBolt(emptyRound());
		const second = fireLunarBolt(first);
		expect(second.bolts).toHaveLength(1);
		const cooled = stepLunarState(second, LUNAR_BOLT_COOLDOWN_MS);
		expect(fireLunarBolt(cooled).bolts).toHaveLength(2);
	});
});

describe('lunar rover camera', () => {
	const camera = lunarCamera(startLunarState(), { aspect: 16 / 9 });

	it('projects the points of one ray onto the same place of the stage', () => {
		const near = { x: 1.5, y: 0, z: -4 };
		const far = {
			x: camera.position.x + (near.x - camera.position.x) * 2,
			y: camera.position.y + (near.y - camera.position.y) * 2,
			z: camera.position.z + (near.z - camera.position.z) * 2,
		};
		const projectedNear = projectPoint(near, camera);
		const projectedFar = projectPoint(far, camera);
		expect(projectedNear.visible).toBe(true);
		expect(projectedFar.visible).toBe(true);
		expect(projectedFar.x).toBeCloseTo(projectedNear.x, 6);
		expect(projectedFar.y).toBeCloseTo(projectedNear.y, 6);
		expect(projectedFar.depth).toBeCloseTo(projectedNear.depth * 2, 6);
	});

	it('shrinks what is farther away', () => {
		const nearLeft = projectPoint({ x: 0, y: 0, z: -6 }, camera);
		const nearRight = projectPoint({ x: 2, y: 0, z: -6 }, camera);
		const farLeft = projectPoint({ x: 0, y: 0, z: -20 }, camera);
		const farRight = projectPoint({ x: 2, y: 0, z: -20 }, camera);
		const nearSpan = Math.abs(nearRight.x - nearLeft.x);
		const farSpan = Math.abs(farRight.x - farLeft.x);
		expect(nearSpan).toBeGreaterThan(0);
		expect(farSpan).toBeLessThan(nearSpan * 0.62);
		expect(farSpan).toBeGreaterThan(nearSpan * 0.4);
	});

	it('finds the place of the plain a point of the stage points at', () => {
		const place = { x: 2, y: 0, z: -6 };
		const projected = projectPoint(place, camera);
		const found = groundPointAt(camera, {
			x: projected.x,
			y: projected.y,
		});
		expect(found).not.toBeNull();
		expect(found?.x).toBeCloseTo(place.x, 3);
		expect(found?.y).toBeCloseTo(place.y, 3);
		expect(found?.z).toBeCloseTo(place.z, 3);
	});

	it('follows the rover across the plain', () => {
		const moved = moveLunarRover(startLunarState(), { across: 1, along: 0 });
		expect(moved.rover.x).toBeGreaterThan(0);
		expect(
			lunarCamera(moved, { aspect: 16 / 9 }).position.x
		).toBeGreaterThan(camera.position.x);
	});
});

describe('lunar rover rules', () => {
	it('wins the round when the ore is collected', () => {
		const state = emptyRound({
			ore: LUNAR_GOAL_ORE - 1,
			bodies: [body({ id: 1, kind: 'ore', x: 0, y: 0.7, z: -0.4 })],
		});
		const next = stepLunarState(state, STEP_MS);
		expect(next.phase).toBe('won');
		expect(next.status).toBe('won');
		expect(next.score).toBe(
			LUNAR_ORE_POINTS + LUNAR_BONUS + next.lives * 100
		);
	});

	it('loses the round when the last life is gone', () => {
		const state = emptyRound({
			lives: 1,
			bodies: [
				body({ id: 1, kind: 'boulder', x: 0, y: LUNAR_BOULDER_HEIGHT, z: -0.4 }),
			],
		});
		const next = stepLunarState(state, STEP_MS);
		expect(next.phase).toBe('lost');
		expect(next.lives).toBe(0);
	});

	it('loses the round when the time runs out', () => {
		const state = emptyRound({ elapsedMs: 59_990 });
		const next = stepLunarState(state, STEP_MS);
		expect(next.phase).toBe('lost');
	});

	it('does not move a round that is not running', () => {
		const ready = { ...startLunarState(), phase: 'ready' as const };
		expect(stepLunarState(ready, STEP_MS)).toBe(ready);
		expect(moveLunarRover(ready, { across: 1, along: 0 })).toBe(ready);
		expect(fireLunarBolt(ready)).toBe(ready);
	});

	it('plays the same round the same way twice', () => {
		const play = (): ILunarRoverState => {
			let state = startLunarState();
			for (let step = 0; step < 600; step += 1)
				state = stepLunarState(state, STEP_MS);
			return state;
		};
		expect(play()).toEqual(play());
	});

	it('sends bodies down the plain at the speed the rules give', () => {
		const state = emptyRound({
			bodies: [body({ id: 1, kind: 'ore', x: 0, y: 0.7, z: -20 })],
		});
		const next = stepLunarState(state, 1_000);
		expect(next.bodies[0]?.position.z).toBeCloseTo(
			-20 + LUNAR_BODY_SPEED,
			5
		);
	});
});
