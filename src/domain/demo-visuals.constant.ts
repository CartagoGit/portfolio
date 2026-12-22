import { DEMOS, PUBLIC_LINKS } from './data.constant';
import type { IDemo } from './types.interface';
import {
	demoIdentity,
	type IVisualIdentity,
	publicLinkIdentity,
} from './visual-icons.constant';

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
 *
 * The registry itself lives in `visual-icons.constant.ts`: this module is
 * the catalogue-facing view of it.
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

/** The separator the localized statuses use between their parts. */
const STATUS_SEPARATOR = '·';

/**
 * The mark of an identity, as a catalogue entry is shown with it.
 *
 * An identity that owns a picture is shown with that picture; an identity
 * that owns an inline path is shown with that path. The registry decides
 * which, so a surface cannot paint the same identity two different ways.
 */
function markOf(identity: IVisualIdentity): IDemoVisual {
	return {
		imageSrc: identity.imageSrc,
		iconPath: identity.iconPath,
	};
}

/**
 * The mark of a demo.
 *
 * A demo that is also a public project shows the mark of that project, so
 * the Print CV path is declared by the public catalogue and not a second
 * time here. The four arcade games own their marks, because they have no
 * public project of their own.
 *
 * A demo with no registered identity throws: a missing mark is a broken
 * registry, and a broken registry fails loudly instead of painting a
 * substitute.
 */
export function demoVisual(title: string): IDemoVisual {
	return markOf(demoIdentity(title));
}

/**
 * The identity of a catalogue entry, by the label the catalogue shows.
 *
 * The label is copy: the entry declares which identity it belongs to, so a
 * renamed label resolves to the same mark and a label that belongs to no
 * entry throws instead of answering with nothing.
 */
export function catalogueIdentity(label: string): IVisualIdentity {
	const link = PUBLIC_LINKS.find((entry) => entry.label === label);
	if (!link?.identity) {
		throw new Error(`Missing canonical public link identity: ${label}`);
	}
	return publicLinkIdentity(link.identity);
}

/**
 * The mark of a public link.
 *
 * The footer, the work directory and the Docker cards all show the Docker
 * mark; the registry resolves it so the three surfaces cannot disagree.
 */
export function publicLinkVisual(label: string): IDemoVisual {
	return markOf(catalogueIdentity(label));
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
