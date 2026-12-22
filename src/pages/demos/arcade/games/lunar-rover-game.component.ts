import {
	afterNextRender,
	ChangeDetectionStrategy,
	Component,
	type ElementRef,
	type OnDestroy,
	signal,
	viewChild,
} from '@angular/core';
import type { IArcadeTextKey } from '../arcade-copy.translation';
import {
	ArcadeControlPadComponent,
	type IArcadeControlDirection,
} from '../arcade-control-pad.component';
import { ArcadeGameShellComponent } from '../arcade-game-shell.component';
import { ArcadeRafLoop } from '../arcade-raf-loop.helper';
import { ArcadeTextPipe } from '../arcade-text.pipe';
import type { IArcadePhase } from '../arcade.types';
import {
	createLunarState,
	fireLunarBolt,
	groundPointAt,
	type ILunarRoverState,
	type IVector3,
	LUNAR_GOAL_ORE,
	lunarCamera,
	lunarSecondsLeft,
	moveLunarRover,
	startLunarState,
	stepLunarState,
} from './lunar-rover.model';
import {
	createProjectionSurface,
	createWebglSurface,
	type ILunarSurface,
} from './lunar-rover.renderer';

/** A direction the rover moves in, as a step across and a step along. */
type ILunarStep = readonly [-1 | 0 | 1, -1 | 0 | 1];

/** The key a visitor presses, and the step it takes. */
const KEY_STEPS: Readonly<Record<string, ILunarStep>> = {
	ArrowLeft: [-1, 0],
	ArrowRight: [1, 0],
	ArrowUp: [0, -1],
	ArrowDown: [0, 1],
	a: [-1, 0],
	d: [1, 0],
	w: [0, -1],
	s: [0, 1],
};

/** The direction of the control pad, and the step it takes. */
const PAD_STEPS: Readonly<Record<IArcadeControlDirection, ILunarStep>> = {
	left: [-1, 0],
	right: [1, 0],
	up: [0, -1],
	down: [0, 1],
};

/**
 * The seventh game of the arcade: a rover on a plain, in three dimensions.
 *
 * The rules live in `lunar-rover.model.ts` and the picture lives in
 * `lunar-rover.renderer.ts`; this component owns the loop, the input and the
 * shell. The simulation runs on the fixed step of the arcade, so the round
 * ends the same way on every machine, and the renderer paints whatever the
 * simulation last said.
 */
@Component({
	selector: 'app-lunar-rover-game',
	standalone: true,
	imports: [
		ArcadeControlPadComponent,
		ArcadeGameShellComponent,
		ArcadeTextPipe,
	],
	templateUrl: './lunar-rover-game.component.html',
	styleUrl: './lunar-rover-game.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { '[attr.data-game-state]': 'phase()' },
})
export class LunarRoverGameComponent implements OnDestroy {
	readonly controlDirections = ['up', 'down', 'left', 'right'] as const;
	readonly goal = LUNAR_GOAL_ORE;
	readonly phase = signal<IArcadePhase>('ready');
	readonly score = signal(0);
	readonly lives = signal(3);
	readonly time = signal(lunarSecondsLeft(createLunarState()));
	readonly ore = signal(0);
	readonly shots = signal(0);
	readonly statusKey = signal<IArcadeTextKey>('ready');
	/** Which renderer paints the world, published for the evidence. */
	readonly renderer = signal<'loading' | 'webgl' | 'projection'>('loading');

	private readonly _canvas =
		viewChild<ElementRef<HTMLCanvasElement>>('canvas');
	private readonly _loop = new ArcadeRafLoop((deltaMs) =>
		this.advance(deltaMs)
	);
	private _state: ILunarRoverState = createLunarState();
	private _surface?: ILunarSurface;
	private _observer?: ResizeObserver;
	private _motion?: MediaQueryList;
	private _paintQueued = false;
	private _destroyed = false;

	constructor() {
		/*
		 * The renderer is built after the first paint, so the game is safe on
		 * the server: nothing here touches `document` or `window` while the
		 * page is being rendered.
		 */
		afterNextRender(() => void this._boot());
	}

	start(): void {
		this._loop.stop();
		this._state = startLunarState();
		this._publish();
		this._loop.start();
		this._paint();
	}

	reset(): void {
		this._loop.stop();
		this._state = createLunarState();
		this._publish();
		this._paint();
	}

	/** Advances the round by the steps the frame owes. */
	advance(deltaMs: number): void {
		if (this.phase() !== 'running') return;
		this._state = stepLunarState(this._state, deltaMs);
		this._publish();
		if (this._state.phase !== 'running') this._loop.stop();
		this._paint();
	}

	/** Moves the rover one step across the plain, or along it. */
	move(across: -1 | 0 | 1, along: -1 | 0 | 1): void {
		if (this.phase() !== 'running') return;
		this._state = moveLunarRover(this._state, { across, along });
		this._publish();
		this._paint();
	}

