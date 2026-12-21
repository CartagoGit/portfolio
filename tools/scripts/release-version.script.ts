/**
 * `bun tools/release-version.script.ts`
 *
 * One version, in two places that cannot drift:
 *
 *   bun tools/release-version.script.ts --check          refuse a disagreement
 *   bun tools/release-version.script.ts --bump <level>   write both, touch no git
 *
 * `--check` compares `package.json` with `src/core/platform/version.constant.ts`,
 * and the built artefact too when `dist/` exists, so it passes on a clean
 * checkout and fails the moment a build carries a version nobody wrote.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = process.cwd();
const PACKAGE = 'package.json';
const CONSTANT = 'src/core/platform/version.constant.ts';
const ARTEFACT = 'dist/portfolio/browser/en/index.html';
const LEVELS = ['major', 'minor', 'patch'] as const;

type ILevel = (typeof LEVELS)[number];

function readPackageVersion(): string {
	const parsed = JSON.parse(readFileSync(join(ROOT, PACKAGE), 'utf8')) as {
		version?: unknown;
	};
	if (typeof parsed.version !== 'string')
		throw new Error(`${PACKAGE} carries no version string`);
	return parsed.version;
}

function readConstantVersion(): string {
	const source = readFileSync(join(ROOT, CONSTANT), 'utf8');
	const match = /PORTFOLIO_VERSION\s*=\s*'([^']+)'/.exec(source);
	if (!match?.[1])
		throw new Error(`${CONSTANT} carries no PORTFOLIO_VERSION string`);
	return match[1];
}

/** The version the last build put in the page, when a build exists. */
function readArtefactVersion(): string | null {
	const path = join(ROOT, ARTEFACT);
	if (!existsSync(path)) return null;
	const match = /name="portfolio-version"\s+content="([^"]+)"/.exec(
		readFileSync(path, 'utf8'),
	);
	return match?.[1] ?? null;
}

function nextVersion(current: string, level: ILevel): string {
	const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(current);
	if (!match)
		throw new Error(
			`${current} is not a major.minor.patch version, so it cannot be bumped`,
		);
	const [major, minor, patch] = [
		Number(match[1]),
		Number(match[2]),
		Number(match[3]),
	];
	if (level === 'major') return `${major + 1}.0.0`;
	if (level === 'minor') return `${major}.${minor + 1}.0`;
	return `${major}.${minor}.${patch + 1}`;
}

function check(): void {
	const packageVersion = readPackageVersion();
	const constantVersion = readConstantVersion();
	const artefactVersion = readArtefactVersion();
	const failures: string[] = [];

	if (packageVersion !== constantVersion)
		failures.push(
			`${PACKAGE} says ${packageVersion} and ${CONSTANT} says ${constantVersion}`,
		);
	if (artefactVersion !== null && artefactVersion !== packageVersion)
		failures.push(
			`${ARTEFACT} was built with ${artefactVersion} and the repository says ${packageVersion}; rebuild before releasing`,
		);

	if (failures.length > 0)
		throw new Error(`Version check failed:\n${failures.join('\n')}`);
	console.log(
		`version: ${packageVersion}${artefactVersion === null ? '' : ' (artefact agrees)'}`,
	);
}

function bump(level: ILevel): void {
	const current = readPackageVersion();
	const next = nextVersion(current, level);

	const packageJson = JSON.parse(readFileSync(join(ROOT, PACKAGE), 'utf8')) as {
		version?: string;
	};
	packageJson.version = next;
	writeFileSync(
		join(ROOT, PACKAGE),
		`${JSON.stringify(packageJson, null, '\t')}\n`,
	);

	const constant = readFileSync(join(ROOT, CONSTANT), 'utf8').replace(
		/PORTFOLIO_VERSION\s*=\s*'[^']+'/,
		`PORTFOLIO_VERSION = '${next}'`,
	);
	writeFileSync(join(ROOT, CONSTANT), constant);

	console.log(`${current} -> ${next}`);
	console.log(`tag: v${next}`);
	console.log('No commit was created; git is untouched.');
}

const args = process.argv.slice(2);
if (args.includes('--check')) {
	check();
} else {
	const levelIndex = args.indexOf('--bump');
	const level = levelIndex >= 0 ? args[levelIndex + 1] : undefined;
	if (!level || !LEVELS.includes(level as ILevel)) {
		console.error(
			`usage: bun tools/release-version.script.ts --check | --bump <${LEVELS.join('|')}>`,
		);
		process.exit(1);
	}
	bump(level as ILevel);
}
