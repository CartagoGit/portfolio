import {
	afterNextRender,
	Directive,
	ElementRef,
	inject,
	type OnDestroy,
} from '@angular/core';

/** The rectangle of the selection background, in pixels. */
interface ITabBox {
	readonly x: number;
	readonly y: number;
	readonly width: number;
	readonly height: number;
}

/** How long the background takes to travel to the new selection. */
const TRAVEL_MS = 460;

/**
 * The travelling selection background.
 *
 * Every tab strip in the portfolio carries this directive: the shared
 * strip, the vertical capabilities of the approach page and the categories
 * of the globe. The selection therefore always behaves the same way — the
 * background belongs to the selected tab, and when the selection moves the
 * same mass of colour leaves the old tab, stretches across the row and
 * settles as the background of the new one, the way water moves from one
 * glass to the next.
 *
 * The directive owns the background element, so a page keeps its own
 * markup and only has to say which of its tabs is the selected one.
 */
@Directive({
	selector: '[appTabSelection]',
	exportAs: 'appTabSelection',
	host: { class: 'app-tab-selection' },
})
export class TabSelectionDirective implements OnDestroy {
	private readonly _host = inject<ElementRef<HTMLElement>>(ElementRef);
	private _background?: HTMLElement;
	private _observer?: MutationObserver;
	private _previous?: ITabBox;

	constructor() {
		afterNextRender(() => this._setup());
	}

	ngOnDestroy(): void {
		this._observer?.disconnect();
	}

	/** Creates the background and watches the selection. */
	private _setup(): void {
		const host = this._host.nativeElement;
		if (!host) return;
		const background = document.createElement('span');
		background.className = 'app-tab-selection__background';
		background.setAttribute('aria-hidden', 'true');
		host.prepend(background);
		this._background = background;
		this._place();
		this._observer = new MutationObserver(() => this._place());
		this._observer.observe(host, {
			subtree: true,
			attributes: true,
			attributeFilter: ['aria-selected'],
		});
	}

	/**
	 * Places the background behind the selected tab. The first placement is
	 * silent; every later one is a travel.
	 */
	private _place(): void {
		const host = this._host.nativeElement;
		const background = this._background;
		if (!host || !background) return;
		const tab = host.querySelector<HTMLElement>(
			'[role="tab"][aria-selected="true"]'
		);
		if (!tab) return;
		const hostBox = host.getBoundingClientRect();
		const box = tab.getBoundingClientRect();
		if (box.width === 0) return;
		/*
		 * The background follows the geometry of the tab, so it works the
		 * same in a row, in a column and in a grid.
		 */
		const next: ITabBox = {
			x: box.left - hostBox.left,
			y: box.top - hostBox.top,
			width: box.width,
			height: box.height,
		};

		const previous = this._previous;
		if (!previous) {
			this._previous = next;
			this._apply(next);
			return;
		}
		const moved =
			previous.x !== next.x ||
			previous.y !== next.y ||
			previous.width !== next.width ||
			previous.height !== next.height;
		if (!moved) return;
		this._previous = next;
		this._travel(previous, next);
	}

	/** Writes the background's position and size. */
	private _apply(box: ITabBox): void {
		const background = this._background;
		if (!background) return;
		background.style.transform = `translate3d(${box.x}px, ${box.y}px, 0)`;
		background.style.width = `${box.width}px`;
		background.style.height = `${box.height}px`;
	}

	/**
	 * The travel of the selection background.
	 *
	 * The mass that belongs to the old tab stretches across the row and
	 * settles on the new one: the intermediate frame is the union of both
	 * rectangles, so the colour covers the distance instead of jumping
	 * across it. With reduced motion the background simply moves.
	 */
	private _travel(from: ITabBox, to: ITabBox): void {
		const background = this._background;
		if (!background) return;
		background.getAnimations().forEach((animation) => animation.cancel());
		/*
		 * The resting position moves first, so the animation only has to
		 * paint the journey: the keyframes win while they run and the
		 * resting position takes over when they end, with no jump.
		 */
		this._apply(to);
		if (this._prefersReducedMotion()) return;
		const left = Math.min(from.x, to.x);
		const top = Math.min(from.y, to.y);
		const right = Math.max(from.x + from.width, to.x + to.width);
		const bottom = Math.max(from.y + from.height, to.y + to.height);
		const middle: ITabBox = {
			x: left,
			y: top,
			width: right - left,
			height: bottom - top,
		};
		const radius = getComputedStyle(background).borderRadius;
		background.animate(
			[
				{
					offset: 0,
					transform: `translate3d(${from.x}px, ${from.y}px, 0)`,
					width: `${from.width}px`,
					height: `${from.height}px`,
					borderRadius: radius,
				},
				{
					offset: 0.5,
					transform: `translate3d(${middle.x}px, ${middle.y}px, 0)`,
					width: `${middle.width}px`,
					height: `${middle.height}px`,
					borderRadius: '999px',
				},
				{
					offset: 1,
					transform: `translate3d(${to.x}px, ${to.y}px, 0)`,
					width: `${to.width}px`,
					height: `${to.height}px`,
					borderRadius: radius,
				},
			],
			{
				duration: TRAVEL_MS,
				easing: 'cubic-bezier(0.32, 0.72, 0.22, 1)',
				fill: 'none',
			},
		);
	}

	private _prefersReducedMotion(): boolean {
		return (
			typeof globalThis.matchMedia === 'function' &&
			globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches
		);
	}
}
