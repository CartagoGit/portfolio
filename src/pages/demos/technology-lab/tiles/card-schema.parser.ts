/**
 * Minimal validator for the Monaco demo.
 *
 * Kept local on purpose: the tile proves Monaco's editing and live preview, so
 * it must not drag a schema library into its chunk.
 */
export interface ICardData {
	readonly title: string;
	readonly accent: 'cyan' | 'lime';
	readonly radius: number;
	readonly items: readonly string[];
}

export type ICardResult =
	| { readonly ok: true; readonly value: ICardData }
	| { readonly ok: false; readonly message: string };

const ACCENTS = ['cyan', 'lime'] as const;
const MAX_ITEMS = 5;

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parseCard(source: string): ICardResult {
	let data: unknown;
	try {
		data = JSON.parse(source);
	} catch (error) {
		return {
			ok: false,
			message: error instanceof Error ? error.message : 'Invalid JSON',
		};
	}
	if (!isRecord(data))
		return { ok: false, message: 'Expected a JSON object' };

	const title = data['title'];
	if (typeof title !== 'string' || title.trim().length === 0)
		return { ok: false, message: 'title must be a non-empty string' };
	if (title.length > 40)
		return { ok: false, message: 'title must be at most 40 characters' };

	const accent = data['accent'];
	if (
		typeof accent !== 'string' ||
		!ACCENTS.includes(accent as (typeof ACCENTS)[number])
	)
		return { ok: false, message: 'accent must be "cyan" or "lime"' };

	const radius = data['radius'];
	if (typeof radius !== 'number' || Number.isNaN(radius))
		return { ok: false, message: 'radius must be a number' };
	if (radius < 0 || radius > 32)
		return { ok: false, message: 'radius must be between 0 and 32' };

	const items = data['items'];
	if (!Array.isArray(items) || items.length === 0)
		return { ok: false, message: 'items must be a non-empty array' };
	if (items.length > MAX_ITEMS)
		return {
			ok: false,
			message: `items must hold at most ${MAX_ITEMS} entries`,
		};
	for (const item of items) {
		if (typeof item !== 'string' || item.trim().length === 0)
			return {
				ok: false,
				message: 'every item must be a non-empty string',
			};
		if (item.length > 24)
			return {
				ok: false,
				message: 'every item must be at most 24 characters',
			};
	}

	return {
		ok: true,
		value: {
			title,
			accent: accent as (typeof ACCENTS)[number],
			radius,
			items: items as readonly string[],
		},
	};
}
