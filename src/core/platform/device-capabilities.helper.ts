/**
 * The device the portfolio is looking at.
 *
 * The helper is pure on purpose. It takes what the browser knows — the
 * pointer, whether that pointer can hover, the viewport and the motion
 * preference — and returns the classification the whole portfolio adapts to.
 * Nothing here reads `window` or `matchMedia`: the caller reads the browser
 * and hands the values over, so a test states the device it means and gets the
 * same answer every time.
 *
 * The vocabulary is the one the visual audit already names: `desktop`,
 * `laptop`, `tablet`, `tablet-landscape`, `smartphone` and `small-touch`. The
 * slice does not invent a second one.
 */

/** The viewport classes the audit names, from the widest to the narrowest. */
export const DEVICE_VIEWPORT_CLASSES = [
	'desktop',
	'laptop',
	'tablet',
	'tablet-landscape',
	'smartphone',
	'small-touch',
] as const;

export type IDeviceViewportClass = (typeof DEVICE_VIEWPORT_CLASSES)[number];

/** The pointer types a browser reports for the primary input. */
export const DEVICE_POINTER_TYPES = [
	'mouse',
	'touch',
	'pen',
	'none',
] as const;

export type IDevicePointerType = (typeof DEVICE_POINTER_TYPES)[number];

/** What the pointer can do, independent of what it is. */
export type IDevicePointerCapability = 'fine' | 'coarse' | 'none';

export type IDeviceOrientation = 'portrait' | 'landscape';

/**
 * The interactions that need a functional alternative on a device that cannot
 * use them as they were drawn.
 */
export const DEVICE_AFFORDANCES = [
	'hover',
	'tilt',
	'drag',
	'three-dimensional',
] as const;

export type IDeviceAffordance = (typeof DEVICE_AFFORDANCES)[number];

/**
 * How the portfolio talks to the visitor.
 *
 * `precision` keeps the pointer affordances a desktop was drawn with.
 * `direct` replaces them with manipulation a finger can perform.
 */
export type IDeviceInteractionMode = 'precision' | 'direct';

/** The touch floor every control honours, whatever the device. */
export const DEVICE_TOUCH_TARGET = 44;

/** The comfortable target a coarse pointer gets on top of the floor. */
export const DEVICE_COMFORT_TARGET = 48;

/** The gap between two actions of a rail, in pixels. */
export const DEVICE_RAIL_GAP = 6;

/** The gap between two actions of a rail on a compact viewport, in pixels. */
export const DEVICE_RAIL_GAP_COMPACT = 4;

/**
 * The room a panel keeps around its rail, in pixels on each side.
 *
 * The rail lives in the top-right corner of a panel, so the width it may
 * use is the width of the viewport without the margin the panel keeps.
 */
export const DEVICE_PANEL_EDGE_PADDING = 24;

/**
 * The attribute that marks the alternative to an affordance.
 *
 * A device that cannot use an interaction as it was drawn needs another way
 * to do it. The control that does it carries this attribute with the name of
 * the affordance it replaces, so the demand of the helper and the answer of
 * the interface can be compared.
 */
export const DEVICE_ALTERNATIVE_ATTRIBUTE = 'data-device-alternative';

/**
 * The attribute that marks the affordance a surface really uses.
 *
 * The helper asks for an alternative for every interaction the device cannot
 * perform, but an alternative only makes sense where the interaction exists:
 * a surface that has no tilt interaction owes no tilt alternative. A surface
 * that does use one declares it here, and the answer is required from then on.
 */
export const DEVICE_AFFORDANCE_ATTRIBUTE = 'data-device-affordance';

/** One of the viewports the audit measures, kept as a single table. */
export interface IDeviceViewportPreset {
	readonly id: IDeviceViewportClass;
	readonly width: number;
	readonly height: number;
	readonly orientation: IDeviceOrientation;
}

/**
 * The six viewports the audit names.
 *
 * The e2e suite and the visual audit already measure exactly these, so the
 * classification and the browser proof speak about the same devices.
 */
