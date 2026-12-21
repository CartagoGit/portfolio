import { technologyMark } from '../../domain/visual-icons.constant';

/**
 * The mark of a technology, as the Work page shows it.
 *
 * The path is painted inline, so it carries the outline half of the
 * adaptive-icon contract: the mark keeps its canonical colour and gains a
 * token-derived silhouette.
 *
 * An identity whose canonical mark is a picture — Docker — owns no inline
 * path, so the path is empty: the chip paints no glyph rather than a mark
 * that belongs to another identity, and the picture travels with the mark so
 * a surface that can paint it does.
 */
export interface IWorkTechnologyVisual {
	iconPath: string;
	imageSrc?: string;
	color?: string;
}

/**
 * The mark of a technology.
 *
 * The registry owns the marks and owns the failure: a technology the registry
 * does not know throws there, so this projection never paints a substitute.
 * A technology the registry answers for is shown with the mark the registry
 * owns for it, so the same technology is shown with the same mark everywhere.
 */
export function workTechnologyVisual(label: string): IWorkTechnologyVisual {
	const mark = technologyMark(label);
	return {
		iconPath: mark.iconPath ?? '',
		imageSrc: mark.imageSrc,
		color: mark.color,
	};
}

