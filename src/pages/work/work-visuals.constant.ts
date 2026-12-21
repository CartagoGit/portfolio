import { technologyMark } from '../../domain/visual-icons.constant';

/**
 * The mark of a technology, as the Work page shows it.
 *
 * The path is painted inline, so it carries the outline half of the
 * adaptive-icon contract: the mark keeps its canonical colour and gains a
 * token-derived silhouette.
 */
export interface IWorkTechnologyVisual {
	iconPath: string;
	color: string;
}

/**
 * The mark of a technology.
 *
 * The registry owns the marks: a marquee technology keeps the path and the
 * colour the marquee declares, a brand the marquee does not declare keeps
 * its own icon, and a concept without a brand keeps the concept glyph that
 * is registered with it. The two halves of the registry agree, so the same
 * technology is shown with the same mark everywhere.
 *
 * A technology without a mark is a broken registry, and a broken registry
 * throws instead of painting an empty path.
 */
export function workTechnologyVisual(label: string): IWorkTechnologyVisual {
	const mark = technologyMark(label);
	if (!mark.iconPath || !mark.color) {
		throw new Error(`Missing canonical technology mark: ${label}`);
	}
	return { iconPath: mark.iconPath, color: mark.color };
}