export const DEVICE_VIEWPORT_PRESETS: readonly IDeviceViewportPreset[] = [
	{ id: 'desktop', width: 1440, height: 900, orientation: 'landscape' },
	{ id: 'laptop', width: 1024, height: 768, orientation: 'landscape' },
	{ id: 'tablet', width: 768, height: 1024, orientation: 'portrait' },
	{ id: 'tablet-landscape', width: 1024, height: 600, orientation: 'landscape' },
	{ id: 'smartphone', width: 390, height: 844, orientation: 'portrait' },
	{ id: 'small-touch', width: 320, height: 568, orientation: 'portrait' },
];

/** The classes that replace the precision affordances with direct manipulation. */
const DIRECT_VIEWPORT_CLASSES: readonly IDeviceViewportClass[] = [
	'tablet',
	'tablet-landscape',
	'smartphone',
	'small-touch',
];

/**
 * True when the viewport is one of the narrow ones.
 *
 * The compact classes share one geometry: the same floor for the touch
 * targets and a tighter gap between them, whatever the pointer is.
 */
export function isCompactViewportClass(
	viewportClass: IDeviceViewportClass,
): boolean {
	return DIRECT_VIEWPORT_CLASSES.includes(viewportClass);
}

/** The width a desktop is measured from. */
const DESKTOP_MIN_WIDTH = 1280;

/** The width a laptop is measured from. */
const LAPTOP_MIN_WIDTH = 1024;

/** The width a tablet is measured from. */
const TABLET_MIN_WIDTH = 768;

/** The width a smartphone is measured from. */
const SMARTPHONE_MIN_WIDTH = 360;

/** The height under which a wide viewport is a tablet held sideways. */
const SHORT_LANDSCAPE_MAX_HEIGHT = 700;

/** What the browser knows about the device, handed over by the caller. */
export interface IDeviceCapabilityInput {
	/** The primary pointer the browser reports. */
	readonly pointerType: IDevicePointerType;
	/** Whether the primary pointer can hover over what is under it. */
	readonly hover: boolean;
	/** The viewport width, in CSS pixels. */
	readonly width: number;
	/** The viewport height, in CSS pixels. */
	readonly height: number;
	/** The orientation the viewport is held in. */
	readonly orientation: IDeviceOrientation;
	/** Whether the visitor asked for reduced motion. */
	readonly reducedMotion: boolean;
}

/** Everything the portfolio needs to know about the device it runs on. */
export interface IDeviceCapabilities {
	/** What the primary pointer can do. */
	readonly pointer: IDevicePointerCapability;
	/** True when the primary pointer is a finger. */
	readonly coarsePointer: boolean;
	/** True when the primary pointer is precise. */
	readonly finePointer: boolean;
	/** True when the pointer can hover over what is under it. */
	readonly canHover: boolean;
	/** The pointer the browser reported. */
	readonly primaryInput: IDevicePointerType;
	/** The viewport class, named as the audit names it. */
	readonly viewportClass: IDeviceViewportClass;
	/** The width of the viewport, in CSS pixels. */
	readonly viewportWidth: number;
	/** The height of the viewport, in CSS pixels. */
	readonly viewportHeight: number;
	/** The orientation the viewport is held in. */
	readonly orientation: IDeviceOrientation;
	/** Whether the visitor asked for reduced motion. */
	readonly reducedMotion: boolean;
	/** True when the device keeps the precision affordances. */
	readonly precision: boolean;
	/** True when the device replaces them with direct manipulation. */
	readonly directManipulation: boolean;
	/** How the portfolio talks to this device. */
	readonly interactionMode: IDeviceInteractionMode;
	/** The interactions that cannot be used as drawn and need an alternative. */
	readonly alternativesRequired: readonly IDeviceAffordance[];
	/** The touch floor every control honours. */
	readonly touchTarget: number;
	/** The target a comfortable control reaches on this device. */
	readonly comfortTarget: number;
}

