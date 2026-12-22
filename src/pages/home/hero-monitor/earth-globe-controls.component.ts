import {
	ChangeDetectionStrategy,
	Component,
	computed,
	ElementRef,
	inject,
	input,
	output,
} from '@angular/core';
import type {
	IEarthTextureCategory,
	IEarthTextureStyle,
	ILocale,
} from '../../../domain/types.interface';
import { TranslatePipe } from '../../../lang/translate.pipe';
import { TabSelectionDirective } from '../../../shared/ui/tab-strip/tab-selection.directive';
import { nextRovingIndex } from './hero-monitor-motion.helper';
import {
	EARTH_TEXTURE_CATEGORIES,
	EARTH_TEXTURE_OPTIONS,
	earthCategoryLabel,
	earthTextureIsModel,
	earthTextureLabel,
	earthTextureOriginLabel,
} from './earth-texture.catalog';

/** The rail that carries the textures of the selected category. */
const TEXTURE_RAIL_SELECTOR = '.hero-monitor__earth-textures';

/** The strip that carries the categories. */
const CATEGORY_STRIP_SELECTOR = '[role="tablist"]';

@Component({
	selector: 'app-earth-globe-controls',
	imports: [TabSelectionDirective, TranslatePipe],
	templateUrl: './earth-globe-controls.component.html',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EarthGlobeControlsComponent {
	private readonly _host = inject<ElementRef<HTMLElement>>(ElementRef);
	readonly active = input(false);
	readonly locale = input.required<ILocale>();
	readonly category = input.required<IEarthTextureCategory>();
	readonly textureStyle = input.required<IEarthTextureStyle>();
	readonly categories = EARTH_TEXTURE_CATEGORIES;
	readonly options = computed(() =>
		EARTH_TEXTURE_OPTIONS.filter(({ category }) => category === this.category())
	);
	/**
	 * The ids that bind the two strips together.
	 *
	 * A tab points at the panel it opens and the panel points back at the tab
	 * that opened it. That is one contract with two ends, so it is written
	 * once here instead of twice in the template.
	 */
	readonly tabsId = 'earth-texture-tabs';
	readonly optionsId = 'earth-texture-options';
	/**
	 * Whether the visitor is dragging a figure or a sphere.
	 *
	 * The sentence in the panel has to name the thing that is really being
	 * dragged, and that changes when a figure opens.
	 */
	readonly isModel = computed(() => earthTextureIsModel(this.textureStyle()));
	readonly categoryChange = output<IEarthTextureCategory>();
	readonly textureChange = output<IEarthTextureStyle>();

	categoryLabel(category: IEarthTextureCategory): string {
		return earthCategoryLabel(this.locale(), category);
	}

	/** The id of the tab that selects a category. */
	categoryTabId(category: IEarthTextureCategory): string {
		return `earth-texture-tab-${category}`;
	}

	textureLabel(style: IEarthTextureStyle): string {
		return earthTextureLabel(this.locale(), style);
	}

	originLabel(): string {
		return earthTextureOriginLabel(this.locale(), this.textureStyle());
	}

	selectCategory(category: IEarthTextureCategory, event: Event): void {
		event.stopPropagation();
		this.categoryChange.emit(category);
		this._resetTextureRail();
	}

	selectTexture(style: IEarthTextureStyle, event: Event): void {
		event.stopPropagation();
		this.textureChange.emit(style);
	}

	navigateCategory(event: KeyboardEvent): void {
		const index = nextRovingIndex({
			key: event.key,
			current: this.categories.indexOf(this.category()),
			count: this.categories.length,
		});
		if (index === null) return;
		const next = this.categories[index];
		if (!next) return;
		this._moveFocus({ event, index, containerSelector: CATEGORY_STRIP_SELECTOR });
		this.categoryChange.emit(next);
		this._resetTextureRail();
	}

	navigateTexture(event: KeyboardEvent): void {
		const options = this.options();
		const current = options.findIndex(({ id }) => id === this.textureStyle());
		const index = nextRovingIndex({
			key: event.key,
			current: Math.max(0, current),
			count: options.length,
			columns: 1,
		});
		if (index === null) return;
		const next = options[index];
		if (!next) return;
		this._moveFocus({ event, index, containerSelector: TEXTURE_RAIL_SELECTOR });
		this.textureChange.emit(next.id);
	}

	textureTabIndex(style: IEarthTextureStyle): 0 | -1 {
		const options = this.options();
		const active = options.some(({ id }) => id === this.textureStyle())
			? this.textureStyle()
			: options[0]?.id;
		return style === active ? 0 : -1;
	}

	/**
	 * The rail of textures, found inside this component.
	 *
	 * The controls own their own markup, so they look for their own rail
	 * instead of naming a block of the monitor that owns them.
	 */
	private _textureRail(): HTMLElement | null {
		return this._host.nativeElement.querySelector<HTMLElement>(
			TEXTURE_RAIL_SELECTOR,
		);
	}

	/** A new category starts at the first texture, not at the last one read. */
	private _resetTextureRail(): void {
		const rail = this._textureRail();
		if (!rail) return;
		rail.scrollTop = 0;
		rail.scrollLeft = 0;
	}

	private _moveFocus(options: {
		readonly event: KeyboardEvent;
		readonly index: number;
		readonly containerSelector: string;
	}): void {
		const { event, index, containerSelector } = options;
		event.preventDefault();
		event.stopPropagation();
		queueMicrotask(() => {
			const buttons = this._host.nativeElement.querySelectorAll<HTMLButtonElement>(
				`${containerSelector} button`,
			);
			buttons[index]?.focus();
		});
	}
}
