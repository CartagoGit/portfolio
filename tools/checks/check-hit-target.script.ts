/**
 * The touch target of the portfolio.
 *
 * Every interactive surface is reached by a finger as well as by a mouse, so
 * the floor of a control that answers a touch is a number with one owner: the
 * shared primitive in `src/styles/motion/_hit-target.scss`. A stylesheet that
 * writes the number by hand has a second source of truth, and a primitive
 * that is deleted leaves the pages that call it broken.
 *
 * The check reads the sources and proves three things:
 *
 *   1. the primitive exists, and it declares the box, the focus ring and the
 *      reduced-motion rule;
 *   2. the feature that owns the games calls it instead of repeating it;
 *   3. no stylesheet of the demos writes the floor by hand.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const PRIMITIVE = join('src', 'styles', 'motion', '_hit-target.scss');
const DEMOS = join('src', 'pages', 'demos');

/** The floor the WCAG asks for and the device helper declares. */
const TOUCH_FLOOR = 44;

/**
 * The root of the repository, found from the file the check runs against.
 *
 * The check reads sources, so it has to read the ones of the repository and
 * not the ones of wherever it was started from.
 */
function root(): string {
	let directory = process.cwd();
	for (let depth = 0; depth < 6; depth += 1) {
		const candidate = join(directory, PRIMITIVE);
		if (existsSync(candidate)) return directory;
		const parent = resolve(directory, '..');
		if (parent === directory) break;
		directory = parent;
	}
	throw new Error('The repository root was not found: src/styles/motion/_hit-target.scss is missing.');
}

/** Reads a file of the repository, wherever the check runs from. */
function read(relativePath: string): string {
	const path = join(ROOT, relativePath);
	if (!existsSync(path))
		throw new Error(
			`The file ${relativePath} does not exist. The shared touch target is the owner of the floor; without it, every page that consumes it is broken.`,
		);
	return readFileSync(path, 'utf8');
}

/** Every stylesheet of a folder, recursively. */
function stylesheets(folder: string): readonly string[] {
	const { readdirSync, statSync } = require('node:fs') as {
		readdirSync: (path: string) => readonly string[];
		statSync: (path: string) => { isDirectory(): boolean };
	};
	const found: string[] = [];
	for (const entry of readdirSync(join(ROOT, folder))) {
		const path = join(folder, entry);
		if (statSync(join(ROOT, path)).isDirectory()) {
			found.push(...stylesheets(path));
		} else if (path.endsWith('.scss')) {
			found.push(path);
		}
	}
	return found;
}

const ROOT = root();

const failures: string[] = [];

// 1. The primitive exists and declares the whole contract.
const primitive = read(PRIMITIVE);
if (!/@mixin hit-target\b/.test(primitive))
	failures.push('the shared layer declares no hit-target mixin');
if (!/@mixin hit-target-height\b/.test(primitive))
	failures.push('the shared layer declares no hit-target-height mixin');
if (!/min-width:\s*\$size;/.test(primitive))
	failures.push('the hit target declares no width');
if (!/min-height:\s*\$size;/.test(primitive))
	failures.push('the hit target declares no height');
if (!/:focus-visible/.test(primitive))
	failures.push('the hit target paints no focus ring');
if (!/prefers-reduced-motion/.test(primitive))
	failures.push('the hit target has no reduced-motion rule');

// 2. The owner of the games calls it instead of repeating it.
const games = read(join('src', 'pages', 'demos', '_demos-interaction-system.scss'));
if (!/@include motion\.hit-target;/.test(games))
	failures.push(
		'the system of the games does not call the shared hit target',
	);
if (/min-(?:width|height):\s*44px;/.test(games))
	failures.push('the system of the games writes the floor by hand');

// 3. No stylesheet of the demos writes the floor by hand.
for (const path of stylesheets(DEMOS)) {
	const source = read(path);
	for (const match of source.matchAll(
		/min-(width|height):\s*(\d+)px;/g,
	)) {
		if (match[2] === String(TOUCH_FLOOR))
			failures.push(
				`${path}: the touch floor is written by hand instead of consumed from the shared primitive`,
			);
	}
}

if (failures.length > 0) {
	console.error('Hit target check failed:');
	for (const failure of failures) console.error(`- ${failure}`);
	process.exitCode = 1;
} else {
	console.log(
		`Hit target check: the ${TOUCH_FLOOR}px floor has one owner, the shared primitive, and the games consume it.`,
	);
}
