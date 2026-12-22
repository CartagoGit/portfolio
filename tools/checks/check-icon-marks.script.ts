/**
 * The marks of the brands are the marks of the package.
 *
 * `src/domain/icons/brand-marks.constant.ts` declares the path and the colour
 * of every technology the portfolio shows, and nothing else: the rest of
 * `simple-icons` — a title, a source, a guideline and a licence for each of
 * its thousands of icons — never travels to the browser.
 *
 * The declaration is a copy, so this check proves the copy is faithful: the
 * path and the colour of every mark must be the ones the package publishes.
 * A mark that drifts is a brand drawn in the wrong colour.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import * as simpleIcons from 'simple-icons';

const MARKS_FILE = join('src', 'domain', 'icons', 'brand-marks.constant.ts');
const failures: string[] = [];

/** The marks the declaration carries, read from the source. */
function declaredMarks(): Map<string, { path: string; hex: string }> {
	const source = readFileSync(MARKS_FILE, 'utf8');
	const marks = new Map<string, { path: string; hex: string }>();
	const pattern = /(\w+):\s*\{\s*path:\s*"([^"]+)",\s*hex:\s*"([^"]+)",\s*\}/g;
	for (const match of source.matchAll(pattern)) {
		marks.set(match[1] ?? '', { path: match[2] ?? '', hex: match[3] ?? '' });
	}
	return marks;
}

if (!existsSync(MARKS_FILE)) {
	console.error(`The marks of the brands are missing: ${MARKS_FILE}`);
	process.exit(1);
}

const declared = declaredMarks();
const PACKAGE = simpleIcons as unknown as Record<
	string,
	{ path?: string; hex?: string } | undefined
>;

if (declared.size === 0) {
	failures.push('the declaration carries no mark at all');
}

for (const [name, mark] of declared) {
	const icon = PACKAGE[name];
	if (!icon?.path) {
		failures.push(`${name} is not a mark of the package`);
		continue;
	}
	if (icon.path !== mark.path) {
		failures.push(`${name}: the path is not the path of the package`);
	}
	if (icon.hex !== mark.hex) {
		failures.push(`${name}: the colour is not the colour of the package`);
	}
}

/*
 * The package is imported whole by nobody: the declaration is the only place
 * it is read, and it reads it at build time.
 */
const sources = [
	join('src', 'domain', 'data.constant.ts'),
	join('src', 'domain', 'visual-icons.constant.ts'),
	join('src', 'pages', 'home', 'hero-monitor', 'hero-monitor.catalog.ts'),
];
for (const source of sources) {
	if (!existsSync(source)) continue;
	const text = readFileSync(source, 'utf8');
	if (text.includes("from 'simple-icons'")) {
		failures.push(`${source} imports the whole package of the icons`);
	}
}

/*
 * The registry owns the mark of an identity, so the catalogue cannot declare
 * one behind its back: a registry that reads the catalogue is a registry
 * whose answer can be overwritten by a second declaration.
 */
const REGISTRY = join('src', 'domain', 'visual-icons.constant.ts');
if (existsSync(REGISTRY)) {
	const registry = readFileSync(REGISTRY, 'utf8');
	if (registry.includes("from './data.constant'")) {
		failures.push('the registry imports the catalogue, so the catalogue can declare a mark');
	}
}

/*
 * A mark is painted with the colour the registry owns for it. A surface that
 * falls back to `currentColor` recolours a brand permanently and discards the
 * registry, so every line that binds a mark is read and the fallback is
 * refused.
 */
const MARK_SURFACES = [
	join('src', 'pages', 'home', 'profile-links', 'profile-links.component.html'),
	join('src', 'pages', 'home', 'hero-monitor', 'hero-monitor.component.html'),
	join(
		'src',
		'pages',
		'home',
		'technology-marquee',
		'technology-marquee.component.html',
	),
	join('src', 'pages', 'work', 'work.page.html'),
	join('src', 'shared', 'ui', 'evidence-card', 'evidence-card.component.html'),
];
for (const surface of MARK_SURFACES) {
	if (!existsSync(surface)) continue;
	const lines = readFileSync(surface, 'utf8').split('\n');
	for (const [index, line] of lines.entries()) {
		if (!line.includes('currentColor')) continue;
		if (!line.includes('iconPath') && !line.includes('imageSrc')) continue;
		failures.push(`${surface}:${index + 1} paints a mark with currentColor`);
	}
}

if (failures.length > 0) {
	console.error('Icon mark check failed:');
	for (const failure of failures) console.error(`- ${failure}`);
	process.exit(1);
}

console.log(
	`Icon mark check: ${declared.size} marks are the marks of the package, and the package itself never travels to the browser.`,
);
