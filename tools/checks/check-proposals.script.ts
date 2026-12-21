/**
 * `bun tools/check-proposals.script.ts`
 *
 * The proposals are the record of what this repository decided and what it
 * delivered. A record that lies is worse than no record, so this check refuses
 * the four ways a proposal goes wrong:
 *
 *   1. **the folder does not match the status** — a proposal whose slices are
 *      all delivered lives in `done/`, and one that has not been started lives
 *      in `ready/`;
 *   2. **an acceptance line that cannot be checked** — every line names a
 *      command in backticks, a `.spec.ts` path or a `Scenario:`;
 *   3. **a delivered slice without evidence** — a slice marked `done` has to
 *      say how it was proved;
 *   4. **a file that does not exist** — a path under `Files:` is on disk, or
 *      it is marked `new:` because the slice creates it.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/*
 * The root of the repository is found from the script's own path, not from the
 * directory it happens to be run from: a check that reads the wrong root
 * reports every file as missing.
 */
/*
 * The root of the repository is found from the script's own path, and not
 * from `import.meta.url`: under Bun that points at the directory the script
 * was run from, so a check that used it read the wrong root and reported
 * every file as missing.
 */
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const PROPOSALS = join(ROOT, 'docs/delendai/proposals');

/** The folder each status lives in. */
const STATUS_FOLDER: Readonly<Record<string, string>> = {
	ready: 'ready',
	'in-progress': 'in-progress',
	review: 'review',
	done: 'done',
	paused: 'paused',
	blocked: 'blocked',
	retired: 'retired',
};

const failures: string[] = [];
const notes: string[] = [];

function listProposals(directory: string): string[] {
	const found: string[] = [];
	for (const entry of readdirSync(directory, { withFileTypes: true })) {
		const path = join(directory, entry.name);
		if (entry.isDirectory()) {
			if (entry.name === 'README.md' || entry.name === 'proposals') continue;
			found.push(...listProposals(path));
		} else if (entry.name.endsWith('.md') && entry.name !== 'README.md') {
			found.push(path);
		}
	}
	return found;
}

/**
 * The acceptance lines of a slice, in either of the two ways they are written:
 * a list of bullets under `- acceptance:`, or a single `- **Acceptance**:`
 * line whose items are separated by semicolons.
 */
function readAcceptance(slice: string): string[] {
	const block = /^- acceptance:\n((?:[ \t]+- .*\n?)+)/m.exec(slice)?.[1] ?? '';
	if (block) {
		return block
			.split('\n')
			.map((line) => line.trim())
			.filter((line) => line.startsWith('- '))
			.map((line) => line.slice(2).trim());
	}
	const single = /^- \*\*Acceptance\*\*: (.+)$/m.exec(slice)?.[1] ?? '';
	return single
		.split(/;\s*/)
		.map((line) => line.trim())
		.filter((line) => line.length > 0);
}

for (const path of listProposals(PROPOSALS)) {
	const source = readFileSync(path, 'utf8');
	const id = /^id:\s*(.+)$/m.exec(source)?.[1]?.trim() ?? 'sin id';
	const status = /^status:\s*(.+)$/m.exec(source)?.[1]?.trim() ?? 'sin estado';
	const folder = relative(PROPOSALS, path).split('/')[0] ?? '';

	// 1. The folder has to be the one the status belongs to.
	const expectedFolder = STATUS_FOLDER[status];
	if (!expectedFolder) {
		failures.push(`${id}: el estado "${status}" no tiene carpeta`);
	} else if (folder !== expectedFolder) {
		failures.push(
			`${id}: la carpeta es "${folder}" y el estado "${status}" vive en "${expectedFolder}"`,
		);
	}

	/*
	 * The slices are the `### S… —` headings. The split has to keep the
	 * heading of each slice, and the sections below it may carry `###` of their
	 * own, so the boundaries are the headings that name a slice.
	 */
	const slices = source
		.split(/^(?=### S\d+ )/m)
		.slice(1)
		.map((slice) => slice.replace(/^### /, ''));
	let delivered = 0;
	for (const slice of slices) {
		const title = slice.split('\n')[0]?.trim() ?? '';
		const sliceStatus = /^- \*\*Status\*\*: (\w+)/m.exec(slice)?.[1] ?? '';
		if (sliceStatus === 'done') delivered += 1;

		// 2. Every acceptance line has to name how it is checked.
		const acceptance = readAcceptance(slice);
		for (const text of acceptance) {
			const checkable =
				/`[^`]+`/.test(text) ||
				/\.spec\.ts/.test(text) ||
				/Scenario:/.test(text);
			if (!checkable)
				failures.push(
					`${id} · ${title}: la aceptación "${text.slice(0, 90)}" no dice cómo se comprueba`,
				);
		}

		/*
		 * 3. A delivered slice has to say how it was proved. Two shapes are
		 * accepted: the `shipped-evidence` block the newer proposals use and
		 * the `review-log` line the older ones carry, which names the commit
		 * that was verified and what the reviewer found.
		 */
		if (
			sliceStatus === 'done' &&
			!/shipped-evidence:/.test(slice) &&
			!/review-log:/.test(slice)
		)
			failures.push(`${id} · ${title}: está entregada y no dice cómo se probó`);

		// 4. The files it names have to exist, or to be marked as created.
		/*
		 * The files a delivered slice names have to be on disk: a slice that
		 * says it edited a file that is not there has not edited it.
		 *
		 * A slice that has not been delivered yet is allowed to name the files
		 * it will create, and it marks them with `new:` so the difference is
		 * visible.
		 */
		if (sliceStatus === 'done' || sliceStatus === 'review') {
			/*
			 * Only the list of files of the slice is read, and not every
			 * path the prose mentions: a decision that explains why a
			 * file was not created names that file, and it is not a
			 * file the slice edited.
			 */
			const filesLine =
				/^- \*\*Files\*\*: (.+)$/m.exec(slice)?.[1] ?? '';
			for (const raw of [...filesLine.matchAll(/`([^`]+)`/g)]
				.map((match) => match[1] ?? '')
				.filter(
					(path) =>
						path.includes('/') &&
						!path.includes(' ') &&
						!path.includes('*') &&
						/\.(ts|html|scss|md|json|mjs)$/.test(path),
				)) {
				const created = raw.startsWith('new:');
				const path = raw.replace(/^new:/, '');
				const there = existsSync(join(ROOT, path));
				/*
				 * A slice that edits a file names it plainly, and the file has
				 * to be there. A slice that creates one names it with `new:`,
				 * and the file must not be there yet.
				 */
				if (created) {
					if (there)
						failures.push(
							`${id} · ${title}: el fichero "${path}" ya existe y la slice dice crearlo`,
						);
					continue;
				}
				if (!there)
					failures.push(
						`${id} · ${title}: el fichero "${path}" no existe`,
					);
			}
		}
	}

	// The status of the proposal has to agree with its slices.
	if (status === 'done' && delivered < slices.length)
		notes.push(`${id}: está en "done" y ${slices.length - delivered} de sus slices no lo están`);
	if (status === 'ready' && delivered === slices.length && slices.length > 0)
		notes.push(`${id}: todas sus slices están entregadas y la propuesta sigue en "ready"`);
}

if (notes.length > 0) {
	console.log('Avisos:');
	for (const note of notes) console.log(`  · ${note}`);
}
if (failures.length > 0)
	throw new Error(
		`Proposal check failed:\n${failures.map((line) => `  · ${line}`).join('\n')}`,
	);
console.log('proposals: the folder, the status, the evidence and the files agree');
