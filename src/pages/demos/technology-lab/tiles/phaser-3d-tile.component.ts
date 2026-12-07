import { afterNextRender, ChangeDetectionStrategy, Component, effect, type ElementRef, input, signal, viewChild } from '@angular/core';
import type * as ThreeTypes from 'three';
import { TranslatePipe } from '../../../../lang/translate.pipe';
import { TechTileBase } from '../tech-tile.directive';
import { readTechLabPalette } from '../tech-lab.theme';

type IGameState = 'ready' | 'running' | 'over';

@Component({
	selector: 'app-phaser-3d-tile',
	imports: [TranslatePipe],
	template: `
		<div class="tech-tile">
			<div class="tech-tile__viewport">
				<canvas #gl class="tech-tile__canvas tech-tile__canvas--below"></canvas>
				<div #hud class="tech-tile__canvas-host"></div>
				@if (loading()) {
					<p class="tech-tile__status">{{ 'pages.demos.techLabLoading' | translate }}</p>
				}
				@if (failed()) {
					<p class="tech-tile__status is-error">{{ 'pages.demos.techLabError' | translate }}</p>
				}
			</div>
			<div class="tech-tile__controls">
				<div class="tech-tile__hud">
					<span>{{ 'pages.demos.techLabScore' | translate }}: {{ score() }}</span>
					<span>{{ 'pages.demos.techLabLives' | translate }}: {{ lives() }}</span>
				</div>
				<button type="button" (click)="start()">
					{{ (state() === 'running' ? 'pages.demos.techLabRestart' : 'pages.demos.techLabStart') | translate }}
				</button>
				<p class="tech-tile__hint">{{ 'pages.demos.techLabHintFly' | translate }}</p>
			</div>
		</div>
	`,
	styleUrl: '../tech-tile.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Phaser3dTileComponent extends TechTileBase {
	readonly resetToken = input.required<number>();
	readonly loading = signal(true);
	readonly failed = signal(false);
	readonly score = signal(0);
	readonly lives = signal(3);
	readonly state = signal<IGameState>('ready');

	private readonly _gl = viewChild<ElementRef<HTMLCanvasElement>>('gl');
	private readonly _hud = viewChild<ElementRef<HTMLDivElement>>('hud');
	private _start?: () => void;

	constructor() {
		super();
		afterNextRender(() => void this._boot());
		effect(() => {
			this.resetToken();
			this.score.set(0);
			this.lives.set(3);
			this.state.set('ready');
		});
	}

	start(): void {
		this._start?.();
	}

	private async _boot(): Promise<void> {
		const canvas = this._gl()?.nativeElement;
		const hud = this._hud()?.nativeElement;
		if (!canvas || !hud) return;
		try {
			const [module, THREE] = await Promise.all([import('phaser'), import('three')]);
			if (this.destroyed) return;
			const phaser = module.default ?? module;
			const palette = readTechLabPalette(canvas);
			const owner = this;
			const width = 640;
			const height = 360;

			/* Real 3D world: camera, projection, lights, ship, bolts and targets. */
			const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
			renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, 2));
			const world = new THREE.Scene();
			const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 120);
			camera.position.set(0, 0.6, 5);
			camera.lookAt(0, 0, -6);
			world.add(new THREE.HemisphereLight(palette.ink, palette.surface, 1.2));
			const sun = new THREE.DirectionalLight(palette.lime, 2);
			sun.position.set(3, 6, 4);
			world.add(sun);

			const ship = new THREE.Mesh(
				new THREE.ConeGeometry(0.45, 1.2, 4),
				new THREE.MeshStandardMaterial({ color: palette.cyan, roughness: 0.3, metalness: 0.6 }),
			);
			ship.rotation.x = -Math.PI / 2;
			world.add(ship);

			const targetGeometry = new THREE.BoxGeometry(1, 1, 1);
			const targetMaterial = new THREE.MeshStandardMaterial({ color: palette.lime, roughness: 0.4 });
			const boltGeometry = new THREE.SphereGeometry(0.14, 8, 8);
			const boltMaterial = new THREE.MeshBasicMaterial({ color: palette.ink });
			const targets: ThreeTypes.Mesh[] = [];
			const bolts: ThreeTypes.Mesh[] = [];

			const clearActors = (): void => {
				for (const mesh of [...targets, ...bolts]) world.remove(mesh);
				targets.length = 0;
				bolts.length = 0;
			};

			class FlightScene extends phaser.Scene {
				private _cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
				private _space?: Phaser.Input.Keyboard.Key;
				private _aimX = 0;
				private _aimY = 0;
				private _spawnAt = 0;
				private _running = false;

				constructor() {
					super('flight');
				}

				create(): void {
					this._cursors = this.input.keyboard?.createCursorKeys();
					this._space = this.input.keyboard?.addKey(phaser.Input.Keyboard.KeyCodes.SPACE);
				}

				/**
				 * Phaser owns the loop, keyboard, state, bolts and collisions; the
				 * pointer is normalised against the real canvas box so the ship
				 * always maps 1:1 to what the visitor sees.
				 */
				aimAt(nx: number, ny: number): void {
					this._aimX = nx * 8 - 4;
					this._aimY = -(ny * 5 - 2.5);
				}

				begin(): void {
					clearActors();
					ship.position.set(0, 0, 0);
					this._running = true;
					this._spawnAt = 0;
					owner.score.set(0);
					owner.lives.set(3);
					owner.state.set('running');
				}

				fire(): void {
					if (!this._running) return;
					const bolt = new THREE.Mesh(boltGeometry, boltMaterial);
					bolt.position.copy(ship.position);
					world.add(bolt);
					bolts.push(bolt);
				}

				override update(time: number, delta: number): void {
					const step = delta / 16.67;
					if (this._cursors?.left.isDown) this._aimX -= 0.09 * step;
					if (this._cursors?.right.isDown) this._aimX += 0.09 * step;
					if (this._cursors?.up.isDown) this._aimY += 0.07 * step;
					if (this._cursors?.down.isDown) this._aimY -= 0.07 * step;
					if (this._space?.isDown && time % 12 < 1) this.fire();
					this._aimX = phaser.Math.Clamp(this._aimX, -3.6, 3.6);
					this._aimY = phaser.Math.Clamp(this._aimY, -2, 2);
					ship.position.x = this._aimX;
					ship.position.y = this._aimY;

					if (this._running && time > this._spawnAt) {
						this._spawnAt = time + 620;
						const mesh = new THREE.Mesh(targetGeometry, targetMaterial);
						mesh.position.set(phaser.Math.Between(-34, 34) / 10, phaser.Math.Between(-20, 20) / 10, -34);
						world.add(mesh);
						targets.push(mesh);
					}

					for (let index = bolts.length - 1; index >= 0; index -= 1) {
						const bolt = bolts[index];
						if (!bolt) continue;
						bolt.position.z -= 0.75 * step;
						const hit = targets.find(
							(target) => target.position.distanceTo(bolt.position) < 1.1,
						);
						if (hit) {
							world.remove(hit);
							targets.splice(targets.indexOf(hit), 1);
							owner.score.update((value) => value + 1);
						}
						if (hit || bolt.position.z < -40) {
							world.remove(bolt);
							bolts.splice(index, 1);
						}
					}

					for (let index = targets.length - 1; index >= 0; index -= 1) {
						const target = targets[index];
						if (!target) continue;
						target.position.z += 0.16 * step;
						target.rotation.x += 0.02 * step;
						target.rotation.y += 0.03 * step;
						if (this._running && target.position.z > -0.6) {
							const close =
								Math.abs(target.position.x - ship.position.x) < 1 &&
								Math.abs(target.position.y - ship.position.y) < 1;
							if (close) {
								const lives = owner.lives() - 1;
								owner.lives.set(lives);
								if (lives <= 0) {
									this._running = false;
									owner.state.set('over');
								}
							}
							world.remove(target);
							targets.splice(index, 1);
						} else if (target.position.z > 6) {
							world.remove(target);
							targets.splice(index, 1);
						}
					}

					renderer.render(world, camera);
				}
			}

			const resize = (): void => {
				const w = canvas.clientWidth || width;
				const h = canvas.clientHeight || height;
				renderer.setSize(w, h, false);
				camera.aspect = w / h;
				camera.updateProjectionMatrix();
			};
			resize();
			const observer = new ResizeObserver(resize);
			observer.observe(canvas);

			const scene = new FlightScene();
			const game = new phaser.Game({
				type: phaser.AUTO,
				parent: hud,
				width,
				height,
				transparent: true,
				// RESIZE keeps the Phaser canvas on exactly the same box as the
				// WebGL canvas, so both layers stay aligned.
				scale: { mode: phaser.Scale.RESIZE },
				scene: [scene],
			});

			/** Normalises a DOM pointer against the visible 3D canvas box. */
			const aimFromEvent = (event: PointerEvent): void => {
				const rect = canvas.getBoundingClientRect();
				if (rect.width === 0 || rect.height === 0) return;
				scene.aimAt(
					(event.clientX - rect.left) / rect.width,
					(event.clientY - rect.top) / rect.height,
				);
			};
			const onPointerMove = (event: PointerEvent): void => aimFromEvent(event);
			const onPointerDown = (event: PointerEvent): void => {
				aimFromEvent(event);
				scene.fire();
			};
			hud.addEventListener('pointermove', onPointerMove);
			hud.addEventListener('pointerdown', onPointerDown);

			this._start = (): void => scene.begin();
			this.track(() => {
				hud.removeEventListener('pointermove', onPointerMove);
				hud.removeEventListener('pointerdown', onPointerDown);
				observer.disconnect();
				game.destroy(true);
				clearActors();
				ship.geometry.dispose();
				(ship.material as { dispose(): void }).dispose();
				targetGeometry.dispose();
				targetMaterial.dispose();
				boltGeometry.dispose();
				boltMaterial.dispose();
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
