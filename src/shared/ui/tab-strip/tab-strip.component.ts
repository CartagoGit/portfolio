import {
	afterNextRender,
	ChangeDetectionStrategy,
	Component,
	effect,
	type ElementRef,
	input,
	output,
	viewChildren,
} from '@angular/core';
import { TabSelectionDirective } from './tab-selection.directive';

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
 * games, the technology lab, the approach page, the Lab experiments and the
 * globe controls — renders it here, so the behaviour, the keyboard model and
 * the selection background cannot drift between them.
 *
 * The selection is a background that belongs to the active tab. When the
 * visitor picks another tab the background does not fade out and a new one
 * fade in: the same mass of colour leaves the old tab, stretches across the
 * row and settles as the background of the new one, the way water moves
 * from one glass to the next. The behaviour lives in
 * `TabSelectionDirective`, so every other strip in the portfolio travels
 * the same way.
 */
@Component({
	selector: 'app-tab-strip',
	template: `
		<div
			appTabSelection
			class="tab-strip"
			[class.is-vertical]="orientation() === 'vertical'">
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
					(mouseenter)="intent.emit(tab.id)"
					(focusin)="intent.emit(tab.id)"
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
	imports: [TabSelectionDirective],
})
export class TabStripComponent {
	readonly tabs = input.required<readonly ITabItem[]>();
	/** The id of the selected tab. */
	readonly active = input.required<string>();
	readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
	/** The id prefix used for the tab and its panel, for `aria-controls`. */
	readonly idPrefix = input('');
	readonly selected = output<string>();
	/**
	 * The tab the visitor shows an interest in.
	 *
	 * Pointing at a tab or moving the focus onto it is the earliest sign
	 * that they are about to choose it, and it is the moment its chunk can
	 * start downloading.
	 */
	readonly intent = output<string>();

	private readonly _buttons =
		viewChildren<ElementRef<HTMLButtonElement>>('tab');

	constructor() {
		afterNextRender(() => this._measure());
		effect(() => {
			const active = this.active();
			const tabs = this.tabs();
			if (!tabs.some((tab) => tab.id === active)) return;
		});
	}

	/**
	 * The background is placed by the directive, which watches the
	 * selection; this only makes sure the strip has been rendered once the
	 * buttons are in the DOM.
	 */
	private _measure(): void {
		this._buttons();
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

}
