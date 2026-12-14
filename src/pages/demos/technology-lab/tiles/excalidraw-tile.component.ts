import {
	afterNextRender,
	ChangeDetectionStrategy,
	Component,
	effect,
	type ElementRef,
	input,
	viewChild,
} from '@angular/core';
import type { Excalidraw } from '@excalidraw/excalidraw';
import type { ComponentProps } from 'react';
import { THEMES } from '../../../../core/platform/theme.config';
import { TranslatePipe } from '../../../../lang/translate.pipe';
import { releaseCanvases } from '../canvas-release.helper';
import { TechTileBase } from '../tech-tile.directive';
import { TechTileStatusComponent } from '../tech-tile-status.component';
import {
	excalidrawSample,
	excalidrawSampleTitle,
} from './excalidraw-sample.model';

type IExcalidrawApi = Parameters<
	NonNullable<ComponentProps<typeof Excalidraw>['excalidrawAPI']>
>[0];

/** The two colour schemes a page theme can be in. */
type IScheme = 'dark' | 'light';

const STYLESHEET_HREF = '/vendor/excalidraw/index.css';

/** How much of the viewport the drawing covers once it is fitted. */
const VIEWPORT_ZOOM_FACTOR = 0.8;

/** Locales Excalidraw ships a translation for. */
const EXCALIDRAW_LANGUAGES = new Set([
	'en',
	'es',
	'fr',
	'de',
	'it',
	'pt-BR',
	'ru',
	'uk',
	'pl',
	'hr',
	'tr',
	'ar',
	'hi',
	'bn',
	'zh-CN',
	'zh-TW',
	'ja',
	'ko',
	'id',
	'nb',
	'da',
	'fi',
	'el',
	'cs',
	'hu',
	'lv',
	'fa',
	'vi',
	'th',
	'ko-KR',
	'sl',
	'sk',
	'et',
]);

/**
 * Excalidraw ships its stylesheet next to its fonts. The build copies both to
 * `public/vendor/excalidraw`, so the tile links them explicitly instead of
 * relying on a CSS import the bundler would leave orphaned.
 */
function linkStylesheet(): void {
	if (typeof document === 'undefined') return;
	if (document.querySelector(`link[data-tech-lab="${STYLESHEET_HREF}"]`))
		return;
	const link = document.createElement('link');
	link.rel = 'stylesheet';
	link.href = STYLESHEET_HREF;
	link.dataset['techLab'] = STYLESHEET_HREF;
	document.head.append(link);
}

