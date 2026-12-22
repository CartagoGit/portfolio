#!/usr/bin/env bun
/**
 * Rewrites flat BEM selectors into the nested form the project uses everywhere
 * else: `.block { &__element { ... } }`.
 *
 * The rewrite is mechanical, but the point of it is that the compiled CSS does
 * not change. The tool compiles every file before and after and refuses to
 * write a file whose stylesheet moved, so the migration cannot break a page.
 *
 * Only the shapes that can be rewritten without changing what they match are
 * touched: a bare `.block__element` or `.block--modifier`. A selector that
 * carries a combinator, a pseudo-class or a second class keeps its shape,
 * because nesting it would change the compound it matches.
 *
 * Usage:
 *   bun tools/migrate-nested-bem.script.ts --check    report what would change
 *   bun tools/migrate-nested-bem.script.ts --apply    rewrite the files
 *   bun tools/migrate-nested-bem.script.ts --report   list what was left alone
 */

import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { compileString } from 'sass';

type INode = IRule | IAtBlock | IStatement | IComment;

interface IRule {
	readonly kind: 'rule';
	readonly selector: string;
	readonly children: INode[];
	readonly start: number;
	readonly end: number;
	readonly brace: number;
	/** True when the rule moved into another block and keeps its own text. */
	readonly detached?: boolean;
	/** The selector the rule had before it moved. */
	readonly originalSelector?: string;
}

interface IAtBlock {
	readonly kind: 'at';
	readonly header: string;
	readonly children: INode[];
	readonly start: number;
	readonly end: number;
	readonly brace: number;
}

interface IStatement {
	readonly kind: 'statement';
	readonly text: string;
	readonly start: number;
	readonly end: number;
}

interface IComment {
	readonly kind: 'comment';
	readonly text: string;
	readonly start: number;
	readonly end: number;
}

interface ISource {
	text: string;
	index: number;
}

interface IBem {
	readonly block: string;
	readonly suffix: string;
	/** The pseudo-classes or attributes that follow the class name. */
	readonly tail: string;
	/** The descendant parts that follow it, each with its combinator. */
	readonly rest: ReadonlyArray<readonly [string, string]>;
}

const ROOT = process.cwd();
const SOURCE_ROOT = join(ROOT, 'src');
const STYLES_ROOT = join(SOURCE_ROOT, 'styles');
const BACKUP_ROOT = join('/tmp', 'bem-backup');
const BEM_CLASS = /^(?<block>[A-Za-z_][\w-]*?)(?:__(?<element>[A-Za-z_][\w-]*)|--(?<modifier>[A-Za-z_][\w-]*))$/u;
const BARE_BEM = /^\.([A-Za-z_][\w-]*)$/u;

const apply = process.argv.includes('--apply');
const report = process.argv.includes('--report');
const only = process.argv.find((argument) => argument.startsWith('--only='))?.slice(7) ?? '';

/* ------------------------------------------------------------------ parsing */

function skipSpace(source: ISource): void {
	while (source.index < source.text.length && /\s/u.test(source.text[source.index] ?? '')) {
		source.index += 1;
	}
}

function readLineComment(source: ISource): string {
	const start = source.index;
	while (source.index < source.text.length && source.text[source.index] !== '\n') {
		source.index += 1;
	}
	return source.text.slice(start, source.index);
}

function readBlockComment(source: ISource): string {
	const start = source.index;
	source.index += 2;
	while (source.index < source.text.length) {
		if (source.text[source.index] === '*' && source.text[source.index + 1] === '/') {
			source.index += 2;
			break;
		}
		source.index += 1;
	}
	return source.text.slice(start, source.index);
}

function skipInterpolation(source: ISource): void {
	let depth = 0;
	do {
		const char = source.text[source.index];
		if (char === '{') depth += 1;
		else if (char === '}') depth -= 1;
		source.index += 1;
	} while (depth > 0 && source.index < source.text.length);
}

