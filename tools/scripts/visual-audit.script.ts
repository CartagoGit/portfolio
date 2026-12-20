import { spawnSync } from 'node:child_process';
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { EARTH_TEXTURE_OPTIONS } from '../../src/pages/home/hero-monitor/earth-texture.catalog';

/**
 * The visual audit.
 *
 * The audit is the only thing that accepts a visual state: the matrix in
 * `e2e/visual-truth.spec.ts` has to run, has to pass and has to write the
 * captures the plan below names. A unit test and a build say nothing about
 * what a visitor sees, so neither of them is read here, and a state without
 * a capture is a failure with a name, not a state that was quietly accepted.
 *
 * Every capture belongs to a key: the route, the viewport, the device class,
 * the theme, the locale, the preset and the state it shows. The plan is
 * built from those dimensions, so a capture that is missing is named with
 * the dimensions it belongs to instead of with a number.
 */

const ROOT = join(process.cwd(), '.cache', 'visual-audit');
const ROUTES = [
	'',
	'work',
	'lab',
	'approach',
	'knowledge',
	'docker',
	'demos',
	'contact',
] as const;
const VIEWPORTS = [
	{ id: 'desktop', width: 1440, height: 900 },
	{ id: 'laptop', width: 1024, height: 768 },
	{ id: 'tablet', width: 768, height: 1024 },
	{ id: 'tablet-landscape', width: 1024, height: 600 },
	{ id: 'smartphone', width: 390, height: 844 },
	{ id: 'small-touch', width: 320, height: 568 },
] as const;
const THEMES = [
	'dark',
	'light',
	'midnight',
	'ocean',
	'forest',
	'sunset',
	'solar',
	'mono',
] as const;
const LOCALES = [
	'en',
	'es',
	'fr',
	'de',
	'it',
	'pt-PT',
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
] as const;
/** The four device classes the monitor and the states are read at. */
const DEVICE_CLASSES = ['desktop', 'laptop', 'tablet', 'smartphone'] as const;
const PRIORITY_LOCALE_ROUTES = [
	'approach',
	'demos',
	'docker',
	'contact',
] as const;
const MODEL_OPTIONS = EARTH_TEXTURE_OPTIONS.filter(({ id }) => id.startsWith('model-'));
/** The viewports the panel of the globe is measured at. */
const PANEL_VIEWPORTS = ['desktop', 'laptop', 'short', 'tablet', 'phone'] as const;
/**
 * The presets the catalogue has to keep.
 *
 * The catalogue had thirty-four presets until the entry that belonged to no
 * kind was taken out of it; thirty-three is what the product ships, and the
 * audit fails when the catalogue drifts away from that number, so the
 * captures of the matrix and the catalogue cannot drift apart unnoticed.
 */
const EXPECTED_PRESET_COUNT = 33;
/** The dimensions the matrix has to cover, or the audit is not an audit. */
const EXPECTED_VIEWPORT_COUNT = 6;
const EXPECTED_THEME_COUNT = 8;
const EXPECTED_LOCALE_COUNT = 20;
const EXPECTED_ROUTE_COUNT = 8;
/** The states the matrix has to observe somewhere. */
const REQUIRED_STATES = ['loading', 'error', 'ready', 'reset'] as const;
/**
 * The theme a capture that does not choose one shows.
 *
 * The matrix leaves the theme of the visitor alone, and the browser of the
 * audit asks for the light scheme, so the captures of the routes, of the
 * presets and of the locales are light captures.
 */
const DEFAULT_THEME = 'light';
/** The theme the state audits read, so a failure always names one theme. */
const AUDIT_THEME = 'dark';

/** One capture of the plan, with the dimensions it belongs to. */
interface ICapture {
	readonly name: string;
	readonly route: string;
	readonly viewport: string;
	readonly device: string;
	readonly theme: string;
	readonly locale: string;
	readonly preset: string;
	readonly state: string;
}

/**
 * The name a capture is found by.
 *
 * The name has to be the same in the matrix and in the plan, so it is built
 * the same way in both: the dimensions are separated by a dash and the
 * whole name is lower case.
 */
