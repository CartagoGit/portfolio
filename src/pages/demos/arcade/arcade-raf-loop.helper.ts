export type IArcadeFrameCallback = (deltaMs: number) => void;

/**
 * The step the simulation advances on.
 *
 * The games are simulated on a fixed step, so the machine they run on does
 * not decide how they end: a visitor with a slow machine plays the same
 * game, at the same speed inside it, as a visitor with a fast one.
 */
export const ARCADE_STEP_MS = 1000 / 60;

/**
 * The most time one frame may catch up with.
 *
 * A tab that was in the background for a minute comes back with a minute of
 * elapsed time, and the player who was away does not have to watch the game
 * replay that minute in one frame. The time beyond this is dropped, so the
 * player comes back to a game that is still running.
 */
const MAX_CATCH_UP_MS = 250;

/**
 * Single-owner RAF loop: components start it explicitly and stop it on reset/destroy.
 *
 * The loop does not report the time the frame took: it reports the steps the
 * simulation advances on, and it runs as many of them as the frame owes. A
 * game that advanced by the time the frame took would run at the speed of
 * the machine — a slow machine would let the clock of the game run ahead of
 * the world of the game, and the game would end differently than its rules
 * say.
 */
export class ArcadeRafLoop {
	private _frameId: number | null = null;
	private _lastTimestamp: number | null = null;
	private _accumulatorMs = 0;

	constructor(private readonly _onFrame: IArcadeFrameCallback) {}

	start(): void {
		if (
			this.running() ||
			typeof globalThis.requestAnimationFrame !== 'function'
		)
			return;
		this._lastTimestamp = null;
		this._accumulatorMs = 0;
		this._frameId = globalThis.requestAnimationFrame(this._frame);
	}

	stop(): void {
		if (
			this._frameId !== null &&
			typeof globalThis.cancelAnimationFrame === 'function'
		)
			globalThis.cancelAnimationFrame(this._frameId);
		this._frameId = null;
		this._lastTimestamp = null;
		this._accumulatorMs = 0;
	}

	running(): boolean {
		return this._frameId !== null;
	}

	private readonly _frame = (timestamp: number): void => {
		if (this._frameId === null) return;
		const deltaMs =
			this._lastTimestamp === null
				? 0
				: Math.max(0, timestamp - this._lastTimestamp);
		this._lastTimestamp = timestamp;
		this._accumulatorMs = Math.min(
			this._accumulatorMs + deltaMs,
			MAX_CATCH_UP_MS
		);
		while (this._accumulatorMs >= ARCADE_STEP_MS) {
			this._accumulatorMs -= ARCADE_STEP_MS;
			this._onFrame(ARCADE_STEP_MS);
		}
		if (this._frameId !== null)
			this._frameId = globalThis.requestAnimationFrame(this._frame);
	};
}
