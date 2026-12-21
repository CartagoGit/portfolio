import { DEVICE_TOUCH_TARGET } from '../../../core/platform/device-capabilities.helper';

/**
 * The canonical action rail of a focus panel.
 *
 * Every panel that can be focused keeps the same row of actions in the same
 * order, in the same top-right corner, drawn with the same marks. A visitor
 * who learned the rail on a desktop finds the same rail on a phone, and the
 * panel never hides an action behind a gesture a finger cannot perform.
 *
 * The order is fixed here, from left to right:
 *
 * 1. `information` — what the panel is and what it does.
 * 2. `toggle` — start and stop, or play and pause.
 * 3. `reset` — reset or restart the experiment.
 * 4. `fullscreen` — enter and exit the isolated surface.
 *
 * The fullscreen action is always last, so the exit control is the rightmost
 * button of the rail and never moves.
 */

/** The actions of the rail, in the order the rail draws them. */
export const PANEL_ACTION_ORDER = [
	'information',
	'toggle',
	'reset',
	'fullscreen',
] as const;

export type IPanelActionKind = (typeof PANEL_ACTION_ORDER)[number];

/**
 * The touch floor of a rail action.
 *
 * It is the same floor the rest of the portfolio honours, taken from the
 * device helper so the contract has one source.
 */
export const PANEL_ACTION_TARGET = DEVICE_TOUCH_TARGET;

/**
 * The Lucide-style marks of the rail, as 24×24 path data.
 *
 * The fullscreen action owns one pair: the corners open when the panel is
 * normal and close when it is fullscreen. The pair never changes shape, only
 * its direction, so the control is recognised at a glance.
 */
export const PANEL_ACTION_MARKS = {
	information: [
		'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z',
		'M12 16v-4',
		'M12 8h.01',
	],
	toggle: {
		/* The triangle is the mark that starts; the square is the mark that stops. */
		start: ['M6 3 20 12 6 21Z'],
		stop: [
			'M7 5h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z',
		],
	},
	reset: ['M3 12a9 9 0 1 0 3-6.7L3 8', 'M3 3v5h5'],
	fullscreen: {
		enter: [
			'M8 3H5a2 2 0 0 0-2 2v3',
			'M21 8V5a2 2 0 0 0-2-2h-3',
			'M3 16v3a2 2 0 0 0 2 2h3',
			'M16 21h3a2 2 0 0 0 2-2v-3',
		],
		exit: [
			'M8 3v3a2 2 0 0 1-2 2H3',
			'M21 8h-3a2 2 0 0 1-2-2V3',
			'M3 16h3a2 2 0 0 1 2 2v3',
			'M16 21v-3a2 2 0 0 1 2-2h3',
		],
	},
} as const;

/** The mark of the fullscreen action in the state it is in. */
export function fullscreenMark(active: boolean): readonly string[] {
	return active ? PANEL_ACTION_MARKS.fullscreen.exit : PANEL_ACTION_MARKS.fullscreen.enter;
}

/**
 * The mark of the start and stop action in the state it is in.
 *
 * The mark always matches the tooltip: a panel that is running offers the
 * mark that stops it, an idle panel the mark that starts it.
 */
export function toggleMark(running: boolean): readonly string[] {
	return running ? PANEL_ACTION_MARKS.toggle.stop : PANEL_ACTION_MARKS.toggle.start;
}
