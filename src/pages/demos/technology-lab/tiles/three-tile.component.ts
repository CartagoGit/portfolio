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
import type { BufferGeometry, MeshStandardMaterial } from 'three';
import { TranslatePipe } from '../../../../lang/translate.pipe';
import { TranslateService } from '../../../../lang/translate.service';
import {
	type ITabItem,
	TabStripComponent,
} from '../../../../shared/ui/tab-strip/tab-strip.component';
import { TechTileBase } from '../tech-tile.directive';
import { TechTileStatusComponent } from '../tech-tile-status.component';
import { readTechLabStage } from '../tech-lab.theme';

/** The figures the demo can show, each with its own framing. */
type IThreeFigure = 'knot' | 'icosahedron' | 'torus' | 'dodecahedron';

interface IThreeFigureSpec {
	readonly id: IThreeFigure;
	readonly labelKey: string;
	/** Where the camera stands for this figure. */
	readonly camera: readonly [number, number, number];
	/** How fast the figure turns. */
	readonly spin: number;
}

const THREE_FIGURES: readonly IThreeFigureSpec[] = [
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

/**
 * The Three.js demo.
 *
 * The scene renders on a stage of its own instead of the page background, so
 * the geometry reads in every theme. Inside the same frame the visitor can
 * choose between four figures, each with its own framing, which shows more of
 * the library than a single knot.
 */
@Component({
	selector: 'app-three-tile',
	imports: [TabStripComponent, TechTileStatusComponent, TranslatePipe],
	template: `
		<div class="tech-tile tech-tile--stage">
			<div class="tech-tile__viewport">
				<canvas
					#canvas
					class="tech-tile__canvas"></canvas>
				<app-tech-tile-status
					[status]="status()"
					[library]="library"
					[reason]="failure()"
					(retry)="retry()" />
			</div>
			<div class="tech-tile__controls">
				<app-tab-strip
					class="tech-tile__figure-tabs"
					[tabs]="figureItems()"
					[active]="figure()"
					idPrefix="three-figure"
					(selected)="selectFigure($event)" />
				<p class="tech-tile__hint">
					{{ 'pages.demos.techLabHintOrbit' | translate }}
				</p>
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

	readonly figure = signal<IThreeFigure>('knot');
	readonly figureItems = computed<readonly ITabItem[]>(() =>
		THREE_FIGURES.map((figure) => ({
			id: figure.id,
			label: this._translate.instant(figure.labelKey),
		}))
	);

	private readonly _translate = inject(TranslateService);
	private readonly _canvas =
		viewChild<ElementRef<HTMLCanvasElement>>('canvas');
	private _reset?: () => void;
	private _showFigure?: (figure: IThreeFigure) => void;

	constructor() {
		super();
		afterNextRender(() => void this._boot());
		effect(() => {
			this.resetToken();
			this._reset?.();
		});
	}

	/** Chooses the figure the scene shows. */
	selectFigure(id: string): void {
		const figure = id as IThreeFigure;
		if (figure === this.figure()) return;
		this.figure.set(figure);
		this._showFigure?.(figure);
	}

	/** Boots the library again after a failure. */
	retry(): void {
		this.status.set('loading');
		void this._boot();
	}

	private async _boot(): Promise<void> {
		const canvas = this._canvas()?.nativeElement;
		if (!canvas) return;
		try {
			const THREE = await import('three');
			const orbitControlsModule =
				await import('three/addons/controls/OrbitControls.js');
			if (this.destroyed) return;
			const stage = readTechLabStage();

			const renderer = new THREE.WebGLRenderer({
				canvas,
				antialias: true,
				alpha: false,
				/*
				 * The buffer is preserved so the rendered scene can be
				 * measured: without it the canvas is cleared before the
				 * browser reads it, and the evidence of the tile would be
				 * a blank frame.
				 */
				preserveDrawingBuffer: true,
			});
			renderer.setPixelRatio(
				Math.min(globalThis.devicePixelRatio || 1, 2)
			);
			// The stage owns its background, so the geometry never disappears
			// into the page theme.
			renderer.setClearColor(stage.backdrop, 1);
			const scene = new THREE.Scene();
			const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
			const spec =
				THREE_FIGURES.find(({ id }) => id === this.figure()) ??
				THREE_FIGURES[0]!;
			camera.position.set(...spec.camera);

			const material = new THREE.MeshStandardMaterial({
				color: stage.figure,
				roughness: 0.26,
				metalness: 0.5,
			});
			const accentMaterial = new THREE.MeshStandardMaterial({
				color: stage.accent,
				roughness: 0.34,
				metalness: 0.42,
			});

			const geometries: Record<IThreeFigure, BufferGeometry> = {
				knot: new THREE.TorusKnotGeometry(1, 0.34, 220, 32),
				icosahedron: new THREE.IcosahedronGeometry(1.25, 0),
				torus: new THREE.TorusGeometry(1.1, 0.42, 32, 96),
				dodecahedron: new THREE.DodecahedronGeometry(1.2, 0),
			};
			const mesh = new THREE.Mesh<BufferGeometry, MeshStandardMaterial>(
				geometries.knot,
				material
			);
			scene.add(mesh);

			// GridHelper needs solid colours: `--line` carries an alpha channel.
			const grid = new THREE.GridHelper(
				12,
				12,
				stage.figure,
				stage.ground
			);
			grid.position.y = -1.6;
			scene.add(grid);
			scene.add(
				new THREE.HemisphereLight(stage.light, stage.ground, 1.5)
			);
			const key = new THREE.DirectionalLight(stage.accent, 2.4);
			key.position.set(4, 6, 3);
			scene.add(key);

			const controls = new orbitControlsModule.OrbitControls(
				camera,
				canvas
			);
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

			const spin = { y: spec.spin };
			let frame = 0;
			const loop = (): void => {
				mesh.rotation.y += spin.y;
				mesh.rotation.x += spin.y * 0.5;
				controls.update();
				renderer.render(scene, camera);
				frame = requestAnimationFrame(loop);
			};
			frame = requestAnimationFrame(loop);

			this._showFigure = (figure: IThreeFigure): void => {
				const next =
					THREE_FIGURES.find(({ id }) => id === figure) ??
					THREE_FIGURES[0]!;
				mesh.geometry = geometries[figure];
				mesh.material = figure === 'torus' ? accentMaterial : material;
				spin.y = next.spin;
				camera.position.set(...next.camera);
				controls.target.set(0, 0, 0);
				controls.update();
			};

			this._reset = (): void => {
				const current =
					THREE_FIGURES.find(({ id }) => id === this.figure()) ??
					THREE_FIGURES[0]!;
				mesh.geometry = geometries[current.id];
				mesh.material =
					current.id === 'torus' ? accentMaterial : material;
				spin.y = current.spin;
				camera.position.set(...current.camera);
				controls.target.set(0, 0, 0);
				controls.update();
			};
			this.track(() => {
				cancelAnimationFrame(frame);
				observer.disconnect();
				controls.dispose();
				for (const geometry of Object.values(geometries))
					geometry.dispose();
				material.dispose();
				accentMaterial.dispose();
				grid.geometry.dispose();
				renderer.dispose();
			});
			this.markReady();
		} catch (reason) {
			if (this.destroyed) return;
			this.markFailed(reason);
		}
	}
}
