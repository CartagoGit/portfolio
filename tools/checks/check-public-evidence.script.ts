/**
 * `bun run check:public-evidence` — proves every public claim the portfolio
 * publishes is backed by a public source and a date.
 *
 * The catalogue says what the portfolio shows; `PUBLIC_EVIDENCE` says why it
 * may. A link without an entry, an entry without a source, a source without a
 * date or a date in the future is a claim nobody can check, so the check
 * fails instead of the claim shipping.
 *
 * The same evidence is written for a reader in `docs/profile-evidence.md`.
 *
 * Usage:
 *
 *   bun tools/checks/check-public-evidence.script.ts
 */
import {
	HERO_PANELS,
	PUBLIC_EVIDENCE,
	PUBLIC_LINKS,
} from '../../src/domain/data.constant';

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const failures: string[] = [];

/**
 * The newest date an observation may carry.
 *
 * The observation is a calendar day read by a person, so the day it was read
 * is the local one. One extra day is allowed so a check that runs next to a
 * timezone boundary does not call a fresh observation a mistake.
 */
function latestObservableDate(): string {
	const now = new Date();
	const tomorrow = new Date(
		now.getFullYear(),
		now.getMonth(),
		now.getDate() + 1,
	);
	return `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, '0')}-${String(tomorrow.getDate()).padStart(2, '0')}`;
}

const today = latestObservableDate();

for (const link of PUBLIC_LINKS) {
	const evidence = PUBLIC_EVIDENCE[link.label];
	if (!evidence) {
		failures.push(`${link.label}: no public evidence recorded`);
		continue;
	}
	if (!evidence.source.startsWith('https://'))
		failures.push(`${link.label}: the source is not a public address`);
	if (!ISO_DATE.test(evidence.observedOn))
		failures.push(
			`${link.label}: "${evidence.observedOn}" is not an explicit source date`,
		);
	else if (evidence.observedOn > today)
		failures.push(`${link.label}: the source date is in the future`);
	if (evidence.claim.trim().length === 0)
		failures.push(`${link.label}: the evidence states no claim`);
}

for (const panel of HERO_PANELS) {
	if (!PUBLIC_EVIDENCE[panel.label])
		failures.push(`${panel.label}: the project panel has no public evidence`);
}

for (const label of Object.keys(PUBLIC_EVIDENCE)) {
	const known = PUBLIC_LINKS.some((link) => link.label === label);
	if (!known)
		failures.push(`${label}: the evidence names a link the catalogue does not`);
}

if (failures.length > 0) {
	console.error('Public evidence check failed:');
	for (const failure of failures) console.error(`- ${failure}`);
	process.exitCode = 1;
} else {
	console.log(
		`public evidence: ${PUBLIC_LINKS.length} public links and ${HERO_PANELS.length} projects carry a source and a date.`,
	);
}