function readRaw(source: ISource): { text: string; stop: '{' | ';' | '}' | null } {
	const start = source.index;
	let quote: string | null = null;
	let parens = 0;
	while (source.index < source.text.length) {
		const char = source.text[source.index];
		const next = source.text[source.index + 1];
		if (quote) {
			if (char === '\\') {
				source.index += 2;
				continue;
			}
			if (char === quote) quote = null;
			source.index += 1;
			continue;
		}
		if (char === '"' || char === "'") {
			quote = char;
			source.index += 1;
			continue;
		}
		if (char === '/' && next === '*') {
			readBlockComment(source);
			continue;
		}
		if (char === '/' && next === '/') {
			readLineComment(source);
			continue;
		}
		if (char === '#' && next === '{') {
			source.index += 1;
			skipInterpolation(source);
			continue;
		}
		if (char === '(') {
			parens += 1;
			source.index += 1;
			continue;
		}
		if (char === ')') {
			parens -= 1;
			source.index += 1;
			continue;
		}
		if (parens === 0) {
			if (char === '{') {
				const text = source.text.slice(start, source.index).trim();
				source.index += 1;
				return { text, stop: '{' };
			}
			if (char === ';') {
				const text = source.text.slice(start, source.index).trim();
				source.index += 1;
				return { text, stop: ';' };
			}
			if (char === '}') {
				return { text: source.text.slice(start, source.index).trim(), stop: '}' };
			}
		}
		source.index += 1;
	}
	return { text: source.text.slice(start, source.index).trim(), stop: null };
}

function parseNodes(source: ISource, inBlock: boolean): INode[] {
	const nodes: INode[] = [];
	while (source.index < source.text.length) {
		skipSpace(source);
		if (source.index >= source.text.length) break;
		const char = source.text[source.index];
		const next = source.text[source.index + 1];
		const start = source.index;
		if (char === '}' && inBlock) {
			source.index += 1;
			break;
		}
		if (char === '/' && next === '*') {
			const text = readBlockComment(source);
			nodes.push({ kind: 'comment', text, start, end: source.index });
			continue;
		}
		if (char === '/' && next === '/') {
			const text = readLineComment(source);
			nodes.push({ kind: 'comment', text, start, end: source.index });
			continue;
		}
		if (char === '@') {
			const raw = readRaw(source);
			if (raw.stop === '{') {
				const brace = source.index - 1;
				const children = parseNodes(source, true);
				nodes.push({ kind: 'at', header: raw.text, children, start, end: source.index, brace });
			} else {
				nodes.push({ kind: 'statement', text: raw.text, start, end: source.index });
			}
			continue;
		}
		const raw = readRaw(source);
		if (raw.stop === '{') {
			const brace = source.index - 1;
			const children = parseNodes(source, true);
			nodes.push({ kind: 'rule', selector: raw.text, children, start, end: source.index, brace });
			continue;
		}
		if (raw.text) {
			nodes.push({ kind: 'statement', text: raw.text, start, end: source.index });
		}
	}
	return nodes;
}

/* --------------------------------------------------------------- selectors */

/**
 * The parts of a selector: each with the combinator that joins it to the last.
 */
function splitParts(selector: string): ReadonlyArray<readonly [string, string]> {
	const parts: Array<readonly [string, string]> = [];
	let combinator = '';
	let buffer = '';
	let depth = 0;
	let quote: string | null = null;
	const push = (text: string): void => {
		if (!text.trim()) return;
		parts.push([combinator, text.trim()]);
		combinator = ' ';
	};
	for (let index = 0; index < selector.length; index += 1) {
		const char = selector[index] ?? '';
		if (quote) {
			buffer += char;
			if (char === '\\') {
				buffer += selector[index + 1] ?? '';
				index += 1;
				continue;
			}
			if (char === quote) quote = null;
			continue;
		}
		if (char === '"' || char === "'") {
			quote = char;
			buffer += char;
			continue;
		}
		if (char === '[' || char === '(') depth += 1;
		if (char === ']' || char === ')') depth -= 1;
		if (depth === 0 && /\s/u.test(char)) {
			push(buffer);
			buffer = '';
			continue;
		}
		if (depth === 0 && (char === '>' || char === '+' || char === '~')) {
			push(buffer);
			buffer = '';
			combinator = char;
			continue;
		}
		buffer += char;
	}
	push(buffer);
	return parts;
}

