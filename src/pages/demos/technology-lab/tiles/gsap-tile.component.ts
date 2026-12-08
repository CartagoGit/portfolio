import {
	afterNextRender,
	ChangeDetectionStrategy,
	Component,
	effect,
	type ElementRef,
	input,
	signal,
	viewChild,
} from '@angular/core';
import type { gsap } from 'gsap';
import { TranslatePipe } from '../../../../lang/translate.pipe';
import { TechTileBase } from '../tech-tile.directive';
import { TechTileStatusComponent } from '../tech-tile-status.component';

/** The height of each bar of the chart, in percent. */
const BARS: readonly number[] = [34, 58, 46, 72, 64, 88, 52, 76] as const;

/** The label of each chapter of the timeline. */
const CHAPTERS: readonly string[] = [
	'pages.demos.techLabGsapChapterIntro',
	'pages.demos.techLabGsapChapterChart',
	'pages.demos.techLabGsapChapterCards',
] as const;

/** The width of each card of the scene, in percent. */
const CARDS: readonly number[] = [92, 74, 58] as const;

/**
 * The motion tile.
 *
 * The library was showing eight bars that never appeared: the timeline
 * was created paused and GSAP renders the "from" state of a `fromTo`
 * tween right away, so the bars sat at `scaleY: 0.04` and `opacity: 0.3`
 * — a hairline — until the visitor pressed start. The stage read as
 * empty and the tile read as broken.
 *
 * The scene here is composed in its final state and the timeline
 * animates it from there. The timeline has three chapters — the title
 * resolves, the chart draws itself, the cards cascade in — and the
 * scrub control moves that same timeline, so the control and the
 * library are the same thing.
 */
@Component({
	selector: 'app-gsap-tile',
	imports: [TranslatePipe, TechTileStatusComponent],
	template: `
		<div class="tech-tile">
			<div class="tech-tile__viewport">
				<div #stage class="tech-tile__canvas tech-tile__scene">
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
				<app-tech-tile-status
					[status]="status()"
					[library]="library"
					[reason]="failure()"
					(retry)="retry()" />
			</div>
			<div class="tech-tile__controls">
				<button
					type="button"
					[attr.aria-pressed]="playing()"
					(click)="toggle()">
					{{
						(playing()
							? 'pages.demos.techLabPause'
							: 'pages.demos.techLabStart'
						) | translate
					}}
				</button>
				<input
					type="range"
					min="0"
					max="100"
					step="1"
					[attr.aria-label]="'pages.demos.techLabHintScrub' | translate"
					[value]="progress()"
					(input)="scrub($event)" />
				<ol class="tech-tile__chapters">
					@for (chapter of chapters; track chapter; let index = $index) {
						<li
							class="tech-tile__chapter"
							[class.is-current]="currentChapter() === index">
							{{ chapter | translate }}
						</li>
					}
				</ol>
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
	readonly bars = BARS;
	readonly cards = CARDS;
	readonly chapters = CHAPTERS;
	readonly playing = signal(false);
	readonly progress = signal(0);
	/** The chapter the timeline is in, from 0 to 2. */
	readonly currentChapter = signal(0);

	private readonly _stage = viewChild<ElementRef<HTMLDivElement>>('stage');
	private _timeline?: gsap.core.Timeline;
	private _onUpdate?: () => void;

	constructor() {
		super();
		afterNextRender(() => void this._boot());
		effect(() => {
			this.resetToken();
			this._seek(0);
			this.playing.set(false);
			this.currentChapter.set(0);
		});
	}

	toggle(): void {
		const timeline = this._timeline;
		if (!timeline) return;
		if (this.playing()) {
			timeline.pause();
			this.playing.set(false);
			return;
		}
		if (this.progress() >= 1) this._seek(0);
		timeline.play();
		this.playing.set(true);
	}

	scrub(event: Event): void {
		const target = event.target as HTMLInputElement | null;
		if (!target) return;
		this.playing.set(false);
		this._timeline?.pause();
		this._seek(Number(target.value) / 100);
	}

	private _seek(value: number): void {
		this._timeline?.progress(value);
		this.progress.set(value);
		this.currentChapter.set(this._chapterOf(value));
	}

	/** The chapter a given progress belongs to. */
	private _chapterOf(progress: number): number {
		if (progress < 0.34) return 0;
		if (progress < 0.68) return 1;
		return 2;
	}

	/** Boots the library again after a failure. */
	retry(): void {
		this.status.set('loading');
		void this._boot();
	}

	private async _boot(): Promise<void> {
		const stage = this._stage()?.nativeElement;
		if (!stage) return;
		try {
			const module = await import('gsap');
			if (this.destroyed) return;
			const gsap = module.gsap ?? module.default;
			const title = stage.querySelector('.tech-tile__scene-title');
			const kicker = stage.querySelector('.tech-tile__scene-kicker');
			const bars = stage.querySelectorAll('.tech-tile__scene-chart > i');
			const cards = stage.querySelectorAll('.tech-tile__scene-card');
			if (!title || !kicker || bars.length === 0) {
				throw new Error('The motion scene is missing its elements');
			}

			/*
			 * The scene is composed in its final state first, so the
			 * stage is never empty: the visitor sees the finished
			 * composition before touching anything, and the timeline
			 * animates it from there.
			 */
			gsap.set(title, { yPercent: 0, opacity: 1 });
			gsap.set(kicker, { yPercent: 0, opacity: 1 });
			gsap.set(bars, { scaleY: 1, opacity: 1 });
			gsap.set(cards, { y: 0, opacity: 1, rotation: 0 });

			this._onUpdate = () => {
				const value = this._timeline?.progress() ?? 0;
				this.progress.set(value);
				this.currentChapter.set(this._chapterOf(value));
				if (!this._timeline?.isActive()) this.playing.set(false);
			};

			const timeline = gsap.timeline({
				paused: true,
				onUpdate: this._onUpdate,
				onComplete: () => this.playing.set(false),
			});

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

			this._timeline = timeline;
			this.track(() => {
				this._timeline?.kill();
			});
			// The scene rests in its final state until the visitor plays.
			this._seek(1);
			this.markReady();
		} catch (reason) {
			if (this.destroyed) return;
			this.markFailed(reason);
		}
	}
}
