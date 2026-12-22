import {
	afterNextRender,
	ChangeDetectionStrategy,
	Component,
	computed,
	effect,
	type ElementRef,
	inject,
	Injector,
	input,
	signal,
	viewChild,
} from '@angular/core';
import type { gsap } from 'gsap';
import { TranslatePipe } from '../../../../lang/translate.pipe';
import { TechTileBase } from '../tech-tile.directive';
import { TechTileStatusComponent } from '../tech-tile-status.component';
import {
	GSAP_COUNTER,
	GSAP_DEFAULT_EXAMPLE,
	GSAP_DRAW_DOT,
	GSAP_DRAW_PATHS,
	GSAP_EXAMPLES,
	GSAP_SCENE_BARS,
	GSAP_SCENE_CARDS,
	GSAP_STAGGER_CELLS,
	GSAP_STAGGER_COLUMNS,
	GSAP_STAGGER_ROWS,
	type IGsapExample,
	type IGsapExampleId,
} from './gsap-sample.model';

/** What a builder needs to compose the timeline of one example. */
interface IGsapBuild {
	readonly gsap: typeof gsap;
	readonly stage: HTMLElement;
	readonly timeline: gsap.core.Timeline;
	/** The number the counter example tweens, read back on every update. */
	readonly counter: { value: number };
}

/**
 * The motion tile.
 *
 * The tile offers four examples — the composed scene, a staggered grid, a
 * tweened counter and a figure that draws itself — and each one is a real
 * timeline the visitor plays, pauses and scrubs.
 *
 * Two things made the control read as dead:
 *
 * - The scrub control was bound to the playhead as a fraction while the
 *   range itself runs from 0 to 100, so the thumb sat at the far left and
 *   jumped back after every drag: the visitor could not see where the
 *   timeline was, and a play started from an invisible position.
 * - The press did nothing at all while the library was still downloading,
 *   although the scene was already painted and the control was already
 *   live, and it rewound the timeline to an empty stage instead of
 *   running it from where it was.
 *
 * The stage is still composed in its final state, so no example is ever
 * empty before the visitor touches it, and the control says what the next
 * press will do: play, pause or replay.
 */
