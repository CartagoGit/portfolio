import { type ICardData, type ICardResult, parseCard } from './card-schema.parser';

/**
 * The samples of the editor tile.
 *
 * An editor with one file and one language demonstrates nothing that a
 * textarea would not. The tile therefore offers three samples in three
 * languages, and the result panel changes with them: a JSON document that
 * becomes a card, a typed document whose type annotation is read, and a
 * plain text that becomes a count of its words and lines.
 */

/** The language of a sample, and the syntax Monaco highlights it with. */
export type IMonacoLanguage = 'json' | 'typescript' | 'plaintext' | 'css';

/** The identifier of a sample. */
export type IMonacoSampleId = 'card' | 'typed' | 'brief' | 'style';

/** The identifier of an editor theme. */
export type IMonacoThemeId = 'dark' | 'light';

/** One sample of the tile. */
export interface IMonacoSample {
	readonly id: IMonacoSampleId;
	/** The translation key of the sample's name. */
	readonly labelKey: string;
	readonly language: IMonacoLanguage;
	readonly source: string;
}

/** The JSON sample: a card the visitor can change. */
const CARD_SOURCE = `{
  "title": "Cartago",
  "accent": "cyan",
  "radius": 14,
  "items": ["Angular", "TypeScript", "SCSS"]
}`;

/** The TypeScript sample: the same card, typed. */
const TYPED_SOURCE = `interface Card {
  title: string;
  accent: 'cyan' | 'lime';
  radius: number;
  items: string[];
}

const card: Card = {
  title: 'Cartago',
  accent: 'lime',
  radius: 20,
  items: ['Angular', 'TypeScript', 'SCSS', 'RxJS'],
};`;

/** The plain text sample. */
const BRIEF_SOURCE = `A portfolio is a promise.

Every claim on this site is either something you can play, something you
can read or something you can run. The rest is decoration, and the
decoration has to earn its place too.`;

/** The style sample: a rule the panel paints in front of the visitor. */
const STYLE_SOURCE = `.preview {
  background: #32c8ff;
  border-radius: 18px;
  width: 168px;
  height: 104px;
  box-shadow: 0 14px 34px #32c8ff66;
}`;

/** The four samples of the tile. */
export const MONACO_SAMPLES: readonly IMonacoSample[] = [
	{
		id: 'card',
		labelKey: 'pages.demos.techLabMonacoSampleCard',
		language: 'json',
		source: CARD_SOURCE,
	},
	{
		id: 'typed',
		labelKey: 'pages.demos.techLabMonacoSampleTyped',
		language: 'typescript',
		source: TYPED_SOURCE,
	},
	{
		id: 'brief',
		labelKey: 'pages.demos.techLabMonacoSampleBrief',
		language: 'plaintext',
		source: BRIEF_SOURCE,
	},
	{
		id: 'style',
		labelKey: 'pages.demos.techLabMonacoSampleStyle',
		language: 'css',
		source: STYLE_SOURCE,
	},
] as const;

/** The sample of a given identifier. */
export function monacoSample(id: IMonacoSampleId): IMonacoSample {
	return (
		MONACO_SAMPLES.find((sample) => sample.id === id) ??
		(MONACO_SAMPLES[0] as IMonacoSample)
	);
}

/** The statistics of a plain text. */
export interface ITextStats {
	readonly words: number;
	readonly lines: number;
	readonly characters: number;
	/** The first non-empty line, which is the title of the text. */
	readonly heading: string;
}

/**
 * The declarations of a style rule, and the ones the panel is allowed to paint.
 *
 * The list is a whitelist, not a parser: a rule may name any property, but
 * only the ones below reach the preview. A visitor's text never becomes a
 * stylesheet of its own.
 */
export interface IStyleResult {
	readonly kind: 'style';
	/** The property and value of every declaration, in the order they appear. */
	readonly declarations: ReadonlyArray<readonly [property: string, value: string]>;
}

/** The properties the preview paints, and the type of each. */
const STYLE_PROPERTIES: Readonly<Record<string, 'colour' | 'length' | 'shadow'>> = {
	background: 'colour',
	'background-color': 'colour',
	color: 'colour',
	'border-radius': 'length',
	width: 'length',
	height: 'length',
	opacity: 'length',
	'box-shadow': 'shadow',
	transform: 'shadow',
};

/**
 * Reads the declarations of a style rule.
 *
 * The sample is a single rule, so the body of the first block is read and
 * each `property: value` line is taken from it.
 */
