import { DEMOS, PUBLIC_LINKS } from './data.constant';
import type { IDemo } from './types.interface';

/**
 * The mark of a catalogue entry.
 *
 * A catalogue entry — a demo, a platform, a project — is shown with a mark:
 * a raster logo or a simple-icon path. Which file that mark is belongs to
 * one place, and this module is that place.
 *
 * Two surfaces used to decide it for themselves, and the Docker mark drifted
 * between the footer and the Docker cards while the Print CV mark was
 * written out twice: once as a public project and once as a demo. A mark
 * that two places declare is a mark whose two declarations can drift apart,
 * so the registry answers for every surface at once.
 */
export interface IDemoVisual {
	readonly imageSrc?: string;
	readonly iconPath?: string;
}

/**
 * A demo of the public catalogue, with the mark it is shown with.
 *
 * The catalogue entry and its mark travel together, so a route cannot render
 * a demo without its artwork and cannot show a mark that belongs to another
 * demo.
 */
export interface IDemoPresentation extends IDemo, IDemoVisual {}

/**
 * The marks that only the demos own.
 *
 * The four arcade games have no public project of their own, so their
 * artwork is declared here. Every other demo is also a public project and
 * borrows that project's mark, so its path is written down once only — in
 * the public link catalogue.
 */
const DEMO_MARKS: Readonly<Record<string, IDemoVisual>> = {
	DeathBlitz: {
		imageSrc: '/images/games/deathblitz.png',
	},
	Tetris: {
		imageSrc: '/images/games/tetris.png',
	},
	Snake: {
		imageSrc: '/images/games/snake.png',
	},
	Minesweeper: {
		imageSrc: '/images/games/minesweeper.png',
	},
};

/** The separator the localized statuses use between their parts. */
const STATUS_SEPARATOR = '·';

/**
 * The mark of a demo.
 *
 * A demo that is also a public project shows the mark of that project, so
 * the Print CV path is declared by the public catalogue and not a second
 * time here.
 */
export function demoVisual(title: string): IDemoVisual {
	const mark = DEMO_MARKS[title];
	if (mark) return mark;
	const link = PUBLIC_LINKS.find((candidate) => candidate.label === title);
	if (link) return { imageSrc: link.imageSrc, iconPath: link.iconPath };
	throw new Error(`Missing canonical demo visual: ${title}`);
}

/**
 * The mark of a public link.
 *
 * The footer, the work directory and the Docker cards all show the Docker
 * mark; the registry resolves it so the three surfaces cannot disagree.
 */
export function publicLinkVisual(label: string): IDemoVisual {
	const link = PUBLIC_LINKS.find((candidate) => candidate.label === label);
	if (!link) throw new Error(`Missing canonical public link: ${label}`);
	return { imageSrc: link.imageSrc, iconPath: link.iconPath };
}

/**
 * The raster mark of a public link.
 *
 * Used by the surfaces that show the mark as a picture rather than as an
 * inline icon, so they cannot fall back to an empty image.
 */
export function publicLinkImage(label: string): string {
	const imageSrc = publicLinkVisual(label).imageSrc;
	if (!imageSrc) throw new Error(`Public link without an image mark: ${label}`);
	return imageSrc;
}

/**
 * The demo catalogue with the mark each entry is shown with.
 *
 * The route asks for the catalogue and renders it; it does not decide which
 * artwork an entry gets.
 */
export function demoPresentations(): readonly IDemoPresentation[] {
	return DEMOS.map((demo) => ({ ...demo, ...demoVisual(demo.title) }));
}

/**
 * The chips a localized status is shown with.
 *
 * The status is one localized sentence — “Maintained · updated 2026” — and
 * the card shows its parts as separate badges. Splitting it is a pure
 * operation on a string, so it belongs here and not in a route component.
 */
export function statusParts(status: string): readonly string[] {
	return status
		.split(STATUS_SEPARATOR)
		.map((part) => part.trim())
		.filter(Boolean);
}