function captureName(...parts: readonly string[]): string {
	return parts
		.join('-')
		.replace(/[^a-z0-9-]+/gi, '-')
		.replace(/^-|-$/g, '')
		.toLowerCase();
}

/** The key a failure is named with. */
function failureKey(capture: ICapture): string {
	return [
		`route=${capture.route}`,
		`theme=${capture.theme}`,
		`locale=${capture.locale}`,
		`viewport=${capture.viewport}`,
		`device=${capture.device}`,
		`preset=${capture.preset}`,
		`state=${capture.state}`,
	].join(' ');
}

const captures: ICapture[] = [];
const routeCaptures: ICapture[] = [];
const themeCaptures: ICapture[] = [];
const presetCaptures: ICapture[] = [];
const localeCaptures: ICapture[] = [];
const stateCaptures: ICapture[] = [];
const add = (
	name: string,
	dimensions: Omit<ICapture, 'name'>,
): ICapture => {
	const capture: ICapture = { name, ...dimensions };
	captures.push(capture);
	return capture;
};

for (const viewport of VIEWPORTS)
	for (const route of ROUTES)
		routeCaptures.push(
			add(captureName('route', viewport.id, route || 'home'), {
				route: route || 'home',
				viewport: `${viewport.width}x${viewport.height}`,
				device: viewport.id,
				theme: DEFAULT_THEME,
				locale: 'es',
				preset: 'clouds',
				state: 'ready',
			}),
		);

for (const theme of THEMES) {
	themeCaptures.push(
		add(captureName('theme', theme, 'monitor'), {
			route: 'home',
			viewport: '1280x900',
			device: 'desktop',
			theme,
			locale: 'es',
			preset: 'clouds',
			state: 'ready',
		}),
	);
	for (const option of MODEL_OPTIONS)
		themeCaptures.push(
			add(captureName('theme', theme, option.id), {
				route: 'home',
				viewport: '1280x900',
				device: 'desktop',
				theme,
				locale: 'es',
				preset: option.id,
				state: 'ready',
			}),
		);
}

for (const viewport of VIEWPORTS)
	for (const option of EARTH_TEXTURE_OPTIONS)
		presetCaptures.push(
			add(captureName('preset', viewport.id, option.id), {
				route: 'home',
				viewport: `${viewport.width}x${viewport.height}`,
				device: viewport.id,
				theme: DEFAULT_THEME,
				locale: 'es',
				preset: option.id,
				state: 'ready',
			}),
		);

for (const locale of LOCALES)
	for (const route of PRIORITY_LOCALE_ROUTES)
		localeCaptures.push(
			add(captureName('locale', locale, route), {
				route,
				viewport: '390x844',
				device: 'smartphone',
				theme: DEFAULT_THEME,
				locale,
				preset: 'clouds',
				state: 'ready',
			}),
		);

for (const viewport of PANEL_VIEWPORTS)
	add(captureName('panel', viewport), {
		route: 'home',
		viewport: '1280x900',
		device: 'desktop',
		theme: DEFAULT_THEME,
		locale: 'es',
		preset: 'clouds',
		state: 'ready',
	});

add(captureName('monitor-header-intrinsic-mobile'), {
	route: 'home',
	viewport: '390x844',
	device: 'smartphone',
	theme: DEFAULT_THEME,
	locale: 'es',
	preset: 'clouds',
	state: 'ready',
});
add(captureName('coarse-touch-320-globe-model'), {
	route: 'home',
	viewport: '320x568',
	device: 'small-touch',
	theme: 'ocean',
	locale: 'es',
	preset: 'model-gamepad',
	state: 'ready',
});
add(captureName('coarse-touch-320-demos-penalty'), {
	route: 'demos',
	viewport: '320x568',
	device: 'small-touch',
	theme: 'ocean',
	locale: 'es',
	preset: 'clouds',
	state: 'ready',
});

