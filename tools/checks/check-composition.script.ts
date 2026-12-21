/**
 * The composition contract checker.
 *
 * The contract (`src/styles/composition/`) declares the three blocks every
 * route composes from: the page frame, the heading block and the section
 * grid. A route states its distinction as a parameter of the contract —
 * `--page-pad`, `--heading-columns`, `--section-gap` — instead of declaring
 * its own page padding, heading columns or section gap.
 *
 * The checker proves three things:
 *
 *   1. the contract declares its three blocks, each with named parameters,
 *      and the parameters live in the `--space-*` block of `src/styles.scss`;
 *   2. the contract introduces no literal of its own — every space it uses
 *      comes from the `--space-*` custom properties of `src/styles.scss` or
 *      from the variables of `src/styles/tokens/_scale.scss`;
 *   3. a page stylesheet that consumes the contract does not declare the
 *      frame's padding, the heading's columns or the grid's gap itself.
 *
 * Usage:
 *
 *   bun tools/check-composition.script.ts
 *   bun tools/check-composition.script.ts --check src/pages/work/work.page.scss
 *   bun tools/check-composition.script.ts --self-test
 */
import { readdir, readFile } from 'node:fs/promises';
import { isAbsolute, join, relative } from 'node:path';

interface IDeclaration {
	readonly property: string;
	readonly value: string;
	readonly line: number;
}

interface IInclude {
	readonly target: string;
	readonly line: number;
}

interface INode {
	readonly kind: 'rule' | 'at-rule';
	readonly selector: string;
	readonly name: string;
	readonly line: number;
	readonly declarations: IDeclaration[];
	readonly includes: IInclude[];
	readonly children: INode[];
}

interface IStatement {
	readonly text: string;
	readonly line: number;
}

interface IStylesheet {
	readonly nodes: readonly INode[];
	readonly statements: readonly IStatement[];
	readonly comments: readonly string[];
}

interface IResolved {
	readonly node: INode;
	readonly selector: string;
	readonly depth: number;
}

interface IOwnership {
	readonly label: string;
	readonly parameter: string;
}

interface IBlock {
	readonly mixin: string;
	readonly label: string;
	readonly file: string;
	readonly own: ReadonlyMap<string, string>;
	readonly inherited: ReadonlyMap<string, string>;
}

interface IViolation {
	readonly file: string;
	readonly line: number;
	readonly property: string;
	readonly ownership: IOwnership;
}

const ROOT = process.cwd();
const SOURCE_ROOT = join(ROOT, 'src');
const STYLESHEET_PATH = join(ROOT, 'src', 'styles.scss');
const SCALE_PATH = join(ROOT, 'src', 'styles', 'tokens', '_scale.scss');
const COMPOSITION_ROOT = join(ROOT, 'src', 'styles', 'composition');

/** The three blocks the contract declares, in the order the checker reads them. */
const EXPECTED_BLOCKS = [
	{ file: '_page-frame.scss', mixin: 'page-frame', label: 'frame' },
	{ file: '_heading.scss', mixin: 'heading', label: 'heading' },
	{ file: '_section-grid.scss', mixin: 'section-grid', label: 'grid' },
] as const;

/**
 * The properties a block owns, expanded to the family they belong to.
 *
 * The contract declares `padding`; a route that writes `padding-block`
 * declares the same decision, so the family travels with the parameter.
 */
const PROPERTY_FAMILY: Readonly<Record<string, readonly string[]>> = {
	padding: [
		'padding',
		'padding-block',
		'padding-inline',
		'padding-top',
		'padding-bottom',
		'padding-left',
		'padding-right',
	],
	'grid-template-columns': ['grid-template-columns'],
	gap: ['gap', 'row-gap', 'column-gap'],
};

/** The page's own box: the rule that owns the frame. */
const ROOT_SELECTOR = /^\.[a-z][\w-]*$/u;
/** The heading block: an element of the page named after the heading. */
const HEADING_SELECTOR = /__(heading|header)\b/iu;
/** The Home route's heading block: the shell's own hero. */
const HEADING_BLOCK_SELECTOR = /^\.hero\b/u;
/** The marker a route writes when it keeps its own heading. */
const OPT_OUT = /composition:\s*([a-z][\w-]*)\s+none/giu;
const LENGTH_LITERAL =
	/\d*\.?\d+(rem|px|em|vw|vh|vmin|vmax|ch|ex|pt|pc|cm|mm|in|q)\b/iu;
