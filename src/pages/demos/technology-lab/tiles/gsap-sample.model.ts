/**
 * The examples of the motion tile.
 *
 * A motion library is not one animation: it is a timeline that can move
 * a composition, a grid, a number or a drawing. The tile therefore offers
 * four examples, and each one is a real timeline the visitor plays,
 * pauses and scrubs. This file holds what an example is made of — its
 * name, its heading, the chapters of its timeline and the data the
 * timeline animates — so the component only has to build the timelines.
 */

/** The identifier of an example of the motion tile. */
export type IGsapExampleId = 'scene' | 'stagger' | 'counter' | 'draw';

/** One example of the motion tile. */
export interface IGsapExample {
	readonly id: IGsapExampleId;
	/** The translation key of the name the selector shows. */
	readonly labelKey: string;
	/** The translation key of the heading the stage shows. */
	readonly titleKey: string;
	/** The translation keys of the chapters of its timeline, in order. */
	readonly chapterKeys: readonly string[];
}

/** The height of each bar of the composed scene, in percent. */
export const GSAP_SCENE_BARS: readonly number[] = [
	34, 58, 46, 72, 64, 88, 52, 76,
];

/** The width of each card of the composed scene, in percent. */
export const GSAP_SCENE_CARDS: readonly number[] = [92, 74, 58];

/** The rows of the staggered grid. */
export const GSAP_STAGGER_ROWS = 4;

/** The columns of the staggered grid. */
export const GSAP_STAGGER_COLUMNS = 6;

/** Every cell of the staggered grid, in reading order. */
export const GSAP_STAGGER_CELLS: readonly number[] = Array.from(
	{ length: GSAP_STAGGER_ROWS * GSAP_STAGGER_COLUMNS },
	(_unused, index) => index
);

/** The number the counter example tweens, and the unit it is read in. */
export const GSAP_COUNTER = { from: 0, to: 142, unit: 'ms' } as const;

/**
 * The figure the drawing example draws, in a 320 × 120 box: a wave and
 * the frame it sits in. Both are drawn from their own start.
 */
export const GSAP_DRAW_PATHS: readonly string[] = [
	'M 22 84 C 60 26, 100 26, 140 58 S 230 96, 288 40',
	'M 20 12 H 300 A 10 10 0 0 1 310 22 V 98 A 10 10 0 0 1 300 108 H 20 A 10 10 0 0 1 10 98 V 22 A 10 10 0 0 1 20 12 Z',
];

/** The mark that lands where the wave ends. */
export const GSAP_DRAW_DOT = { cx: 288, cy: 40, r: 6 } as const;

/** The composed scene: a title, a chart and three cards. */
const SCENE: IGsapExample = {
	id: 'scene',
	labelKey: 'pages.demos.techLabGsapExampleScene',
	titleKey: 'pages.demos.techLabGsapTitle',
	chapterKeys: [
		'pages.demos.techLabGsapChapterIntro',
		'pages.demos.techLabGsapChapterChart',
		'pages.demos.techLabGsapChapterCards',
	],
};

/** The staggered reveal: every cell of a grid arrives on its own beat. */
const STAGGER: IGsapExample = {
	id: 'stagger',
	labelKey: 'pages.demos.techLabGsapExampleStagger',
	titleKey: 'pages.demos.techLabGsapStaggerTitle',
	chapterKeys: [],
};

/** The counter: a number and its bar tween to the value of the timeline. */
const COUNTER: IGsapExample = {
	id: 'counter',
	labelKey: 'pages.demos.techLabGsapExampleCounter',
	titleKey: 'pages.demos.techLabGsapCounterTitle',
	chapterKeys: [],
};

/** The drawing: the paths of a figure draw themselves. */
const DRAW: IGsapExample = {
	id: 'draw',
	labelKey: 'pages.demos.techLabGsapExampleDraw',
	titleKey: 'pages.demos.techLabGsapDrawTitle',
	chapterKeys: [],
};

/** Every example the tile offers, in the order the selector lists them. */
export const GSAP_EXAMPLES: readonly IGsapExample[] = [
	SCENE,
	STAGGER,
	COUNTER,
	DRAW,
];

/** The example the tile opens with. */
export const GSAP_DEFAULT_EXAMPLE: IGsapExample = SCENE;
