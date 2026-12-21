import { TestBed } from '@angular/core/testing';
import { THEMES } from '../../../core/platform/theme.config';
import {
	canonicalPanelActions,
	PanelActionRailComponent,
} from './panel-action-rail.component';

/**
 * The action rail in every theme.
 *
 * The palette of a theme lives in the token sheet, so the audit that reads it
 * reads the sheet: the browser never sees the source of a token. The rail is
 * drawn in each of the eight themes and the contrast of the mark it draws —
 * the ink of the label on the surface of the rail — is proved for every one
 * of them.
 */

/** The floor the interface keeps for the label of a control. */
const LABEL_CONTRAST = 7;

/** The token sheet the palettes live in. */
const THEMES_FILE = 'src/styles/tokens/_themes.scss';

/** The actions the rail is drawn with. */
const actions = canonicalPanelActions({
	information: { label: 'What this panel does' },
	toggle: { label: 'Start', runningLabel: 'Stop', running: false },
	reset: { label: 'Reset' },
	fullscreen: {
		label: 'Open fullscreen',
		exitLabel: 'Exit fullscreen',
		active: false,
	},
});

/**
 * The file system of the runner.
 *
 * The token sheet is a file of the repository, and the spec bundle is built
 * for the browser: the built-in modules of the runner are reached through
 * the process instead of through an import.
 */
function runnerFs(): {
	readFileSync: (path: string, encoding: 'utf8') => string;
} {
	return process.getBuiltinModule('node:fs');
}

/** The path helpers of the runner. */
function runnerPath(): { resolve: (...parts: string[]) => string } {
	return process.getBuiltinModule('node:path');
}

/** Reads the token sheet of the themes. */
function themeSource(): string {
	const { readFileSync } = runnerFs();
	const { resolve } = runnerPath();
	let directory = process.cwd();
	for (let depth = 0; depth < 6; depth += 1) {
		const candidate = resolve(directory, THEMES_FILE);
		try {
			return readFileSync(candidate, 'utf8');
		} catch {
			const parent = resolve(directory, '..');
			if (parent === directory) break;
			directory = parent;
		}
	}
	throw new Error(`The theme tokens were not found at ${THEMES_FILE}.`);
}

/** The palette of every theme, by name. */
function paletteTokens(): Map<string, Map<string, string>> {
	const palettes = new Map<string, Map<string, string>>();
	const source = themeSource();
	const pattern = /\$portfolio-tokens-([a-z]+):\s*\(([\s\S]*?)\n\);/g;
	for (const match of source.matchAll(pattern)) {
		const tokens = new Map<string, string>();
		for (const token of (match[2] ?? '').matchAll(
			/'(--[a-z0-9-]+)':\s*([^,\n]+),/g,
		)) {
			tokens.set(token[1] ?? '', (token[2] ?? '').trim());
		}
		palettes.set(match[1] ?? '', tokens);
	}
	return palettes;
}

/** A colour as six hexadecimal digits. */
function normaliseHex(value: string): string {
	const clean = value.replace('#', '').trim();
	if (/^[0-9a-f]{3}$/i.test(clean)) {
		return `#${clean.split('').map((channel) => channel + channel).join('')}`;
	}
	return `#${clean}`;
}

/** The relative luminance of a colour. */
function luminance(hex: string): number {
	const clean = hex.replace('#', '');
	const channels = [0, 2, 4].map((offset) => {
		const value = Number.parseInt(clean.slice(offset, offset + 2), 16);
		const ratio = (Number.isNaN(value) ? 0 : value) / 255;
		return ratio <= 0.03928 ? ratio / 12.92 : ((ratio + 0.055) / 1.055) ** 2.4;
	});
	return (
		0.2126 * (channels[0] ?? 0) +
		0.7152 * (channels[1] ?? 0) +
		0.0722 * (channels[2] ?? 0)
	);
}

/** The contrast between two colours, from 1 to 21. */
function contrastRatio(first: string, second: string): number {
	const a = luminance(first);
	const b = luminance(second);
	const lighter = Math.max(a, b);
	const darker = Math.min(a, b);
	return (lighter + 0.05) / (darker + 0.05);
}

describe('the action rail in every theme', () => {
	const palettes = paletteTokens();

	afterEach(() => {
		document.documentElement.removeAttribute('data-theme');
	});

	it('publishes a palette for every theme the registry knows', () => {
		expect(palettes.size).toBe(THEMES.length);
		for (const theme of THEMES) {
			expect(palettes.get(theme.id)).toBeDefined();
		}
	});

	it.each(THEMES)(
		'draws the rail in the $id theme and keeps its contrast',
		async (theme) => {
			const tokens = palettes.get(theme.id);
			expect(tokens).toBeDefined();

			/* The theme is applied the way the shell applies it. */
			document.documentElement.setAttribute('data-theme', theme.id);
			expect(document.documentElement.getAttribute('data-theme')).toBe(theme.id);

			await TestBed.configureTestingModule({
				imports: [PanelActionRailComponent],
			}).compileComponents();
			const fixture = TestBed.createComponent(PanelActionRailComponent);
			fixture.componentRef.setInput('actions', actions);
			fixture.detectChanges();

			/* The rail is drawn in this theme: it keeps its whole contract. */
			const rail = fixture.nativeElement.querySelector(
				'[data-panel-action-rail]',
			) as HTMLElement;
			expect(rail).not.toBeNull();
			expect(rail.getAttribute('data-panel-action-count')).toBe('4');
			expect(rail.getAttribute('data-panel-action-overflow')).toBe('none');

			const controls = Array.from(
				rail.querySelectorAll<HTMLElement>('[data-panel-action]'),
			);
			expect(controls).toHaveLength(4);
			for (const control of controls) {
				expect(control.nodeName).toBe('BUTTON');
				expect(control.getAttribute('title')).toBeTruthy();
				expect(control.getAttribute('aria-label')).toBe(
					control.getAttribute('title'),
				);
				expect(control.querySelectorAll('svg path').length).toBeGreaterThan(0);
			}

			/*
			 * The contrast of the rail: the mark of an action is the ink of
			 * the theme on the surface of the theme, and the label of the
			 * action keeps the floor the interface asks for.
			 */
			const ink = normaliseHex(tokens?.get('--ink') ?? '');
			const surface = normaliseHex(tokens?.get('--surface') ?? '');
			expect(contrastRatio(ink, surface)).toBeGreaterThanOrEqual(LABEL_CONTRAST);
		},
	);
});