	/** Fires the cannon straight down the plain. */
	fire(): void {
		this._fire();
	}

	onKeydown(event: KeyboardEvent): void {
		if (event.key === ' ' || event.key === 'Enter') {
			event.preventDefault();
			this._fire();
			return;
		}
		const step = KEY_STEPS[event.key] ?? KEY_STEPS[event.key.toLowerCase()];
		if (!step) return;
		event.preventDefault();
		this.move(step[0], step[1]);
	}

	/**
	 * A tap on the stage aims the cannon.
	 *
	 * The pixel is walked back through the camera to the place of the plain
	 * it points at, and the bolt flies at that place: a finger aims in the
	 * world, not on the stage.
	 */
	onPointerDown(event: PointerEvent): void {
		if (this.phase() !== 'running') return;
		const stage = event.currentTarget;
		if (!(stage instanceof HTMLElement)) return;
		const bounds = stage.getBoundingClientRect();
		if (bounds.width === 0 || bounds.height === 0) return;
		const camera = lunarCamera(this._state, {
			aspect: bounds.width / bounds.height,
			still: this._still(),
		});
		const aim = groundPointAt(camera, {
			x: (event.clientX - bounds.left) / bounds.width,
			y: (event.clientY - bounds.top) / bounds.height,
		});
		this._fire(aim ?? undefined);
	}

	onControlDirection(direction: IArcadeControlDirection): void {
		const step = PAD_STEPS[direction];
		this.move(step[0], step[1]);
	}

	ngOnDestroy(): void {
		this._destroyed = true;
		this._loop.stop();
		this._observer?.disconnect();
		this._observer = undefined;
		this._surface?.release();
		this._surface = undefined;
	}

	private _fire(aim?: IVector3): void {
		if (this.phase() !== 'running') return;
		this._state = fireLunarBolt(this._state, aim);
		this._publish();
		this._paint();
	}

	private _publish(): void {
		const state = this._state;
		this.phase.set(state.phase);
		this.score.set(state.score);
		this.lives.set(state.lives);
		this.ore.set(state.ore);
		this.shots.set(state.shots);
		this.time.set(lunarSecondsLeft(state));
		this.statusKey.set(state.status);
	}

	/**
	 * Paints the world, once per frame.
	 *
	 * A frame that owes several steps of the simulation would otherwise
	 * render the scene once per step and paint the same picture several
	 * times: the paint is queued instead, and the microtask runs after the
	 * steps of the frame are done and before the browser shows it.
	 */
	private _paint(): void {
		if (this._paintQueued) return;
		this._paintQueued = true;
		queueMicrotask(() => {
			this._paintQueued = false;
			this._surface?.paint(this._state, this._still());
		});
	}

	/** Whether the visitor asked for a still picture. */
	private _still(): boolean {
		if (
			this._motion === undefined &&
			typeof globalThis.matchMedia === 'function'
		)
			this._motion = globalThis.matchMedia('(prefers-reduced-motion: reduce)');
		return this._motion?.matches ?? false;
	}

	private async _boot(): Promise<void> {
		const canvas = this._canvas()?.nativeElement;
		if (!canvas || this._destroyed) return;
		try {
			const three = await import('three');
			if (this._destroyed) return;
			this._surface = createWebglSurface(canvas, three);
			this.renderer.set('webgl');
			this._observe(this._surface, canvas);
		} catch {
			if (this._destroyed) return;
			this._observer?.disconnect();
			this._observer = undefined;
			this._surface?.release();
			this._surface = undefined;
			this._fallback(canvas);
		}
		this._paint();
	}

	/**
	 * Paints the game without a WebGL context.
	 *
	 * A machine that cannot give the game a context still plays the same
	 * game: the world is projected by the camera of the model onto a canvas.
	 * The stage publishes which renderer is painting.
	 */
	private _fallback(canvas: HTMLCanvasElement): void {
		try {
			const element =
				canvas.getContext('2d') === null
					? this._replaceCanvas(canvas)
					: canvas;
			this._surface = createProjectionSurface(element);
			this.renderer.set('projection');
			this._observe(this._surface, element);
		} catch {
			/*
			 * A machine that cannot paint at all still plays the round in the
			 * read-out of the shell, which is the state the game keeps.
			 */
		}
	}

	/** Swaps a canvas that already holds a context for one that does not. */
	private _replaceCanvas(canvas: HTMLCanvasElement): HTMLCanvasElement {
		const fresh = canvas.cloneNode(false) as HTMLCanvasElement;
		canvas.replaceWith(fresh);
		return fresh;
	}

	private _observe(
		surface: ILunarSurface,
		element: HTMLCanvasElement
	): void {
		const resize = (): void => {
			surface.resize(element.clientWidth, element.clientHeight);
			this._paint();
		};
		if (typeof ResizeObserver !== 'function') {
			resize();
			return;
		}
		this._observer = new ResizeObserver(resize);
		this._observer.observe(element);
		resize();
	}
}
