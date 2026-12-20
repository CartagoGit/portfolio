import type * as ThreeTypes from 'three';
import {
	bodyHeight,
	type ILunarCamera,
	type ILunarRoverState,
	type IVector3,
	LUNAR_BOLT_RADIUS,
	LUNAR_BOULDER_RADIUS,
	LUNAR_BURST_LIFE_MS,
	LUNAR_METEORITE_RADIUS,
	LUNAR_ORE_RADIUS,
	LUNAR_ROVER_RADIUS,
	lunarCamera,
	meteoritePosition,
	meteoriteProgress,
	projectPoint,
} from './lunar-rover.model';

/** Which renderer paints the world. */
export type ILunarSurfaceKind = 'webgl' | 'projection';

/** What the component needs from a surface, whatever paints it. */
export interface ILunarSurface {
	readonly kind: ILunarSurfaceKind;
	resize(width: number, height: number): void;
	/**
	 * Paints the world of a state.
	 *
	 * `still` is the reduced-motion answer: the camera stops leaning with
	 * the rover and the bodies stop turning, so the scene is a picture of
	 * the world instead of a moving one.
	 */
	paint(state: ILunarRoverState, still: boolean): void;
	release(): void;
}

/** A sphere of the world, and the colour the fallback paints it with. */
interface IPaintedSphere {
	readonly position: IVector3;
	readonly radius: number;
	readonly colour: string;
}

/** A line of the plain, between two points of the world. */
interface ILunarSegment {
	readonly from: IVector3;
	readonly to: IVector3;
}

/** The colours the scene is painted with. */
interface ILunarPalette {
	readonly backdrop: string;
	readonly ground: string;
	readonly grid: string;
	readonly figure: string;
	readonly ore: string;
	readonly danger: string;
	readonly light: string;
}

const FALLBACK_PALETTE: ILunarPalette = {
	backdrop: '#070b13',
	ground: '#141d2b',
	grid: '#32c8ff',
	figure: '#7fe4ff',
	ore: '#b9ef73',
	danger: '#ff7a59',
	light: '#eaf4ff',
};

/**
 * Reads the accents of the active theme.
 *
 * The stage keeps a dark surface of its own: a theme as light as Paper
 * would put a pale plain behind a pale rover, and the geometry would
 * disappear. The accents come from the theme, so the game still belongs to
 * the palette the visitor chose.
 */
function readPalette(): ILunarPalette {
	if (typeof getComputedStyle !== 'function') return FALLBACK_PALETTE;
	const styles = getComputedStyle(document.documentElement);
	const token = (name: string, fallback: string): string => {
		const value = styles.getPropertyValue(name).trim();
		return value.length > 0 ? value : fallback;
	};
	return {
		...FALLBACK_PALETTE,
		grid: token('--cyan', FALLBACK_PALETTE.grid),
		figure: token('--ice', FALLBACK_PALETTE.figure),
		ore: token('--lime', FALLBACK_PALETTE.ore),
		danger: token('--danger', FALLBACK_PALETTE.danger),
	};
}

/** The meshes that follow the bodies of the world, by the id of the body. */
interface IMeshPool {
	readonly acquire: (
		id: number,
		build: () => ThreeTypes.Mesh
	) => ThreeTypes.Mesh;
	readonly sweep: (alive: ReadonlySet<number>) => void;
	readonly release: () => void;
}

/** How far the rover leans when it drives across the plain. */
const ROVER_LEAN = 0.024;

/**
 * Builds the WebGL surface of the game.
 *
 * Everything the visitor sees is a mesh of a three-dimensional scene: the
 * rover is a box with four wheels, a mast and a cannon, an ore crystal is
 * an octahedron, a boulder is an icosahedron, a meteorite is a sphere that
 * falls through the sky onto a ring painted on the plain, and the plain
 * itself is a plane with a grid on it. The camera is a perspective camera
 * that stands behind the rover, and the renderer projects the scene with
 * it. There is no CSS transform anywhere in this file.
 */