/**
 * What a pointer type can do.
 *
 * A finger is coarse, a mouse and a stylus are fine, and a device without a
 * pointer at all has none.
 */
export function classifyPointer(
	pointerType: IDevicePointerType,
): IDevicePointerCapability {
	if (pointerType === 'touch') return 'coarse';
	if (pointerType === 'mouse' || pointerType === 'pen') return 'fine';
	return 'none';
}

/**
 * The viewport class, named as the audit names it.
 *
 * The width decides the family and the orientation separates a tablet held
 * sideways from a laptop: a wide viewport that is shorter than a laptop is a
 * tablet lying down.
 */
export function classifyViewportClass(viewport: {
	readonly width: number;
	readonly height: number;
	readonly orientation: IDeviceOrientation;
}): IDeviceViewportClass {
	const { width, height, orientation } = viewport;
	if (width >= DESKTOP_MIN_WIDTH) return 'desktop';
	if (width >= LAPTOP_MIN_WIDTH) {
		return orientation === 'landscape' && height < SHORT_LANDSCAPE_MAX_HEIGHT
			? 'tablet-landscape'
			: 'laptop';
	}
	if (width >= TABLET_MIN_WIDTH) {
		return orientation === 'landscape' ? 'tablet-landscape' : 'tablet';
	}
	if (width >= SMARTPHONE_MIN_WIDTH) return 'smartphone';
	return 'small-touch';
}

/**
 * The whole classification, from what the browser knows.
 *
 * The same input always returns the same answer: there is no clock, no
 * randomness and no browser read inside.
 */
export function resolveDeviceCapabilities(
	input: IDeviceCapabilityInput,
): IDeviceCapabilities {
	const pointer = classifyPointer(input.pointerType);
	const canHover = input.hover && pointer !== 'none';
	const viewportClass = classifyViewportClass({
		width: input.width,
		height: input.height,
		orientation: input.orientation,
	});
	const compact = DIRECT_VIEWPORT_CLASSES.includes(viewportClass);
	const direct = pointer === 'coarse' || compact;
	const interactionMode: IDeviceInteractionMode = direct ? 'direct' : 'precision';

	const alternativesRequired: IDeviceAffordance[] = [];
	if (!canHover) alternativesRequired.push('hover', 'tilt');
	if (interactionMode === 'direct') {
		alternativesRequired.push('drag', 'three-dimensional');
	}

	return {
		pointer,
		coarsePointer: pointer === 'coarse',
		finePointer: pointer === 'fine',
		canHover,
		primaryInput: input.pointerType,
		viewportClass,
		viewportWidth: input.width,
		viewportHeight: input.height,
		orientation: input.orientation,
		reducedMotion: input.reducedMotion,
		precision: pointer === 'fine' && canHover,
		directManipulation: pointer === 'coarse',
		interactionMode,
		alternativesRequired,
		touchTarget: DEVICE_TOUCH_TARGET,
		comfortTarget:
			interactionMode === 'direct' ? DEVICE_COMFORT_TARGET : DEVICE_TOUCH_TARGET,
	};
}

/**
 * The classification of a viewport the audit already measures.
 *
 * The preset carries the pointer of the device it stands for, so a test can
 * name a device instead of repeating four numbers.
 */
export function capabilitiesForPreset(
	preset: IDeviceViewportPreset,
	options: {
		readonly pointerType?: IDevicePointerType;
		readonly hover?: boolean;
		readonly reducedMotion?: boolean;
	} = {},
): IDeviceCapabilities {
	const pointerType = options.pointerType ?? 'mouse';
	return resolveDeviceCapabilities({
		pointerType,
		hover: options.hover ?? pointerType !== 'touch',
		width: preset.width,
		height: preset.height,
		orientation: preset.orientation,
		reducedMotion: options.reducedMotion ?? false,
	});
}

/**
 * The box of one action of a rail, in pixels.
 *
 * `x` is the distance from the left edge of the rail; `y` is the distance
 * from the top edge of the rail.
 */
