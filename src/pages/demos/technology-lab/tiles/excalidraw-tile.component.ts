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
import { TechTileBase } from '../tech-tile.directive';
import { TechTileStatusComponent } from '../tech-tile-status.component';
import {
	excalidrawSample,
	excalidrawSampleTitle,
} from './excalidraw-sample.model';

type IExcalidrawApi = Parameters<
	NonNullable<ComponentProps<typeof Excalidraw>['excalidrawAPI']>
>[0];

const STYLESHEET_HREF = '/vendor/excalidraw/index.css';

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
				<p class="tech-tile__hint">
					{{ 'pages.demos.techLabHintDraw' | translate }}
				</p>
				<button type="button" (click)="restore()">
					{{ 'pages.demos.techLabExcalidrawReset' | translate }}
				</button>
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

	private _scheme(): 'dark' | 'light' {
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
			/*
			 * The canvas opens with the sample drawing already on it.
			 *
			 * The library converts the skeletons into its own elements, so
			 * the drawing is made of real Excalidraw elements: the visitor
			 * can select them, move them, edit a label and undo, exactly
			 * as with any other drawing.
			 *
			 * The scene is seeded through `initialData`, because the API
			 * arrives before the component is mounted and a scene update
			 * at that moment is a no-op.
			 */
			const scheme = this._scheme();
			const elements = excalidraw.convertToExcalidrawElements([
				...excalidrawSample(scheme),
				excalidrawSampleTitle(scheme),
			] as never);
			root.render(
				createElement(excalidraw.Excalidraw, {
					theme: scheme,
					langCode: EXCALIDRAW_LANGUAGES.has(this.locale())
						? this.locale()
						: 'en',
					initialData: { elements },
					excalidrawAPI: (next: IExcalidrawApi) => {
						api = next;
					},
				})
			);
			this._restore = (): void => {
				if (!api) return;
				api.updateScene({ elements });
				api.scrollToContent();
				api.history.clear();
			};
			this.track(() => root.unmount());
			this.markReady();
		} catch (error) {
			console.error('Unable to start the Excalidraw demo', error);
			if (this.destroyed) return;
			this.markFailed(error);
		}
	}
}