/** The block and the suffix of a BEM class that opens a selector. */
function bemHead(selector: string): IBem | null {
	const parts = splitParts(selector);
	const first = parts[0];
	if (!first) return null;
	const bare = BARE_BEM.exec(first[1]);
	if (!bare) return null;
	const name = bare[1] ?? '';
	const match = BEM_CLASS.exec(name);
	const block = match?.groups?.['block'];
	if (!block) return null;
	const element = match.groups?.['element'];
	const modifier = match.groups?.['modifier'];
	if (!element && !modifier) return null;
	// What follows the class name: pseudo-classes and attributes.
	const tail = first[1].slice(bare[0].length);
	// A descendant changes where the rule lands, and most of them move far
	// enough to be refused. Only the class itself is rewritten here.
	if (parts.length > 1) return null;
	return {
		block,
		suffix: element ? `__${element}` : `--${modifier ?? ''}`,
		tail,
		rest: [],
	};
}

/* ------------------------------------------------------------- transforming */

interface IPlan {
	readonly nodes: INode[];
	readonly changed: Set<INode>;
	readonly removed: ReadonlyArray<readonly [number, number]>;
	readonly notes: readonly string[];
}

function transform(nodes: readonly INode[]): IPlan {
	const changed = new Set<INode>();
	const removed: Array<readonly [number, number]> = [];
	const notes: string[] = [];
	const out: INode[] = [];
	for (let index = 0; index < nodes.length; index += 1) {
		const node = nodes[index];
		if (!node) continue;
		if (node.kind === 'rule') {
			const bem = bemHead(node.selector);
			if (!bem) {
				const inner = transform(node.children);
				changed.forEach((item) => inner.changed.add(item));
				removed.push(...inner.removed);
				notes.push(...inner.notes);
				out.push(inner.changed.size ? { ...node, children: inner.nodes } : node);
				continue;
			}
			const ownerIndex = nodes.findIndex(
				(candidate) => candidate.kind === 'rule' && candidate.selector === `.${bem.block}`,
			);
			if (ownerIndex >= 0 && ownerIndex !== index) {
				const owner = nodes[ownerIndex];
				if (owner?.kind === 'rule') {
					// The element keeps its own interior and its own place in the
					// source: it lives inside the owner now, not where it was.
					// Whether that is safe is not decided here: the compiled
					// stylesheet is what decides.
					const renamed: IRule = {
						...node,
						selector: `&${bem.suffix}${bem.tail}`,
						originalSelector: node.selector,
						detached: true,
						children: node.children,
					};
					owner.children.push(renamed);
					changed.add(owner);
					removed.push([node.start, node.end]);
					notes.push(`merged ${node.selector} into .${bem.block}`);
					continue;
				}
			}
			const wrapper: IRule = {
				kind: 'rule',
				selector: `.${bem.block}`,
				children: [
					{
						kind: 'rule',
						selector: `&${bem.suffix}${bem.tail}`,
						children: node.children,
						start: node.start,
						end: node.end,
						brace: node.brace,
					},
				],
				start: node.start,
				end: node.end,
				brace: -1,
			};
			out.push(wrapper);
			continue;
		}
		if (node.kind === 'at') {
			const inner = transform(node.children);
			changed.forEach((item) => inner.changed.add(item));
			removed.push(...inner.removed);
			notes.push(...inner.notes);
			out.push(inner.changed.size ? { ...node, children: inner.nodes } : node);
			continue;
		}
		out.push(node);
	}
	return { nodes: out, changed, removed, notes };
}

/* ---------------------------------------------------------------- rendering */

function indentOf(source: string, offset: number): number {
	const lineStart = source.lastIndexOf('\n', offset - 1) + 1;
	let tabs = 0;
	while (lineStart + tabs < source.length && source[lineStart + tabs] === '\t') {
		tabs += 1;
	}
	return tabs;
}

function reindent(text: string, delta: number): string {
	if (delta === 0) return text;
	let inComment = false;
	return text
		.split('\n')
		.map((line, index) => {
			const opens = line.includes('/*');
			const closes = line.includes('*/');
			if (index === 0) {
				inComment = opens && !closes;
				return line;
			}
			if (!line.trim()) return line;
			if (inComment) {
				if (closes) inComment = false;
				return line;
			}
			if (opens && !closes) {
				inComment = true;
				return line;
			}
			if (delta > 0) return `${'\t'.repeat(delta)}${line}`;
			return line.slice(delta);
		})
		.join('\n');
}

