/**
 * The contrast of the eight themes.
 *
 * The palettes live in SCSS, so the audit that reads them belongs to the
 * tools — the browser never sees the source of a token. The check reads the
 * palette of every theme and proves that the labels of the interface keep
 * their contrast over their surface and that the hint keeps its own.
 *
 * The floors are the ones the accessibility playground teaches:
 * the label of a control at least 7:1 and the hint at least 4.5:1.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const THEMES_FILE = join('src', 'styles', 'tokens', '_themes.scss');
const LABEL_CONTRAST = 7;
const HINT_CONTRAST = 4.5;

/** The tokens every palette must publish. */
const REQUIRED_TOKENS = [
	'--ink',
	'--muted',
	'--surface',
	'--surface-2',
	'--line',
	'--cyan',
	'--focus-ring',
] as const;

/** Reads the source of the theme tokens, wherever the check runs from. */
function themeSource(): string {
	let directory = process.cwd();
	for (let depth = 0; depth < 6; depth += 1) {
		const candidate = join(directory, THEMES_FILE);
		if (existsSync(candidate)) return readFileSync(candidate, 'utf8');
		const parent = resolve(directory, '..');
		if (parent === directory) break;
		directory = parent;
	}
	throw new Error(`The theme tokens were not found at ${THEMES_FILE}.`);
}

/** The palettes of the themes, by name. */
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

/** The channels of a colour, from its hexadecimal digits. */
function channels(hex: string): readonly [number, number, number] {
	const clean = hex.replace('#', '');
	return [
		Number.parseInt(clean.slice(0, 2), 16),
		Number.parseInt(clean.slice(2, 4), 16),
		Number.parseInt(clean.slice(4, 6), 16),
	];
}

/** The relative luminance of a colour. */
function luminance(hex: string): number {
	const [red, green, blue] = channels(hex);
	const linear = [red, green, blue].map((channel) => {
		const ratio = (channel ?? 0) / 255;
		return ratio <= 0.03928
			? ratio / 12.92
			: ((ratio + 0.055) / 1.055) ** 2.4;
	});
	return (
		0.2126 * (linear[0] ?? 0) +
		0.7152 * (linear[1] ?? 0) +
		0.0722 * (linear[2] ?? 0)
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

const palettes = paletteTokens();
const failures: string[] = [];

if (palettes.size !== 8) {
	failures.push(`The themes publish ${palettes.size} palettes; eight are expected.`);
}

for (const [name, tokens] of palettes) {
	for (const token of REQUIRED_TOKENS) {
		if (!tokens.has(token)) {
			failures.push(`${name} does not publish ${token}.`);
		}
	}
	const ink = normaliseHex(tokens.get('--ink') ?? '');
	const muted = normaliseHex(tokens.get('--muted') ?? '');
	const surface = normaliseHex(tokens.get('--surface') ?? '');
	const label = contrastRatio(ink, surface);
	const hint = contrastRatio(muted, surface);
	if (label < LABEL_CONTRAST) {
		failures.push(
			`${name}: the label of the interface is ${label.toFixed(2)}:1 over its surface; ${LABEL_CONTRAST}:1 is the floor.`,
		);
	}
	if (hint < HINT_CONTRAST) {
		failures.push(
			`${name}: the hint of the interface is ${hint.toFixed(2)}:1 over its surface; ${HINT_CONTRAST}:1 is the floor.`,
		);
	}
}

if (failures.length > 0) {
	console.error('Theme contrast check failed:');
	for (const failure of failures) console.error(`- ${failure}`);
	process.exit(1);
}

console.log(
	`Theme contrast check: ${palettes.size} palettes; the label keeps at least ${LABEL_CONTRAST}:1 and the hint at least ${HINT_CONTRAST}:1 over its surface.`,
);
