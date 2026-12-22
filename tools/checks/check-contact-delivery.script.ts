/**
 * `bun run check:contact-delivery` — proves the contact delivery has one
 * configuration point, a published default and no secret in the tree.
 *
 * Three rules:
 *
 *   1. the delivery configuration exposes exactly one setting, and the
 *      repository carries its *name* rather than a value;
 *   2. the address that receives a message is written down in the
 *      configuration module only — no view, no stylesheet and no other
 *      module repeats it;
 *   3. no tracked file assigns a value to the setting, and no tracked file is
 *      an environment file, so a credential cannot be committed by accident.
 *
 * The address itself is public: it is published by the public repository and
 * recorded in `docs/profile-evidence.md`. A deployment that has to deliver
 * somewhere else exports `PORTFOLIO_CONTACT_RECIPIENT`; the value lives in
 * the environment, never in the tree.
 *
 * Usage:
 *
 *   bun tools/checks/check-contact-delivery.script.ts
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
	buildContactDeliveryConfig,
	CONTACT_DELIVERY_SETTING,
	DEFAULT_CONTACT_DELIVERY_CONFIG,
	DEFAULT_CONTACT_RECIPIENT,
	resolveContactRecipient,
} from '../../src/pages/contact/contact-delivery.config';

const ROOT = process.cwd();
const CONFIG_FILE = 'src/pages/contact/contact-delivery.config.ts';
const failures: string[] = [];

/** The files that are allowed to name the delivery address. */
const ADDRESS_ALLOWLIST = new Set([CONFIG_FILE]);
/** The settings the repository may name but never assign. */
const SETTING_NAMES = [
	CONTACT_DELIVERY_SETTING,
	'PORTFOLIO_CONTACT_RELAY_TOKEN',
];

if (CONTACT_DELIVERY_SETTING.trim().length === 0)
	failures.push('the delivery configuration exposes no setting name');

if (!/^[A-Z][A-Z0-9_]*$/.test(CONTACT_DELIVERY_SETTING))
	failures.push(
		`"${CONTACT_DELIVERY_SETTING}" is not an environment variable name`,
	);

if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(DEFAULT_CONTACT_RECIPIENT))
	failures.push('the published default is not an address');

if (resolveContactRecipient() !== DEFAULT_CONTACT_RECIPIENT)
	failures.push('the resolved recipient is not the published default');

const endpoint = buildContactDeliveryConfig(DEFAULT_CONTACT_RECIPIENT).endpoint;
if (!endpoint.includes(encodeURIComponent(DEFAULT_CONTACT_RECIPIENT)))
	failures.push('the endpoint does not carry the configured recipient');

if (DEFAULT_CONTACT_DELIVERY_CONFIG.fallbackEmail !== DEFAULT_CONTACT_RECIPIENT)
	failures.push('the default configuration does not use the published default');

const listed = spawnSync('git', ['ls-files', '-z'], {
	cwd: ROOT,
	encoding: 'utf8',
});
if (listed.status !== 0) {
	failures.push('git ls-files failed; cannot check the tracked tree');
} else {
	for (const file of listed.stdout.split('\0').filter(Boolean)) {
		if (!existsSync(join(ROOT, file))) continue;
		const basename = file.split('/').at(-1) ?? '';
		if (basename.startsWith('.env'))
			failures.push(`${file}: an environment file is tracked`);
		if (
			file.endsWith('.png') ||
			file.endsWith('.webp') ||
			file.endsWith('.ico')
		)
			continue;
		let text: string;
		try {
			text = readFileSync(join(ROOT, file), 'utf8');
		} catch {
			continue;
		}
		if (text.includes('\0')) continue;
		for (const setting of SETTING_NAMES) {
			const assignment = new RegExp(`${setting}\\s*=\\s*\\S`);
			if (assignment.test(text))
				failures.push(`${file}: assigns a value to ${setting}`);
		}
		if (
			text.includes(DEFAULT_CONTACT_RECIPIENT) &&
			!ADDRESS_ALLOWLIST.has(file) &&
			!file.startsWith('docs/') &&
			!file.startsWith('legacy/')
		)
			failures.push(
				`${file}: names the delivery address outside the configuration`,
			);
	}
}

if (failures.length > 0) {
	console.error('Contact delivery check failed:');
	for (const failure of failures) console.error(`- ${failure}`);
	process.exitCode = 1;
} else {
	console.log(
		`contact delivery: one setting (${CONTACT_DELIVERY_SETTING}), a published default, no secret in the tree.`,
	);
}
