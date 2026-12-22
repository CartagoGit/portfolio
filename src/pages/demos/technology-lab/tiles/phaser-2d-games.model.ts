/**
 * The three games the two-dimensional tile shows.
 *
 * The tile runs one engine with three scenes, which is what Phaser's scene
 * manager is for: the same engine, the same textures and the same loop, and a
 * different game when the visitor chooses one. Building three engines would
 * have shown three copies of the library instead of the library itself.
 */
export type IPhaser2dGameId = 'catch' | 'dodge' | 'shoot';

export interface IPhaser2dGame {
	readonly id: IPhaser2dGameId;
	/** The translation key of the game's name. */
	readonly labelKey: string;
	/** The translation key of what the visitor has to do. */
	readonly hintKey: string;
	/** The translation key of the score's name. */
	readonly scoreKey: string;
}

export const PHASER_2D_GAMES: readonly IPhaser2dGame[] = [
	{
		id: 'catch',
		labelKey: 'pages.demos.techLabPhaser2dCatch',
		hintKey: 'pages.demos.techLabHintMove',
		scoreKey: 'pages.demos.techLabScore',
	},
	{
		id: 'dodge',
		labelKey: 'pages.demos.techLabPhaser2dDodge',
		hintKey: 'pages.demos.techLabHintDodge',
		scoreKey: 'pages.demos.techLabSurvived',
	},
	{
		id: 'shoot',
		labelKey: 'pages.demos.techLabPhaser2dShoot',
		hintKey: 'pages.demos.techLabHintShoot',
		scoreKey: 'pages.demos.techLabHits',
	},
];
