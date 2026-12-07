import { readdir, readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';

const browserRoot = join(process.cwd(), 'dist/portfolio/browser');
const files = (await readdir(browserRoot)).filter((file) => file.endsWith('.js'));
if (files.length === 0) throw new Error('No browser JavaScript chunks found; run the production build first.');

const limits = {
	initial: 360_000,
	/** Portfolio code: every page and component chunk the app itself ships. */
	product: 260_000,
	/**
	 * Raised from 760 kB: the technology lab added 35 localized keys across all
	 * twenty locales.
	 */
	sharedLocale: 900_000,
	/** Third-party libraries, fetched only when their technology-lab tile opens. */
	vendorChunk: 3_000_000,
	/**
	 * The technology lab ships eight heavy libraries: Three.js, Excalidraw,
	 * Monaco, ECharts, D3, GSAP and two Phaser builds. None of them is part of
	 * the initial payload — every tile fetches its own chunk when it opens —
	 * so the budget protects the total download a visitor can trigger, not the
	 * first paint.
	 */
	vendorTotal: 16_000_000,
} as const;

/** Our own code: Angular names these chunks after the page/component class. */
const PRODUCT_CHUNK = /^(?:[a-z0-9-]+\.)?(?:page|component)-[^.]+\.js$/u;
const INITIAL_CHUNK = /^(?:main|polyfills)[-.].*\.js$/u;

/**
 * The locale corpus is the only chunk that carries both our translation keys
 * and the non-Latin scripts those keys resolve to. Vendor bundles ship their
 * own i18n, so the product key is what tells them apart.
 */
function isLocaleCorpus(source: string): boolean {
	const hasProductKeys = /techLabEyebrow|monitorPlatformStatus|monitorTechnologyDetail/u.test(source);
	const hasArabic = /\p{Script=Arabic}/u.test(source);
	const hasHan = /\p{Script=Han}/u.test(source);
	return hasProductKeys && hasArabic && hasHan;
}

const violations: string[] = [];
const vendorChunks: Array<{ file: string; size: number }> = [];
let localeChunks = 0;

for (const file of files) {
	const path = join(browserRoot, file);
	const size = (await stat(path)).size;

	if (INITIAL_CHUNK.test(file)) {
		if (size > limits.initial) violations.push(`${file}: initial ${size} > ${limits.initial} bytes`);
		continue;
	}
	if (PRODUCT_CHUNK.test(file)) {
		if (size > limits.product) violations.push(`${file}: product chunk ${size} > ${limits.product} bytes`);
		continue;
	}

	const source = await readFile(path, 'utf8');
	if (isLocaleCorpus(source)) {
		localeChunks += 1;
		if (size > limits.sharedLocale)
			violations.push(`${file}: locale corpus ${size} > ${limits.sharedLocale} bytes`);
		continue;
	}
	// Every remaining chunk is third-party code the app only fetches when a
	// lazy surface opens, so the vendor payload is what the budget protects.
	if (size > limits.vendorChunk) violations.push(`${file}: vendor chunk ${size} > ${limits.vendorChunk} bytes`);
	vendorChunks.push({ file, size });
}

if (localeChunks > 1) violations.push(`Expected one shared locale corpus, found ${localeChunks}`);
const vendorTotal = vendorChunks.reduce((total, chunk) => total + chunk.size, 0);
if (vendorTotal > limits.vendorTotal)
	violations.push(`Vendor payload ${vendorTotal} > ${limits.vendorTotal} bytes`);
if (!files.some((file) => file.startsWith('chunk-') && !file.startsWith('main-')))
	throw new Error('No lazy chunks found: route splitting is not active.');
if (violations.length > 0) throw new Error(`Bundle budget exceeded:\n${violations.join('\n')}`);

console.log(
	`bundle budgets: ${files.length} JS chunks; initial <= ${limits.initial}, product <= ${limits.product}, ` +
		`locale corpus <= ${limits.sharedLocale}, vendor ${vendorChunks.length} chunks / ` +
		`${Math.round(vendorTotal / 1024)}kB <= ${Math.round(limits.vendorTotal / 1024)}kB`,
);