/** The states of the monitor the audit reads at the four device classes. */
const MONITOR_STATES = ['icons', 'dashboard', 'technology', 'project', 'earth'] as const;
/** The states of the globe the audit reads at the four device classes. */
const GLOBE_STATES = ['loading', 'error'] as const;
for (const device of DEVICE_CLASSES) {
	const viewport = VIEWPORTS.find(({ id }) => id === device);
	if (!viewport) throw new Error(`the device class ${device} has no viewport`);
	for (const state of MONITOR_STATES)
		stateCaptures.push(
			add(captureName('state-monitor', device, state), {
				route: 'home',
				viewport: `${viewport.width}x${viewport.height}`,
				device,
				theme: AUDIT_THEME,
				locale: 'es',
				preset: 'clouds',
				state,
			}),
		);
	for (const state of GLOBE_STATES)
		stateCaptures.push(
			add(captureName('state-globe', device, state), {
				route: 'home',
				viewport: `${viewport.width}x${viewport.height}`,
				device,
				theme: AUDIT_THEME,
				locale: 'es',
				preset: state === 'error' ? 'mars' : 'saturn',
				state,
			}),
		);
}
stateCaptures.push(
	add(captureName('state-tilelab-loading'), {
		route: 'demos',
		viewport: '1440x900',
		device: 'desktop',
		theme: AUDIT_THEME,
		locale: 'es',
		preset: 'clouds',
		state: 'loading',
	}),
);
stateCaptures.push(
	add(captureName('state-tilelab-error'), {
		route: 'demos',
		viewport: '1440x900',
		device: 'desktop',
		theme: AUDIT_THEME,
		locale: 'es',
		preset: 'clouds',
		state: 'error',
	}),
);
stateCaptures.push(
	add(captureName('state-tilelab-reset'), {
		route: 'demos',
		viewport: '1440x900',
		device: 'desktop',
		theme: AUDIT_THEME,
		locale: 'es',
		preset: 'clouds',
		state: 'reset',
	}),
);
for (const device of ['desktop', 'smartphone'] as const) {
	const viewport = VIEWPORTS.find(({ id }) => id === device);
	if (!viewport) throw new Error(`the device class ${device} has no viewport`);
	stateCaptures.push(
		add(captureName('state-reduced-motion', device), {
			route: 'home',
			viewport: `${viewport.width}x${viewport.height}`,
			device,
			theme: AUDIT_THEME,
			locale: 'es',
			preset: 'saturn',
			state: 'loading',
		}),
	);
}
stateCaptures.push(
	add(captureName('coarse-touch-320-globe-reset'), {
		route: 'home',
		viewport: '320x568',
		device: 'small-touch',
		theme: 'ocean',
		locale: 'es',
		preset: 'clouds',
		state: 'reset',
	}),
);

/**
 * The coverage the matrix has to show.
 *
 * The audit is not an audit when a dimension is short: the plan is read
 * again and the dimension that is missing is named. The routes and the
 * viewports are counted in the grid of the routes, the themes in the
 * captures of the themes, the locales in the captures of the locales and
 * the presets in the captures of the presets, because that is where each of
 * them is walked.
 */
const coverage = {
	viewports: new Set(routeCaptures.map(({ viewport }) => viewport)),
	routes: new Set(routeCaptures.map(({ route }) => route)),
	themes: new Set(themeCaptures.map(({ theme }) => theme)),
	locales: new Set(localeCaptures.map(({ locale }) => locale)),
	presets: new Set(presetCaptures.map(({ preset }) => preset)),
	devices: new Set(captures.map(({ device }) => device)),
	states: new Set(stateCaptures.map(({ state }) => state)),
};
const coverageFailures: string[] = [];
if (coverage.viewports.size !== EXPECTED_VIEWPORT_COUNT)
	coverageFailures.push(
		`the matrix covers ${coverage.viewports.size} viewports; ${EXPECTED_VIEWPORT_COUNT} are required`,
	);
if (coverage.routes.size !== EXPECTED_ROUTE_COUNT)
	coverageFailures.push(
		`the matrix covers ${coverage.routes.size} routes; ${EXPECTED_ROUTE_COUNT} are required`,
	);
if (coverage.themes.size !== EXPECTED_THEME_COUNT)
	coverageFailures.push(
		`the matrix covers ${coverage.themes.size} themes; ${EXPECTED_THEME_COUNT} are required`,
	);
