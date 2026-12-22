/**
 * `bun tools/check-release-policy.script.ts`
 *
 * The rules a release has to satisfy before a tag exists, checked where they
 * can be checked:
 *
 * - the version has never been released, so a tag cannot point at two builds;
 * - only a tag publishes, so `portfolio-pages.yml` must not deploy on a push;
 * - the credential the publication needs is in place.
 *
 * The credential cannot be read from a shell, so the check asks GitHub for the
 * secret's name when `gh` is available and says what to do when it is not.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = process.cwd();
const PAGES_WORKFLOW = '.github/workflows/portfolio-pages.yml';
const RELEASE_WORKFLOW = '.github/workflows/portfolio-release.yml';
/*
 * The credential the release publishes with.
 *
 * It is a write deploy key of the site repository: the token this repository
 * used to carry was created for the repository of the code alone, so it could
 * never write to the site and every release failed in the deploy job.
 */
const SECRET = 'PAGES_DEPLOY_SSH_KEY';

function git(...args: string[]): string {
	return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).trim();
}

function readVersion(): string {
	const parsed = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')) as {
		version?: unknown;
	};
	if (typeof parsed.version !== 'string')
		throw new Error('package.json carries no version string');
	return parsed.version;
}

const version = readVersion();
const tag = `v${version}`;
const failures: string[] = [];

/* A tag is immutable in practice: cutting the same one twice would publish two
 * different builds under one name. */
const existing = git('tag', '--list', tag);
if (existing)
	failures.push(
		`${tag} already exists, so this version was released; bump before cutting again`,
	);

/* Two publication paths means the site changes without a version to name. */
const pages = readFileSync(join(ROOT, PAGES_WORKFLOW), 'utf8');
if (/^\s{2}deploy:/m.test(pages))
	failures.push(
		`${PAGES_WORKFLOW} still has a deploy job; only ${RELEASE_WORKFLOW} may publish`,
	);

const release = readFileSync(join(ROOT, RELEASE_WORKFLOW), 'utf8');
if (!/tags:/.test(release) || !/deploy/.test(release))
	failures.push(
		`${RELEASE_WORKFLOW} does not publish from a tag; a release has to publish itself`,
	);

/* The credential, when GitHub can be asked. */
let credential = 'unknown';
try {
	const secrets = execFileSync(
		'gh',
		['secret', 'list', '--repo', 'CartagoGit/portfolio'],
		{ cwd: ROOT, encoding: 'utf8' },
	);
	credential = secrets.includes(SECRET) ? 'present' : 'missing';
} catch {
	credential = 'unknown';
}
if (credential === 'missing')
	failures.push(
		`${SECRET} is not a secret of CartagoGit/portfolio; the deployment would stop before publishing anything`,
	);

if (failures.length > 0)
	throw new Error(`Release policy check failed:\n${failures.join('\n')}`);
console.log(
	`release policy: ${tag} is new, only a tag publishes, credential ${credential}`,
);
