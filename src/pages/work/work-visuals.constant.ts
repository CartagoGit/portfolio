import { technologyMark } from '../../domain/visual-icons.constant';

/**
 * The mark of a technology, as the Work page shows it.
 *
 * The registry answers with a picture or with an inline path, and the chip
 * paints the one it is given: an identity whose canonical mark is a picture —
 * Docker — is shown with that picture, never with the path of another brand.
 */
export interface IWorkTechnologyVisual {
	imageSrc?: string;
	iconPath?: string;
	color?: string;
}

/**
 * The mark of a technology.
 *
 * The registry owns the marks and owns the failure: a technology the registry
 * does not know throws there, and a mark that is neither a picture nor a path
 * throws here, so a chip can never paint an empty glyph.
 */
export function workTechnologyVisual(label: string): IWorkTechnologyVisual {
	const mark = technologyMark(label);
	if (!mark.imageSrc && !mark.iconPath) {
		throw new Error(`Missing canonical mark for technology: ${label}`);
	}
	return {
		imageSrc: mark.imageSrc,
		iconPath: mark.iconPath,
		color: mark.color,
	};
}