function readStyle(source: string): IStyleResult {
	const block = /\{([^}]*)\}/u.exec(source);
	const declarations: Array<readonly [string, string]> = [];
	for (const line of (block?.[1] ?? '').split('\n')) {
		const match = /^\s*([a-z-]+)\s*:\s*([^;]+);?\s*$/iu.exec(line);
		if (!match?.[1] || !match[2]) continue;
		const property = match[1].trim().toLowerCase();
		if (!(property in STYLE_PROPERTIES)) continue;
		declarations.push([property, match[2].trim()]);
	}
	return { kind: 'style', declarations };
}

/** The result the panel shows for a plain text. */
export interface ITextResult {
	readonly kind: 'text';
	readonly value: ITextStats;
}

/** The result the panel shows for a typed document. */
export interface ITypedResult {
	readonly kind: 'typed';
	/** The card the document declares. */
	readonly value: ICardData;
	/** The names of the fields the interface declares. */
	readonly fields: readonly string[];
}

/** The result the panel shows for a JSON document. */
export interface ICardResultShape {
	readonly kind: 'card';
	readonly value: ICardData;
}

/** Every result the panel can show. */
export type IMonacoResult =
	| ICardResultShape
	| ITypedResult
	| ITextResult
	| IStyleResult;

/** A failure with the message the panel shows. */
export interface IMonacoFailure {
	readonly ok: false;
	readonly message: string;
}

/**
 * Reads the fields of an interface block.
 *
 * The sample is ours, so the shape is known: a block of `name: type;`
 * lines.
 */
function readInterfaceFields(source: string): readonly string[] {
	const block = /interface\s+\w+\s*\{([^}]*)\}/u.exec(source);
	if (!block?.[1]) return [];
	return block[1]
		.split('\n')
		.map((line) => /^\s*(\w+)\s*\??\s*:/u.exec(line)?.[1])
		.filter((name): name is string => typeof name === 'string');
}

/**
 * Reads the card of a typed document.
 *
 * The sample declares a `const card: Card = { … }`, so the literal is
 * read and its values are turned into the same card the JSON sample
 * produces.
 */
function readTypedCard(source: string): ICardResult {
	const literal = /=\s*\{([^}]*)\}/u.exec(source);
	const body = literal?.[1];
	if (!body) {
		return { ok: false, message: 'The document declares no value' };
	}
	const read = (key: string): string | undefined => {
		const match = new RegExp(`${key}\\s*:\\s*([^,\\n]+)`, 'u').exec(body);
		return match?.[1]?.trim().replace(/^['"]|['"]$/gu, '');
	};
	const items = /items\s*:\s*\[([^\]]*)\]/u.exec(body);
	const parsed = parseCard(
		JSON.stringify({
			title: read('title'),
			accent: read('accent'),
			radius: Number(read('radius')),
			items: items?.[1]
				? items[1]
						.split(',')
						.map((item) => item.trim().replace(/^['"]|['"]$/gu, ''))
						.filter((item) => item.length > 0)
				: [],
		})
	);
	return parsed;
}

/** The statistics of a plain text. */
function readText(source: string): ITextStats {
	const lines = source.split('\n');
	const words = source.split(/\s+/u).filter((word) => word.length > 0);
	return {
		words: words.length,
		lines: lines.length,
		characters: source.length,
		heading:
			lines.find((line) => line.trim().length > 0)?.trim() ?? '',
	};
}

/**
 * Parses a sample and returns what the panel shows.
 *
 * The JSON sample is parsed by the card validator. The typed sample is
 * read as a typed card and its interface fields are listed. The plain
 * text becomes its statistics.
 */
export function parseSample(
	sample: IMonacoSample,
	source: string,
): IMonacoResult | IMonacoFailure {
	if (sample.language === 'json') {
		const parsed = parseCard(source);
		if (!parsed.ok) return parsed;
		return { kind: 'card', value: parsed.value };
	}
	if (sample.language === 'typescript') {
		const parsed = readTypedCard(source);
		if (!parsed.ok) return parsed;
		return {
			kind: 'typed',
			value: parsed.value,
			fields: readInterfaceFields(source),
		};
	}
	if (sample.language === 'css') return readStyle(source);
	return { kind: 'text', value: readText(source) };
}

/** The Monaco language id of a sample. */
export function monacoLanguageId(language: IMonacoLanguage): string {
	if (language === 'typescript') return 'typescript';
	if (language === 'plaintext') return 'plaintext';
	if (language === 'css') return 'css';
	return 'json';
}