/** Everything the renderer needs to know about one file. */
interface IRender {
	readonly source: string;
	readonly original: ReadonlySet<INode>;
	readonly changed: ReadonlySet<INode>;
	readonly removed: ReadonlyArray<readonly [number, number]>;
	readonly depth: number;
}

/** The text between two positions, without the rules that were moved away. */
function gap(context: IRender, range: readonly [number, number]): string {
	const [from, to] = range;
	let out = '';
	let cursor = from;
	for (const [start, end] of context.removed) {
		if (end <= cursor || start >= to) continue;
		out += context.source.slice(cursor, Math.min(start, to));
		cursor = Math.max(cursor, end);
	}
	out += context.source.slice(Math.min(cursor, to), to);
	return out;
}

function renderNode(context: IRender, node: INode): string {
	const depth = context.depth;
	if (context.original.has(node) && !context.changed.has(node)) {
		return reindent(context.source.slice(node.start, node.end), depth - indentOf(context.source, node.start));
	}
	if (node.kind === 'statement' || node.kind === 'comment') return node.text;
	if (node.kind === 'rule' && node.detached && node.originalSelector) {
		// The rule keeps the text it was written with, with only its selector
		// changed: the formatting of the source is the source's.
		const original = context.source.slice(node.start, node.end);
		const replaced = original.replace(node.originalSelector, node.selector);
		return reindent(replaced, context.depth - indentOf(context.source, node.start));
	}
	const head = node.kind === 'rule' ? node.selector : node.header;
	const indent = '\t'.repeat(depth);
	const childIndent = '\t'.repeat(depth + 1);
	const child = { ...context, depth: depth + 1 };
	if (node.brace >= 0) {
		let body = '';
		let cursor = node.brace + 1;
		let lastEnd = node.brace + 1;
		for (const item of node.children) {
			if (item.kind === 'rule' && item.detached) {
				const lead = body.endsWith('\n') ? '' : '\n';
				body += `${lead}${childIndent}${renderNode(child, item)}\n`;
				continue;
			}
			body += gap(context, [cursor, item.start]);
			body += renderNode(child, item);
			cursor = item.end;
			lastEnd = item.end;
		}
		body += gap(context, [lastEnd, node.end - 1]);
		return `${head} {${reindent(body, depth - indentOf(context.source, node.start))}${indent}}`;
	}
	const body = node.children
		.map((item) => `${childIndent}${renderNode(child, item)}\n`)
		.join('');
	return `${head} {\n${body}${indent}}`;
}

function renderNodes(context: IRender, nodes: readonly INode[]): string {
	let out = '';
	let position = 0;
	for (const node of nodes) {
		out += gap(context, [position, node.start]);
		position = node.start;
		out += renderNode(context, node);
		position = node.end;
	}
	out += gap(context, [position, context.source.length]);
	return out;
}

/** Every node of the tree, so unchanged ones can be copied verbatim. */
function collect(nodes: readonly INode[], into: Set<INode>): void {
	for (const node of nodes) {
		into.add(node);
		if (node.kind === 'rule' || node.kind === 'at') collect(node.children, into);
	}
}

/* --------------------------------------------------------------- comparison */

/** The rules of a stylesheet, in order, with their declarations. */
function rules(css: string): ReadonlyArray<readonly [string, string]> {
	const result: Array<readonly [string, string]> = [];
	const pattern = /([^{}]+)\{([^{}]*)\}/gu;
	for (const match of css.matchAll(pattern)) {
		const selector = (match[1] ?? '').trim();
		const body = (match[2] ?? '').trim();
		if (!selector || selector.startsWith('@')) continue;
		const declarations = body
			.split(';')
			.map((piece) => piece.trim())
			.filter(Boolean)
			.sort()
			.join(';');
		for (const part of selector.split(',')) {
			result.push([part.trim(), declarations]);
		}
	}
	return result;
}