if (coverage.locales.size !== EXPECTED_LOCALE_COUNT)
	coverageFailures.push(
		`the matrix covers ${coverage.locales.size} locales; ${EXPECTED_LOCALE_COUNT} are required`,
	);
if (EARTH_TEXTURE_OPTIONS.length !== EXPECTED_PRESET_COUNT)
	coverageFailures.push(
		`the catalogue has ${EARTH_TEXTURE_OPTIONS.length} presets; ${EXPECTED_PRESET_COUNT} are required`,
	);
if (coverage.presets.size < EARTH_TEXTURE_OPTIONS.length)
	coverageFailures.push(
		`the matrix covers ${coverage.presets.size} presets; ${EARTH_TEXTURE_OPTIONS.length} are required`,
	);
for (const state of REQUIRED_STATES)
	if (!coverage.states.has(state))
		coverageFailures.push(`the matrix never observes the state ${state}`);
if (coverageFailures.length)
	throw new Error(
		`The visual matrix is not complete:\n- ${coverageFailures.join('\n- ')}`,
	);

async function pngFiles(directory: string): Promise<string[]> {
	const entries = await readdir(directory, { withFileTypes: true });
	const paths: string[] = [];
	for (const entry of entries) {
		const path = join(directory, entry.name);
		if (entry.isDirectory()) paths.push(...(await pngFiles(path)));
		else if (entry.name.endsWith('.png')) paths.push(path);
	}
	return paths;
}

await rm(ROOT, { recursive: true, force: true });
await mkdir(ROOT, { recursive: true });

const command = process.platform === 'win32' ? 'bunx.exe' : 'bunx';
const audit = spawnSync(
	command,
	['playwright', 'test', 'e2e/visual-truth.spec.ts'],
	{
		cwd: process.cwd(),
		env: { ...process.env, VISUAL_AUDIT_CAPTURE: '1' },
		stdio: 'inherit',
	}
);
if (audit.error) throw audit.error;
if (audit.status !== 0) process.exit(audit.status ?? 1);

const produced = (await pngFiles(ROOT)).sort();
const producedNames = new Set(
	produced.map((path) => path.slice(ROOT.length + 1).replace(/\\/g, '/')),
);
const plannedNames = new Set(captures.map(({ name }) => `${name}.png`));

/**
 * The failures of the audit, each one named with its dimensions.
 *
 * A capture the plan asks for and the matrix did not write is a state
 * nobody saw; a capture the matrix wrote and the plan does not know is a
 * state nobody accounted for. Both are named.
 */
const failures: string[] = [];
for (const capture of captures) {
	const file = `${capture.name}.png`;
	if (!producedNames.has(file))
		failures.push(`missing capture ${file} :: ${failureKey(capture)}`);
}
for (const file of producedNames)
	if (!plannedNames.has(file)) failures.push(`unexpected capture ${file} :: route=unknown`);

await writeFile(
	join(ROOT, 'manifest.json'),
	`${JSON.stringify(
		{
			generatedAt: new Date().toISOString(),
			routes: ROUTES,
			viewports: VIEWPORTS,
			deviceClasses: DEVICE_CLASSES,
			themes: THEMES,
			locales: LOCALES,
			priorityLocaleRoutes: PRIORITY_LOCALE_ROUTES,
			presets: EARTH_TEXTURE_OPTIONS.map(({ id, category, origin }) => ({
				id,
				category,
				origin,
			})),
			coverage: {
				viewports: coverage.viewports.size,
				devices: coverage.devices.size,
				themes: coverage.themes.size,
				locales: coverage.locales.size,
				presets: coverage.presets.size,
				routes: coverage.routes.size,
				states: [...coverage.states].sort(),
			},
			plannedCaptureCount: captures.length,
			captureCount: produced.length,
			plan: captures,
			captures: produced.map((path) => path.slice(ROOT.length + 1)),
			failures,
		},
		null,
		2
	)}\n`,
	'utf8'
);

if (failures.length) {
	console.error(
		`visual audit: ${failures.length} failures\n- ${failures.join('\n- ')}\nthe failures are in ${join(ROOT, 'manifest.json')}`,
	);
	process.exit(1);
}

console.log(
	`visual audit: ${produced.length} captures and manifest written to ${ROOT}`,
);
