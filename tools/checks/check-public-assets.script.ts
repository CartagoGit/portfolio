/**
 * `bun run check:public-assets` — proves the public asset tree is owned,
 * predictable and complete.
 *
 * Two rules:
 *
 *   1. every `/icons/…` or `/images/…` reference in the application resolves
 *      to a file that exists under `public/`, so a reference that can break
 *      is caught before the browser finds it;
 *   2. the public tree is organised by domain: `public/icons/` holds flat
 *      marks and the `flags/` folder, `public/images/` holds the domain
 *      folders (`brand`, `games`, `globe`, `profile`, `projects`) and the
 *      attribution file. Nothing else accumulates at either root, and a
 *      project mark lives with the other project marks.
 *
 * Usage:
 *
 *   bun tools/checks/check-public-assets.script.ts
 */
import { existsSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';

const ROOT = process.cwd();
const PUBLIC_ROOT = join(ROOT, 'public');
const SOURCE_ROOT = join(ROOT, 'src');
const README_PATH = join(ROOT, 'README.md');

/** The reference a view or a stylesheet uses to reach a public asset. */
const PUBLIC_REFERENCE = /['"(](\/(?:icons|images)\/[A-Za-z0-9._/-]+)['")]/g;
/** The reference the README uses to show a public asset. */
const README_REFERENCE = /(?:\]\(\.\/|\ssrc="\.\/)(public\/[A-Za-z0-9._/-]+)/g;
const SCANNED_EXTENSIONS = ['.ts', '.html', '.scss'];

/** The folders `public/images/` owns, one per domain. */
const IMAGE_FOLDERS = ['brand', 'games', 'globe', 'profile', 'projects'];
/** The folders `public/icons/` owns. */
const ICON_FOLDERS = ['flags'];
/** The attribution file that belongs to the images tree. */
const ATTRIBUTION_FILE = 'ATTRIBUTION.md';

const failures: string[] = [];

async function collectFiles(directory: string, result: string[]): Promise<void> {
	for (const entry of await readdir(directory, { withFileTypes: true })) {
		const path = join(directory, entry.name);
		if (entry.isDirectory()) await collectFiles(path, result);
		else if (SCANNED_EXTENSIONS.some((extension) => entry.name.endsWith(extension)))
			result.push(path);
	}
}

async function checkReferences(): Promise<void> {
	const files: string[] = [];
	await collectFiles(SOURCE_ROOT, files);
	for (const file of files) {
		const source = await readFile(file, 'utf8');
		const lines = source.split('\n');
		lines.forEach((line, index) => {
			for (const match of line.matchAll(PUBLIC_REFERENCE)) {
				const reference = match[1];
				if (!reference) continue;
				const target = join(PUBLIC_ROOT, reference);
				if (!existsSync(target))
					failures.push(
						`${relative(ROOT, file)}:${index + 1}: ${reference} does not exist under public/`,
					);
			}
		});
	}

	if (!existsSync(README_PATH)) return;
	const readme = await readFile(README_PATH, 'utf8');
	readme.split('\n').forEach((line, index) => {
		for (const match of line.matchAll(README_REFERENCE)) {
			const reference = match[1];
			if (!reference) continue;
			if (!existsSync(join(ROOT, reference)))
				failures.push(
					`README.md:${index + 1}: ${reference} does not exist`,
				);
		}
	});
}

async function checkLayout(): Promise<void> {
	const images = await readdir(join(PUBLIC_ROOT, 'images'), {
		withFileTypes: true,
	});
	for (const entry of images) {
		const allowed =
			(entry.isDirectory() && IMAGE_FOLDERS.includes(entry.name)) ||
			(!entry.isDirectory() && entry.name === ATTRIBUTION_FILE);
		if (!allowed)
			failures.push(
				`public/images/${entry.name}: the images tree holds ${IMAGE_FOLDERS.join(', ')} and ${ATTRIBUTION_FILE}`,
			);
	}

	const icons = await readdir(join(PUBLIC_ROOT, 'icons'), {
		withFileTypes: true,
	});
	for (const entry of icons) {
		if (entry.isDirectory() && !ICON_FOLDERS.includes(entry.name))
			failures.push(
				`public/icons/${entry.name}: the icons tree holds flat marks and ${ICON_FOLDERS.join(', ')}`,
			);
	}
}

await checkReferences();
await checkLayout();

if (failures.length > 0) {
	console.error('Public asset check failed:');
	for (const failure of failures) console.error(`- ${failure}`);
	process.exitCode = 1;
} else {
	console.log(
		`public assets: every reference resolves and the tree is owned (${IMAGE_FOLDERS.length} image folders, ${ICON_FOLDERS.length} icon folder).`,
	);
}
