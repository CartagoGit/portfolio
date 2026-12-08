/**
 * Technology-lab tile registry.
 *
 * `name` is an immutable technical identifier (library name) and therefore
 * never translated; `detailKey` is localized copy.
 */
export type ITechTileId =
	| 'three'
	| 'excalidraw'
	| 'monaco'
	| 'echarts'
	| 'd3'
	| 'gsap'
	| 'phaser2d'
	| 'phaser3d';

export interface ITechTile {
	readonly id: ITechTileId;
	/** Immutable library name — never localized. */
	readonly name: string;
	/** Localized one-line description of what the demo proves. */
	readonly detailKey: string;
	/** Monospace glyph used as the tile mark. */
	readonly glyph: string;
	readonly kind: 'library' | 'game';
}

export const TECH_TILES: readonly ITechTile[] = [
	{
		id: 'three',
		name: 'Three.js',
		detailKey: 'pages.demos.techLabThreeDetail',
		glyph: '▲',
		kind: 'library',
	},
	{
		id: 'excalidraw',
		name: 'Excalidraw',
		detailKey: 'pages.demos.techLabExcalidrawDetail',
		glyph: '◰',
		kind: 'library',
	},
	{
		id: 'monaco',
		name: 'Monaco',
		detailKey: 'pages.demos.techLabMonacoDetail',
		glyph: '≡',
		kind: 'library',
	},
	{
		id: 'echarts',
		name: 'ECharts',
		detailKey: 'pages.demos.techLabEchartsDetail',
		glyph: '▮',
		kind: 'library',
	},
	{
		id: 'd3',
		name: 'D3',
		detailKey: 'pages.demos.techLabD3Detail',
		glyph: '∿',
		kind: 'library',
	},
	{
		id: 'gsap',
		name: 'GSAP',
		detailKey: 'pages.demos.techLabGsapDetail',
		glyph: '▶',
		kind: 'library',
	},
	{
		id: 'phaser2d',
		name: 'Phaser 2D',
		detailKey: 'pages.demos.techLabPhaser2dDetail',
		glyph: '◈',
		kind: 'game',
	},
	{
		id: 'phaser3d',
		name: 'Phaser 3D',
		detailKey: 'pages.demos.techLabPhaser3dDetail',
		glyph: '⬢',
		kind: 'game',
	},
] as const;
