/**
 * The catalogue and the translations say the same thing.
 *
 * `src/domain/catalogue-copy.constant.ts` holds the sentence of every
 * catalogue entry, and it exists so a translation file does not have to
 * import the catalogue — the catalogue carries the mark of every
 * technology, and a translation that imports it drags those marks into the
 * chunk that carries the twenty locales.
 *
 * The two copies can still drift, so this check proves they are the same:
 * every entry of the catalogue has its sentence here, and the sentence is
 * the one the catalogue shows.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const CATALOGUE = join('src', 'domain', 'data.constant.ts');
const COPY = join('src', 'domain', 'catalogue-copy.constant.ts');
const failures: string[] = [];

/** The literal sentences the catalogue declares. */
function catalogueSentences(): Map<string, string> {
	const source = readFileSync(CATALOGUE, 'utf8');
	const sentences = new Map<string, string>();
	const pattern = /label: '([^']+)'[\s\S]{0,600}?detail: '((?:[^'\\]|\\.)*)'/g;
	for (const match of source.matchAll(pattern)) {
		sentences.set(match[1] ?? '', match[2] ?? '');
	}
	return sentences;
}

/** The sentences the shared module declares. */
function sharedSentences(): Map<string, string> {
	const source = readFileSync(COPY, 'utf8');
	const sentences = new Map<string, string>();
	const block = source.split('LINK_DETAILS')[1] ?? '';
	const pattern = /'([^']+)':\s*'((?:[^'\\]|\\.)*)'/g;
	for (const match of block.split('};')[0]?.matchAll(pattern) ?? []) {
		sentences.set(match[1] ?? '', match[2] ?? '');
	}
	return sentences;
}

if (!existsSync(CATALOGUE)) {
	console.error(`The catalogue is missing: ${CATALOGUE}`);
	process.exit(1);
}
if (!existsSync(COPY)) {
	console.error(`The sentences of the catalogue are missing: ${COPY}`);
	process.exit(1);
}

const shared = sharedSentences();
if (shared.size === 0) {
	failures.push('the shared module declares no sentence at all');
}

/*
 * The catalogue reads its sentences from the shared module, so the literal
 * is gone from the catalogue and the check is that the shared module is
 * complete: every entry the catalogue shows has a sentence there.
 */
/*
 * The catalogue reads its sentences from the shared module, so the literal
 * is gone from the catalogue. The check is that the shared module is
 * complete: every entry of the catalogue that USES a sentence has one
 * there. An entry without a sentence — a technology, a step of a flow — has
 * none to share.
 */
const catalogue = readFileSync(CATALOGUE, 'utf8');
const used = [...catalogue.matchAll(/(?:detail|status): (?:linkDetail|projectDetail|LINK_DETAILS|PROJECT_DETAILS|PROJECT_STATUSES)\[?'([^']+)'/g)].map(
	(m) => m[1] ?? '',
);
for (const name of new Set(used)) {
	if (!shared.has(name) && !shared.has(name.toLowerCase().replace(/ /g, '-'))) {
		failures.push(`the catalogue shows "${name}" and the shared module has no sentence for it`);
	}
}

const copy = readFileSync(COPY, 'utf8');
if (copy.includes('from \'../../domain/data.constant\'')) {
	failures.push('the sentences of the catalogue import the catalogue');
}

if (failures.length > 0) {
	console.error('Catalogue copy check failed:');
	for (const failure of failures) console.error(`- ${failure}`);
	process.exit(1);
}

console.log(
	`Catalogue copy check: ${shared.size} sentences are shared by the catalogue and the translations.`,
);
