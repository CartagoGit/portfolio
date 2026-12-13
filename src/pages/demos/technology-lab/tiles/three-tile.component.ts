import {
	afterNextRender,
	ChangeDetectionStrategy,
	Component,
	computed,
	effect,
	type ElementRef,
	inject,
	input,
	signal,
	viewChild,
} from '@angular/core';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type * as Three from 'three';
import type {
	BufferGeometry,
	Material,
	MeshPhysicalMaterial,
	PerspectiveCamera,
	Points,
	Scene,
} from 'three';
import { TranslatePipe } from '../../../../lang/translate.pipe';
import { TranslateService } from '../../../../lang/translate.service';
import {
	type ITabItem,
	TabStripComponent,
} from '../../../../shared/ui/tab-strip/tab-strip.component';
import { releaseCanvas } from '../canvas-release.helper';
import { TechTileBase } from '../tech-tile.directive';
import { TechTileStatusComponent } from '../tech-tile-status.component';
import {
	type ITechLabStage,
	readTechLabStage,
} from '../tech-lab.theme';
import {
	type IThreeFigure,
	type IThreeMaterial,
	type IThreeScene,
	PARTICLE_COUNT,
	PARTICLE_PUSH,
	PARTICLE_RADIUS,
	PARTICLE_REACH,
	PARTICLE_RETURN,
	THREE_FIGURES,
	THREE_MATERIALS,
	THREE_SCENES,
} from './three-scene.model';

/** The Three.js module, once it is loaded. */
type IThreeModule = typeof Three;

type IThreeOrbitControlsConstructor = typeof OrbitControls;

/** What the renderer holds once the library has booted. */
interface IThreeStage {
	readonly showFigure: (figure: IThreeFigure) => void;
	readonly showMaterial: (material: IThreeMaterial) => void;
	readonly showScene: (scene: IThreeScene) => void;
	readonly disturb: (x: number, y: number) => void;
	readonly release: () => void;
}

/**
 * The Three.js demo.
 *
 * Three scenes, one canvas. Figures is the geometry on its own; materials puts
 * a physically based surface on the same geometry, so a mirror, a glass, a
 * clay and a neon figure are four different things the library can do with
 * one shape; particles is a field of nine thousand points that flows on its
 * own and that the pointer pushes aside.
 */
