import { afterNextRender, ChangeDetectionStrategy, Component, effect, type ElementRef, input, signal, viewChild } from '@angular/core';
import { TranslatePipe } from '../../../../lang/translate.pipe';
import { TechTileBase } from '../tech-tile.directive';
import { readTechLabPalette } from '../tech-lab.theme';

@Component({
	selector: 'app-three-tile',
	imports: [TranslatePipe],
	template: `
		<div class="tech-tile">
			<div class="tech-tile__viewport">
				<canvas #canvas class="tech-tile__canvas"></canvas>
				@if (loading()) {
					<p class="tech-tile__status">{{ 'pages.demos.techLabLoading' | translate }}</p>
				}
				@if (failed()) {
					<p class="tech-tile__status is-error">{{ 'pages.demos.techLabError' | translate }}</p>
				}
			</div>
			<div class="tech-tile__controls">
				<p class="tech-tile__hint">{{ 'pages.demos.techLabHintOrbit' | translate }}</p>
			</div>
		</div>
	`,
	styleUrl: '../tech-tile.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ThreeTileComponent extends TechTileBase {
	readonly resetToken = input.required<number>();
	readonly loading = signal(true);
	readonly failed = signal(false);

	private readonly _canvas = viewChild<ElementRef<HTMLCanvasElement>>('canvas');
	private _reset?: () => void;

	constructor() {
		super();
		afterNextRender(() => void this._boot());
		effect(() => {
			this.resetToken();
			this._reset?.();
		});
	}

	private async _boot(): Promise<void> {
		const canvas = this._canvas()?.nativeElement;
		if (!canvas) return;
		try {
			const THREE = await import('three');
			const orbitControlsModule = await import('three/addons/controls/OrbitControls.js');
			if (this.destroyed) return;
			const palette = readTechLabPalette(canvas);

			const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
			renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, 2));
			const scene = new THREE.Scene();
			const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
			camera.position.set(3.2, 2.2, 4.4);

			const knot = new THREE.Mesh(
				new THREE.TorusKnotGeometry(1, 0.34, 220, 32),
				new THREE.MeshStandardMaterial({
					color: palette.cyan,
					roughness: 0.28,
					metalness: 0.55,
				}),
			);
			// GridHelper needs solid colours: `--line` carries an alpha channel.
			const grid = new THREE.GridHelper(12, 12, palette.cyan, palette.surface2);
			grid.position.y = -1.6;
			scene.add(knot, grid);
			scene.add(new THREE.HemisphereLight(palette.ink, palette.surface, 1.15));
			const key = new THREE.DirectionalLight(palette.lime, 2.2);
			key.position.set(4, 6, 3);
			scene.add(key);

			const controls = new orbitControlsModule.OrbitControls(camera, canvas);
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

			const spin = { y: 0.004 };
			let frame = 0;
			const loop = (): void => {
				knot.rotation.y += spin.y;
				knot.rotation.x += spin.y * 0.5;
				controls.update();
				renderer.render(scene, camera);
				frame = requestAnimationFrame(loop);
			};
			frame = requestAnimationFrame(loop);

			this._reset = (): void => {
				camera.position.set(3.2, 2.2, 4.4);
				controls.target.set(0, 0, 0);
				knot.rotation.set(0, 0, 0);
				controls.update();
			};
			this.track(() => {
				cancelAnimationFrame(frame);
				observer.disconnect();
				controls.dispose();
				knot.geometry.dispose();
				(knot.material as { dispose(): void }).dispose();
				grid.geometry.dispose();
				renderer.dispose();
			});
			this.loading.set(false);
		} catch {
			if (this.destroyed) return;
			this.loading.set(false);
			this.failed.set(true);
		}
	}
}
