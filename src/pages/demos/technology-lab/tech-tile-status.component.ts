import {
	ChangeDetectionStrategy,
	Component,
	input,
	output,
} from '@angular/core';
import { TranslatePipe } from '../../../lang/translate.pipe';

/**
 * The status every technology-lab tile shows while it loads and if it fails.
 *
 * A tile that is downloading says which library it is, a tile that failed
 * names the library and the reason and offers a retry, and a tile that is
 * ready shows nothing at all. The state lives inside the tile, so a visitor
 * who opens three tiles sees three independent answers.
 */
@Component({
	selector: 'app-tech-tile-status',
	imports: [TranslatePipe],
	template: `
		@if (status() === 'loading') {
			<div
				class="tech-tile-status"
				role="status">
				<span
					class="tech-tile-status__spinner"
					aria-hidden="true"></span>
				<p class="tech-tile-status__title">
					{{
						'pages.demos.techLabLoadingLibrary'
							| translate: { library: library() }
					}}
				</p>
			</div>
		} @else if (status() === 'failed') {
			<div
				class="tech-tile-status is-error"
				role="alert">
				<p class="tech-tile-status__title">
					{{
						'pages.demos.techLabErrorLibrary'
							| translate: { library: library() }
					}}
				</p>
				@if (reason(); as detail) {
					<p class="tech-tile-status__reason">
						{{
							'pages.demos.techLabErrorReason'
								| translate: { reason: detail }
						}}
					</p>
				}
				<button
					type="button"
					class="tech-tile-status__retry"
					(click)="retry.emit()">
					{{ 'pages.demos.techLabRetry' | translate }}
				</button>
			</div>
		}
	`,
	styles: `
		/*
		 * The host covers the tile so the message can sit in the middle of it,
		 * but it must not paint: a ready tile has to show its content through.
		 */
		:host {
			display: grid;
			position: absolute;
			z-index: 3;
			inset: 0;
			place-content: center;
			justify-items: center;
			gap: 0.6rem;
			padding: 1.25rem;
			text-align: center;
			pointer-events: none;
		}

		.tech-tile-status {
			display: grid;
			justify-items: center;
			gap: 0.55rem;
			max-width: 34ch;
			padding: 1.1rem 1.4rem;
			border-radius: 12px;
			background: color-mix(in srgb, var(--canvas) 92%, transparent);
			box-shadow: 0 10px 30px
				color-mix(in srgb, var(--shadow-strong) 35%, transparent);
		}

		.tech-tile-status__spinner {
			width: 26px;
			height: 26px;
			border: 2px solid color-mix(in srgb, var(--cyan) 28%, transparent);
			border-top-color: var(--cyan);
			border-radius: 50%;
			animation: tech-tile-spin 0.9s linear infinite;
		}

		.tech-tile-status__title {
			margin: 0;
			color: var(--muted);
			font-size: 0.78rem;
			line-height: 1.45;
		}

		.tech-tile-status.is-error .tech-tile-status__title {
			color: var(--danger);
		}

		.tech-tile-status__reason {
			margin: 0;
			color: var(--muted);
			font-size: 0.7rem;
			line-height: 1.4;
			opacity: 0.8;
		}

		.tech-tile-status__retry {
			min-height: 44px;
			padding: 0 1rem;
			border: 1px solid color-mix(in srgb, var(--cyan) 34%, var(--line));
			border-radius: 9px;
			background: color-mix(in srgb, var(--surface-2) 92%, transparent);
			color: var(--ink);
			font-size: 0.74rem;
			cursor: pointer;
			pointer-events: auto;
			transition:
				border-color 0.2s ease,
				background 0.2s ease;
		}

		.tech-tile-status__retry:hover,
		.tech-tile-status__retry:focus-visible {
			border-color: var(--cyan);
			background: color-mix(in srgb, var(--cyan) 12%, var(--surface-2));
		}

		@keyframes tech-tile-spin {
			to {
				transform: rotate(1turn);
			}
		}

		@media (prefers-reduced-motion: reduce) {
			.tech-tile-status__spinner {
				animation-duration: 2.4s;
			}
		}
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TechTileStatusComponent {
	/** The library the tile is loading, in the visitor's language. */
	readonly library = input.required<string>();
	readonly status = input.required<'loading' | 'ready' | 'failed'>();
	/** The reason the library failed, when the browser gave one. */
	readonly reason = input('');
	readonly retry = output<void>();
}
