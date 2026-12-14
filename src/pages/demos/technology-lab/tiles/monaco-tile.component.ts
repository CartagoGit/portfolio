import {
	afterNextRender,
	ChangeDetectionStrategy,
	Component,
	computed,
	effect,
	type ElementRef,
	input,
	signal,
	viewChild,
} from '@angular/core';
import type * as MonacoApi from 'monaco-editor/editor/editor.api';
import { TranslatePipe } from '../../../../lang/translate.pipe';
import { TechTileBase } from '../tech-tile.directive';
import { TechTileStatusComponent } from '../tech-tile-status.component';
import type { ICardData } from './card-schema.parser';
import { loadMonacoEditor } from './monaco.loader';
import {
	type IMonacoLanguage,
	type IMonacoResult,
	type IMonacoSampleId,
	type IMonacoThemeId,
	MONACO_SAMPLES,
	monacoLanguageId,
	monacoSample,
	parseSample,
} from './monaco-sample.model';

/**
 * Monaco only accepts six-digit hexadecimal colours.
 *
 * The light theme ships `#fff` for its surface, so every token has to be
 * expanded before it reaches `defineTheme`.
 */
function toMonacoColor(value: string, fallback: string): string {
	const hex = value.trim();
	if (/^#[0-9a-f]{6}$/iu.test(hex)) return hex.slice(1);
	if (/^#[0-9a-f]{3}$/iu.test(hex)) {
		const [red, green, blue] = hex.slice(1).split('');
		return `${red}${red}${green}${green}${blue}${blue}`;
	}
	const fallbackHex = fallback.trim();
	if (/^#[0-9a-f]{6}$/iu.test(fallbackHex)) return fallbackHex.slice(1);
	return '000000';
}

/**
 * The two palettes the editor offers.
 *
 * They are the portfolio's own Midnight and Paper palettes, so the choice
 * means the same thing whichever theme the site is in.
 */
const EDITOR_DARK = {
	ink: '#eff7ff',
	muted: '#91a2b9',
	surface: '#08111d',
	accent: '#32c8ff',
	lime: '#b9ef73',
} as const;

const EDITOR_LIGHT = {
	ink: '#0a1b38',
	muted: '#536784',
	surface: '#ffffff',
	accent: '#0863e6',
	lime: '#527b10',
} as const;

/**
 * The editor tile.
 *
 * An editor with one file and one language demonstrates nothing that a
 * textarea would not. The tile therefore offers three samples in three
 * languages, two editor themes, and a result panel that changes with the
 * sample: a JSON document that becomes a card, a typed document whose
 * interface is read, and a plain text that becomes its statistics.
 *
 * Breaking the file names the problem in the same panel, which is the
 * reason to use an editor at all.
 */
@Component({
	selector: 'app-monaco-tile',
	imports: [TranslatePipe, TechTileStatusComponent],
	template: `
		<div class="tech-tile">
			<div class="tech-tile__viewport tech-tile__split">
				<div
					#editor
					class="tech-tile__editor"></div>
				<div class="tech-tile__preview">
					@if (cardValue(); as value) {
						<article
							class="tech-tile__card"
							[style.border-radius.px]="value.radius"
							[attr.data-accent]="value.accent">
							<h4>{{ value.title }}</h4>
							<ul>
								@for (item of value.items; track item) {
									<li>{{ item }}</li>
								}
							</ul>
						</article>
						@if (fields(); as declared) {
							<ul class="tech-tile__fields">
								@for (field of declared; track field) {
									<li>{{ field }}</li>
								}
							</ul>
						}
					} @else if (styleValue(); as value) {
						<article class="tech-tile__style">
							<div
								class="tech-tile__style-preview"
								[style.background]="styleBackground()"
								[style.border-radius]="styleRadius()"
								[style.width]="styleWidth()"
								[style.height]="styleHeight()"
								[style.box-shadow]="styleShadow()"></div>
							<ul class="tech-tile__fields">
								@for (declaration of value.declarations; track declaration[0]) {
									<li>
										<b>{{ declaration[0] }}</b>
										{{ declaration[1] }}
									</li>
								}
							</ul>
						</article>
					} @else if (stats(); as value) {
						<article class="tech-tile__stats">
							<h4>{{ value.heading }}</h4>
							<dl>
								<dt>{{ 'pages.demos.techLabMonacoWords' | translate }}</dt>
								<dd>{{ value.words }}</dd>
								<dt>{{ 'pages.demos.techLabMonacoLines' | translate }}</dt>
								<dd>{{ value.lines }}</dd>
								<dt>{{ 'pages.demos.techLabMonacoCharacters' | translate }}</dt>
								<dd>{{ value.characters }}</dd>
							</dl>
						</article>
					}
				</div>
			</div>
			<app-tech-tile-status
				[status]="status()"
				[library]="library"
				[reason]="failure()"
				(retry)="retry()" />
			<div class="tech-tile__controls">
				<div
					class="tech-tile__choices"
					role="group"
					[attr.aria-label]="'pages.demos.techLabMonacoSamples' | translate">
					@for (sample of samples; track sample.id) {
						<button
							type="button"
							[attr.aria-pressed]="sampleId() === sample.id"
							(click)="selectSample(sample.id)">
							{{ sample.labelKey | translate }}
						</button>
					}
				</div>
				<div
					class="tech-tile__choices"
					role="group"
					[attr.aria-label]="'pages.demos.techLabMonacoThemes' | translate">
					@for (theme of themes; track theme) {
						<button
							type="button"
							[attr.aria-pressed]="themeId() === theme"
							(click)="selectTheme(theme)">
							{{ themeKeys[theme] | translate }}
						</button>
					}
				</div>
				<p class="tech-tile__hint">
					{{ 'pages.demos.techLabHintEdit' | translate }}
				</p>
				@if (problem(); as message) {
					<p class="tech-tile__hint is-error">{{ message }}</p>
				}
			</div>
		</div>
	`,
	styleUrl: '../tech-tile.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MonacoTileComponent extends TechTileBase {
	readonly resetToken = input.required<number>();
	/** The library this tile demonstrates. */
	readonly library = 'Monaco Editor';
	readonly problem = signal<string | null>(null);
	readonly samples = MONACO_SAMPLES;
	readonly themes: readonly IMonacoThemeId[] = ['dark', 'light'];
	/** The translation key of every editor theme. */
	readonly themeKeys: Readonly<Record<IMonacoThemeId, string>> = {
		dark: 'pages.demos.techLabMonacoThemeDark',
		light: 'pages.demos.techLabMonacoThemeLight',
	};
	readonly sampleId = signal<IMonacoSampleId>('card');
	readonly themeId = signal<IMonacoThemeId>('dark');
	readonly language = signal<IMonacoLanguage>('json');

	private readonly _result = signal<IMonacoResult | null>(null);
	/** The card the panel shows, for the JSON and the typed samples. */
	readonly cardValue = computed<ICardData | null>(() => {
		const result = this._result();
		if (!result) return null;
		if (result.kind === 'text' || result.kind === 'style') return null;
		return result.value;
	});
	/**
	 * The declarations the panel paints, for the style sample.
	 *
	 * They reach the preview as individual style bindings, never as a
	 * stylesheet: the visitor's text is a value the panel knows, not a sheet
	 * the browser is asked to obey.
	 */
	readonly styleValue = computed(() => {
		const result = this._result();
		return result?.kind === 'style' ? result : null;
	});
	/** The colour the preview is painted with, when the rule names one. */
	readonly styleBackground = computed(() =>
		this._styleValue('background') ?? this._styleValue('background-color'),
	);
	/** The radius the preview is painted with, when the rule names one. */
	readonly styleRadius = computed(() => this._styleValue('border-radius'));
	/** The width the preview is painted with, when the rule names one. */
	readonly styleWidth = computed(() => this._styleValue('width'));
	/** The height the preview is painted with, when the rule names one. */
	readonly styleHeight = computed(() => this._styleValue('height'));
	/** The shadow the preview is painted with, when the rule names one. */
	readonly styleShadow = computed(
		() => this._styleValue('box-shadow') ?? this._styleValue('transform'),
	);
	/** The fields the typed sample declares. */
	readonly fields = computed<readonly string[] | null>(() => {
		const result = this._result();
		return result?.kind === 'typed' ? result.fields : null;
	});
	/** The value of one declaration of the style rule, when it names one. */
	private _styleValue(property: string): string | null {
		const style = this.styleValue();
		if (!style) return null;
		const found = style.declarations.find(([name]) => name === property);
		return found ? found[1] : null;
	}

	/** The statistics of the plain text. */
	readonly stats = computed(() => {
		const result = this._result();
		return result?.kind === 'text' ? result.value : null;
	});

	private readonly _editor = viewChild<ElementRef<HTMLDivElement>>('editor');
	private _monaco?: typeof MonacoApi;
	private _model?: MonacoApi.editor.ITextModel;
	private _apply?: (source: string) => void;
	private _teardown?: () => void;

	constructor() {
		super();
		afterNextRender(() => void this._boot());
		effect(() => {
			this.resetToken();
			this._apply?.(this._source());
			this._validate(this._source());
		});
	}

	/** The source of the current sample. */
	private _source(): string {
		return monacoSample(this.sampleId()).source;
	}

	selectSample(id: IMonacoSampleId): void {
		const sample = monacoSample(id);
		this.sampleId.set(id);
		this.language.set(sample.language);
		const source = sample.source;
		this._apply?.(source);
		this._validate(source);
		this._applyLanguage(sample.language);
	}

	selectTheme(id: IMonacoThemeId): void {
		this.themeId.set(id);
		this._applyTheme();
	}

	/** Boots the library again after a failure. */
	retry(): void {
		this.status.set('loading');
		void this._boot();
	}

	/** The result the panel shows, or the message of the failure. */
	private _validate(source: string): void {
		const sample = monacoSample(this.sampleId());
		const parsed = parseSample(sample, source);
		if ('ok' in parsed && parsed.ok === false) {
			this._result.set(null);
			this.problem.set(parsed.message);
			return;
		}
		this.problem.set(null);
		this._result.set(parsed as IMonacoResult);
	}

	/** Puts the language of the sample on the model. */
	private _applyLanguage(language: IMonacoLanguage): void {
		const model = this._model;
		const monaco = this._monaco;
		if (!model || !monaco) return;
		monaco.editor.setModelLanguage(model, monacoLanguageId(language));
	}

	/** Puts the chosen theme on the editor. */
	private _applyTheme(): void {
		const monaco = this._monaco;
		if (!monaco) return;
		/*
		 * The editor's theme is the visitor's choice and not the page's
		 * theme: two palettes of the portfolio, the Midnight one and the
		 * Paper one, so the choice means the same thing in every theme of
		 * the site.
		 */
		const palette =
			this.themeId() === 'light' ? EDITOR_LIGHT : EDITOR_DARK;
		monaco.editor.defineTheme('portfolio', {
			base: this.themeId() === 'light' ? 'vs' : 'vs-dark',
			inherit: true,
			rules: [
				{ token: 'string', foreground: toMonacoColor(palette.accent, '#32c8ff') },
				{ token: 'number', foreground: toMonacoColor(palette.lime, '#b9ef73') },
				{ token: 'type.identifier', foreground: toMonacoColor(palette.accent, '#32c8ff') },
				{ token: 'comment', foreground: toMonacoColor(palette.muted, '#91a2b9') },
			],
			colors: {
				'editor.background': `#${toMonacoColor(palette.surface, '#08111d')}`,
				'editor.foreground': `#${toMonacoColor(palette.ink, '#eff7ff')}`,
				'editorLineNumber.foreground': `#${toMonacoColor(palette.muted, '#91a2b9')}`,
				'editorCursor.foreground': `#${toMonacoColor(palette.accent, '#32c8ff')}`,
				'editor.selectionBackground': `#${toMonacoColor(palette.accent, '#32c8ff')}33`,
			},
		});
		monaco.editor.setTheme('portfolio');
	}

	private async _boot(): Promise<void> {
		const host = this._editor()?.nativeElement;
		if (!host) return;
		// A retry mounts a second editor in the same host unless the first
		// one is released first.
		this._teardown?.();
		this._teardown = undefined;
		try {
			const monaco = await loadMonacoEditor();
			if (this.destroyed) return;
			this._monaco = monaco;
			/*
			 * Monaco builds its own workers from `new URL(…, import.meta.url)`
			 * inside its own modules, which is the shape a bundler can emit.
			 * A `MonacoEnvironment.getWorker` that handed out an empty worker
			 * would replace them, and every language service would wait for
			 * an answer that never arrives: the environment is left alone.
			 */

			this._applyTheme();

			const source = this._source();
			const model = monaco.editor.createModel(
				source,
				monacoLanguageId(this.language()),
			);
			this._model = model;
			const editor = monaco.editor.create(host, {
				model,
				theme: 'portfolio',
				automaticLayout: true,
				minimap: { enabled: false },
				scrollBeyondLastLine: false,
				fontSize: 13,
				tabSize: 2,
			});
			const listener = model.onDidChangeContent(() =>
				this._validate(model.getValue())
			);
			this._validate(source);

			this._apply = (next: string): void => {
				model.setValue(next);
				this._validate(next);
			};
			let disposed = false;
			const teardown = (): void => {
				if (disposed) return;
				disposed = true;
				this._apply = undefined;
				this._model = undefined;
				this._monaco = undefined;
				listener.dispose();
				editor.dispose();
				model.dispose();
			};
			this._teardown = teardown;
			this.track(teardown);
			/*
			 * The editor's own dispose leaves the library's registries alone:
			 * the models it created for the other samples keep their content
			 * and their listeners. The release sweeps the models the editor
			 * still holds.
			 *
			 * The workers are not swept because there are none: the tile uses
			 * the standalone editor, which carries the syntax definitions and
			 * not the language services, so nothing starts a worker. Measured
			 * in the browser: zero workers before the tile, zero while it is
			 * open and zero after it is closed.
			 */
			this.collect(() => {
				for (const other of monaco.editor.getModels()) {
					if (other !== model && !other.isDisposed()) other.dispose();
				}
			});
			this.markReady();
		} catch (error) {
			console.error('Unable to start the Monaco demo', error);
			if (this.destroyed) return;
			this.markFailed(error);
		}
	}
}
