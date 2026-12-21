/**
 * `bun tools/check-root-pages.script.ts`
 *
 * The two pages GitHub Pages needs at the root of the artefact are static, so
 * they cannot import the application's locale list: the root page resolves the
 * visitor's language by itself and the 404 lists every home the site has. This
 * check is what keeps that copy honest — it fails when the ids in the pages
 * stop matching `locale.helper.ts`, when the storage key or the cookie name is
 * renamed on one side only, or when the root page loses the fallback that
 * makes it work without JavaScript.
 */
import { readFile } from 'node:fs/promises';

const HELPER = 'src/core/platform/locale.helper.ts';
const ROOT = 'public/index.html';
const NOT_FOUND = 'public/404.html';

const failures: string[] = [];

/** The ids the application declares, in the order it declares them. */
function declaredLocales(helper: string): string[] {
	return [...helper.matchAll(/\bid:\s*'([^']+)'/g)].map(
		(match) => match[1] as string
	);
}

/** The ids a page links to, in document order. */
function linkedLocales(page: string): string[] {
	return [...page.matchAll(/<a\s+href="\/([A-Za-z-]+)"/g)].map(
		(match) => match[1] as string
	);
}

/** The ids a page declares in its own resolver. */
function resolvedLocales(page: string): string[] {
	const block = /const LOCALES = \[([\s\S]*?)\];/.exec(page)?.[1] ?? '';
	return [...block.matchAll(/'([A-Za-z-]+)'/g)].map(
		(match) => match[1] as string
	);
}

function compare(comparison: {
	label: string;
	expected: string[];
	actual: string[];
}): void {
	const { label, expected, actual } = comparison;
	const missing = expected.filter((id) => !actual.includes(id));
	const extra = actual.filter((id) => !expected.includes(id));
	const duplicated = actual.filter(
		(id, index) => actual.indexOf(id) !== index
	);
	if (missing.length > 0)
		failures.push(`${label} is missing ${missing.join(', ')}`);
	if (extra.length > 0)
		failures.push(
			`${label} declares ${extra.join(', ')}, which the application does not`
		);
	if (duplicated.length > 0)
		failures.push(
			`${label} repeats ${[...new Set(duplicated)].join(', ')}`
		);
}

const [helper, root, notFound] = await Promise.all([
	readFile(HELPER, 'utf8'),
	readFile(ROOT, 'utf8'),
	readFile(NOT_FOUND, 'utf8'),
]);

const declared = declaredLocales(helper);
if (declared.length === 0)
	failures.push(`${HELPER} declares no locale id; the pattern changed`);

compare({ label: ROOT, expected: declared, actual: linkedLocales(root) });
compare({ label: ROOT, expected: declared, actual: resolvedLocales(root) });
compare({
	label: NOT_FOUND,
	expected: declared,
	actual: linkedLocales(notFound),
});

/*
 * The root page reads the same preference the application persists. A rename on
 * one side would silently send every returning visitor to the default language,
 * which is exactly the kind of defect no test of the application would catch.
 */
for (const [name, pattern] of [
	['the locale storage key', /cartago-locale/],
	['the locale cookie name', /cartago_locale/],
] as const) {
	if (!new RegExp(pattern).test(root))
		failures.push(`${ROOT} does not read ${name} the application writes`);
}
const storageKey = /LOCALE_STORAGE_KEY = '([^']+)'/.exec(helper)?.[1];
const cookieName = /LOCALE_COOKIE_NAME = '([^']+)'/.exec(helper)?.[1];
if (storageKey && !root.includes(storageKey))
	failures.push(`${ROOT} reads a storage key other than ${storageKey}`);
if (cookieName && !root.includes(cookieName))
	failures.push(`${ROOT} reads a cookie other than ${cookieName}`);

/* Without JavaScript the root still has to reach a page. */
if (!/<meta http-equiv="refresh" content="0; url=\/en"/.test(root))
	failures.push(
		`${ROOT} lost the meta refresh that works without JavaScript`
	);

/*
 * The 404 does not redirect on purpose: a visitor who mistyped an address has to
 * be told that the page does not exist instead of being moved somewhere else.
 */
if (/http-equiv="refresh"|location\.(replace|assign)/.test(notFound))
	failures.push(
		`${NOT_FOUND} redirects; it has to say that the page is missing`
	);

/* Neither page is content: both are the plumbing of a static host. */
for (const [label, page] of [
	[ROOT, root],
	[NOT_FOUND, notFound],
] as const) {
	if (!/<meta name="robots" content="noindex"/.test(page))
		failures.push(`${label} is indexable; it carries no page of its own`);
}

if (failures.length > 0)
	throw new Error(`Root pages check failed:\n${failures.join('\n')}`);
console.log(
	`root pages: ${declared.length} locales agree in the helper, the root page and the 404`
);
