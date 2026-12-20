import { afterEach, describe, expect, it, vi } from 'vitest';
import { ARCADE_STEP_MS, ArcadeRafLoop } from './arcade-raf-loop.helper';

const originalRequestAnimationFrame = globalThis.requestAnimationFrame;
const originalCancelAnimationFrame = globalThis.cancelAnimationFrame;

afterEach(() => {
	globalThis.requestAnimationFrame = originalRequestAnimationFrame;
	globalThis.cancelAnimationFrame = originalCancelAnimationFrame;
});

describe('ArcadeRafLoop', () => {
	it('runs the simulation on a fixed step and stops scheduling exactly once', () => {
		const callbacks: FrameRequestCallback[] = [];
		const request = vi.fn((callback: FrameRequestCallback) => {
			callbacks.push(callback);
			return callbacks.length;
		});
		const cancel = vi.fn();
		globalThis.requestAnimationFrame = request;
		globalThis.cancelAnimationFrame = cancel;
		const deltas: number[] = [];
		const loop = new ArcadeRafLoop((delta) => deltas.push(delta));
		loop.start();
		callbacks[0]?.(100);
		callbacks[1]?.(270);
		/*
		 * The 170 ms the frame took are paid back as whole steps of the
		 * simulation, so the game advances by the same amount of its own time
		 * whatever the machine painted the frame at.
		 */
		expect(deltas).toHaveLength(Math.floor(170 / ARCADE_STEP_MS));
		expect(new Set(deltas)).toEqual(new Set([ARCADE_STEP_MS]));
		loop.stop();
		expect(loop.running()).toBe(false);
		expect(cancel).toHaveBeenCalledTimes(1);
	});

	it('does not let a frame that took a minute replay a minute at once', () => {
		const callbacks: FrameRequestCallback[] = [];
		globalThis.requestAnimationFrame = vi.fn((callback: FrameRequestCallback) => {
			callbacks.push(callback);
			return callbacks.length;
		});
		globalThis.cancelAnimationFrame = vi.fn();
		const deltas: number[] = [];
		const loop = new ArcadeRafLoop((delta) => deltas.push(delta));
		loop.start();
		callbacks[0]?.(0);
		callbacks[1]?.(60_000);
		/* A minute away is paid back as at most a quarter of a second. */
		expect(deltas).toHaveLength(Math.round(250 / ARCADE_STEP_MS));
		loop.stop();
	});
});
