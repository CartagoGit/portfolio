/**
 * The textures the two-dimensional game paints for itself.
 *
 * The shapes are drawn into canvases of their own and registered as textures,
 * so the game has a look and does not depend on a downloaded asset to look
 * finished. Each game has its own set: the ship catches orbs, the runner
 * jumps over blocks, and the gun shoots at the targets that come at it.
 */

/** The name of every texture the games draw for themselves. */
export const ORB_TEXTURE = 'game-orb';
export const SHIP_TEXTURE = 'game-ship';
export const SPARK_TEXTURE = 'game-spark';
export const GROUND_TEXTURE = 'game-ground';
export const BLOCK_TEXTURE = 'game-block';
export const TARGET_TEXTURE = 'game-target';
export const SHOT_TEXTURE = 'game-shot';
export const HERO_TEXTURE = 'game-hero';

/** The colours the games paint with. */
export interface IPhaser2dPalette {
	readonly cyan: string;
	readonly lime: string;
	readonly surface: string;
	readonly surface2: string;
	readonly ink: string;
	/** The colour of a target and of a danger: the theme's own danger colour. */
	readonly coral: string;
}

/** The part of Phaser's texture manager the games use. */
export interface IPhaser2dTextures {
	/**
	 * Phaser's own signature, written as a tuple so the declaration reads as
	 * one parameter rather than three.
	 */
	createCanvas: (
		...args: [key: string, width: number, height: number]
	) => { context: CanvasRenderingContext2D; refresh: () => void } | null;
}

/** One shape, painted into a canvas of its own. */
export interface IPhaser2dShape {
	readonly name: string;
	readonly width: number;
	readonly height: number;
	readonly body: (context: CanvasRenderingContext2D) => void;
}

/** Paints one shape into a canvas of its own and registers it as a texture. */
export function paintTexture(target: {
	textures: IPhaser2dTextures;
	shape: IPhaser2dShape;
}): void {
	const { textures, shape } = target;
	const texture = textures.createCanvas(
		shape.name,
		shape.width,
		shape.height,
	);
	if (!texture) return;
	const context = texture.context;
	context.clearRect(0, 0, shape.width, shape.height);
	shape.body(context);
	texture.refresh();
}
