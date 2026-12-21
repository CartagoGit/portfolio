import {
	ChangeDetectionStrategy,
	Component,
	computed,
	input,
	output,
} from '@angular/core';

/**
 * One utility chip for a panel header.
 *
 * The arcade already proved this shape: an icon plus a bold label and a quiet
 * detail line. Every panel now reuses it so the action language is identical.
 *
 * The chip carries the marks of the portfolio: a chip that opens the
 * isolated surface draws the canonical fullscreen mark, so the application
 * has one fullscreen sign and not two.
 */
@Component({
	selector: 'app-panel-utility',
	template: `
		@if (interactive()) {
			<button
				class="panel-shell__utility"
				type="button"
				[attr.aria-label]="label()"
				[attr.aria-pressed]="pressed() === null ? null : pressed()"
				(click)="activate($event)">
				<svg viewBox="0 0 24 24" aria-hidden="true">
					@for (path of paths(); track path) {
						<path [attr.d]="path" />
					}
				</svg>
				<span>
					<b>{{ label() }}</b>
					@if (detail(); as hint) {
						<small>{{ hint }}</small>
					}
				</span>
			</button>
		} @else {
			<span class="panel-shell__utility">
				<svg viewBox="0 0 24 24" aria-hidden="true">
					@for (path of paths(); track path) {
						<path [attr.d]="path" />
					}
				</svg>
				<span>
					<b>{{ label() }}</b>
					@if (detail(); as hint) {
						<small>{{ hint }}</small>
					}
				</span>
			</span>
		}
	`,
	styleUrl: './panel-utility.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PanelUtilityComponent {
	readonly label = input.required<string>();
	readonly detail = input('');
	/** 24×24 SVG path data of a mark drawn in one piece. */
	readonly iconPath = input('');
	/** 24×24 SVG path data of a mark drawn in several pieces. */
	readonly iconPaths = input<readonly string[]>([]);
	/** Tri-state: null means the action is not a toggle. */
	readonly pressed = input<boolean | null>(null);
	/** False renders a read-only chip instead of a button. */
	readonly interactive = input(true);
	/**
	 * Emitted when the chip is activated.
	 *
	 * An explicit output is required: the chip stops the click from bubbling
	 * so it never reaches the panel stage, which means a DOM `(click)` binding
	 * on the host would never fire.
	 */
	readonly activated = output<MouseEvent>();

	/** The paths of the mark, one or many. */
	readonly paths = computed(() => {
		const many = this.iconPaths();
		if (many.length > 0) return many;
		const single = this.iconPath();
		return single ? [single] : [];
	});

	activate(event: MouseEvent): void {
		event.stopPropagation();
		this.activated.emit(event);
	}
}
