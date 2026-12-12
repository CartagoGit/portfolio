/**
 * The scenes of the Three.js demo.
 *
 * A figure on its own shows that the library can draw a shape. The three
 * scenes show what else it does: a figure the visitor can put a material on,
 * a figure that wears a physically based surface, and a field of particles
 * that reacts to the pointer. Keeping the catalogue here means the component
 * only holds the renderer.
 */

/** The scenes the demo can show. */
export type IThreeScene = 'figures' | 'materials' | 'particles';

/** The figures a scene can show, each with its own framing. */
export type IThreeFigure = 'knot' | 'icosahedron' | 'torus' | 'dodecahedron';

/** The surfaces the visitor can put on a figure. */
export type IThreeMaterial =
	| 'metal'
	| 'glass'
	| 'clay'
	| 'neon'
	| 'wireframe';

export interface IThreeSceneSpec {
	readonly id: IThreeScene;
	readonly labelKey: string;
	readonly hintKey: string;
}

export interface IThreeFigureSpec {
	readonly id: IThreeFigure;
	readonly labelKey: string;
	/** Where the camera stands for this figure. */
	readonly camera: readonly [number, number, number];
	/** How fast the figure turns. */
	readonly spin: number;
}

export interface IThreeMaterialSpec {
	readonly id: IThreeMaterial;
	readonly labelKey: string;
	readonly color: string;
	readonly roughness: number;
	readonly metalness: number;
	/** How much light the surface lets through, for the glass. */
	readonly transmission: number;
	/** The thickness the refraction assumes, for the glass. */
	readonly thickness: number;
	/** How strongly the surface glows on its own. */
	readonly emissive: number;
	readonly wireframe: boolean;
}

export const THREE_SCENES: readonly IThreeSceneSpec[] = [
	{
		id: 'figures',
		labelKey: 'pages.demos.techLabThreeSceneFigures',
		hintKey: 'pages.demos.techLabHintOrbit',
	},
	{
		id: 'materials',
		labelKey: 'pages.demos.techLabThreeSceneMaterials',
		hintKey: 'pages.demos.techLabHintOrbit',
	},
	{
		id: 'particles',
		labelKey: 'pages.demos.techLabThreeSceneParticles',
		hintKey: 'pages.demos.techLabHintParticles',
	},
];

export const THREE_FIGURES: readonly IThreeFigureSpec[] = [
	{
		id: 'knot',
		labelKey: 'pages.demos.techLabThreeKnot',
		camera: [3.2, 2.2, 4.4],
		spin: 0.004,
	},
	{
		id: 'icosahedron',
		labelKey: 'pages.demos.techLabThreeIcosahedron',
		camera: [2.6, 2.1, 3.6],
		spin: 0.006,
	},
	{
		id: 'torus',
		labelKey: 'pages.demos.techLabThreeTorus',
		camera: [0, 2.1, 3.9],
		spin: 0.008,
	},
	{
		id: 'dodecahedron',
		labelKey: 'pages.demos.techLabThreeDodecahedron',
		camera: [2.9, 2.4, 3.9],
		spin: 0.005,
	},
];

export const THREE_MATERIALS: readonly IThreeMaterialSpec[] = [
	{
		id: 'metal',
		labelKey: 'pages.demos.techLabThreeMaterialMetal',
		color: '#cfd8e3',
		roughness: 0.14,
		metalness: 1,
		transmission: 0,
		thickness: 0,
		emissive: 0,
		wireframe: false,
	},
	{
		id: 'glass',
		labelKey: 'pages.demos.techLabThreeMaterialGlass',
		color: '#bfefff',
		roughness: 0.05,
		metalness: 0,
		transmission: 1,
		thickness: 0.9,
		emissive: 0,
		wireframe: false,
	},
	{
		id: 'clay',
		labelKey: 'pages.demos.techLabThreeMaterialClay',
		color: '#d98a5c',
		roughness: 0.92,
		metalness: 0,
		transmission: 0,
		thickness: 0,
		emissive: 0,
		wireframe: false,
	},
	{
		id: 'neon',
		labelKey: 'pages.demos.techLabThreeMaterialNeon',
		color: '#06141f',
		roughness: 0.4,
		metalness: 0.2,
		transmission: 0,
		thickness: 0,
		emissive: 2.6,
		wireframe: false,
	},
	{
		id: 'wireframe',
		labelKey: 'pages.demos.techLabThreeMaterialWireframe',
		color: '#7fe4ff',
		roughness: 0.5,
		metalness: 0.3,
		transmission: 0,
		thickness: 0,
		emissive: 0.4,
		wireframe: true,
	},
];

/** How many particles the field holds. */
export const PARTICLE_COUNT = 9000;

/** The radius of the disc the particles start on. */
export const PARTICLE_RADIUS = 3.4;

/** How far a particle is pushed by the pointer, in world units. */
export const PARTICLE_PUSH = 0.9;

/** The radius the pointer disturbs, in world units. */
export const PARTICLE_REACH = 1.3;

/** The speed the particles come back at. */
export const PARTICLE_RETURN = 0.035;
