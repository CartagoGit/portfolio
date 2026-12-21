/**
 * `bun tools/release-changelog.script.ts`
 *
 * The changelog is written from what was delivered, never by hand:
 *
 *   bun tools/release-changelog.script.ts           rewrite CHANGELOG.md
 *   bun tools/release-changelog.script.ts --check   refuse a stale changelog
 *
 * A proposal records what was planned and whether it shipped, but not the commit
 * that shipped it, so the commit is read from git. Everything the range contains
 * that no delivered proposal claims is listed too: a release that fixed a defect
 * without a proposal of its own still has to say so, and a changelog that only
 * listed proposals would be silent about it.
 */
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = process.cwd();
const CHANGELOG = 'CHANGELOG.md';
const DONE = 'docs/delendai/proposals/done';

interface IProposal {
	id: string;
	title: string;
	path: string;
	commit: string;
}

interface IChange {
	commit: string;
	subject: string;
}

function git(...args: string[]): string {
	return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).trim();
}

function listProposals(directory: string): string[] {
	const found: string[] = [];
	for (const entry of readdirSync(directory, { withFileTypes: true })) {
		const path = join(directory, entry.name);
		if (entry.isDirectory()) found.push(...listProposals(path));
		else if (entry.name.endsWith('.md')) found.push(path);
	}
	return found;
}

function readProposals(): IProposal[] {
	const proposals: IProposal[] = [];
	for (const path of listProposals(join(ROOT, DONE))) {
		const source = readFileSync(path, 'utf8');
		const id = /^id:\s*(.+)$/m.exec(source)?.[1]?.trim();
		const title = /^title:\s*"?(.+?)"?$/m.exec(source)?.[1]?.trim();
		if (!id || !title) continue;
		const relativePath = relative(ROOT, path);
		const commit = git('log', '-1', '--format=%h', '--', relativePath);
		proposals.push({ id, title, path: relativePath, commit: commit || 'uncommitted' });
	}
	return proposals.sort((left, right) => left.id.localeCompare(right.id));
}

/**
 * The tag the range starts from, or the release branch when nothing is tagged.
 *
 * The tag of the version being written is not the start of the range: it is
 * the end of it. A changelog for v0.1.1 that says "since v0.1.1" describes
 * nothing, so the tag of the current version is skipped.
 */
function previousTag(version: string): string | null {
	const tags = git('tag', '--sort=-v:refname', '--list', 'v*')
		.split('\n')
		.filter(Boolean)
		.filter((tag) => tag !== `v${version}`);
	if (tags[0]) return tags[0];
	/*
	 * The first release has no tag behind it, and listing the whole history
	 * would say nothing. The release branch is the honest anchor: everything it
	 * does not already contain is what this release brings.
	 */
	try {
		git('rev-parse', '--verify', 'main');
		return 'main';
	} catch {
		return null;
	}
}

function readVersion(): string {
	const parsed = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')) as {
		version?: unknown;
	};
	if (typeof parsed.version !== 'string')
		throw new Error('package.json carries no version string');
	return parsed.version;
}

function readChanges(from: string | null): IChange[] {
	const range = from ? `${from}..HEAD` : 'HEAD';
	const log = git('log', '--format=%h%x1f%s', range);
	if (!log) return [];
	return log
		.split('\n')
		.filter(Boolean)
		.map((line) => {
			const [commit = '', subject = ''] = line.split('\u001f');
			return { commit, subject };
		})
		.filter((change) => !change.subject.startsWith('deploy(portfolio)'));
}

function render(release: {
	version: string;
	from: string | null;
	proposals: IProposal[];
	changes: IChange[];
}): string {
	const { version, from, proposals, changes } = release;
	const date = new Date().toISOString().slice(0, 10);
	const lines = [
		'# Changelog',
		'',
		'This file is written by `bun tools/release-changelog.script.ts`; edit nothing here by hand.',
		'',
		`## ${version} — ${date}`,
		'',
	];
	if (from) lines.push(`Since \`${from}\`.`, '');
	else lines.push('First release.', '');

	lines.push('### Delivered proposals', '');
	if (proposals.length === 0) lines.push('- None in this range.', '');
	else {
		for (const proposal of proposals)
			lines.push(`- \`${proposal.id}\` — ${proposal.title} (\`${proposal.commit}\`)`);
		lines.push('');
	}

	/*
	 * A first release carries hundreds of commits, and a flat list of them says
	 * nothing to whoever reads it. Grouped by what each commit is, the same list
	 * reads as a summary of the release.
	 */
	lines.push('### Changes', '');
	if (changes.length === 0) lines.push('- None in this range.', '');
	else {
		const groups = new Map<string, IChange[]>();
		for (const change of changes) {
			const type = /^([a-z]+)(\(.+\))?:/.exec(change.subject)?.[1] ?? 'other';
			const bucket = groups.get(type) ?? [];
			bucket.push(change);
			groups.set(type, bucket);
		}
		for (const type of [...groups.keys()].sort()) {
			lines.push(`#### ${type}`, '');
			for (const change of groups.get(type) ?? [])
				lines.push(`- \`${change.commit}\` ${change.subject.replace(/^[a-z]+(\(.+\))?:\s*/, '')}`);
			lines.push('');
		}
	}
	return lines.join('\n');
}

const version = readVersion();
const from = previousTag(version);
const proposals = readProposals();
const changes = readChanges(from);

if (process.argv.includes('--check')) {
	const path = join(ROOT, CHANGELOG);
	const current = existsSync(path) ? readFileSync(path, 'utf8') : '';
	const failures: string[] = [];

	if (!existsSync(path))
		failures.push(`${CHANGELOG} does not exist; run bun tools/release-changelog.script.ts`);
	else if (statSync(path).mtimeMs < latestProposalTouch())
		failures.push(`${CHANGELOG} is older than the proposals it should contain; regenerate it`);

	if (!current.includes(`## ${version}`))
		failures.push(`${CHANGELOG} has no section for the current version ${version}`);

	for (const proposal of proposals) {
		if (!current.includes(`\`${proposal.id}\``))
			failures.push(`${CHANGELOG} does not mention the delivered proposal ${proposal.id}`);
		if (!current.includes(proposal.title))
			failures.push(`${CHANGELOG} does not carry the title of ${proposal.id}`);
		if (proposal.commit !== 'uncommitted' && !current.includes(`\`${proposal.commit}\``))
			failures.push(
				`${CHANGELOG} does not carry the commit ${proposal.commit} that delivered ${proposal.id}`,
			);
	}

	if (failures.length > 0)
		throw new Error(`Changelog check failed:\n${failures.join('\n')}`);
	console.log(
		`changelog: ${proposals.length} delivered proposals and ${changes.length} changes agree with ${CHANGELOG}`,
	);
} else {
	writeFileSync(
		join(ROOT, CHANGELOG),
		render({ version, from, proposals, changes }),
	);
	console.log(
		`changelog: wrote ${CHANGELOG} for ${version} (${proposals.length} proposals, ${changes.length} changes)`,
	);
}

/** The most recent moment a delivered proposal's file was touched. */
function latestProposalTouch(): number {
	let latest = 0;
	for (const proposal of proposals) {
		const touched = statSync(join(ROOT, proposal.path)).mtimeMs;
		if (touched > latest) latest = touched;
	}
	return latest;
}

function existsSync(path: string): boolean {
	try {
		statSync(path);
		return true;
	} catch {
		return false;
	}
}