@Component({
	selector: 'app-three-tile',
	imports: [TabStripComponent, TechTileStatusComponent, TranslatePipe],
	template: `
		<div class="tech-tile tech-tile--stage">
			<div class="tech-tile__viewport">
				<canvas
					#canvas
					class="tech-tile__canvas"
					(pointermove)="onPointerMove($event)"
					(pointerleave)="onPointerLeave()"></canvas>
				<app-tech-tile-status
					[status]="status()"
					[library]="library"
					[reason]="failure()"
					(retry)="retry()" />
			</div>
			<div class="tech-tile__controls">
				<div
					class="tech-tile__choices"
					role="group"
					[attr.aria-label]="'pages.demos.techLabThreeScenes' | translate">
					@for (option of sceneItems(); track option.id) {
						<button
							type="button"
							[attr.aria-pressed]="scene() === option.id"
							(click)="selectScene(option.id)">
							{{ option.label }}
						</button>
					}
				</div>
				@if (scene() === 'particles') {
					<p class="tech-tile__hint">
						{{ 'pages.demos.techLabHintParticles' | translate }}
					</p>
				} @else {
					<div
						class="tech-tile__choices"
						role="group"
						[attr.aria-label]="'pages.demos.techLabThreeFigures' | translate">
						@for (option of figureItems(); track option.id) {
							<button
								type="button"
								[attr.aria-pressed]="figure() === option.id"
								(click)="selectFigure(option.id)">
								{{ option.label }}
							</button>
						}
					</div>
					@if (scene() === 'materials') {
						<div
							class="tech-tile__choices"
							role="group"
							[attr.aria-label]="
								'pages.demos.techLabThreeMaterialGroup' | translate
							">
							@for (option of materialItems(); track option.id) {
								<button
									type="button"
									[attr.aria-pressed]="material() === option.id"
									(click)="selectMaterial(option.id)">
									{{ option.label }}
								</button>
							}
						</div>
					}
					<p class="tech-tile__hint">
						{{ 'pages.demos.techLabHintOrbit' | translate }}
					</p>
				}
			</div>
		</div>
	`,
	styleUrl: '../tech-tile.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ThreeTileComponent extends TechTileBase {
	readonly resetToken = input.required<number>();
	/** The library this tile demonstrates. */
	readonly library = 'Three.js';

	readonly scene = signal<IThreeScene>('figures');
	readonly figure = signal<IThreeFigure>('knot');
	readonly material = signal<IThreeMaterial>('metal');

	readonly sceneItems = computed<readonly ITabItem[]>(() =>
		THREE_SCENES.map((entry) => ({
			id: entry.id,
			label: this._translate.instant(entry.labelKey),
		}))
	);
	readonly figureItems = computed<readonly ITabItem[]>(() =>
		THREE_FIGURES.map((figure) => ({
			id: figure.id,
			label: this._translate.instant(figure.labelKey),
		}))
	);
	readonly materialItems = computed(() =>
		THREE_MATERIALS.map((option) => ({
			id: option.id,
			label: this._translate.instant(option.labelKey),
		}))
	);

	private readonly _translate = inject(TranslateService);
	private readonly _canvas =
		viewChild<ElementRef<HTMLCanvasElement>>('canvas');
	private _stage?: IThreeStage;

	constructor() {
		super();
		afterNextRender(() => void this._boot());
		effect(() => {
			this.resetToken();
			this._apply();
		});
	}

	/** Chooses the scene the demo shows. */
	selectScene(id: string): void {
		const scene = id as IThreeScene;
		if (scene === this.scene()) return;
		this.scene.set(scene);
		this._apply();
	}

	/** Chooses the figure the scene shows. */
	selectFigure(id: string): void {
		const figure = id as IThreeFigure;
		if (figure === this.figure()) return;
		this.figure.set(figure);
		this._apply();
	}

	/** Chooses the surface the figure wears. */
	selectMaterial(id: IThreeMaterial): void {
		if (id === this.material()) return;
		this.material.set(id);
		this._apply();
	}

	/** The pointer pushes the particles aside. */
	onPointerMove(event: PointerEvent): void {
		const canvas = this._canvas()?.nativeElement;
		if (!canvas || this.scene() !== 'particles') return;
		const bounds = canvas.getBoundingClientRect();
		this._stage?.disturb(
			(event.clientX - bounds.left) / Math.max(1, bounds.width),
			(event.clientY - bounds.top) / Math.max(1, bounds.height)
		);
	}

	/** The pointer leaves the field alone. */
	onPointerLeave(): void {
		this._stage?.release();
	}

	/** Boots the library again after a failure. */
	retry(): void {
		this.status.set('loading');
		void this._boot();
	}

	private _apply(): void {
		this._stage?.showScene(this.scene());
		if (this.scene() === 'particles') return;
		this._stage?.showFigure(this.figure());
		if (this.scene() === 'materials')
			this._stage?.showMaterial(this.material());
	}

	private async _boot(): Promise<void> {
		const canvas = this._canvas()?.nativeElement;
		if (!canvas) return;
		try {
			const THREE = await import('three');
			const orbitControlsModule =
				await import('three/addons/controls/OrbitControls.js');
			if (this.destroyed) return;
			this._stage = this._buildStage(canvas, {
				three: THREE,
				controls: orbitControlsModule.OrbitControls,
			});
			this._apply();
			this.markReady();
		} catch (reason) {
			if (this.destroyed) return;
			this.markFailed(reason);
		}
	}

	/** Builds the renderer and everything the three scenes share. */
	private _buildStage(
		canvas: HTMLCanvasElement,
		modules: {
			readonly three: IThreeModule;
			readonly controls: IThreeOrbitControlsConstructor;
		}
	): IThreeStage {
		const THREE = modules.three;
		const stage = readTechLabStage();
		const renderer = new THREE.WebGLRenderer({
			canvas,
			antialias: true,
			alpha: false,
			/*
			 * The buffer is not preserved: preserving it copies the whole
			 * drawing buffer on every frame, which is the one cost this tile
			 * does not need. The evidence reads the pixels inside the frame
			 * that drew them.
			 */
			preserveDrawingBuffer: false,
		});
		/*
		 * The buffer is capped to what the panel can show.
		 *
		 * At the display ratio a 1115 x 483 panel drew 2230 x 966 with 4x MSAA,
		 * which is 8.6 million samples a frame for a figure in the middle of an
		 * empty grid, and ten times the work of the globe on the home page. A
		 * panel of this size reads the same at 1.25, and a phone never reaches
		 * the cap at all.
		 */
		renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, 1.25));
		renderer.setClearColor(stage.backdrop, 1);
		renderer.toneMapping = THREE.ACESFilmicToneMapping;

		const scene: Scene = new THREE.Scene();
		const camera: PerspectiveCamera = new THREE.PerspectiveCamera(
			50,
			1,
			0.1,
			100
		);
		camera.position.set(...THREE_FIGURES[0]!.camera);

		const geometries: Record<IThreeFigure, BufferGeometry> = {
			knot: new THREE.TorusKnotGeometry(1, 0.34, 220, 32),
			icosahedron: new THREE.IcosahedronGeometry(1.25, 0),
			torus: new THREE.TorusGeometry(1.1, 0.42, 32, 96),
			dodecahedron: new THREE.DodecahedronGeometry(1.2, 0),
		};
		const surface = this._surface(THREE, stage);
		const mesh = new THREE.Mesh<BufferGeometry, Material>(
			geometries.knot,
			surface.plain
		);
		scene.add(mesh);

		// GridHelper needs solid colours: `--line` carries an alpha channel.
		const grid = new THREE.GridHelper(12, 12, stage.figure, stage.ground);
		grid.position.y = -1.6;
		scene.add(grid);
		scene.add(new THREE.HemisphereLight(stage.light, stage.ground, 1.5));
		const key = new THREE.DirectionalLight(stage.accent, 2.4);
		key.position.set(4, 6, 3);
		scene.add(key);

		const particles = this._particles(THREE, stage);
		scene.add(particles.points);

		const controls = new modules.controls(camera, canvas);
		controls.enableDamping = true;
		controls.enablePan = false;
		controls.minDistance = 2.4;
		controls.maxDistance = 9;

		const resize = (): void => {
			const width = canvas.clientWidth || 1;
			const height = canvas.clientHeight || 1;
			renderer.setSize(width, height, false);
			camera.aspect = width / height;
			camera.updateProjectionMatrix();
		};
		resize();
		const observer = new ResizeObserver(resize);
		observer.observe(canvas);

		let activeScene: IThreeScene = 'figures';
		const spin = { y: THREE_FIGURES[0]!.spin };
		let frame = 0;
		const loop = (): void => {
			/*
			 * A frame nobody is looking at is the whole cost of this tile:
			 * measured in production the page ran at 3 frames per second with
			 * the laboratory scrolled out of view, because this loop was still
			 * drawing a 1115 x 483 buffer. The frame is skipped while the tile
			 * is out of view; the empty callback costs nothing.
			 */
			if (!this.visible()) {
				frame = requestAnimationFrame(loop);
				return;
			}
			if (activeScene === 'particles') {
				particles.step();
			} else {
				mesh.rotation.y += spin.y;
				mesh.rotation.x += spin.y * 0.5;
			}
			controls.update();
			renderer.render(scene, camera);
			frame = requestAnimationFrame(loop);
		};
		frame = requestAnimationFrame(loop);
		this.watchVisibility();

		this.track(() => {
			cancelAnimationFrame(frame);
			observer.disconnect();
			controls.dispose();
			for (const geometry of Object.values(geometries)) geometry.dispose();
			for (const material of Object.values(surface.all)) material.dispose();
			particles.dispose();
			grid.geometry.dispose();
			renderer.dispose();
		});
		/*
		 * Disposing the renderer drops its own state and leaves the context
		 * alive until the garbage collector reaches it, which is why the
		 * laboratory held on to every context a visitor had ever seen. The
		 * context is lost and the backing store zeroed after the renderer is
		 * gone, so the buffer nobody is drawing into is actually returned.
		 */
		this.collect(() => releaseCanvas(renderer.domElement));

		return {
			showScene: (next: IThreeScene): void => {
				activeScene = next;
				mesh.visible = next !== 'particles';
				grid.visible = next !== 'particles';
				particles.points.visible = next === 'particles';
				const figure = THREE_FIGURES[0]!;
				camera.position.set(...figure.camera);
				controls.target.set(0, 0, 0);
				controls.update();
			},
			showFigure: (figure: IThreeFigure): void => {
				const next =
					THREE_FIGURES.find(({ id }) => id === figure) ??
					THREE_FIGURES[0]!;
				mesh.geometry = geometries[figure];
				spin.y = next.spin;
				camera.position.set(...next.camera);
				controls.target.set(0, 0, 0);
				controls.update();
			},
			showMaterial: (id: IThreeMaterial): void => {
				mesh.material = surface.all[id];
			},
			disturb: (x: number, y: number): void => particles.disturb(x, y),
			release: (): void => particles.release(),
		};
	}

	/** The surfaces the figure can wear, one per material. */
	private _surface(
		three: IThreeModule,
		stage: ITechLabStage
	): {
		readonly plain: MeshPhysicalMaterial;
		readonly all: Record<IThreeMaterial, MeshPhysicalMaterial>;
	} {
		const build = (
			color: string,
			options: {
				readonly roughness: number;
				readonly metalness: number;
				readonly transmission: number;
				readonly thickness: number;
				readonly emissive: number;
				readonly wireframe: boolean;
			}
		): MeshPhysicalMaterial =>
			new three.MeshPhysicalMaterial({
				color,
				roughness: options.roughness,
				metalness: options.metalness,
				transmission: options.transmission,
				thickness: options.thickness,
				ior: 1.5,
				emissive: options.emissive > 0 ? stage.accent : '#000000',
				emissiveIntensity: options.emissive,
				wireframe: options.wireframe,
				clearcoat: options.metalness > 0.9 ? 0.4 : 0,
			});

		const plain = build(stage.figure, {
			roughness: 0.26,
			metalness: 0.5,
			transmission: 0,
			thickness: 0,
			emissive: 0,
			wireframe: false,
		});
		const all = Object.fromEntries(
			THREE_MATERIALS.map((option) => [
				option.id,
				build(option.color, {
					roughness: option.roughness,
					metalness: option.metalness,
					transmission: option.transmission,
					thickness: option.thickness,
					emissive: option.emissive,
					wireframe: option.wireframe,
				}),
			])
		) as Record<IThreeMaterial, MeshPhysicalMaterial>;
		return { plain, all };
	}

	/** The particle field: it flows on its own and the pointer pushes it. */
	private _particles(
		three: IThreeModule,
		stage: ReturnType<typeof readTechLabStage>
	): {
		readonly points: Points;
		readonly step: () => void;
		readonly disturb: (x: number, y: number) => void;
		readonly release: () => void;
		readonly dispose: () => void;
	} {
		const positions = new Float32Array(PARTICLE_COUNT * 3);
		const origins = new Float32Array(PARTICLE_COUNT * 3);
		const colours = new Float32Array(PARTICLE_COUNT * 3);
		const figure = new three.Color(stage.figure);
		const accent = new three.Color(stage.accent);
		for (let index = 0; index < PARTICLE_COUNT; index += 1) {
			// A disc of points with a spiral arm, so the field has a shape.
			const radius = PARTICLE_RADIUS * Math.sqrt((index + 1) / PARTICLE_COUNT);
			const angle = index * 2.39996;
			const height = (Math.sin(index * 0.37) * 0.22 * radius) / PARTICLE_RADIUS;
			origins[index * 3] = Math.cos(angle) * radius;
			origins[index * 3 + 1] = height;
			origins[index * 3 + 2] = Math.sin(angle) * radius;
			const mix = radius / PARTICLE_RADIUS;
			colours[index * 3] = figure.r + (accent.r - figure.r) * mix;
			colours[index * 3 + 1] = figure.g + (accent.g - figure.g) * mix;
			colours[index * 3 + 2] = figure.b + (accent.b - figure.b) * mix;
		}
		positions.set(origins);

		const geometry = new three.BufferGeometry();
		geometry.setAttribute(
			'position',
			new three.BufferAttribute(positions, 3)
		);
		geometry.setAttribute('color', new three.BufferAttribute(colours, 3));
		const material = new three.PointsMaterial({
			size: 0.045,
			vertexColors: true,
			transparent: true,
			opacity: 0.9,
			depthWrite: false,
		});
		const points = new three.Points(geometry, material);
		points.visible = false;

		const pointer = { x: 0, y: 0, active: false };
		let turn = 0;
		const step = (): void => {
			turn += 0.0022;
			const cos = Math.cos(turn);
			const sin = Math.sin(turn);
			for (let index = 0; index < PARTICLE_COUNT; index += 1) {
				const offset = index * 3;
				const originX = origins[offset] ?? 0;
				const originZ = origins[offset + 2] ?? 0;
				const targetX = originX * cos - originZ * sin;
				const targetZ = originX * sin + originZ * cos;
				let x = positions[offset] ?? 0;
				let y = positions[offset + 1] ?? 0;
				let z = positions[offset + 2] ?? 0;
				if (pointer.active) {
					const dx = x - pointer.x;
					const dz = z - pointer.y;
					const distance = Math.hypot(dx, dz);
					if (distance < PARTICLE_REACH && distance > 0.0001) {
						const push =
							PARTICLE_PUSH * (1 - distance / PARTICLE_REACH) * 0.08;
						x += (dx / distance) * push;
						z += (dz / distance) * push;
						y += push * 0.4;
					}
				}
				positions[offset] = x + (targetX - x) * PARTICLE_RETURN;
				positions[offset + 1] =
					y + ((origins[offset + 1] ?? 0) - y) * PARTICLE_RETURN;
				positions[offset + 2] = z + (targetZ - z) * PARTICLE_RETURN;
			}
			geometry.attributes['position']!.needsUpdate = true;
		};

		return {
			points,
			step,
			disturb: (x: number, y: number): void => {
				pointer.x = (x - 0.5) * PARTICLE_RADIUS * 2;
				pointer.y = (y - 0.5) * PARTICLE_RADIUS * 2;
				pointer.active = true;
			},
			release: (): void => {
				pointer.active = false;
			},
			dispose: (): void => {
				geometry.dispose();
				material.dispose();
			},
		};
	}
}