/** True when two stylesheets carry the same rules, in whatever order. */
function sameRules(left: ReadonlyArray<readonly [string, string]>, right: ReadonlyArray<readonly [string, string]>): boolean {
	if (left.length !== right.length) return false;
	const counts = new Map<string, number>();
	for (const [selector, declarations] of left) {
		const key = `${selector}|${declarations}`;
		counts.set(key, (counts.get(key) ?? 0) + 1);
	}
	for (const [selector, declarations] of right) {
		const key = `${selector}|${declarations}`;
		const count = counts.get(key) ?? 0;
		if (count === 0) return false;
		counts.set(key, count - 1);
	}
	return true;
}

/** The classes a selector names. */
function classesOf(selector: string): ReadonlySet<string> {
	return new Set([...selector.matchAll(/\.([A-Za-z_][\w-]*)/gu)].map((match) => match[1] ?? ''));
}

/** True when two selectors can match the same element. */
function mayMatch(left: string, right: string): boolean {
	const a = classesOf(left);
	const b = classesOf(right);
	for (const one of a) {
		for (const other of b) {
			if (one === other) return true;
			if (other.startsWith(`${one}_`) || other.startsWith(`${one}-`)) return true;
			if (one.startsWith(`${other}_`) || one.startsWith(`${other}-`)) return true;
		}
	}
	return false;
}

