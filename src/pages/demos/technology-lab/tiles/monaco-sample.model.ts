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
export type IMonacoLanguage = 'json' | 'typescript' | 'plaintext';

/** The identifier of a sample. */
export type IMonacoSampleId = 'card' | 'typed' | 'brief';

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

/** The three samples of the tile. */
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
export type IMonacoResult = ICardResultShape | ITypedResult | ITextResult;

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
	return { kind: 'text', value: readText(source) };
}

/** The Monaco language id of a sample. */
export function monacoLanguageId(language: IMonacoLanguage): string {
	if (language === 'typescript') return 'typescript';
	if (language === 'plaintext') return 'plaintext';
	return 'json';
}
