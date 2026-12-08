/**
 * The sample drawing of the Excalidraw tile.
 *
 * The library is a whiteboard, so the honest demonstration is a whiteboard
 * with something on it. The sample belongs to this portfolio: a small
 * architecture sketch of a front-end — the shell, the state layer and the
 * library — with the arrows that connect them.
 *
 * The elements are the skeletons Excalidraw itself understands, so the
 * library converts them into real elements. The visitor can select them,
 * move them, edit their labels and undo, exactly as with any other
 * drawing.
 */

/** One box of the sketch. */
interface ISampleBox {
	readonly id: string;
	readonly x: number;
	readonly y: number;
	readonly width: number;
	readonly height: number;
	readonly label: string;
	readonly accent: 'cyan' | 'lime' | 'ice';
}

/** One arrow between two boxes. */
interface ISampleArrow {
	readonly id: string;
	readonly from: ISampleBox;
	readonly to: ISampleBox;
	readonly label: string;
}

/** The boxes of the sketch. */
const BOXES: readonly ISampleBox[] = [
	{
		id: 'shell',
		x: 40,
		y: 40,
		width: 190,
		height: 84,
		label: 'Shell',
		accent: 'cyan',
	},
	{
		id: 'state',
		x: 290,
		y: 40,
		width: 190,
		height: 84,
		label: 'State',
		accent: 'lime',
	},
	{
		id: 'library',
		x: 540,
		y: 40,
		width: 190,
		height: 84,
		label: 'Library',
		accent: 'ice',
	},
	{
		id: 'signal',
		x: 290,
		y: 190,
		width: 190,
		height: 84,
		label: 'Signal',
		accent: 'cyan',
	},
] as const;

/** The arrows between the boxes. */
const ARROWS: readonly ISampleArrow[] = [
	{
		id: 'shell-state',
		from: BOXES[0] as ISampleBox,
		to: BOXES[1] as ISampleBox,
		label: 'events',
	},
	{
		id: 'state-library',
		from: BOXES[1] as ISampleBox,
		to: BOXES[2] as ISampleBox,
		label: 'renders',
	},
	{
		id: 'state-signal',
		from: BOXES[1] as ISampleBox,
		to: BOXES[3] as ISampleBox,
		label: 'emits',
	},
] as const;

/** The colours of the boxes, in the two schemes of the theme. */
const ACCENTS: Readonly<
	Record<ISampleBox['accent'], { readonly dark: string; readonly light: string }>
> = {
	cyan: { dark: '#32c8ff', light: '#0863e6' },
	lime: { dark: '#b9ef73', light: '#527b10' },
	ice: { dark: '#9aeaff', light: '#155dc1' },
};

/** The skeleton of one box, ready for the library to convert. */
function boxSkeleton(
	box: ISampleBox,
	scheme: 'dark' | 'light',
): Record<string, unknown> {
	return {
		type: 'rectangle',
		id: box.id,
		x: box.x,
		y: box.y,
		width: box.width,
		height: box.height,
		strokeColor: ACCENTS[box.accent][scheme],
		backgroundColor: `${ACCENTS[box.accent][scheme]}22`,
		roundness: { type: 3 },
		strokeWidth: 2,
		roughness: 1,
		opacity: 100,
	};
}

/** The skeleton of the label of one box. */
function labelSkeleton(
	box: ISampleBox,
	scheme: 'dark' | 'light',
): Record<string, unknown> {
	return {
		type: 'text',
		id: `${box.id}-label`,
		x: box.x + 16,
		y: box.y + box.height / 2 - 10,
		text: box.label,
		fontSize: 20,
		fontFamily: 2,
		strokeColor: scheme === 'dark' ? '#eff7ff' : '#0a1b38',
		textAlign: 'left',
		verticalAlign: 'middle',
		containerId: null,
		originalText: box.label,
		autoResize: true,
	};
}

/** The skeleton of one arrow. */
function arrowSkeleton(
	arrow: ISampleArrow,
	scheme: 'dark' | 'light',
): Record<string, unknown> {
	return {
		type: 'arrow',
		id: arrow.id,
		x: arrow.from.x + arrow.from.width,
		y: arrow.from.y + arrow.from.height / 2,
		width: arrow.to.x - (arrow.from.x + arrow.from.width),
		height: arrow.to.y + arrow.to.height / 2 - (arrow.from.y + arrow.from.height / 2),
		points: [
			[0, 0],
			[
				arrow.to.x - (arrow.from.x + arrow.from.width),
				arrow.to.y + arrow.to.height / 2 - (arrow.from.y + arrow.from.height / 2),
			],
		],
		strokeColor: scheme === 'dark' ? '#91a2b9' : '#536784',
		strokeWidth: 2,
		roughness: 1,
		opacity: 100,
		startBinding: { elementId: arrow.from.id, focus: 0, gap: 4 },
		endBinding: { elementId: arrow.to.id, focus: 0, gap: 4 },
	};
}

/** The skeleton of the label of one arrow. */
function arrowLabelSkeleton(
	arrow: ISampleArrow,
	scheme: 'dark' | 'light',
): Record<string, unknown> {
	return {
		type: 'text',
		id: `${arrow.id}-label`,
		x: arrow.from.x + arrow.from.width + 12,
		y: arrow.from.y + arrow.from.height / 2 - 22,
		text: arrow.label,
		fontSize: 14,
		fontFamily: 2,
		strokeColor: scheme === 'dark' ? '#91a2b9' : '#536784',
		textAlign: 'left',
		verticalAlign: 'middle',
		containerId: null,
		originalText: arrow.label,
		autoResize: true,
	};
}

/**
 * The skeletons of the sample drawing.
 *
 * The library converts them into real elements, so they are the drawing's
 * own elements and not an image of a drawing.
 */
export function excalidrawSample(
	scheme: 'dark' | 'light',
): ReadonlyArray<Record<string, unknown>> {
	return [
		...BOXES.map((box) => boxSkeleton(box, scheme)),
		...BOXES.map((box) => labelSkeleton(box, scheme)),
		...ARROWS.map((arrow) => arrowSkeleton(arrow, scheme)),
		...ARROWS.map((arrow) => arrowLabelSkeleton(arrow, scheme)),
	];
}

/** The title of the sample, drawn as the heading of the sketch. */
export function excalidrawSampleTitle(
	scheme: 'dark' | 'light',
): Record<string, unknown> {
	return {
		type: 'text',
		id: 'sample-title',
		x: 40,
		y: 300,
		text: 'Frontend delivery',
		fontSize: 28,
		fontFamily: 5,
		strokeColor: scheme === 'dark' ? '#eff7ff' : '#0a1b38',
		textAlign: 'left',
		verticalAlign: 'middle',
		containerId: null,
		originalText: 'Frontend delivery',
		autoResize: true,
	};
}