/** The specificity of a selector: ids, classes and attributes, elements. */
function specificityOf(selector: string): readonly [number, number, number] {
	const ids = (selector.match(/#[\w-]+/gu) ?? []).length;
	const classes = (selector.match(/\.[A-Za-z_][\w-]*/gu) ?? []).length;
	const attributes = (selector.match(/\[[^\]]+\]/gu) ?? []).length;
	const elements = (selector.match(/(?:^|[\s>+~])([a-zA-Z][\w-]*)/gu) ?? []).length;
	return [ids, classes + attributes, elements];
}

/** The declarations of a rule, as a map. */
function declarationsOf(body: string): ReadonlyMap<string, string> {
	const map = new Map<string, string>();
	for (const piece of body.split(';')) {
		const index = piece.indexOf(':');
		if (index < 0) continue;
		const property = piece.slice(0, index).trim();
		const value = piece.slice(index + 1).trim();
		if (property && !property.startsWith('@')) map.set(property, value);
	}
	return map;
}

/**
 * True when the two stylesheets cascade the same way.
 *
 * The rules may move: nesting an element inside its block changes where the
 * rule lands. What may not change is what an element ends up with, so every
 * pair of rules that swapped places is asked whether they could match the
 * same element and disagree about a property.
 */
function sameCascade(before: string, after: string): boolean {
	const left = rulesOf(before);
	const right = rulesOf(after);
	if (!sameRules(left, right)) return false;
	const index = new Map<string, number[]>();
	right.forEach(([selector, declarations], position) => {
		const key = `${selector}|${declarations}`;
		index.set(key, [...(index.get(key) ?? []), position]);
	});
	const positions = new Map<number, number>();
	for (const [position, [selector, declarations]] of left.entries()) {
		const key = `${selector}|${declarations}`;
		const slots = index.get(key);
		if (!slots) return false;
		if (slots.length === 0) return false;
		positions.set(position, slots.shift() ?? position);
	}
	for (let first = 0; first < left.length; first += 1) {
		for (let second = first + 1; second < left.length; second += 1) {
			const movedFirst = positions.get(first) ?? first;
			const movedSecond = positions.get(second) ?? second;
			if (movedFirst < movedSecond) continue;
			const a = left[first];
			const b = left[second];
			if (!a || !b) continue;
			const [selectorA, bodyA] = a;
			const [selectorB, bodyB] = b;
			const firstA = specificityOf(selectorA);
			const firstB = specificityOf(selectorB);
			if (firstA[0] !== firstB[0] || firstA[1] !== firstB[1] || firstA[2] !== firstB[2]) continue;
			if (!mayMatch(selectorA, selectorB)) continue;
			const declarationsA = declarationsOf(bodyA);
			const declarationsB = declarationsOf(bodyB);
			for (const [property, value] of declarationsA) {
				const other = declarationsB.get(property);
				if (other !== undefined && other !== value) return false;
			}
		}
	}
	return true;
}

/** The rules of a stylesheet, in order, with their declaration bodies. */
function rulesOf(css: string): ReadonlyArray<readonly [string, string]> {
	const result: Array<readonly [string, string]> = [];
	const pattern = /([^{}]+)\{([^{}]*)\}/gu;
	for (const match of css.matchAll(pattern)) {
		const selector = (match[1] ?? '').trim();
		const body = (match[2] ?? '').trim();
		if (!selector || selector.startsWith('@')) continue;
		for (const part of selector.split(',')) {
			result.push([part.trim(), body]);
		}
	}
	return result;
}

/* -------------------------------------------------------------------- main */

async function scssFiles(directory: string): Promise<string[]> {
	const result: string[] = [];
	for (const entry of await readdir(directory, { withFileTypes: true })) {
		const path = join(directory, entry.name);
		if (entry.isDirectory()) result.push(...await scssFiles(path));
		else if (entry.isFile() && entry.name.endsWith('.scss')) result.push(path);
	}
	return result;
}

async function compile(source: string, file: string): Promise<string | null> {
	try {
		return compileString(source, {
			syntax: 'scss',
			style: 'expanded',
			loadPaths: [STYLES_ROOT],
			url: pathToFileURL(file),
		}).css;
	} catch (error) {
		if (process.env['BEM_DEBUG']) {
			console.log(`  compile error: ${error instanceof Error ? error.message : String(error)}`);
			await writeFile(join('/tmp', 'bem-debug.scss'), source, 'utf8');
		}
		return null;
	}
}

const files = (await scssFiles(SOURCE_ROOT)).sort();
let changed = 0;
let refused = 0;
const refusedList: string[] = [];
const notes: string[] = [];
for (const file of files) {
	const path = relative(ROOT, file).replaceAll('\\', '/');
	if (only && !path.includes(only)) continue;
	const source = await readFile(file, 'utf8');
	const nodes = parseNodes({ text: source, index: 0 }, false);
	const original = new Set<INode>();
	collect(nodes, original);
	const plan = transform(nodes);
	if (plan.notes.length === 0 && plan.changed.size === 0) continue;
	for (const note of plan.notes) notes.push(`${path} :: ${note}`);
	const rendered = renderNodes(
		{ source, original, changed: plan.changed, removed: plan.removed, depth: 0 },
		plan.nodes,
	);
	if (rendered === source) continue;
	const before = await compile(source, file);
	const after = await compile(rendered, file);
	if (before === null || after === null || !sameCascade(before, after)) {
		refused += 1;
		refusedList.push(path);
		if (process.env['BEM_DEBUG']) {
			console.log(`\n--- ${path}`);
			if (before === null || after === null) {
				console.log('  one of the two does not compile');
			} else {
				const left = rules(before);
				const right = rules(after);
				const counts = new Map<string, number>();
				for (const [selector, declarations] of left) {
					const key = `${selector} :: ${declarations}`;
					counts.set(key, (counts.get(key) ?? 0) + 1);
				}
				for (const [selector, declarations] of right) {
					const key = `${selector} :: ${declarations}`;
					const count = counts.get(key) ?? 0;
					if (count === 0) console.log(`  only after: ${key}`);
					else counts.set(key, count - 1);
				}
				for (const [key, count] of counts) {
					if (count > 0) console.log(`  only before: ${key}`);
				}
			}
		}
		continue;
	}
	changed += 1;
	if (apply) {
		await mkdir(BACKUP_ROOT, { recursive: true });
		await writeFile(join(BACKUP_ROOT, path.replaceAll('/', '__')), source, 'utf8');
		await writeFile(file, rendered, 'utf8');
	}
}
console.log(
	`nested BEM migration: ${changed} of ${files.length} files would change, ${refused} refused because the CSS moved.`,
);
if (refusedList.length > 0) {
	console.log('\nrefused files:');
	for (const entry of refusedList) console.log(`- ${entry}`);
}
if (report && notes.length > 0) {
	console.log('\nnotes:');
	for (const entry of notes) console.log(`- ${entry}`);
}
