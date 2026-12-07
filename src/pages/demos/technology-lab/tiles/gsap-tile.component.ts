import { afterNextRender, ChangeDetectionStrategy, Component, effect, type ElementRef, input, signal, viewChild } from '@angular/core';
import type { gsap } from 'gsap';
import { TranslatePipe } from '../../../../lang/translate.pipe';
import { TechTileBase } from '../tech-tile.directive';

const BARS: readonly number[] = [34, 58, 46, 72, 64, 88, 52, 76] as const;

@Component({
	selector: 'app-gsap-tile',
	imports: [TranslatePipe],
	template: `
		<div class="tech-tile">
			<div class="tech-tile__viewport">
				<div #stage class="tech-tile__canvas tech-tile__bars">
					@for (bar of bars; track $index) {
						<i [attr.data-target]="bar"></i>
					}
				</div>
				@if (loading()) {
					<p class="tech-tile__status">{{ 'pages.demos.techLabLoading' | translate }}</p>
				}
				@if (failed()) {
					<p class="tech-tile__status is-error">{{ 'pages.demos.techLabError' | translate }}</p>
				}
			</div>
			<div class="tech-tile__controls">
				<button
					type="button"
					[attr.aria-pressed]="playing()"
					(click)="toggle()">
					{{ (playing() ? 'pages.demos.techLabPause' : 'pages.demos.techLabStart') | translate }}
				</button>
				<input
					type="range"
					min="0"
					max="100"
					step="1"
					[attr.aria-label]="'pages.demos.techLabHintScrub' | translate"
					[value]="progress()"
					(input)="scrub($event)" />
			</div>
		</div>
	`,
	styleUrl: '../tech-tile.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GsapTileComponent extends TechTileBase {
	readonly resetToken = input.required<number>();
	readonly bars = BARS;
	readonly loading = signal(true);
	readonly failed = signal(false);
	readonly playing = signal(false);
	readonly progress = signal(0);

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
	}

	private async _boot(): Promise<void> {
		const stage = this._stage()?.nativeElement;
		if (!stage) return;
		try {
			const module = await import('gsap');
			if (this.destroyed) return;
			const gsap = module.gsap ?? module.default;
			const targets = Array.from(stage.querySelectorAll('i'));
			this._onUpdate = () => {
				this.progress.set(this._timeline?.progress() ?? 0);
				if (!this._timeline?.isActive()) this.playing.set(false);
			};
			this._timeline = gsap.timeline({
				paused: true,
				onUpdate: this._onUpdate,
				onComplete: () => this.playing.set(false),
			});
			this._timeline.fromTo(
				targets,
				{ scaleY: 0.04, opacity: 0.3 },
				{ scaleY: 1, opacity: 1, duration: 0.7, ease: 'power3.out', stagger: 0.08 },
			);
			this._timeline.to(targets, { yPercent: -8, duration: 0.3, ease: 'sine.inOut', stagger: 0.04 });
			this._timeline.to(targets, { yPercent: 0, duration: 0.3, ease: 'sine.inOut', stagger: 0.04 });
			this.track(() => {
				this._timeline?.kill();
			});
			this.loading.set(false);
		} catch {
			if (this.destroyed) return;
			this.loading.set(false);
			this.failed.set(true);
		}
	}
}
