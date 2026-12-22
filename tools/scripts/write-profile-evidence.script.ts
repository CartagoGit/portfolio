/**
 * Writes the readable evidence of the portfolio.
 *
 * The evidence itself lives in the catalogue — `PUBLIC_EVIDENCE` in
 * `src/domain/data.constant.ts` — with the source it was read from and the
 * day it was read. This script writes the same evidence for a reader, so
 * the document cannot say something the catalogue does not.
 *
 * Run it with `bun tools/scripts/write-profile-evidence.script.ts`, and
 * check it with the same script and `--check`.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { PUBLIC_EVIDENCE } from '../../src/domain/data.constant';

const DOCUMENT = join('docs', 'profile-evidence.md');

/** The document, written from the catalogue. */
function render(): string {
	const entries = Object.entries(PUBLIC_EVIDENCE).sort(([first], [second]) =>
		first.localeCompare(second),
	);
	const lines: string[] = [
		'# The public evidence of the portfolio',
		'',
		'This file is written by `bun tools/scripts/write-profile-evidence.script.ts`;',
		'edit nothing here by hand.',
		'',
		'Every claim below was read from a public source on the day it names. A claim',
		'that could not be read from a public source is not here: the portfolio shows',
		'only what can be checked by anyone.',
		'',
		'## The evidence',
		'',
		'| What | Source | Read on | What it says |',
		'| --- | --- | --- | --- |',
	];
	for (const [label, evidence] of entries) {
		lines.push(
			`| ${label} | ${evidence.source} | ${evidence.observedOn} | ${evidence.claim} |`,
		);
	}
	lines.push('');
	return lines.join('\n');
}

const expected = render();
const claims = Object.keys(PUBLIC_EVIDENCE).length;

if (process.argv.includes('--check')) {
	if (!existsSync(DOCUMENT)) {
		console.error(`The evidence document is missing: ${DOCUMENT}`);
		process.exit(1);
	}
	const current = readFileSync(DOCUMENT, 'utf8');
	if (current !== expected) {
		console.error(
			`The evidence document does not match the catalogue: ${DOCUMENT}. Run bun tools/scripts/write-profile-evidence.script.ts.`,
		);
		process.exit(1);
	}
	console.log(`The evidence document matches the catalogue: ${claims} claims.`);
} else {
	writeFileSync(DOCUMENT, expected, 'utf8');
	console.log(`The evidence document is written: ${claims} claims.`);
}