const ANY_NUMBER = /\d/u;
const CUSTOM_PROPERTY = /^--[\w-]+$/u;
const VARIABLE_REFERENCE = /\$[\w-]+/gu;
const PARAMETER_REFERENCE = /var\(\s*(--[\w-]+)/gu;
const SPACE_REFERENCE = /var\(\s*(--space-[\w-]+)/gu;

/**
 * Page stylesheets that are under the contract without consuming it yet.
 *
 * A route joins the scope by consuming the contract (`@use 'composition'`),
 * which is how the checker knows a route is composed. A route listed here is
 * checked too — the slices that migrate the routes add them here.
 */
const GOVERNED_PAGES: readonly string[] = [];

async function scssFiles(directory: string): Promise<string[]> {
	const result: string[] = [];
	for (const entry of await readdir(directory, { withFileTypes: true })) {
		const path = join(directory, entry.name);
		if (entry.isDirectory()) result.push(...(await scssFiles(path)));
		else if (entry.isFile() && entry.name.endsWith('.scss'))
			result.push(path);
	}
	return result;
}

/** The mixin an `@include` names, without its namespace. */
function includeTarget(statement: string): string {
	const target =
		statement
			.replace(/^@include\s+/u, '')
			.replace(/;$/u, '')
			.trim()
			.split(/[\s(]/u)[0] ?? '';
	return target.split('.').at(-1) ?? target;
}

/**
 * A small SCSS reader.
 *
 * It resolves `&` against the parent selector and keeps the declarations of
 * every rule, so the checker can ask what a rule says and where it says it.
 */
function parseScss(source: string): IStylesheet {
	const nodes: INode[] = [];
	const statements: IStatement[] = [];
	const comments: string[] = [];
	const stack: INode[] = [];
	let buffer = '';
	let bufferLine = 1;
	let line = 1;

	const current = (): INode | undefined => stack.at(-1);

	const addStatement = (text: string, atLine: number): void => {
		const trimmed = text.trim();
		if (!trimmed) return;
		const node = current();
		if (!node) {
			statements.push({ text: trimmed, line: atLine });
			return;
		}
		if (trimmed.startsWith('@include')) {
			node.includes.push({
				target: includeTarget(trimmed),
				line: atLine,
			});
			return;
		}
		if (trimmed.startsWith('@') || trimmed.startsWith('$')) return;
		const colon = trimmed.indexOf(':');
		if (colon <= 0) return;
		node.declarations.push({
			property: trimmed.slice(0, colon).trim(),
			value: trimmed.slice(colon + 1).trim(),
			line: atLine,
		});
	};

	for (let index = 0; index < source.length; index += 1) {
		const char = source[index] ?? '';
		const next = source[index + 1] ?? '';

		if (char === '\n') line += 1;

		if (char === '/' && next === '/') {
			const end = source.indexOf('\n', index);
			const stop = end === -1 ? source.length : end;
			comments.push(source.slice(index, stop));
			index = stop - 1;
			continue;
		}
		if (char === '/' && next === '*') {
			const end = source.indexOf('*/', index + 2);
			const stop = end === -1 ? source.length : end + 2;
			comments.push(source.slice(index, stop));
			for (let cursor = index; cursor < stop; cursor += 1) {
				if (source[cursor] === '\n') line += 1;
			}
			index = stop - 1;
			continue;
		}
		if (char === '"' || char === "'") {
			const quote = char;
			buffer += char;
			index += 1;
			while (index < source.length) {
				const inner = source[index] ?? '';
				buffer += inner;
				if (inner === '\\') {
					buffer += source[index + 1] ?? '';
					index += 2;
					continue;
				}
				index += 1;
				if (inner === '\n') line += 1;
				if (inner === quote) break;
			}
			index -= 1;
			continue;
		}
		if (char === '#' && next === '{') {
			let depth = 0;
			while (index < source.length) {
				const inner = source[index] ?? '';
				buffer += inner;
				index += 1;
				if (inner === '{') depth += 1;
				else if (inner === '}') {
					depth -= 1;
					if (depth === 0) break;
				}
				if (inner === '\n') line += 1;
			}
			index -= 1;
			continue;
		}
		if (char === '{') {
			const prelude = buffer.trim().replace(/\s+/gu, ' ');
			buffer = '';
			const node: INode = {
				kind: prelude.startsWith('@') ? 'at-rule' : 'rule',
				selector: prelude,
				name: prelude.startsWith('@')
					? (prelude.slice(1).split(/[\s(]/u)[0] ?? '')
					: '',
				line: bufferLine,
				declarations: [],
				includes: [],
				children: [],
			};
			const parent = current();
			if (parent) parent.children.push(node);
			else nodes.push(node);
			stack.push(node);
			bufferLine = line;
			continue;
		}
		if (char === '}') {
			stack.pop();
			buffer = '';
			bufferLine = line;
			continue;
		}
		if (char === ';') {
			addStatement(buffer, bufferLine);
			buffer = '';
			bufferLine = line;
			continue;
		}
		if (!/\S/u.test(buffer)) bufferLine = line;
		buffer += char;
	}

	return { nodes, statements, comments };
}

/** The selector a rule actually matches, with `&` resolved. */
function resolveAmp(selector: string, parent: string): string {
	if (!selector.includes('&')) return selector;
	return selector.replace(/&/gu, parent);
}

interface IWalkContext {
	readonly nodes: readonly INode[];
	readonly parentSelector: string;
	readonly depth: number;
}

function walk(context: IWalkContext, visit: (entry: IResolved) => void): void {
	for (const node of context.nodes) {
		const isRule = node.kind === 'rule';
		const selector = isRule
			? resolveAmp(node.selector, context.parentSelector)
			: node.selector;
		visit({ node, selector, depth: context.depth });
		walk(
			{
				nodes: node.children,
				parentSelector: isRule ? selector : context.parentSelector,
				depth: context.depth + 1,
			},
			visit
		);
	}
}

/**
 * The declarations a rule says itself.
 *
 * A rule's own declarations count; the declarations of the rules nested in
 * it belong to those rules. A media query inside the rule refines it, so
 * its declarations count too.
 */
function declarationsInScope(node: INode): readonly IDeclaration[] {
	const declarations: IDeclaration[] = [...node.declarations];
	for (const child of node.children) {
		if (child.kind !== 'at-rule') continue;
		declarations.push(...declarationsInScope(child));
	}
	return declarations;
}

/** The custom properties a stylesheet declares, with the line they sit on. */
function customProperties(
	sheet: IStylesheet
): ReadonlyMap<string, { value: string; line: number; inRoot: boolean }> {
	const properties = new Map<
		string,
		{ value: string; line: number; inRoot: boolean }
	>();
	const visit = (nodes: readonly INode[], inRoot: boolean): void => {
		for (const node of nodes) {
			const isRoot =
				inRoot ||
				(node.kind === 'rule' && node.selector.trim() === ':root');
			for (const declaration of node.declarations) {
				if (!CUSTOM_PROPERTY.test(declaration.property)) continue;
				properties.set(declaration.property, {
					value: declaration.value,
					line: declaration.line,
					inRoot: isRoot,
				});
			}
			visit(node.children, isRoot);
		}
	};
	visit(sheet.nodes, false);
	return properties;
}

/** The SCSS variables a partial declares. */
function variables(
	sheet: IStylesheet
): ReadonlyMap<string, { value: string; line: number }> {
	const declared = new Map<string, { value: string; line: number }>();
	for (const statement of sheet.statements) {
		if (!statement.text.startsWith('$')) continue;
		const colon = statement.text.indexOf(':');
		if (colon <= 0) continue;
		declared.set(statement.text.slice(0, colon).trim(), {
			value: statement.text.slice(colon + 1).trim(),
			line: statement.line,
		});
	}
	return declared;
}

/** The parameter a value reads, when it reads one. */
function firstParameter(value: string): string | undefined {
	for (const match of value.matchAll(PARAMETER_REFERENCE)) {
		return match[1];
	}
	return undefined;
}

/** The value without the references it delegates to. */
function withoutReferences(value: string): string {
	return value.replace(/var\([^)]*\)/gu, '').replace(/#\{[^}]*\}/gu, '');
}

function families(properties: ReadonlyMap<string, string>): readonly string[] {
	const result = new Set<string>();
	for (const property of properties.keys()) {
		for (const member of PROPERTY_FAMILY[property] ?? [property]) {
			result.add(member);
		}
	}
	return [...result];
}

/**
 * The contract, read from its own files.
 *
 * A block owns the properties its mixin declares with a parameter; the
 * mixins it includes lend their properties to it.
 */
interface IContract {
	readonly blocks: readonly IBlock[];
	readonly ownership: ReadonlyMap<string, IOwnership>;
	readonly mixins: ReadonlyMap<string, { node: INode; file: string }>;
}

function readContract(sheets: ReadonlyMap<string, IStylesheet>): IContract {
	const mixins = new Map<string, { node: INode; file: string }>();
	for (const [file, sheet] of sheets) {
		for (const node of sheet.nodes) {
			if (node.kind !== 'at-rule' || node.name !== 'mixin') continue;
			const name = node.selector.replace(/^@mixin\s+/u, '').trim();
			mixins.set(name, { node, file });
		}
	}

	const ownOf = (name: string): ReadonlyMap<string, string> => {
		const properties = new Map<string, string>();
		const entry = mixins.get(name);
		if (!entry) return properties;
		for (const declaration of entry.node.declarations) {
			const parameter = firstParameter(declaration.value);
			if (parameter) properties.set(declaration.property, parameter);
		}
		return properties;
	};

	const inheritedOf = (
		name: string,
		visited: Set<string>
	): ReadonlyMap<string, string> => {
		const properties = new Map<string, string>();
		if (visited.has(name)) return properties;
		visited.add(name);
		const entry = mixins.get(name);
		if (!entry) return properties;
		for (const include of entry.node.includes) {
			for (const [property, parameter] of ownOf(include.target)) {
				if (!properties.has(property))
					properties.set(property, parameter);
			}
			for (const [property, parameter] of inheritedOf(
				include.target,
				visited
			)) {
				if (!properties.has(property))
					properties.set(property, parameter);
			}
		}
		return properties;
	};

	const blocks: IBlock[] = EXPECTED_BLOCKS.map((block) => ({
		mixin: block.mixin,
		label: block.label,
		file: block.file,
		own: ownOf(block.mixin),
		inherited: inheritedOf(block.mixin, new Set<string>()),
	}));

	// A property belongs to the block that declares it; an inherited one
	// belongs to the block that owns the decision. The family travels with
	// the parameter: `padding-block` asks for the frame's `--page-pad` too.
	const ownership = new Map<string, IOwnership>();
	const claim = (
		block: IBlock,
		properties: ReadonlyMap<string, string>
	): void => {
		for (const [property, parameter] of properties) {
			for (const member of PROPERTY_FAMILY[property] ?? [property]) {
				if (ownership.has(member)) continue;
				ownership.set(member, { label: block.label, parameter });
			}
		}
	};
	for (const block of blocks) claim(block, block.own);
	for (const block of blocks) claim(block, block.inherited);
	return { blocks, ownership, mixins };
}

/** The routes that consume the contract. */
function consumesContract(sheet: IStylesheet): boolean {
	for (const statement of sheet.statements) {
		if (!statement.text.startsWith('@use')) continue;
		const module =
			statement.text.replace(/^@use\s+/u, '').split(/\s+as\s+/u)[0] ?? '';
		const name =
			module
				.replace(/^['"]|['"]$/gu, '')
				.split('/')
				.at(-1) ?? '';
		if (name === 'composition') return true;
	}
	return false;
}

/** The decisions a route keeps for itself. */
function optOuts(sheet: IStylesheet): ReadonlySet<string> {
	const decisions = new Set<string>();
	for (const comment of sheet.comments) {
		for (const match of comment.matchAll(OPT_OUT)) {
			if (match[1]) decisions.add(match[1]);
		}
	}
	return decisions;
}

/**
 * The violations of one page stylesheet.
 *
 * A route that consumes the contract states the frame's padding, the
 * heading's columns and the grid's gap as parameters. A rule that declares
 * one of them itself declares the decision twice.
 */
interface IPageInput {
	readonly path: string;
	readonly sheet: IStylesheet;
	readonly contract: IContract;
}

function pageViolations(input: IPageInput): readonly IViolation[] {
	const { path, sheet, contract } = input;
	const violations: IViolation[] = [];
	const seen = new Set<string>();
	const decisions = optOuts(sheet);
	const resolved: IResolved[] = [];
	walk({ nodes: sheet.nodes, parentSelector: '', depth: 0 }, (entry) =>
		resolved.push(entry)
	);

	const report = (entry: IResolved, properties: readonly string[]): void => {
		for (const declaration of declarationsInScope(entry.node)) {
			if (!properties.includes(declaration.property)) continue;
			const ownership = contract.ownership.get(declaration.property);
			if (!ownership || !ownership.parameter) continue;
			const key = `${entry.node.line}:${declaration.line}:${declaration.property}`;
			if (seen.has(key)) continue;
			seen.add(key);
			violations.push({
				file: path,
				line: declaration.line,
				property: declaration.property,
				ownership,
			});
		}
	};

	const frame = resolved.find(
		(entry) =>
			entry.depth === 0 &&
			entry.node.kind === 'rule' &&
			ROOT_SELECTOR.test(entry.selector)
	);
	const frameProperties = families(
		new Map(
			contract.blocks
				.filter((block) => block.label === 'frame')
				.flatMap((block) => [...block.own])
		)
	);
	const headingProperties = families(
		new Map(
			contract.blocks
				.filter((block) => block.label === 'heading')
				.flatMap((block) => [...block.own])
		)
	);
	const gridProperties = families(
		new Map(
			contract.blocks
				.filter((block) => block.label === 'grid')
				.flatMap((block) => [...block.own])
		)
	);

	// The frame: the page's own box owns the page padding.
	if (frame) report(frame, frameProperties);

	// The heading block owns its columns; as a section grid it owns the gap.
	if (!decisions.has('heading')) {
		for (const entry of resolved) {
			if (entry.node.kind !== 'rule') continue;
			const isHeading =
				HEADING_SELECTOR.test(entry.selector) ||
				HEADING_BLOCK_SELECTOR.test(entry.selector);
			if (!isHeading) continue;
			report(entry, headingProperties);
			report(entry, gridProperties);
		}
	}

	// The section grid: the page's own grid, the heading — which the
	// contract composes as a grid — and every rule that consumes the
	// contract's grid. A content grid keeps its own gap until it opts into
	// the contract.
	for (const entry of resolved) {
		if (entry.node.kind !== 'rule') continue;
		const isPageGrid =
			frame !== undefined &&
			entry.node === frame.node &&
			entry.node.declarations.some(
				(declaration) =>
					declaration.property === 'display' &&
					declaration.value.trim() === 'grid'
			);
		const isContractGrid = entry.node.includes.some(
			(include) => include.target === 'section-grid'
		);
		if (!isPageGrid && !isContractGrid) continue;
		report(entry, gridProperties);
	}

	// A rule that consumes a block of the contract does not declare the
	// property that block owns.
	for (const entry of resolved) {
		for (const include of entry.node.includes) {
			const block = contract.blocks.find(
				(candidate) => candidate.mixin === include.target
			);
			if (!block) continue;
			const properties = families(
				new Map([...block.own, ...block.inherited])
			);
			report(entry, properties);
		}
	}

	return violations;
}

/** The failures of the contract itself. */
interface IContractInput {
	readonly contract: IContract;
	readonly sheets: ReadonlyMap<string, IStylesheet>;
	readonly sources: ReadonlyMap<string, string>;
	readonly stylesheet: IStylesheet;
	readonly scale: IStylesheet;
}

function contractFailures(input: IContractInput): readonly string[] {
	const { contract, sheets, sources, stylesheet, scale } = input;
	const failures: string[] = [];
	const properties = customProperties(stylesheet);
	const declared = variables(scale);

	// The contract is mixin-only: a rule at the root of a shared module is
	// re-emitted into every consumer.
	for (const [file, sheet] of sheets) {
		for (const node of sheet.nodes) {
			if (node.kind !== 'rule') continue;
			failures.push(
				`${file}:${node.line}: a shared module must be mixin-only — move \`${node.selector}\` into a @mixin`
			);
		}
		const source = sources.get(file) ?? '';
		source.split('\n').forEach((text, index) => {
			if (!/^[.:#a-zA-Z&]/u.test(text)) return;
			failures.push(
				`${file}:${index + 1}: a shared module must be mixin-only — \`${text.trim()}\` would be emitted into every consumer`
			);
		});
	}

	// Every block is declared, forwards and carries a named parameter.
	const index = sheets.get(join(COMPOSITION_ROOT, '_index.scss'));
	const forwarded = new Set<string>();
	for (const statement of index?.statements ?? []) {
		if (!statement.text.startsWith('@forward')) continue;
		const module =
			statement.text.replace(/^@forward\s+/u, '').split(/\s+as\s+/u)[0] ??
			'';
		forwarded.add(
			module.replace(/^['"]|['"]$/gu, '').replace(/^\.\//u, '')
		);
	}
	for (const block of contract.blocks) {
		const file = join(COMPOSITION_ROOT, block.file);
		const path = relative(ROOT, file).replaceAll('\\', '/');
		if (!sheets.has(file)) {
			failures.push(
				`${path}: the contract is missing its ${block.label} block`
			);
			continue;
		}
		if (
			!forwarded.has(
				block.file.replace(/^_/u, '').replace(/\.scss$/u, '')
			)
		) {
			failures.push(
				`${path}: the contract's index does not @forward \`${block.file.replace(/^_/u, '').replace(/\.scss$/u, '')}\``
			);
		}
		if (!contract.mixins.has(block.mixin)) {
			failures.push(
				`${path}: the ${block.label} block does not declare its \`${block.mixin}\` mixin`
			);
			continue;
		}
		if (block.own.size === 0) {
			failures.push(
				`${path}: the ${block.label} block declares no named parameter`
			);
		}
	}

	// The contract introduces no literal of its own: every space it uses is
	// a reference to the shared scale.
	for (const [file, sheet] of sheets) {
		const path = relative(ROOT, file).replaceAll('\\', '/');
		for (const node of sheet.nodes) {
			for (const declaration of node.declarations) {
				const bare = withoutReferences(declaration.value);
				if (ANY_NUMBER.test(bare)) {
					failures.push(
						`${path}:${declaration.line}: the contract introduces a literal of its own — \`${declaration.property}: ${declaration.value}\``
					);
				}
				for (const match of declaration.value.matchAll(
					SPACE_REFERENCE
				)) {
					const name = match[1] ?? '';
					if (!properties.has(name)) {
						failures.push(
							`${path}:${declaration.line}: \`${name}\` is not declared in the \`--space-*\` block of src/styles.scss`
						);
					}
				}
				for (const match of declaration.value.matchAll(
					VARIABLE_REFERENCE
				)) {
					const name = match[0];
					if (!declared.has(name)) {
						failures.push(
							`${path}:${declaration.line}: \`${name}\` is not declared in src/styles/tokens/_scale.scss`
						);
						continue;
					}
					const value = declared.get(name)?.value ?? '';
					if (
						!/^\$space-[\w-]+$/u.test(value) &&
						!/^var\(\s*--space-/u.test(value)
					) {
						failures.push(
							`${path}:${declaration.line}: \`${name}\` must compile from the shared scale, not from \`${value}\``
						);
					}
				}
			}
		}
	}

	// The parameters live in the `--space-*` block of the stylesheet and
	// resolve to the shared scale.
	for (const block of contract.blocks) {
		for (const parameter of new Set(block.own.values())) {
			const declaration = properties.get(parameter);
			if (!declaration) {
				failures.push(
					`src/styles.scss: the \`${block.label}\` block's parameter \`${parameter}\` is not declared in the \`--space-*\` block`
				);
				continue;
			}
			if (!declaration.inRoot) {
				failures.push(
					`src/styles.scss:${declaration.line}: the parameter \`${parameter}\` must be declared in the \`:root\` block`
				);
			}
			if (LENGTH_LITERAL.test(declaration.value)) {
				failures.push(
					`src/styles.scss:${declaration.line}: the parameter \`${parameter}\` must resolve to the shared scale, not to \`${declaration.value}\``
				);
			}
			for (const match of declaration.value.matchAll(SPACE_REFERENCE)) {
				const name = match[1] ?? '';
				if (!properties.has(name)) {
					failures.push(
						`src/styles.scss:${declaration.line}: \`${name}\` is not declared in the \`--space-*\` block of src/styles.scss`
					);
				}
			}
		}
	}

	return failures;
}

function violationMessage(violation: IViolation): string {
	const { ownership, property } = violation;
	return `\`${property}\` — use the ${ownership.label}'s \`${ownership.parameter}\` instead of declaring \`${property}\` here`;
}

/**
 * The checker's own proof that it fails when a route declares the decision
 * itself: a route that consumes the contract and declares its page padding,
 * its heading columns and its section gap.
 */
const SELF_TEST_SOURCE = `@use 'composition' as composition;

.demo-page {
	--page-pad: var(--space-8);

	@include composition.page-frame;
	padding: 1rem;

	&__heading {
		@include composition.heading;
		grid-template-columns: 1fr 1fr;
		gap: 1rem;
	}
}
`;

const SELF_TEST_EXPECTED = [
	{ property: 'padding', parameter: '--page-pad' },
	{ property: 'grid-template-columns', parameter: '--heading-columns' },
	{ property: 'gap', parameter: '--section-gap' },
];

function selfTest(contract: IContract): readonly string[] {
	const failures: string[] = [];
	const violations = pageViolations({
		path: 'src/pages/demo/demo.page.scss',
		sheet: parseScss(SELF_TEST_SOURCE),
		contract,
	});
	for (const expected of SELF_TEST_EXPECTED) {
		const found = violations.find(
			(violation) =>
				violation.property === expected.property &&
				violation.ownership.parameter === expected.parameter
		);
		if (!found) {
			failures.push(
				`the checker does not report a route that declares \`${expected.property}\` itself — it should ask for \`${expected.parameter}\``
			);
		}
	}
	if (violations.length !== SELF_TEST_EXPECTED.length) {
		failures.push(
			`the checker reports ${violations.length} violations on the fixture, expected ${SELF_TEST_EXPECTED.length}`
		);
	}
	return failures;
}

function parseArguments(argv: readonly string[]): {
	readonly checked: readonly string[];
	readonly selfTest: boolean;
} {
	const checked: string[] = [];
	let selfTest = false;
	for (let index = 0; index < argv.length; index += 1) {
		const argument = argv[index] ?? '';
		if (argument === '--self-test') {
			selfTest = true;
			continue;
		}
		if (argument === '--check') {
			const value = argv[index + 1] ?? '';
			checked.push(...value.split(',').filter(Boolean));
			index += 1;
			continue;
		}
		if (argument.startsWith('--check=')) {
			checked.push(
				...argument.slice('--check='.length).split(',').filter(Boolean)
			);
		}
	}
	return { checked, selfTest };
}

const options = parseArguments(process.argv.slice(2));

const compositionFiles = (await scssFiles(COMPOSITION_ROOT)).sort();
const sheets = new Map<string, IStylesheet>();
const sources = new Map<string, string>();
for (const file of compositionFiles) {
	sources.set(file, await readFile(file, 'utf8'));
	sheets.set(file, parseScss(sources.get(file) ?? ''));
}
const stylesheet = parseScss(await readFile(STYLESHEET_PATH, 'utf8'));
const scale = parseScss(await readFile(SCALE_PATH, 'utf8'));
const contract = readContract(sheets);

const failures: string[] = [
	...contractFailures({ contract, sheets, sources, stylesheet, scale }),
];

// The routes under the contract: the ones that consume it, plus the ones
// the migrating slices list.
const governed = new Set<string>();
for (const file of await scssFiles(SOURCE_ROOT)) {
	if (file.startsWith(COMPOSITION_ROOT)) continue;
	const sheet = parseScss(await readFile(file, 'utf8'));
	if (consumesContract(sheet)) governed.add(file);
}
for (const listed of GOVERNED_PAGES) {
	governed.add(isAbsolute(listed) ? listed : join(ROOT, listed));
}
for (const checked of options.checked) {
	governed.add(isAbsolute(checked) ? checked : join(ROOT, checked));
}

const violations: IViolation[] = [];
for (const file of [...governed].sort()) {
	let sheet: IStylesheet;
	try {
		sheet = parseScss(await readFile(file, 'utf8'));
	} catch {
		failures.push(`${file}: the route stylesheet cannot be read`);
		continue;
	}
	violations.push(
		...pageViolations({
			path: file.startsWith(ROOT)
				? relative(ROOT, file).replaceAll('\\', '/')
				: file,
			sheet,
			contract,
		})
	);
}
for (const violation of violations) {
	failures.push(
		`${violation.file}:${violation.line}: ${violationMessage(violation)}`
	);
}

if (options.selfTest) {
	for (const failure of selfTest(contract)) failures.push(failure);
}

if (failures.length > 0) {
	console.error('Composition contract check failed:');
	for (const failure of failures) console.error(`- ${failure}`);
	console.error(
		"A route composes from the contract: `@use 'composition' as composition;` then set the parameter instead of declaring the property."
	);
	process.exitCode = 1;
} else {
	const parameters = [
		...new Set(contract.blocks.flatMap((block) => [...block.own.values()])),
	];
	console.log(
		`Composition contract check: ${contract.blocks.length} blocks (${contract.blocks.map((block) => block.mixin).join(', ')}), ${parameters.length} named parameters (${parameters.join(', ')}); ${governed.size} route stylesheets under the contract; no violation.`
	);
}