export interface IDeviceActionBox {
	readonly x: number;
	readonly y: number;
	readonly width: number;
	readonly height: number;
}

/**
 * The geometry of a rail on a device.
 *
 * The rail is the row of actions every focus panel keeps in its top-right
 * corner. Its geometry is decided by the device, not by the panel: the
 * actions are as big as the device asks for, they never touch each other and
 * they never ask for more width than the viewport has.
 */
export interface IDeviceRailLayout {
	/** The size of one action, in pixels. */
	readonly actionTarget: number;
	/** The gap between two actions, in pixels. */
	readonly actionGap: number;
	/** How many actions the rail holds. */
	readonly actionCount: number;
	/** The width the rail needs, in pixels. */
	readonly requiredWidth: number;
	/** The width the panel gives the rail, in pixels. */
	readonly availableWidth: number;
	/** True when the rail needs more width than the panel gives it. */
	readonly overflow: boolean;
	/** The box of every action, from the left of the rail. */
	readonly boxes: readonly IDeviceActionBox[];
}

/**
 * The width a rail may use when the panel has not been measured yet.
 *
 * The server renders before a browser can answer, so the rail needs a width
 * to draw with. The viewport minus the room a panel keeps around its rail is
 * that width — and it is only an estimate: the caller publishes which of the
 * two it used, so nobody mistakes an estimate for a measurement.
 */
export function viewportAvailableWidth(viewportWidth: number): number {
	return Math.max(
		0,
		Math.round(viewportWidth - 2 * DEVICE_PANEL_EDGE_PADDING),
	);
}

/**
 * The geometry of a rail inside the panel that owns it.
 *
 * The rail never asks for more width than the panel gives it. When the width
 * is short, the rail gives up its gap first and only then the size of its
 * actions — and never below the touch floor, because a finger that cannot
 * reach a control cannot use it either. When even the floor does not fit,
 * the rail says so instead of hiding: the overflow is the answer.
 *
 * `availableWidth` is the width of the box the rail is laid out in, measured
 * from the DOM by the caller. The viewport is not that box: a panel of a
 * two-column grid at 320px is narrower than the screen it lives on.
 *
 * The function is pure: the same width always draws the same rail.
 */
export function resolveDeviceRailLayout(input: {
	/** The width the panel gives the rail, in CSS pixels. */
	readonly availableWidth: number;
	/** How many actions the rail holds. */
	readonly actionCount: number;
	/** The floor every action honours, in pixels. */
	readonly touchTarget: number;
	/** The size the device asks for, in pixels. */
	readonly desiredTarget: number;
	/** True when the viewport is one of the narrow ones. */
	readonly compact: boolean;
}): IDeviceRailLayout {
	const count = Math.max(0, Math.trunc(input.actionCount));
	const availableWidth = Math.max(0, Math.round(input.availableWidth));
	let actionGap = input.compact ? DEVICE_RAIL_GAP_COMPACT : DEVICE_RAIL_GAP;
	let actionTarget = Math.max(input.touchTarget, input.desiredTarget);
	let requiredWidth = count * actionTarget + Math.max(0, count - 1) * actionGap;

	if (count > 0 && requiredWidth > availableWidth) {
		const withoutGap = count * actionTarget;
		if (withoutGap <= availableWidth) {
			actionGap = 0;
			requiredWidth = withoutGap;
		} else {
			actionTarget = Math.max(input.touchTarget, Math.floor(availableWidth / count));
			requiredWidth = count * actionTarget;
		}
	}

	const boxes: IDeviceActionBox[] = [];
	for (let index = 0; index < count; index += 1) {
		boxes.push({
			x: index * (actionTarget + actionGap),
			y: 0,
			width: actionTarget,
			height: actionTarget,
		});
	}

	return {
		actionTarget,
		actionGap,
		actionCount: count,
		requiredWidth,
		availableWidth,
		overflow: requiredWidth > availableWidth,
		boxes,
	};
}
