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
 * reads the sheet: the browser never sees the source of a token. The unit
 * bench has no palette CSS either — `data-theme` changes nothing that is
 * rendered here — so the pair that is measured is the pair the stylesheet of
 * the rail declares, resolved against the palette of each theme.
 *
 * The pairs are the ones the rail paints: the default control, the control a
 * pointer rests on or a keyboard focuses, and the control a finger has
 * pressed. `tools/checks/check-theme-contrast.script.ts` owns the label on the
 * surface of a theme; this spec does not repeat it.
 */

/** The floor of a mark that names a control, in every state. */
const MARK_CONTRAST = 4.5;

/** The token sheet the palettes live in. */
const THEMES_FILE = 'src/styles/tokens/_themes.scss';

/** The stylesheet of the rail, where the pairs it paints are declared. */
const RAIL_FILE = 'src/shared/ui/panel-shell/panel-action-rail.component.scss';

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

/** A colour as three channels, from 0 to 255. */
type IColourChannels = readonly [number, number, number];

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

/** Reads a file of the repository, wherever the runner starts from. */
function repositoryFile(relative: string): string {
	const { readFileSync } = runnerFs();
	const { resolve } = runnerPath();
	let directory = process.cwd();
	for (let depth = 0; depth < 6; depth += 1) {
		const candidate = resolve(directory, relative);
		try {
			return readFileSync(candidate, 'utf8');
		} catch {
			const parent = resolve(directory, '..');
			if (parent === directory) break;
			directory = parent;
		}
	}
	throw new Error(`The file was not found at ${relative}.`);
}

/** The palette of every theme, by name. */
function paletteTokens(): Map<string, Map<string, string>> {
	const palettes = new Map<string, Map<string, string>>();
	const source = repositoryFile(THEMES_FILE);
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

/** The pairs the stylesheet of the rail declares, by custom property. */
function declaredPairs(): Map<string, string> {
	const pairs = new Map<string, string>();
	const source = repositoryFile(RAIL_FILE);
	for (const declaration of source.matchAll(
		/--panel-action-([a-z-]+):\s*([^;]+);/g,
	)) {
		pairs.set(declaration[1] ?? '', (declaration[2] ?? '').trim());
	}
	return pairs;
}

/** The channels of a hexadecimal colour. */
function hexChannels(value: string): IColourChannels {
	const clean = value.replace('#', '').trim();
	const full =
		clean.length === 3
			? clean.split('').map((channel) => channel + channel).join('')
			: clean;
	return [
		Number.parseInt(full.slice(0, 2), 16),
		Number.parseInt(full.slice(2, 4), 16),
		Number.parseInt(full.slice(4, 6), 16),
	];
}

/** The relative luminance of a colour. */
function luminance(channels: IColourChannels): number {
	const linear = channels.map((channel) => {
		const ratio = channel / 255;
		return ratio <= 0.03928 ? ratio / 12.92 : ((ratio + 0.055) / 1.055) ** 2.4;
	});
	return (
		0.2126 * (linear[0] ?? 0) +
		0.7152 * (linear[1] ?? 0) +
		0.0722 * (linear[2] ?? 0)
	);
}

/** The contrast between two colours, from 1 to 21. */
function contrastRatio(first: IColourChannels, second: IColourChannels): number {
	const a = luminance(first);
	const b = luminance(second);
	return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/**
 * A declared colour, resolved against a palette.
 *
 * `color-mix(in srgb, ...)` mixes the channels, which is the space the
 * declaration names; a token resolves to the value the theme publishes.
 */
function resolveColour(
	value: string,
	tokens: Map<string, string>,
): IColourChannels | null {
	const declaration = value.trim();
	const mix = declaration.match(
		/^color-mix\(in srgb,\s*(.+?)\s+(\d+(?:\.\d+)?)%,\s*(.+?)\)$/,
	);
	if (mix) {
		const first = resolveColour(mix[1] ?? '', tokens);
		const second = resolveColour(mix[3] ?? '', tokens);
		if (!first || !second) return null;
		const percent = Number(mix[2] ?? 0);
		return [
			Math.round((first[0] * percent + second[0] * (100 - percent)) / 100),
			Math.round((first[1] * percent + second[1] * (100 - percent)) / 100),
			Math.round((first[2] * percent + second[2] * (100 - percent)) / 100),
		];
	}
	const token = declaration.match(/^var\((--[a-z0-9-]+)\)$/);
	if (token) {
		const value = tokens.get(token[1] ?? '');
		return value ? hexChannels(value) : null;
	}
	if (/^#[0-9a-f]{3,8}$/i.test(declaration)) return hexChannels(declaration);
	return null;
}

describe('the action rail in every theme', () => {
	const palettes = paletteTokens();
	const pairs = declaredPairs();

	afterEach(() => {
		document.documentElement.removeAttribute('data-theme');
	});

	it('publishes a palette for every theme the registry knows', () => {
		expect(palettes.size).toBe(THEMES.length);
		for (const theme of THEMES) {
			expect(palettes.get(theme.id)).toBeDefined();
		}
	});

	it('declares the three pairs the rail paints', () => {
		for (const name of [
			'mark',
			'surface',
			'hover-mark',
			'hover-surface',
			'pressed-mark',
			'pressed-surface',
		]) {
			expect(pairs.get(name)).toBeTruthy();
		}
	});

	it('paints the pairs it declares', () => {
		/*
		 * The audit measures the custom properties, so the stylesheet has to
		 * draw with them: a pair nobody reads is not a pair the rail paints.
		 */
		const source = repositoryFile(RAIL_FILE);
		expect(source).toContain('color: var(--panel-action-mark)');
		expect(source).toContain('background: var(--panel-action-surface)');
		expect(source).toContain('color: var(--panel-action-hover-mark)');
		expect(source).toContain('background: var(--panel-action-hover-surface)');
		expect(source).toContain('color: var(--panel-action-pressed-mark)');
		expect(source).toContain('background: var(--panel-action-pressed-surface)');
	});

	it.each(THEMES)(
		'keeps the mark of the $id theme legible in every state it paints',
		(theme) => {
			const tokens = palettes.get(theme.id);
			expect(tokens).toBeDefined();
			if (!tokens) return;

			/*
			 * The default pair is the label on the surface of the theme, which
			 * `tools/checks/check-theme-contrast.script.ts` already owns: this
			 * spec proves the rail draws that pair instead of measuring it
			 * twice.
			 */
			expect(pairs.get('mark')).toBe('var(--ink)');
			expect(pairs.get('surface')).toContain('var(--surface)');

			for (const state of ['hover', 'pressed'] as const) {
				const mark = resolveColour(pairs.get(`${state}-mark`) ?? '', tokens);
				const surface = resolveColour(pairs.get(`${state}-surface`) ?? '', tokens);
				expect(mark).not.toBeNull();
				expect(surface).not.toBeNull();
				if (!mark || !surface) continue;
				const ratio = contrastRatio(mark, surface);
				expect(
					ratio,
					`${theme.id}: the ${state} mark is ${ratio.toFixed(2)}:1 on its surface`,
				).toBeGreaterThanOrEqual(MARK_CONTRAST);
			}

			/* The pressed control is not the control a pointer rests on. */
			expect(pairs.get('pressed-surface')).not.toBe(pairs.get('hover-surface'));
			expect(pairs.get('pressed-surface')).not.toBe(pairs.get('surface'));
		},
	);

	it.each(THEMES)(
		'draws the rail in the $id theme and keeps its whole contract',
		async (theme) => {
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
			expect(rail.getAttribute('data-device-affordance')).toBe('hover');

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
		},
	);
});