export function createWebglSurface(
	canvas: HTMLCanvasElement,
	three: typeof ThreeTypes
): ILunarSurface {
	const THREE = three;
	const palette = readPalette();
	const renderer = new THREE.WebGLRenderer({
		canvas,
		antialias: true,
		alpha: false,
		/*
		 * The buffer is not preserved: preserving it copies the whole drawing
		 * buffer on every frame, which is the one cost a scene this small
		 * does not need.
		 */
		preserveDrawingBuffer: false,
	});
	renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, 1.25));
	renderer.setClearColor(palette.backdrop, 1);

	const scene = new THREE.Scene();
	scene.fog = new THREE.Fog(palette.backdrop, 34, 96);
	const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 220);
	let aspect = 1;

	scene.add(new THREE.HemisphereLight(palette.light, palette.ground, 1.35));
	const sun = new THREE.DirectionalLight(palette.light, 2.1);
	sun.position.set(6, 12, 8);
	scene.add(sun);

	// The plain: a plane with a grid painted on a texture of its own.
	const gridCanvas = document.createElement('canvas');
	gridCanvas.width = 256;
	gridCanvas.height = 256;
	const gridContext = gridCanvas.getContext('2d');
	if (gridContext) {
		gridContext.fillStyle = palette.ground;
		gridContext.fillRect(0, 0, 256, 256);
		gridContext.strokeStyle = palette.grid;
		gridContext.globalAlpha = 0.22;
		gridContext.lineWidth = 2;
		for (let line = 0; line <= 256; line += 64) {
			gridContext.beginPath();
			gridContext.moveTo(line, 0);
			gridContext.lineTo(line, 256);
			gridContext.stroke();
			gridContext.beginPath();
			gridContext.moveTo(0, line);
			gridContext.lineTo(256, line);
			gridContext.stroke();
		}
		gridContext.globalAlpha = 1;
	}
	const gridTexture = new THREE.CanvasTexture(gridCanvas);
	gridTexture.wrapS = THREE.RepeatWrapping;
	gridTexture.wrapT = THREE.RepeatWrapping;
	gridTexture.repeat.set(24, 24);
	const groundGeometry = new THREE.PlaneGeometry(192, 192);
	const groundMaterial = new THREE.MeshStandardMaterial({
		map: gridTexture,
		color: palette.ground,
		roughness: 0.95,
		metalness: 0.02,
	});
	const ground = new THREE.Mesh(groundGeometry, groundMaterial);
	ground.rotation.x = -Math.PI / 2;
	scene.add(ground);

	// The rover: a body, four wheels, a mast and a cannon.
	const rover = new THREE.Group();
	const bodyGeometry = new THREE.BoxGeometry(1.15, 0.42, 1.75);
	const bodyMaterial = new THREE.MeshStandardMaterial({
		color: palette.figure,
		roughness: 0.35,
		metalness: 0.55,
		emissive: palette.figure,
		emissiveIntensity: 0.18,
	});
	const hull = new THREE.Mesh(bodyGeometry, bodyMaterial);
	hull.position.y = 0.55;
	rover.add(hull);
	const wheelGeometry = new THREE.CylinderGeometry(0.32, 0.32, 0.26, 18);
	const wheelMaterial = new THREE.MeshStandardMaterial({
		color: palette.grid,
		roughness: 0.6,
		metalness: 0.3,
	});
	for (const [x, z] of [
		[-0.62, 0.6],
		[0.62, 0.6],
		[-0.62, -0.6],
		[0.62, -0.6],
	] as const) {
		const wheel = new THREE.Mesh(wheelGeometry, wheelMaterial);
		wheel.rotation.z = Math.PI / 2;
		wheel.position.set(x, 0.32, z);
		rover.add(wheel);
	}
	const mastGeometry = new THREE.BoxGeometry(0.14, 0.5, 0.14);
	const mast = new THREE.Mesh(mastGeometry, bodyMaterial);
	mast.position.set(0, 1.0, 0.45);
	rover.add(mast);
	const cannonGeometry = new THREE.CylinderGeometry(0.09, 0.12, 0.9, 12);
	const cannon = new THREE.Mesh(cannonGeometry, bodyMaterial);
	cannon.rotation.x = -Math.PI / 2;
	cannon.position.set(0, 0.79, -0.75);
	rover.add(cannon);
	scene.add(rover);

	// The bodies of the field, and what they are made of.
	const oreGeometry = new THREE.OctahedronGeometry(LUNAR_ORE_RADIUS, 0);
	const oreMaterial = new THREE.MeshStandardMaterial({
		color: palette.ore,
		roughness: 0.2,
		metalness: 0.4,
		emissive: palette.ore,
		emissiveIntensity: 0.65,
	});
	const boulderGeometry = new THREE.IcosahedronGeometry(
		LUNAR_BOULDER_RADIUS,
		0
	);
	const boulderMaterial = new THREE.MeshStandardMaterial({
		color: palette.danger,
		roughness: 0.85,
		metalness: 0.1,
		emissive: palette.danger,
		emissiveIntensity: 0.12,
	});
	const meteoriteGeometry = new THREE.IcosahedronGeometry(
		LUNAR_METEORITE_RADIUS,
		1
	);
	const meteoriteMaterial = new THREE.MeshStandardMaterial({
		color: palette.danger,
		roughness: 0.5,
		metalness: 0.2,
		emissive: palette.danger,
		emissiveIntensity: 0.9,
	});
	const markerGeometry = new THREE.RingGeometry(0.82, 1.02, 40);
	const boltGeometry = new THREE.SphereGeometry(LUNAR_BOLT_RADIUS, 12, 12);
	const boltMaterial = new THREE.MeshBasicMaterial({ color: palette.light });
	const burstGeometry = new THREE.SphereGeometry(1, 20, 14);

	// The sky: a field of points far behind the plain.
	const starCount = 320;
	const starPositions = new Float32Array(starCount * 3);
	for (let index = 0; index < starCount; index += 1) {
		// The stars are spread by a fixed rule, so the sky is the same sky.
		const seed = index * 12.9898;
		const across = ((Math.sin(seed) * 43758.5453) % 1 + 1) % 1;
		const rising = ((Math.sin(seed * 1.7) * 24634.6345) % 1 + 1) % 1;
		starPositions[index * 3] = (across - 0.5) * 260;
		starPositions[index * 3 + 1] = 14 + rising * 70;
		starPositions[index * 3 + 2] = -150 - rising * 30;
	}
	const starGeometry = new THREE.BufferGeometry();
	starGeometry.setAttribute(
		'position',
		new THREE.BufferAttribute(starPositions, 3)
	);
	const starMaterial = new THREE.PointsMaterial({
		color: palette.light,
		size: 0.9,
		sizeAttenuation: true,
		fog: false,
	});
	const stars = new THREE.Points(starGeometry, starMaterial);
	scene.add(stars);

	/**
	 * The meshes of one kind of body, kept by the id of the body.
	 *
	 * A pool whose meshes own their material — a marker that fades, a burst
	 * that fades — disposes it when the body leaves the world, so a long
	 * round does not leave materials behind on the GPU.
	 */
	function createPool(ownsMaterial: boolean): IMeshPool {
		const meshes = new Map<number, ThreeTypes.Mesh>();
		const discard = (mesh: ThreeTypes.Mesh): void => {
			scene.remove(mesh);
			if (!ownsMaterial) return;
			const material = mesh.material;
			if (Array.isArray(material)) {
				for (const entry of material) entry.dispose();
				return;
			}
			material.dispose();
		};
		return {
			acquire(id, build) {
				const known = meshes.get(id);
				if (known) return known;
				const mesh = build();
				meshes.set(id, mesh);
				scene.add(mesh);
				return mesh;
			},
			sweep(alive) {
				for (const [id, mesh] of meshes) {
					if (alive.has(id)) continue;
					discard(mesh);
					meshes.delete(id);
				}
			},
			release() {
				for (const mesh of meshes.values()) discard(mesh);
				meshes.clear();
			},
		};
	}

	const bodies = createPool(false);
	const bolts = createPool(false);
	const meteorites = createPool(false);
	const markers = createPool(true);
	const bursts = createPool(true);

	/** Puts a mesh where a body of the world is. */
	function place(mesh: ThreeTypes.Mesh, position: IVector3): void {
		mesh.position.set(position.x, position.y, position.z);
	}

	return {
		kind: 'webgl',
		resize(width: number, height: number): void {
			const safeWidth = Math.max(1, Math.round(width));
			const safeHeight = Math.max(1, Math.round(height));
			aspect = safeWidth / safeHeight;
			renderer.setSize(safeWidth, safeHeight, false);
			camera.aspect = aspect;
			camera.updateProjectionMatrix();
		},
		paint(state: ILunarRoverState, still: boolean): void {
			const view: ILunarCamera = lunarCamera(state, { aspect, still });
			camera.fov = view.fovDeg;
			camera.near = view.near;
			camera.far = view.far;
			camera.updateProjectionMatrix();
			camera.position.set(
				view.position.x,
				view.position.y,
				view.position.z
			);
			camera.lookAt(view.target.x, view.target.y, view.target.z);

			rover.position.set(state.rover.x, 0, state.rover.z);
			rover.rotation.z = still ? 0 : -state.rover.x * ROVER_LEAN;

			const aliveBodies = new Set<number>();
			for (const body of state.bodies) {
				aliveBodies.add(body.id);
				const mesh = bodies.acquire(
					body.id,
					() =>
						new THREE.Mesh(
							body.kind === 'ore' ? oreGeometry : boulderGeometry,
							body.kind === 'ore' ? oreMaterial : boulderMaterial
						)
				);
				place(mesh, body.position);
				if (still) continue;
				mesh.rotation.y = body.spin;
				mesh.rotation.x = body.kind === 'boulder' ? body.spin * 0.7 : 0;
			}
			bodies.sweep(aliveBodies);

			const aliveBolts = new Set<number>();
			for (const bolt of state.bolts) {
				aliveBolts.add(bolt.id);
				place(
					bolts.acquire(
						bolt.id,
						() => new THREE.Mesh(boltGeometry, boltMaterial)
					),
					bolt.position
				);
			}
			bolts.sweep(aliveBolts);

			const aliveMeteorites = new Set<number>();
			for (const meteorite of state.meteorites) {
				aliveMeteorites.add(meteorite.id);
				const mesh = meteorites.acquire(
					meteorite.id,
					() => new THREE.Mesh(meteoriteGeometry, meteoriteMaterial)
				);
				place(mesh, meteoritePosition(meteorite));
				if (!still)
					mesh.rotation.set(
						meteorite.elapsedMs / 180,
						meteorite.elapsedMs / 240,
						0
					);
				// The ring on the plain closes on the place the meteorite lands.
				const marker = markers.acquire(meteorite.id, () => {
					const ring = new THREE.Mesh(
						markerGeometry,
						new THREE.MeshBasicMaterial({
							color: palette.danger,
							transparent: true,
							side: THREE.DoubleSide,
						})
					);
					ring.rotation.x = -Math.PI / 2;
					return ring;
				});
				place(marker, {
					x: meteorite.target.x,
					y: 0.03,
					z: meteorite.target.z,
				});
				const progress = meteoriteProgress(meteorite);
				marker.scale.setScalar(1.7 - progress * 0.8);
				(marker.material as ThreeTypes.MeshBasicMaterial).opacity =
					0.25 + progress * 0.6;
			}
			meteorites.sweep(aliveMeteorites);
			markers.sweep(aliveMeteorites);

			const aliveBursts = new Set<number>();
			for (const burst of state.bursts) {
				aliveBursts.add(burst.id);
				const mesh = bursts.acquire(burst.id, () => {
					return new THREE.Mesh(
						burstGeometry,
						new THREE.MeshBasicMaterial({
							color:
								burst.kind === 'ore' ? palette.ore : palette.danger,
							transparent: true,
							wireframe: true,
						})
					);
				});
				place(mesh, burst.position);
				const life = burst.ageMs / LUNAR_BURST_LIFE_MS;
				mesh.scale.setScalar(still ? 1 : 0.5 + life * 1.4);
				(mesh.material as ThreeTypes.MeshBasicMaterial).opacity = still
					? 0.6
					: Math.max(0, 1 - life);
			}
			bursts.sweep(aliveBursts);

			renderer.render(scene, camera);
		},
		release(): void {
			for (const pool of [bodies, bolts, meteorites, markers, bursts])
				pool.release();
			scene.remove(rover, ground, stars);
			for (const geometry of [
				bodyGeometry,
				wheelGeometry,
				mastGeometry,
				cannonGeometry,
				oreGeometry,
				boulderGeometry,
				meteoriteGeometry,
				markerGeometry,
				boltGeometry,
				burstGeometry,
				groundGeometry,
				starGeometry,
			])
				geometry.dispose();
			for (const material of [
				bodyMaterial,
				wheelMaterial,
				oreMaterial,
				boulderMaterial,
				meteoriteMaterial,
				boltMaterial,
				groundMaterial,
				starMaterial,
			])
				material.dispose();
			gridTexture.dispose();
			renderer.dispose();
			releaseWebglContext(canvas);
		},
	};
}

