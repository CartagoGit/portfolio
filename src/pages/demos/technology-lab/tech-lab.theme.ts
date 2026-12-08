/**
 * Reads the active theme tokens so every technology demo renders with the
 * palette the visitor selected instead of a hardcoded colour.
 */
export interface ITechLabPalette {
	readonly ink: string;
	readonly muted: string;
	readonly surface: string;
	readonly surface2: string;
	readonly line: string;
	readonly cyan: string;
	readonly lime: string;
	readonly ice: string;
	readonly danger: string;
}

const FALLBACK: ITechLabPalette = {
	ink: '#eff7ff',
	muted: '#91a2b9',
	surface: '#08111d',
	surface2: '#0c1827',
	line: 'rgba(81, 157, 255, 0.2)',
	cyan: '#32c8ff',
	lime: '#b9ef73',
	ice: '#9aeaff',
	danger: '#ff7a59',
};

/**
 * Reads the theme tokens of the document and falls back to the documented
 * defaults for the ones the active theme does not define.
 */
export function readTechLabPalette(host: Element): ITechLabPalette {
	if (typeof getComputedStyle !== 'function') return FALLBACK;
	const styles = getComputedStyle(host.ownerDocument.documentElement);
	const token = (name: string, fallback: string): string => {
		const value = styles.getPropertyValue(name).trim();
		return value.length > 0 ? value : fallback;
	};
	return {
		ink: token('--ink', FALLBACK.ink),
		muted: token('--muted', FALLBACK.muted),
		surface: token('--surface', FALLBACK.surface),
		surface2: token('--surface-2', FALLBACK.surface2),
		line: token('--line', FALLBACK.line),
		cyan: token('--cyan', FALLBACK.cyan),
		lime: token('--lime', FALLBACK.lime),
		ice: token('--ice', FALLBACK.ice),
		danger: token('--danger', FALLBACK.danger),
	};
}

/**
 * The stage a 3D demo renders on.
 *
 * A 3D scene needs a background it controls: the page theme's own colours
 * can be as dark as the figure, and the geometry then disappears. The stage
 * therefore owns a neutral dark surface and a bright figure colour, so the
 * same demo reads in all eight themes.
 */
export interface ITechLabStage {
	/** The neutral surface behind the geometry. */
	readonly backdrop: string;
	/** The colour of the geometry itself. */
	readonly figure: string;
	/** The secondary geometry colour. */
	readonly accent: string;
	/** The colour of the light that fills the scene. */
	readonly light: string;
	/** The colour under the geometry. */
	readonly ground: string;
}

const STAGE: ITechLabStage = {
	backdrop: '#0a0f18',
	figure: '#7fe4ff',
	accent: '#c8f27a',
	light: '#eaf4ff',
	ground: '#16202e',
};

/** The 3D stage, which does not depend on the active theme. */
export function readTechLabStage(): ITechLabStage {
	return STAGE;
}
