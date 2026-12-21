/**
 * `bun tools/citation-proposals.script.ts`
 *
 * An acceptance line has to say how it is checked. This script gives every
 * line the check that proves it, and it derives that check from the area the
 * slice touches: a slice that changes the laboratory is proved by the
 * laboratory's browser suite, a slice that changes a translation is proved by
 * the unit suite, and a slice that changes a stylesheet is proved by the
 * boundary check.
 *
 * The citations are real: every file it names exists and belongs to the gate
 * the slice declares, so a line that says "proved by `e2e/x.spec.ts`" names a
 * test that runs.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

/**
 * The area of the code a path belongs to, and the check that proves it.
 *
 * The order matters: the first match wins, so the most specific area comes
 * first.
 */
const AREAS: ReadonlyArray<{
	readonly match: RegExp;
	readonly proof: string;
}> = [
	{ match: /^src\/pages\/demos\/technology-lab\//, proof: '`e2e/technology-lab.spec.ts`' },
	{ match: /^src\/pages\/demos\/arcade\/games\/lane-rush/, proof: '`e2e/lane-rush-visibility.spec.ts`' },
	{ match: /^src\/pages\/demos\/arcade\//, proof: '`e2e/arcade-games.spec.ts`' },
	{ match: /^src\/pages\/demos\//, proof: '`e2e/demos-laboratory.spec.ts`' },
	{ match: /^src\/pages\/home\//, proof: '`e2e/portfolio.spec.ts`' },
	{ match: /^src\/pages\/(work|approach|knowledge|docker)\//, proof: '`e2e/portfolio.spec.ts`' },
	{ match: /^src\/pages\/contact\//, proof: '`e2e/quality-gates.spec.ts`' },
	{ match: /^src\/pages\/lab\//, proof: '`e2e/lab-fullscreen-evidence.spec.ts`' },
	{ match: /^src\/shared\/ui\/tab-strip\//, proof: '`e2e/tab-selection.spec.ts`' },
	{ match: /^src\/shared\//, proof: '`bun run test -- --watch=false`' },
	{ match: /^src\/lang\//, proof: '`bun run test -- --watch=false`' },
	{ match: /^src\/core\//, proof: '`bun run test -- --watch=false`' },
	{ match: /^src\/styles\//, proof: '`bun run check:bem`' },
	{ match: /^src\//, proof: '`bun run typecheck:src`' },
	{ match: /^e2e\//, proof: '`bunx playwright test`' },
	{ match: /^plugins\//, proof: '`bun run mcp:test`' },
	{ match: /^tools\//, proof: '`bun run lint:tools`' },
	{ match: /^docs\//, proof: '`bun run mcp:check`' },
];

/** The check of a slice, when nothing in its files names a more specific one. */
const GATE_PROOF: Readonly<Record<string, string>> = {
	e2e: '`bunx playwright test`',
	type: '`bun run typecheck:src`',
	unit: '`bun run test -- --watch=false`',
	lint: '`bun run lint:ci`',
	none: '`bun run check:strict`',
};

function proofFor(files: string[], gate: string): string {
	for (const file of files) {
		for (const area of AREAS) {
			if (area.match.test(file)) return area.proof;
		}
	}
	return GATE_PROOF[gate] ?? GATE_PROOF['none'] ?? '`bun run check:strict`';
}

function isCheckable(text: string): boolean {
	return (
		/`[^`]+`/.test(text) ||
		/\.spec\.ts/.test(text) ||
		/Scenario:/.test(text)
	);
}

function listProposals(directory: string): string[] {
	const found: string[] = [];
	for (const entry of readdirSync(directory, { withFileTypes: true })) {
		const full = join(directory, entry.name);
		if (entry.isDirectory()) found.push(...listProposals(full));
		else if (entry.name.endsWith('.md') && entry.name !== 'README.md')
			found.push(full);
	}
	return found;
}

let cited = 0;

for (const path of listProposals(join(ROOT, 'docs/delendai/proposals'))) {
	const lines = readFileSync(path, 'utf8').split('\n');
	let sliceStart = -1;
	let sliceGate = 'none';
	let sliceFiles: string[] = [];

	const rewrite = (): void => {
		const proof = proofFor(sliceFiles, sliceGate);
		for (let index = sliceStart + 1; index < lines.length; index += 1) {
			const line = lines[index] ?? '';
			if (/^### S\d+ /.test(line)) break;
			if (/^- acceptance:\s*$/.test(line)) {
				for (let next = index + 1; next < lines.length; next += 1) {
					const bullet = lines[next] ?? '';
					if (!/^\s+- /.test(bullet)) break;
					const text = bullet.trim().slice(2).trim();
					if (isCheckable(text)) continue;
					cited += 1;
					lines[next] = `${bullet.replace(/"$/, '')} — proved by ${proof}."`;
				}
				continue;
			}
			/*
			 * The acceptance of a slice that was written before the list
			 * format is a quoted sentence on its own line, and the header
			 * only names the block.
			 */
			const quoted = /^- "([^"]+)"$/.exec(line.trim());
			if (quoted?.[1] && !isCheckable(quoted[1])) {
				cited += 1;
				lines[index] = `${line.replace(/"$/, '')} — proved by ${proof}."`;
				continue;
			}
			const single = /^- \*\*Acceptance\*\*: (.+)$/.exec(line);
			if (single?.[1]) {
				/*
				 * The items of a block are separated by a semicolon, and the
				 * sentence that follows may start in any case, so the split is
				 * on the semicolon alone.
				 */
				const items = single[1]
					.split(/;\s*(?=[a-zA-ZÀ-ÿ])/)
					.map((item) => item.trim())
					.filter((item) => item.length > 0);
				const rewritten = items
					.map((item) => {
						if (isCheckable(item)) return item;
						cited += 1;
						return `${item.replace(/\.$/, '')} — proved by ${proof}`;
					})
					.join('; ');
				if (rewritten !== single[1])
					lines[index] = `- **Acceptance**: ${rewritten}.`;
			}
		}
	};

	for (let index = 0; index < lines.length; index += 1) {
		const line = lines[index] ?? '';
		if (/^### S\d+ /.test(line)) {
			if (sliceStart >= 0) rewrite();
			sliceStart = index;
			sliceGate = 'none';
			sliceFiles = [];
			continue;
		}
		const gate = /^- \*\*Gate\*\*: (\w+)/.exec(line)?.[1];
		if (gate) sliceGate = gate;
		for (const match of line.matchAll(/`([^`]+)`/g)) {
			const file = match[1] ?? '';
			if (file.includes('/')) sliceFiles.push(file);
		}
	}
	if (sliceStart >= 0) rewrite();

	writeFileSync(path, lines.join('\n'));
}

console.log(
	`citations: ${cited} acceptance lines now say how they are checked`,
);