/**
 * Gives the drawing buffer and the context of a canvas back to the browser.
 *
 * Disposing the renderer drops its own state and leaves the context alive
 * until the garbage collector reaches it, and a browser caps how many live
 * contexts a page may hold. Losing the context returns the GPU resources
 * and a zero-sized canvas allocates nothing.
 */
function releaseWebglContext(canvas: HTMLCanvasElement): void {
	try {
		const context =
			canvas.getContext('webgl2') ?? canvas.getContext('webgl');
		context?.getExtension('WEBGL_lose_context')?.loseContext();
	} catch {
		/* A canvas that refuses its context is already released. */
	}
	canvas.width = 0;
	canvas.height = 0;
}

/**
 * Builds the surface of a machine that cannot give the game a WebGL context.
 *
 * The world is the same world and the camera is the same camera: the points
 * are projected with the projection of the model and painted on a canvas,
 * so the game stays playable and readable where the renderer cannot be
 * created. The stage publishes which surface it is painting with, because
 * a projection painted by hand is not a rendered 3D scene.
 */
export function createProjectionSurface(
	canvas: HTMLCanvasElement
): ILunarSurface {
	const palette = readPalette();
	const context = canvas.getContext('2d');
	let width = 1;
	let height = 1;
	let aspect = 1;

	/** Paints a sphere of the world as the circle the camera sees. */
	function disc(camera: ILunarCamera, sphere: IPaintedSphere): void {
		if (!context) return;
		const projected = projectPoint(sphere.position, camera);
		if (!projected.visible) return;
		const size = (sphere.radius / projected.depth) * (height / 2) * 1.9;
		if (size <= 0.4) return;
		context.beginPath();
		context.arc(
			projected.x * width,
			projected.y * height,
			size,
			0,
			Math.PI * 2
		);
		context.fillStyle = sphere.colour;
		context.fill();
	}

	/** Paints a line of the plain between two points of the world. */
	function line(camera: ILunarCamera, segment: ILunarSegment): void {
		if (!context) return;
		const start = projectPoint(segment.from, camera);
		const end = projectPoint(segment.to, camera);
		if (!start.visible || !end.visible) return;
		context.beginPath();
		context.moveTo(start.x * width, start.y * height);
		context.lineTo(end.x * width, end.y * height);
		context.stroke();
	}

	return {
		kind: 'projection',
		resize(nextWidth: number, nextHeight: number): void {
			width = Math.max(1, Math.round(nextWidth));
			height = Math.max(1, Math.round(nextHeight));
			aspect = width / height;
			canvas.width = width;
			canvas.height = height;
		},
		paint(state: ILunarRoverState, still: boolean): void {
			if (!context) return;
			const camera = lunarCamera(state, { aspect, still });
			context.fillStyle = palette.backdrop;
			context.fillRect(0, 0, width, height);

			// The plain: the lines of the grid, drawn where the camera sees them.
			context.strokeStyle = palette.grid;
			context.globalAlpha = 0.28;
			context.lineWidth = 1;
			for (let across = -24; across <= 24; across += 6)
				line(camera, {
					from: { x: across, y: 0, z: 6 },
					to: { x: across, y: 0, z: -60 },
				});
			for (let along = -60; along <= 6; along += 6)
				line(camera, {
					from: { x: -24, y: 0, z: along },
					to: { x: 24, y: 0, z: along },
				});
			context.globalAlpha = 1;

			// Everything that stands on the plain, far to near.
			const painter: Array<{
				readonly depth: number;
				readonly draw: () => void;
			}> = [];
			for (const body of state.bodies) {
				painter.push({
					depth: projectPoint(body.position, camera).depth,
					draw: () =>
						disc(camera, {
							position: {
								x: body.position.x,
								y: bodyHeight(body.kind),
								z: body.position.z,
							},
							radius:
								body.kind === 'ore'
									? LUNAR_ORE_RADIUS
									: LUNAR_BOULDER_RADIUS,
							colour:
								body.kind === 'ore' ? palette.ore : palette.danger,
						}),
				});
			}
			for (const meteorite of state.meteorites) {
				const position = meteoritePosition(meteorite);
				painter.push({
					depth: projectPoint(position, camera).depth,
					draw: () => {
						disc(camera, {
							position: {
								x: meteorite.target.x,
								y: 0,
								z: meteorite.target.z,
							},
							radius: 1.1,
							colour: palette.danger,
						});
						disc(camera, {
							position,
							radius: LUNAR_METEORITE_RADIUS,
							colour: palette.danger,
						});
					},
				});
			}
			for (const bolt of state.bolts) {
				painter.push({
					depth: projectPoint(bolt.position, camera).depth,
					draw: () =>
						disc(camera, {
							position: bolt.position,
							radius: LUNAR_BOLT_RADIUS,
							colour: palette.light,
						}),
				});
			}
			painter.push({
				depth: projectPoint(state.rover, camera).depth,
				draw: () =>
					disc(camera, {
						position: state.rover,
						radius: LUNAR_ROVER_RADIUS,
						colour: palette.figure,
					}),
			});
			painter.sort((left, right) => right.depth - left.depth);
			for (const entry of painter) entry.draw();

			for (const burst of state.bursts) {
				disc(camera, {
					position: burst.position,
					radius: 0.9,
					colour: palette.light,
				});
			}
		},
		release(): void {
			canvas.width = 0;
			canvas.height = 0;
		},
	};
}