@Component({
	selector: 'app-excalidraw-tile',
	imports: [TranslatePipe, TechTileStatusComponent],
	template: `
		<div class="tech-tile">
			<div class="tech-tile__viewport">
				<div
					#host
					class="tech-tile__canvas-host"></div>
				<app-tech-tile-status
					[status]="status()"
					[library]="library"
					[reason]="failure()"
					(retry)="retry()" />
			</div>
			<div class="tech-tile__controls">
				<button type="button" (click)="restore()">
					{{ 'pages.demos.techLabExcalidrawReset' | translate }}
				</button>
				<p class="tech-tile__hint">
					{{ 'pages.demos.techLabHintDraw' | translate }}
				</p>
			</div>
		</div>
	`,
	styleUrl: '../tech-tile.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExcalidrawTileComponent extends TechTileBase {
	readonly resetToken = input.required<number>();
	/** The library this tile demonstrates. */
	readonly library = 'Excalidraw';

	private readonly _host = viewChild<ElementRef<HTMLDivElement>>('host');
	private _restore?: () => void;
	private _teardown?: () => void;

	constructor() {
		super();
		afterNextRender(() => void this._boot());
		effect(() => {
			this.resetToken();
			this._restore?.();
		});
	}

	/** Puts the sample drawing back on the canvas. */
	restore(): void {
		this._restore?.();
	}

	private _scheme(): IScheme {
		const id =
			this._host()?.nativeElement.ownerDocument.documentElement.dataset[
				'theme'
			];
		return THEMES.find((theme) => theme.id === id)?.scheme ?? 'dark';
	}

	/** Boots the library again after a failure. */
	retry(): void {
		this.status.set('loading');
		void this._boot();
	}

	private async _boot(): Promise<void> {
		const host = this._host()?.nativeElement;
		if (!host) return;
		// A retry mounts a second canvas in the same host unless the first
		// one is released first.
		this._teardown?.();
		this._teardown = undefined;
		this._restore = undefined;
		try {
			linkStylesheet();
			const [react, reactDom, excalidraw] = await Promise.all([
				import('react'),
				import('react-dom/client'),
				import('@excalidraw/excalidraw'),
			]);
			if (this.destroyed) return;
			// React ships CommonJS: the named exports may sit behind `default`.
			const createRoot =
				reactDom.createRoot ??
				(
					reactDom as {
						default?: { createRoot?: typeof reactDom.createRoot };
					}
				).default?.createRoot;
			const createElement =
				react.createElement ??
				(
					react as {
						default?: {
							createElement?: typeof react.createElement;
						};
					}
				).default?.createElement;
			if (!createRoot || !createElement)
				throw new Error('React DOM interop unavailable');
			const root = createRoot(host);
			let api: IExcalidrawApi | undefined;
			/** The scheme the drawing on the canvas is painted in. */
			let drawn: IScheme = this._scheme();
			/** True once the visitor has moved the view themselves. */
			let touched = false;
			/** The frames that wait for the layout to settle. */
			const frames: number[] = [];

			/**
			 * The sample, painted in a scheme.
			 *
			 * The library converts the skeletons into its own elements, so
			 * the drawing is made of real Excalidraw elements: the visitor
			 * can select them, move them, edit a label and undo, exactly
			 * as with any other drawing.
			 */
			const seed = (scheme: IScheme) =>
				excalidraw.convertToExcalidrawElements([
					...excalidrawSample(scheme),
					excalidrawSampleTitle(scheme),
				] as never);

			/** Fits the drawing into the canvas, filling the viewport. */
			const fit = (): void => {
				if (this.destroyed || !api) return;
				api.scrollToContent(undefined, {
					fitToViewport: true,
					viewportZoomFactor: VIEWPORT_ZOOM_FACTOR,
					animate: false,
				});
			};

			/**
			 * Fits once the canvas has measured itself.
			 *
			 * The API arrives from the constructor of the library, before
			 * the scene is restored and before the canvas knows its size, so
			 * the fit waits for two frames instead of running at once.
			 */
			const fitWhenSettled = (): void => {
				if (touched) return;
				const first = requestAnimationFrame(() => {
					const second = requestAnimationFrame(() => fit());
					frames.push(second);
				});
				frames.push(first);
			};

			/*
			 * The scene is seeded through `initialData`, because the API
			 * arrives before the component is mounted and a scene update
			 * at that moment is a no-op. `scrollToContent` makes the
			 * library centre the drawing itself while it restores the
			 * scene, instead of leaving it pinned to the canvas origin.
			 */
			const initialData = { elements: seed(drawn), scrollToContent: true };

			const onApi = (next: IExcalidrawApi): void => {
				api = next;
				fitWhenSettled();
			};

			const render = (scheme: IScheme): void => {
				root.render(
					createElement(excalidraw.Excalidraw, {
						theme: scheme,
						langCode: EXCALIDRAW_LANGUAGES.has(this.locale())
							? this.locale()
							: 'en',
						initialData,
						excalidrawAPI: onApi,
					})
				);
			};

			/** Paints the drawing in the scheme the page is in now. */
			const repaint = (scheme: IScheme): void => {
				drawn = scheme;
				render(scheme);
				if (!api) return;
				api.updateScene({ elements: seed(scheme) });
				api.history.clear();
				fit();
			};

			render(drawn);

			/** The page theme changes under the canvas, so it follows. */
			const themeObserver = new MutationObserver(() => {
				const next = this._scheme();
				if (next !== drawn) repaint(next);
			});
			themeObserver.observe(host.ownerDocument.documentElement, {
				attributeFilter: ['data-theme'],
			});

			/** The view follows the tile until the visitor moves it. */
			const sizeObserver = new ResizeObserver(() => {
				if (!touched) fit();
			});
			sizeObserver.observe(host);

			const touch = (): void => {
				touched = true;
			};
			host.addEventListener('pointerdown', touch, { passive: true });
			host.addEventListener('wheel', touch, { passive: true });
			host.addEventListener('keydown', touch, { passive: true });

			this._restore = (): void => {
				if (!api) return;
				touched = false;
				api.updateScene({ elements: seed(drawn) });
				api.history.clear();
				fit();
			};

			let disposed = false;
			const teardown = (): void => {
				if (disposed) return;
				disposed = true;
				for (const frame of frames.splice(0)) cancelAnimationFrame(frame);
				themeObserver.disconnect();
				sizeObserver.disconnect();
				host.removeEventListener('pointerdown', touch);
				host.removeEventListener('wheel', touch);
				host.removeEventListener('keydown', touch);
				root.unmount();
			};
			this._teardown = teardown;
			this.track(teardown);
			/*
			 * The library removes its canvas from the document when the root
			 * is unmounted, but a canvas keeps its pixels allocated until it
			 * is resized away from them. The release gives the buffer back,
			 * and it runs even when the tile was destroyed before the library
			 * answered.
			 */
			this.collect(() => releaseCanvases(host));
			this.markReady();
		} catch (error) {
			console.error('Unable to start the Excalidraw demo', error);
			if (this.destroyed) return;
			this.markFailed(error);
		}
	}
}