@Component({
	selector: 'app-gsap-tile',
	imports: [TranslatePipe, TechTileStatusComponent],
	template: `
		<div class="tech-tile">
			<div class="tech-tile__viewport">
				<div #stage class="tech-tile__canvas">
					@switch (exampleId()) {
						@case ('scene') {
							<div class="tech-tile__scene" style="height: 100%">
								<div class="tech-tile__scene-head">
									<p class="tech-tile__scene-kicker">
										{{ 'pages.demos.techLabGsapKicker' | translate }}
									</p>
									<p class="tech-tile__scene-title">
										{{ 'pages.demos.techLabGsapTitle' | translate }}
									</p>
								</div>
								<div class="tech-tile__scene-chart">
									@for (bar of bars; track $index) {
										<i [style.--bar-height.%]="bar"></i>
									}
								</div>
								<div class="tech-tile__scene-cards">
									@for (card of cards; track $index) {
										<article
											class="tech-tile__scene-card"
											[style.--card-width.%]="card">
											<b>{{ 'pages.demos.techLabGsapCardLabel' | translate }}</b>
											<span>{{ 'pages.demos.techLabGsapCardValue' | translate }}</span>
										</article>
									}
								</div>
							</div>
						}
						@case ('stagger') {
							<div class="tech-tile__preview" style="height: 100%">
								<div style="display: grid; gap: 1rem; width: min(100%, 540px)">
									<p class="tech-tile__scene-title">
										{{ example().titleKey | translate }}
									</p>
									<div
										style="display: grid; gap: 0.45rem"
										[style.grid-template-columns]="gridColumns">
										@for (cell of cells; track cell) {
											<i
												class="tech-tile__stagger-cell"
												style="display: block; aspect-ratio: 1; border-radius: 7px"
												[style.background]="cellTone(cell)"></i>
										}
									</div>
								</div>
							</div>
						}
						@case ('counter') {
							<div class="tech-tile__preview" style="height: 100%">
								<div
									style="display: grid; gap: 0.8rem; justify-items: center; width: min(100%, 420px); text-align: center">
									<p class="tech-tile__scene-title">
										{{ example().titleKey | translate }}
									</p>
									<p
										class="tech-tile__hud"
										style="font-size: clamp(2.2rem, 7vw, 3.6rem); font-weight: 700; line-height: 1">
										<span>{{ counter() }}</span>
										<span style="font-size: 0.35em; font-weight: 400">{{ unit }}</span>
									</p>
									<div
										style="width: 100%; height: 10px; overflow: hidden; border-radius: 999px; background: color-mix(in srgb, var(--line) 60%, transparent)">
										<i
											class="tech-tile__counter-bar"
											style="display: block; height: 100%; border-radius: inherit; background: var(--cyan); transform-origin: 0 50%"></i>
									</div>
									<p class="tech-tile__hint">
										{{ 'pages.demos.techLabGsapCardValue' | translate }}
									</p>
								</div>
							</div>
						}
						@case ('draw') {
							<div class="tech-tile__preview" style="height: 100%">
								<div
									style="display: grid; gap: 1rem; justify-items: center; width: min(100%, 560px)">
									<p class="tech-tile__scene-title">
										{{ example().titleKey | translate }}
									</p>
									<svg
										viewBox="0 0 320 120"
										role="img"
										style="width: 100%; height: auto; overflow: visible"
										[attr.aria-label]="example().titleKey | translate">
										@for (path of paths; track $index) {
											<path
												class="tech-tile__draw-path"
												[attr.d]="path"
												fill="none"
												stroke="var(--cyan)"
												stroke-width="3"
												stroke-linecap="round"
												stroke-linejoin="round" />
										}
										<circle
											class="tech-tile__draw-dot"
											[attr.cx]="dot.cx"
											[attr.cy]="dot.cy"
											[attr.r]="dot.r"
											fill="var(--lime)" />
									</svg>
								</div>
							</div>
						}
					}
				</div>
				<app-tech-tile-status
					[status]="status()"
					[library]="library"
					[reason]="failure()"
					(retry)="retry()" />
			</div>
			<div
				class="tech-tile__choices"
				role="group"
				[attr.aria-label]="'pages.demos.techLabGsapExamples' | translate">
				@for (option of examples; track option.id) {
					<button
						type="button"
						[attr.aria-pressed]="exampleId() === option.id"
						(click)="selectExample(option.id)">
						{{ option.labelKey | translate }}
					</button>
				}
			</div>
			<div class="tech-tile__controls">
				<button
					type="button"
					[attr.aria-pressed]="playing()"
					(click)="toggle()">
					{{ controlLabel() | translate }}
				</button>
				<input
					type="range"
					min="0"
					max="100"
					step="1"
					[attr.aria-label]="'pages.demos.techLabHintScrub' | translate"
					[value]="percent()"
					(input)="scrub($event)" />
				@if (chapters().length > 0) {
					<ol class="tech-tile__chapters">
						@for (chapter of chapters(); track chapter; let index = $index) {
							<li
								class="tech-tile__chapter"
								[class.is-current]="currentChapter() === index">
								{{ chapter | translate }}
							</li>
						}
					</ol>
				}
				<p class="tech-tile__hint">
					{{ 'pages.demos.techLabHintScrub' | translate }}
				</p>
			</div>
		</div>
	`,
	styleUrl: '../tech-tile.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GsapTileComponent extends TechTileBase {
	readonly resetToken = input.required<number>();
	/** The library this tile demonstrates. */
	readonly library = 'GSAP';
	readonly examples = GSAP_EXAMPLES;
	readonly bars = GSAP_SCENE_BARS;
	readonly cards = GSAP_SCENE_CARDS;
	readonly cells = GSAP_STAGGER_CELLS;
	readonly paths = GSAP_DRAW_PATHS;
	readonly dot = GSAP_DRAW_DOT;
	readonly unit = GSAP_COUNTER.unit;
	/** The columns of the staggered grid, as the stage lays them out. */
	readonly gridColumns = `repeat(${GSAP_STAGGER_COLUMNS}, minmax(0, 1fr))`;
	/** The example the stage is showing. */
	readonly exampleId = signal<IGsapExampleId>('scene');
	readonly playing = signal(false);
	/** How far the timeline has run, from 0 to 1. */
	readonly progress = signal(1);
	/** The number the counter example tweens. */
	readonly counter = signal<number>(GSAP_COUNTER.to);
	/** The chapter the timeline is in, from 0 to the last one. */
	readonly currentChapter = signal(0);

	/** The example that is showing, with its copy and its chapters. */
	readonly example = computed<IGsapExample>(
		() =>
			GSAP_EXAMPLES.find(({ id }) => id === this.exampleId()) ??
			GSAP_DEFAULT_EXAMPLE
	);
	/** The chapters of the timeline that is showing. */
	readonly chapters = computed<readonly string[]>(
		() => this.example().chapterKeys
	);
	/** The playhead as the scrub control reads it, from 0 to 100. */
	readonly percent = computed(() => Math.round(this.progress() * 100));
	/** What the next press of the control will do. */
	readonly controlLabel = computed(() => {
		if (this.playing()) return 'pages.demos.techLabPause';
		return this.progress() >= 1
			? 'pages.demos.techLabGsapReplay'
			: 'pages.demos.techLabGsapPlay';
	});

	private readonly _stage = viewChild<ElementRef<HTMLDivElement>>('stage');
	private readonly _injector = inject(Injector);
	private readonly _counter = { value: GSAP_COUNTER.to };
	private _gsap?: typeof gsap;
	private _timeline?: gsap.core.Timeline;
	private _pendingPlay = false;

	constructor() {
		super();
		this.track(() => this._teardown());
		afterNextRender(() => void this._boot());
		effect(() => {
			this.resetToken();
			this._rest();
		});
	}

	/** Plays the timeline from where it is, or pauses it. */
	toggle(): void {
		if (!this._timeline) {
			/*
			 * The library is still downloading, or it failed: a press must
			 * never be a silent no-op, so it is remembered and a failed
			 * library is asked to boot again.
			 */
			this._pendingPlay = true;
			if (this.status() === 'failed') this.retry();
			return;
		}
		if (this.playing()) {
			this._pause();
			return;
		}
		this._play();
	}

	/** Moves the timeline to the position the scrub control says. */
	scrub(event: Event): void {
		const target = event.target as HTMLInputElement | null;
		if (!target) return;
		this._pause();
		this._seek(Number(target.value) / 100);
	}

	/** Shows another example; the timeline of the old one is killed. */
	selectExample(id: IGsapExampleId): void {
		if (id === this.exampleId()) return;
		this._teardown();
		this.exampleId.set(id);
		afterNextRender(() => this._build(), { injector: this._injector });
	}

	/** The tone of a cell of the staggered grid. */
	cellTone(index: number): string {
		return index % 3 === 0
			? 'linear-gradient(to top, color-mix(in srgb, var(--lime) 30%, var(--surface-2)), var(--lime))'
			: 'linear-gradient(to top, color-mix(in srgb, var(--cyan) 30%, var(--surface-2)), var(--cyan))';
	}

	/** Boots the library again after a failure. */
	retry(): void {
		this.status.set('loading');
		void this._boot();
	}

	private async _boot(): Promise<void> {
		if (this._gsap) {
			this._build();
			return;
		}
		try {
			const module = await import('gsap');
			if (this.destroyed) return;
			this._gsap = module.gsap ?? module.default;
			this._build();
		} catch (reason) {
			if (this.destroyed) return;
			this.markFailed(reason);
		}
	}

	/** Builds the timeline of the example that is showing. */
	private _build(): void {
		const stage = this._stage()?.nativeElement;
		const gsap = this._gsap;
		if (!stage || !gsap || this.destroyed) return;
		this._teardown();
		this._counter.value = GSAP_COUNTER.to;
		try {
			const timeline = gsap.timeline({
				paused: true,
				onUpdate: () => this._sync(),
				onComplete: () => {
					this.playing.set(false);
					this._sync();
				},
			});
			const build: IGsapBuild = {
				gsap,
				stage,
				timeline,
				counter: this._counter,
			};
			switch (this.exampleId()) {
				case 'scene':
					this._buildScene(build);
					break;
				case 'stagger':
					this._buildStagger(build);
					break;
				case 'counter':
					this._buildCounter(build);
					break;
				case 'draw':
					this._buildDraw(build);
					break;
			}
			this._timeline = timeline;
			// The example rests in its final state until the visitor plays.
			this._seek(1);
			this.markReady();
			if (this._pendingPlay) this._play();
		} catch (reason) {
			if (this.destroyed) return;
			this.markFailed(reason);
		}
	}

	/** The composed scene: the title resolves, the chart draws, the cards cascade. */
	private _buildScene({ gsap, stage, timeline }: IGsapBuild): void {
		const title = stage.querySelector('.tech-tile__scene-title');
		const kicker = stage.querySelector('.tech-tile__scene-kicker');
		const bars = stage.querySelectorAll('.tech-tile__scene-chart > i');
		const cards = stage.querySelectorAll('.tech-tile__scene-card');
		if (!title || !kicker || bars.length === 0 || cards.length === 0) {
			throw new Error('The motion scene is missing its elements');
		}

		/*
		 * The scene is composed in its final state first, so the stage is
		 * never empty: the visitor sees the finished composition before
		 * touching anything, and the timeline animates it from there.
		 */
		gsap.set([title, kicker], { yPercent: 0, opacity: 1 });
		gsap.set(bars, { scaleY: 1, opacity: 1 });
		gsap.set(cards, { y: 0, opacity: 1, rotation: 0 });

		// Chapter one — the title resolves.
		timeline
			.fromTo(
				kicker,
				{ yPercent: 120, opacity: 0 },
				{
					yPercent: 0,
					opacity: 1,
					duration: 0.45,
					ease: 'power3.out',
				},
				0
			)
			.fromTo(
				title,
				{ yPercent: 140, opacity: 0 },
				{
					yPercent: 0,
					opacity: 1,
					duration: 0.6,
					ease: 'power3.out',
				},
				0.12
			);

		// Chapter two — the chart draws itself.
		timeline.fromTo(
			bars,
			{ scaleY: 0.02, opacity: 0.2 },
			{
				scaleY: 1,
				opacity: 1,
				duration: 0.7,
				ease: 'power3.out',
				stagger: 0.07,
			},
			0.42
		);

		// Chapter three — the cards cascade in.
		timeline.fromTo(
			cards,
			{ y: 26, opacity: 0, rotation: -3 },
			{
				y: 0,
				opacity: 1,
				rotation: 0,
				duration: 0.55,
				ease: 'back.out(1.6)',
				stagger: 0.12,
			},
			0.78
		);
	}

	/** The staggered reveal: every cell of the grid arrives on its own beat. */
	private _buildStagger({ gsap, stage, timeline }: IGsapBuild): void {
		const title = stage.querySelector('.tech-tile__scene-title');
		const cells = stage.querySelectorAll('.tech-tile__stagger-cell');
		if (!title || cells.length === 0) {
			throw new Error('The staggered grid is missing its cells');
		}
		gsap.set(title, { yPercent: 0, opacity: 1 });
		gsap.set(cells, { scale: 1, opacity: 1, rotation: 0 });
		timeline.fromTo(
			title,
			{ yPercent: 60, opacity: 0 },
			{ yPercent: 0, opacity: 1, duration: 0.45, ease: 'power3.out' },
			0
		);
		timeline.fromTo(
			cells,
			{ scale: 0, opacity: 0, rotation: -40 },
			{
				scale: 1,
				opacity: 1,
				rotation: 0,
				duration: 0.55,
				ease: 'back.out(1.8)',
				stagger: {
					each: 0.04,
					from: 'center',
					grid: [GSAP_STAGGER_ROWS, GSAP_STAGGER_COLUMNS],
				},
			},
			0.15
		);
	}

	/** The counter: a number and its bar tween to the value of the timeline. */
	private _buildCounter({ gsap, stage, timeline, counter }: IGsapBuild): void {
		const title = stage.querySelector('.tech-tile__scene-title');
		const bar = stage.querySelector('.tech-tile__counter-bar');
		if (!title || !bar) {
			throw new Error('The counter is missing its parts');
		}
		gsap.set(title, { yPercent: 0, opacity: 1 });
		gsap.set(bar, { scaleX: 1 });
		timeline.fromTo(
			title,
			{ yPercent: 60, opacity: 0 },
			{ yPercent: 0, opacity: 1, duration: 0.45, ease: 'power3.out' },
			0
		);
		timeline.fromTo(
			bar,
			{ scaleX: 0 },
			{ scaleX: 1, duration: 1.2, ease: 'power2.out' },
			0.1
		);
		timeline.fromTo(
			counter,
			{ value: GSAP_COUNTER.from },
			{ value: GSAP_COUNTER.to, duration: 1.2, ease: 'power2.out' },
			0.1
		);
	}

	/** The drawing: every path of the figure draws itself from its own start. */
	private _buildDraw({ gsap, stage, timeline }: IGsapBuild): void {
		const title = stage.querySelector('.tech-tile__scene-title');
		const dot = stage.querySelector('.tech-tile__draw-dot');
		const paths = stage.querySelectorAll<SVGPathElement>(
			'.tech-tile__draw-path'
		);
		if (!title || !dot || paths.length === 0) {
			throw new Error('The drawing is missing its paths');
		}
		gsap.set(title, { yPercent: 0, opacity: 1 });
		gsap.set(dot, { scale: 1, opacity: 1, transformOrigin: '50% 50%' });
		timeline.fromTo(
			title,
			{ yPercent: 60, opacity: 0 },
			{ yPercent: 0, opacity: 1, duration: 0.45, ease: 'power3.out' },
			0
		);
		paths.forEach((path, index) => {
			const length = Math.max(1, path.getTotalLength());
			gsap.set(path, { strokeDasharray: length, strokeDashoffset: 0 });
			timeline.fromTo(
				path,
				{ strokeDashoffset: length },
				{
					strokeDashoffset: 0,
					duration: 1.1,
					ease: 'power2.inOut',
				},
				0.1 + index * 0.25
			);
		});
		timeline.fromTo(
			dot,
			{ scale: 0, opacity: 0 },
			{
				scale: 1,
				opacity: 1,
				duration: 0.4,
				ease: 'back.out(2.4)',
			},
			1.3
		);
	}

	/** Reads the timeline back into the signals the tile shows. */
	private _sync(): void {
		const value = this._timeline?.progress();
		if (value === undefined) return;
		this._read(value);
	}

	private _read(value: number): void {
		this.progress.set(value);
		this.currentChapter.set(this._chapterOf(value));
		this.counter.set(Math.round(this._counter.value));
	}

	private _seek(value: number): void {
		this._timeline?.progress(value);
		this._read(value);
	}

	private _play(): void {
		const timeline = this._timeline;
		this._pendingPlay = false;
		if (!timeline) return;
		// A finished timeline has nothing left to run, so it starts again.
		if (timeline.progress() >= 1) this._seek(0);
		timeline.play();
		this.playing.set(true);
	}

	private _pause(): void {
		this._timeline?.pause();
		this.playing.set(false);
	}

	/** Puts the example back to the state the tile opens with. */
	private _rest(): void {
		this._pause();
		this._seek(1);
	}

	/** Kills the timeline and every tween it owns. */
	private _teardown(): void {
		const timeline = this._timeline;
		const stage = this._stage()?.nativeElement;
		this._timeline = undefined;
		this.playing.set(false);
		this._pendingPlay = false;
		if (!timeline) return;
		/*
		 * `kill()` on a timeline only detaches the timeline itself, so
		 * every tween it owns is killed first and the ones the stage was
		 * composed with are killed by their target.
		 */
		for (const child of timeline.getChildren(true, true, false)) child.kill();
		timeline.kill();
		if (stage) this._gsap?.killTweensOf(stage.querySelectorAll('*'));
	}

	/** The chapter a given progress belongs to. */
	private _chapterOf(progress: number): number {
		const count = this.chapters().length;
		if (count <= 1) return 0;
		return Math.min(count - 1, Math.max(0, Math.floor(progress * count)));
	}
}
