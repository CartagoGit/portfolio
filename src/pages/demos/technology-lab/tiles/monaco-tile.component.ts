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
import { TranslatePipe } from '../../../../lang/translate.pipe';
import { TechTileBase } from '../tech-tile.directive';
import { TechTileStatusComponent } from '../tech-tile-status.component';
import { readTechLabPalette } from '../tech-lab.theme';
import { type ICardData, parseCard } from './card-schema.parser';
import { loadMonacoEditor } from './monaco.loader';

const DEFAULT_SOURCE = `{
  "title": "Cartago",
  "accent": "cyan",
  "radius": 14,
  "items": ["Angular", "TypeScript", "SCSS"]
}`;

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
					@if (card(); as value) {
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
					}
				</div>
			</div>
			<app-tech-tile-status
				[status]="status()"
				[library]="library"
				[reason]="failure()"
				(retry)="retry()" />
			<div class="tech-tile__controls">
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
	private readonly _card = signal<ICardData | null>(null);
	readonly card = computed(() => this._card());

	private readonly _editor = viewChild<ElementRef<HTMLDivElement>>('editor');
	private _apply?: (source: string) => void;

	constructor() {
		super();
		afterNextRender(() => void this._boot());
		effect(() => {
			this.resetToken();
			this._apply?.(DEFAULT_SOURCE);
		});
	}

	private _validate(source: string): void {
		const parsed = parseCard(source);
		this._card.set(parsed.ok ? parsed.value : null);
		this.problem.set(parsed.ok ? null : parsed.message);
	}

	/** Boots the library again after a failure. */
	retry(): void {
		this.status.set('loading');
		void this._boot();
	}

	private async _boot(): Promise<void> {
		const host = this._editor()?.nativeElement;
		if (!host) return;
		try {
			const monaco = await loadMonacoEditor();
			if (this.destroyed) return;
			const palette = readTechLabPalette(host);
			(
				globalThis as { MonacoEnvironment?: unknown }
			).MonacoEnvironment ??= {
				getWorker: () =>
					new Worker(
						URL.createObjectURL(
							new Blob([''], { type: 'text/javascript' })
						)
					),
			};

			monaco.editor.defineTheme('portfolio', {
				base: 'vs-dark',
				inherit: true,
				rules: [
					{
						token: 'string',
						foreground: toMonacoColor(palette.cyan, '#32c8ff'),
					},
				],
				colors: {
					'editor.background': `#${toMonacoColor(palette.surface, '#08111d')}`,
					'editor.foreground': `#${toMonacoColor(palette.ink, '#eff7ff')}`,
					'editorLineNumber.foreground': `#${toMonacoColor(palette.muted, '#91a2b9')}`,
				},
			});

			const model = monaco.editor.createModel(
				DEFAULT_SOURCE,
				'javascript'
			);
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
			this._validate(model.getValue());

			this._apply = (source: string): void => {
				model.setValue(source);
				this._validate(source);
			};
			this.track(() => {
				listener.dispose();
				editor.dispose();
				model.dispose();
			});
			this.markReady();
		} catch (error) {
			console.error('Unable to start the Monaco demo', error);
			if (this.destroyed) return;
			this.markFailed(error);
		}
	}
}
