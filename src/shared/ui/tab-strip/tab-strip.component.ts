import {
	afterNextRender,
	ChangeDetectionStrategy,
	Component,
	effect,
	type ElementRef,
	input,
	output,
	signal,
	untracked,
	viewChild,
	viewChildren,
} from '@angular/core';

/** One entry of a tab strip. */
export interface ITabItem {
	readonly id: string;
	readonly label: string;
	/** A short marker shown before the label, such as an index or a number. */
	readonly badge?: string;
}

/**
 * The one tab strip in the portfolio.
 *
 * Every section that offers a choice — the arcade, the showcase, the compact
 * games, the technology lab and the approach page — renders it here, so the
 * behaviour, the keyboard model and the selection indicator cannot drift
 * between them.
 *
 * The indicator is a single element that slides behind the active tab. It
 * travels with a soft overshoot and settles with a small squash, so the
 * selection reads as one liquid movement rather than a fade.
 */
@Component({
	selector: 'app-tab-strip',
	template: `
		<div
			class="tab-strip"
			[class.is-vertical]="orientation() === 'vertical'"
			[style.--tab-strip-indicator-x.px]="indicatorBox().x"
			[style.--tab-strip-indicator-y.px]="indicatorBox().y"
			[style.--tab-strip-indicator-width.px]="indicatorBox().width"
			[style.--tab-strip-indicator-height.px]="indicatorBox().height">
			<span
				#indicator
				class="tab-strip__indicator"
				[class.is-moving]="indicatorMoving()"
				aria-hidden="true"></span>
			@for (tab of tabs(); track tab.id; let index = $index) {
				<button
					#tab
					type="button"
					role="tab"
					class="tab-strip__tab"
					[class.is-active]="active() === tab.id"
					[attr.aria-selected]="active() === tab.id"
					[attr.tabindex]="active() === tab.id ? 0 : -1"
					[attr.id]="tabDomId(tab)"
					[attr.aria-controls]="tabPanelId(tab)"
					(click)="select(tab.id)"
					(keydown)="onKeydown($event, index)">
					@if (tab.badge) {
						<span class="tab-strip__badge">{{ tab.badge }}</span>
					}
					<span class="tab-strip__label">{{ tab.label }}</span>
				</button>
			}
		</div>
	`,
	styleUrl: './tab-strip.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TabStripComponent {
	readonly tabs = input.required<readonly ITabItem[]>();
	/** The id of the selected tab. */
	readonly active = input.required<string>();
	readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
	/** The id prefix used for the tab and its panel, for `aria-controls`. */
	readonly idPrefix = input('');
	readonly selected = output<string>();

	private readonly _host =
		viewChild.required<ElementRef<HTMLElement>>('indicator');
	private readonly _buttons =
		viewChildren<ElementRef<HTMLButtonElement>>('tab');

	/** The indicator's offset and size, in pixels. */
	readonly indicatorBox = signal({ x: 0, y: 0, width: 0, height: 0 });
	/** True while the indicator travels to a new tab. */
	readonly indicatorMoving = signal(false);

	constructor() {
		afterNextRender(() => this._measure());
		effect(() => {
			const active = this.active();
			const tabs = this.tabs();
			untracked(() => {
				// The buttons have to be in the DOM before they can be measured.
				queueMicrotask(() => this._measure(active));
			});
			if (!tabs.some((tab) => tab.id === active)) return;
		});
	}

	select(id: string): void {
		if (id === this.active()) return;
		this.selected.emit(id);
	}

	tabDomId(tab: ITabItem): string {
		return this.idPrefix() ? `${this.idPrefix()}-${tab.id}` : tab.id;
	}

	tabPanelId(tab: ITabItem): string {
		return this.idPrefix()
			? `${this.idPrefix()}-panel-${tab.id}`
			: `${tab.id}-panel`;
	}

	onKeydown(event: KeyboardEvent, index: number): void {
		const tabs = this.tabs();
		if (tabs.length === 0) return;
		const vertical = this.orientation() === 'vertical';
		const forward = vertical ? 'ArrowDown' : 'ArrowRight';
		const backward = vertical ? 'ArrowUp' : 'ArrowLeft';
		let next = index;
		if (event.key === forward) next = (index + 1) % tabs.length;
		else if (event.key === backward)
			next = (index - 1 + tabs.length) % tabs.length;
		else if (event.key === 'Home') next = 0;
		else if (event.key === 'End') next = tabs.length - 1;
		else return;
		event.preventDefault();
		const target = tabs[next];
		if (!target) return;
		this.selected.emit(target.id);
		this._focus(next);
	}

	/** Moves the focus to a tab once the strip re-renders with the new selection. */
	private _focus(index: number): void {
		queueMicrotask(() => this._buttons()[index]?.nativeElement.focus());
	}

	/** Measures the active tab and places the indicator behind it. */
	private _measure(activeId?: string): void {
		const tabs = this.tabs();
		const id = activeId ?? this.active();
		const index = tabs.findIndex((tab) => tab.id === id);
		const button = this._buttons()[index]?.nativeElement;
		const host = this._host()?.nativeElement.parentElement;
		if (!button || !host) return;
		const hostBox = host.getBoundingClientRect();
		const box = button.getBoundingClientRect();
		if (box.width === 0) return;
		const vertical = this.orientation() === 'vertical';
		const x = vertical ? 0 : box.left - hostBox.left;
		const y = vertical ? box.top - hostBox.top : 0;
		const width = vertical ? box.width : box.width;
		const height = vertical ? box.height : box.height;
		const previous = this.indicatorBox();
		const moved = previous.x !== x || previous.y !== y;
		this.indicatorBox.set({ x, y, width, height });
		if (!moved) return;
		this.indicatorMoving.set(false);
		// The next frame starts the travel, so the browser animates from the
		// previous position instead of jumping.
		requestAnimationFrame(() => this.indicatorMoving.set(true));
	}
}
