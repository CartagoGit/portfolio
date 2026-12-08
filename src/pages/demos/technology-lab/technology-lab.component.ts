import { NgComponentOutlet } from '@angular/common';
import {
	ChangeDetectionStrategy,
	Component,
	computed,
	effect,
	inject,
	type OnDestroy,
	signal,
	type Type,
} from '@angular/core';
import { TranslatePipe } from '../../../lang/translate.pipe';
import { TranslateService } from '../../../lang/translate.service';
import { PanelFullscreenComponent } from '../../../shared/ui/panel-shell/panel-fullscreen.component';
import { PanelFullscreenHost } from '../../../shared/ui/panel-shell/panel-fullscreen-host.directive';
import { PanelShellComponent } from '../../../shared/ui/panel-shell/panel-shell.component';
import {
	type ITabItem,
	TabStripComponent,
} from '../../../shared/ui/tab-strip/tab-strip.component';
import { PanelUtilityComponent } from '../../../shared/ui/panel-shell/panel-utility.component';
import {
	type ITechTile,
	type ITechTileId,
	TECH_TILES,
} from './technology-lab.catalog';

/**
 * Every tile lives in its own lazy chunk: the host stays small and only the
 * visible demo (plus its vendor library) is fetched.
 */
const TILE_LOADERS: Readonly<
	Record<ITechTileId, () => Promise<Type<unknown>>>
> = {
	three: async () =>
		(await import('./tiles/three-tile.component')).ThreeTileComponent,
	excalidraw: async () =>
		(await import('./tiles/excalidraw-tile.component'))
			.ExcalidrawTileComponent,
	monaco: async () =>
		(await import('./tiles/monaco-tile.component')).MonacoTileComponent,
	echarts: async () =>
		(await import('./tiles/echarts-tile.component')).EChartsTileComponent,
	d3: async () => (await import('./tiles/d3-tile.component')).D3TileComponent,
	gsap: async () =>
		(await import('./tiles/gsap-tile.component')).GsapTileComponent,
	phaser2d: async () =>
		(await import('./tiles/phaser-2d-tile.component'))
			.Phaser2dTileComponent,
	phaser3d: async () =>
		(await import('./tiles/phaser-3d-tile.component'))
			.Phaser3dTileComponent,
};

const FALLBACK_TILE: ITechTile = {
	id: 'three',
	name: 'Three.js',
	detailKey: 'pages.demos.techLabThreeDetail',
	glyph: '▲',
	kind: 'library',
};

/** 24×24 path data for the shared panel actions. */
const INFO_ICON = 'M12 8h.01M11 12h1v5h1';
const RESET_ICON = 'M4 12a8 8 0 1 0 2.6-5.9M4 4v5h5';

@Component({
	selector: 'app-technology-lab',
	imports: [
		NgComponentOutlet,
		PanelFullscreenComponent,
		PanelShellComponent,
		PanelUtilityComponent,
		TranslatePipe,
		TabStripComponent,
	],
	templateUrl: './technology-lab.component.html',
	styleUrl: './technology-lab.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { '[class.is-panel-fullscreen]': 'fullscreen()' },
})
export class TechnologyLabComponent
	extends PanelFullscreenHost
	implements OnDestroy
{
	readonly tiles = TECH_TILES;
	readonly active = signal<ITechTileId>('three');
	readonly infoOpen = signal(false);
	readonly INFO_ICON = INFO_ICON;
	readonly RESET_ICON = RESET_ICON;
	/** Incremented by the action rail; the mounted tile resets itself. */
	readonly resetToken = signal(0);
	readonly tileComponent = signal<Type<unknown> | null>(null);
	readonly tileFailed = signal(false);
	/** Active locale, so third-party demos can speak the visitor's language. */
	readonly locale = signal('en');
	/** Panel title: lead and emphasis read as one sentence. */
	readonly titleText = computed(
		() =>
			`${this._translate.instant('pages.demos.techLabTitleLead')} ${this._translate.instant('pages.demos.techLabTitleEmphasis')}`
	);
	/** The tab items the shared strip renders. */
	readonly tabItems = computed<readonly ITabItem[]>(() =>
		this.tiles.map((tile, index) => ({
			id: tile.id,
			label: tile.name,
			badge: (index + 1).toString().padStart(2, '0'),
		}))
	);
	readonly activeTile = computed(
		(): ITechTile =>
			TECH_TILES.find(({ id }) => id === this.active()) ?? FALLBACK_TILE
	);

	private readonly _translate = inject(TranslateService);
	private readonly _prefetched = new Set<ITechTileId>();
	private _request = 0;
	private _alive = true;

	constructor() {
		super();
		effect(() => {
			const id = this.active();
			void this._loadTile(id);
		});
		effect(() => {
			this.locale.set(this._translate.locale());
		});
	}

	override ngOnDestroy(): void {
		super.ngOnDestroy();
		this._alive = false;
	}

	select(id: ITechTileId | string): void {
		const next = id as ITechTileId;
		if (next === this.active()) return;
		this.infoOpen.set(false);
		this.active.set(next);
	}

	/**
	 * Starts the chunk of a tile the visitor points at.
	 *
	 * Pointing at a tab is the earliest sign that they are about to choose
	 * it, so the library is already downloading when they click. The
	 * prefetch never blocks: it awaits the chunk in the background and
	 * does not touch the state of the tile.
	 */
	prefetch(id: ITechTileId | string): void {
		const next = id as ITechTileId;
		if (next === this.active()) return;
		if (this._prefetched.has(next)) return;
		this._prefetched.add(next);
		void TILE_LOADERS[next]?.().catch(() => {
			// A failed prefetch is not a failure: the tile retries on its own
			// when the visitor chooses it.
			this._prefetched.delete(next);
		});
	}

	toggleInfo(): void {
		this.infoOpen.update((open) => !open);
	}

	reset(): void {
		if (this.tileFailed()) {
			void this._loadTile(this.active());
			return;
		}
		this.resetToken.update((token) => token + 1);
	}

	/** Loads the active tile again, after the chunk failed to arrive. */
	reload(): void {
		this.tileComponent.set(null);
		void this._loadTile(this.active());
	}

	private async _loadTile(id: ITechTileId): Promise<void> {
		const request = ++this._request;
		this.tileFailed.set(false);
		try {
			const component = await TILE_LOADERS[id]();
			if (!this._alive || request !== this._request) return;
			this.tileComponent.set(component);
		} catch {
			if (!this._alive || request !== this._request) return;
			this.tileComponent.set(null);
			this.tileFailed.set(true);
		}
	}
}
