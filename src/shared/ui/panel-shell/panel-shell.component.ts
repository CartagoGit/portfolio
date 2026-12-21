import { ChangeDetectionStrategy, Component, computed, ElementRef, inject, input } from '@angular/core';
import { FullscreenCoordinatorService } from '../../../core/platform/fullscreen-coordinator.service';
import { PanelDeviceContextDirective } from './panel-device-context.directive';

/**
 * Canonical panel shell.
 *
 * Every interactive surface in the portfolio (arcade, showcases, compact games
 * and the technology lab) uses this structure: an eyebrow, a title with its
 * description on the left, the action utilities on the right, an optional tab
 * strip and the stage itself.
 *
 * The shell also owns the fullscreen fallback: it is the element the
 * coordinator isolates, so the action and the visual state can never disagree.
 */
@Component({
	selector: 'app-panel-shell',
	template: `
		<section
			class="panel-shell"
			[class.is-fallback-fullscreen]="fallbackActive()"
			[style.--panel-fallback-ratio]="fallbackRatio()">
			<div class="panel-shell__screen">
				<header class="panel-shell__heading">
					@if (eyebrow(); as label) {
						<p class="panel-shell__eyebrow">{{ label }}</p>
					}
					<div class="panel-shell__intro">
						<h2 [id]="titleId()">{{ title() }}</h2>
						@if (detail(); as copy) {
							<p>{{ copy }}</p>
						}
					</div>
					<div
						class="panel-shell__utilities"
						role="group"
						[attr.aria-label]="utilitiesLabel()">
						<ng-content select="[panel-utility]" />
					</div>
				</header>

				<ng-content select="[panel-tabs]" />

				<div class="panel-shell__stage">
					<ng-content />
				</div>
			</div>
		</section>
	`,
	styleUrl: './panel-shell.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [PanelDeviceContextDirective],
})
export class PanelShellComponent {
	readonly eyebrow = input('');
	readonly title = input.required<string>();
	readonly detail = input('');
	readonly titleId = input.required<string>();
	readonly utilitiesLabel = input('');
	/**
	 * Aspect ratio the stage keeps inside the fullscreen fallback, e.g. `16 / 9`.
	 * Empty means the stage fills the available space.
	 */
	readonly fallbackRatio = input('');

	private readonly _element = inject(ElementRef<HTMLElement>);
	private readonly _coordinator = inject(FullscreenCoordinatorService);

	/** True while this shell is the isolated fullscreen surface. */
	readonly fallbackActive = computed(
		() => this._coordinator.active() === this._element.nativeElement,
	);
}
