import {
	afterNextRender,
	ChangeDetectionStrategy,
	Component,
	effect,
	type ElementRef,
	input,
	signal,
	viewChild,
} from '@angular/core';
import { TranslatePipe } from '../../../../lang/translate.pipe';
import { TechTileBase } from '../tech-tile.directive';
import { TechTileStatusComponent } from '../tech-tile-status.component';
import { readTechLabPalette } from '../tech-lab.theme';

type IGameState = 'ready' | 'running' | 'over';

@Component({
	selector: 'app-phaser-2d-tile',
	imports: [TranslatePipe, TechTileStatusComponent],
	template: `
		<div class="tech-tile">
			<div class="tech-tile__viewport">
				<div
					#host
					class="tech-tile__canvas-host"></div>
				<app-tech-tile-status
					[status]="status()"
					[library]="library"
					[reason]="failure()"
					(retry)="retry()" />
			</div>
			<div class="tech-tile__controls">
				<div class="tech-tile__hud">
					<span>
						{{ 'pages.demos.techLabScore' | translate }}:
						{{ score() }}
					</span>
					<span>
						{{ 'pages.demos.techLabLives' | translate }}:
						{{ lives() }}
					</span>
				</div>
				<button
					type="button"
					(click)="start()">
					{{
						(state() === 'running'
							? 'pages.demos.techLabRestart'
							: 'pages.demos.techLabStart'
						) | translate
					}}
				</button>
				<p class="tech-tile__hint">
					{{ 'pages.demos.techLabHintMove' | translate }}
				</p>
			</div>
		</div>
	`,
	styleUrl: '../tech-tile.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Phaser2dTileComponent extends TechTileBase {
	readonly resetToken = input.required<number>();
	/** The library this tile demonstrates. */
	readonly library = 'Phaser 2D';
	readonly score = signal(0);
	readonly lives = signal(3);
	readonly state = signal<IGameState>('ready');

	private readonly _host = viewChild<ElementRef<HTMLDivElement>>('host');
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

	/** Boots the library again after a failure. */
	retry(): void {
		this.status.set('loading');
		void this._boot();
	}

	private async _boot(): Promise<void> {
		const host = this._host()?.nativeElement;
		if (!host) return;
		try {
			const module = await import('phaser');
			if (this.destroyed) return;
			const phaser = module.default ?? module;
			const palette = readTechLabPalette(host);
			const width = 640;
			const height = 360;

			class CatchScene extends phaser.Scene {
				private _player?: Phaser.GameObjects.Rectangle;
				private _orbs: Phaser.GameObjects.Arc[] = [];
				private _cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
				private _keyA?: Phaser.Input.Keyboard.Key;
				private _keyD?: Phaser.Input.Keyboard.Key;
				private _pointerX?: number;
				private _spawnAt = 0;
				private _running = false;

				constructor() {
					super('catch');
				}

				create(): void {
					this._player = this.add.rectangle(
						width / 2,
						height - 26,
						96,
						16,
						0x32c8ff
					);
					this._cursors = this.input.keyboard?.createCursorKeys();
					this._keyA = this.input.keyboard?.addKey(
						phaser.Input.Keyboard.KeyCodes.A
					);
					this._keyD = this.input.keyboard?.addKey(
						phaser.Input.Keyboard.KeyCodes.D
					);
					this.input.on(
						'pointermove',
						(pointer: Phaser.Input.Pointer) => {
							this._pointerX = pointer.x;
						}
					);
				}

				begin(): void {
					this._orbs.forEach((orb) => orb.destroy());
					this._orbs = [];
					this._running = true;
					this._spawnAt = 0;
					owner.score.set(0);
					owner.lives.set(3);
					owner.state.set('running');
				}

				override update(time: number, delta: number): void {
					if (!this._running || !this._player) return;
					const speed = 0.32 * delta;
					if (this._cursors?.left.isDown || this._keyA?.isDown)
						this._player.x -= speed;
					if (this._cursors?.right.isDown || this._keyD?.isDown)
						this._player.x += speed;
					if (this._pointerX !== undefined)
						this._player.x = this._pointerX;
					this._player.x = phaser.Math.Clamp(
						this._player.x,
						48,
						width - 48
					);

					if (time > this._spawnAt) {
						this._spawnAt = time + 680;
						this._orbs.push(
							this.add.circle(
								phaser.Math.Between(40, width - 40),
								-12,
								11,
								0xb9ef73
							)
						);
					}

					const bounds = this._player.getBounds();
					this._orbs = this._orbs.filter((orb) => {
						orb.y += 0.2 * delta;
						if (
							phaser.Geom.Intersects.RectangleToRectangle(
								bounds,
								orb.getBounds()
							)
						) {
							orb.destroy();
							owner.score.update((value) => value + 1);
							return false;
						}
						if (orb.y > height + 12) {
							orb.destroy();
							const lives = owner.lives() - 1;
							owner.lives.set(lives);
							if (lives <= 0) {
								this._running = false;
								owner.state.set('over');
							}
							return false;
						}
						return true;
					});
				}
			}

			const owner = this;
			const scene = new CatchScene();
			const game = new phaser.Game({
				type: phaser.AUTO,
				parent: host,
				width,
				height,
				backgroundColor: palette.surface,
				scale: {
					mode: phaser.Scale.FIT,
					autoCenter: phaser.Scale.CENTER_BOTH,
				},
				scene: [scene],
			});
			this._start = (): void => scene.begin();
			this.track(() => game.destroy(true));
			this.markReady();
		} catch (reason) {
			if (this.destroyed) return;
			this.markFailed(reason);
		}
	}
}
