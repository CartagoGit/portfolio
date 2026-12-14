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
import { releaseCanvas } from '../canvas-release.helper';
import { TechTileBase } from '../tech-tile.directive';
import { TechTileStatusComponent } from '../tech-tile-status.component';
import { readTechLabPalette } from '../tech-lab.theme';

type IGameState = 'ready' | 'running' | 'over';

/** The name of every texture the game draws for itself. */
const ORB_TEXTURE = 'game-orb';
const SHIP_TEXTURE = 'game-ship';
const SPARK_TEXTURE = 'game-spark';
const GROUND_TEXTURE = 'game-ground';

/**
 * The game tile.
 *
 * The game used to render into a 640 × 360 canvas inside a frame of
 * 1115 × 348, so it floated in an empty box, and its shapes were flat
 * rectangles and circles: it read as a wireframe of a game rather than
 * as a game.
 *
 * The scene now fills the frame it is given, and the shapes are drawn
 * into textures of their own before the game starts, so the game has a
 * look without depending on a downloaded asset. The catch bursts into
 * particles, the player pops when it catches and shakes when it misses,
 * and the ground scrolls to give the scene a speed.
 */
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
			const owner = this;

			/**
			 * The scene.
			 *
			 * The frame is read on every resize, so the game fills the
			 * box the tile gives it instead of floating inside it.
			 */
			class CatchScene extends phaser.Scene {
				private _player?: Phaser.GameObjects.Sprite;
				private _orbs: Phaser.GameObjects.Image[] = [];
				private _cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
				private _keyA?: Phaser.Input.Keyboard.Key;
				private _keyD?: Phaser.Input.Keyboard.Key;
				private _pointerX?: number;
				private _spawnAt = 0;
				private _running = false;
				private _ground?: Phaser.GameObjects.TileSprite;

				constructor() {
					super('catch');
				}

				create(): void {
					this._paintTextures();
					const bounds = this.scale.gameSize;

					/*
					 * The ground scrolls, so the scene has a speed even
					 * before the visitor plays.
					 */
					this._ground = this.add
						.tileSprite(
							0,
							bounds.height - 26,
							bounds.width,
							52,
							GROUND_TEXTURE
						)
						.setOrigin(0, 0.5)
						.setDepth(0);

					this._player = this.add
						.sprite(bounds.width / 2, bounds.height - 62, SHIP_TEXTURE)
						.setScale(0.72)
						.setDepth(3);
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

					// The frame is read again whenever the tile resizes.
					this.scale.on('resize', (size: Phaser.Structs.Size) => {
						this._ground
							?.setPosition(0, size.height - 26)
							.setSize(size.width, 52);
						const player = this._player;
						if (!player) return;
						player.setPosition(
							phaser.Math.Clamp(player.x, 36, size.width - 36),
							size.height - 62
						);
					});
				}

				/**
				 * The texture set of the game, drawn here.
				 *
				 * The shapes are painted into canvases of their own and
				 * registered as textures, so the game has a look and does
				 * not depend on a downloaded asset to look finished.
				 */
				private _paintTextures(): void {
					const paint = (shape: {
						readonly name: string;
						readonly size: number;
						readonly body: (context: CanvasRenderingContext2D) => void;
					}): void => {
						const texture = this.textures.createCanvas(
							shape.name,
							shape.size,
							shape.size
						);
						if (!texture) return;
						const context = texture.context;
						context.clearRect(0, 0, shape.size, shape.size);
						shape.body(context);
						texture.refresh();
					};

					paint({
						name: ORB_TEXTURE,
						size: 48,
						body: (context) => {
							const gradient = context.createRadialGradient(
								24,
								24,
								2,
								24,
								24,
								24
							);
							gradient.addColorStop(0, '#ffffff');
							gradient.addColorStop(0.35, palette.lime);
							gradient.addColorStop(1, 'rgba(185, 239, 115, 0)');
							context.fillStyle = gradient;
							context.beginPath();
							context.arc(24, 24, 22, 0, Math.PI * 2);
							context.fill();
						},
					});

					paint({
						name: SHIP_TEXTURE,
						size: 96,
						body: (context) => {
							/*
							 * The hull is a shuttle: a solid body with two
							 * swept wings. The cockpit is a small window
							 * near the top, because a large one would
							 * swallow the body and the ship would read as
							 * a dark shape.
							 */
							context.fillStyle = palette.cyan;
							context.beginPath();
							context.moveTo(48, 4);
							context.lineTo(60, 40);
							context.lineTo(92, 88);
							context.lineTo(48, 70);
							context.lineTo(4, 88);
							context.lineTo(36, 40);
							context.closePath();
							context.fill();

							// The window of the cockpit.
							context.fillStyle = palette.surface;
							context.beginPath();
							context.moveTo(48, 22);
							context.lineTo(55, 44);
							context.lineTo(48, 40);
							context.lineTo(41, 44);
							context.closePath();
							context.fill();

							// The light of the engine.
							context.fillStyle = palette.lime;
							context.beginPath();
							context.ellipse(48, 74, 9, 5, 0, 0, Math.PI * 2);
							context.fill();
						},
					});

					paint({
						name: SPARK_TEXTURE,
						size: 24,
						body: (context) => {
							context.fillStyle = '#ffffff';
							context.beginPath();
							context.moveTo(12, 0);
							context.lineTo(15, 9);
							context.lineTo(24, 12);
							context.lineTo(15, 15);
							context.lineTo(12, 24);
							context.lineTo(9, 15);
							context.lineTo(0, 12);
							context.lineTo(9, 9);
							context.closePath();
							context.fill();
						},
					});

					paint({
						name: GROUND_TEXTURE,
						size: 64,
						body: (context) => {
							context.fillStyle = palette.surface2;
							context.fillRect(0, 0, 64, 52);
							context.fillStyle = palette.cyan;
							context.globalAlpha = 0.5;
							context.fillRect(0, 0, 64, 3);
							context.globalAlpha = 0.28;
							context.fillRect(6, 16, 26, 4);
							context.fillRect(38, 28, 20, 4);
							context.globalAlpha = 0.16;
							context.fillRect(14, 38, 34, 3);
							context.globalAlpha = 1;
						},
					});
				}

				begin(): void {
					this._orbs.forEach((orb) => orb.destroy());
					this._orbs = [];
					this._running = true;
					this._spawnAt = 0;
					owner.score.set(0);
					owner.lives.set(3);
					owner.state.set('running');
					const player = this._player;
					if (!player) return;
					this.tweens.add({
						targets: player,
						scaleX: 0.86,
						scaleY: 0.86,
						duration: 220,
						yoyo: true,
						repeat: -1,
						ease: 'sine.inOut',
					});
				}

				override update(time: number, delta: number): void {
					if (!this._running || !this._player) return;
					const bounds = this.scale.gameSize;
					const speed = 0.32 * delta;
					if (this._cursors?.left.isDown || this._keyA?.isDown)
						this._player.x -= speed;
					if (this._cursors?.right.isDown || this._keyD?.isDown)
						this._player.x += speed;
					if (this._pointerX !== undefined)
						this._player.x = this._pointerX;
					this._player.x = phaser.Math.Clamp(
						this._player.x,
						36,
						bounds.width - 36
					);
					const ground = this._ground;
					if (ground) ground.tilePositionX += 0.14 * delta;

					if (time > this._spawnAt) {
						this._spawnAt = time + 620;
						this._orbs.push(
							this.add
								.image(
									phaser.Math.Between(40, bounds.width - 40),
									-18,
									ORB_TEXTURE
								)
								.setScale(0.8)
						);
					}

					const playerBounds = this._player.getBounds();
					this._orbs = this._orbs.filter((orb) => {
						orb.y += 0.2 * delta;
						orb.rotation += 0.004 * delta;
						if (
							phaser.Geom.Intersects.RectangleToRectangle(
								playerBounds,
								orb.getBounds()
							)
						) {
							this._catch(orb);
							return false;
						}
						if (orb.y > bounds.height + 16) {
							this._miss();
							return false;
						}
						return true;
					});
				}

				/** The catch: the orb bursts into particles and the ship pops. */
				private _catch(orb: Phaser.GameObjects.Image): void {
					orb.destroy();
					owner.score.update((value) => value + 1);
					const player = this._player;
					if (player) {
						this.tweens.add({
							targets: player,
							scaleX: 1.02,
							scaleY: 1.02,
							duration: 110,
							yoyo: true,
							ease: 'back.out(2)',
						});
					}
					const emitter = this.add.particles(
						orb.x,
						orb.y,
						SPARK_TEXTURE,
						{
							speed: { min: 40, max: 150 },
							angle: { min: 0, max: 360 },
							scale: { start: 0.8, end: 0 },
							alpha: { start: 1, end: 0 },
							lifespan: 520,
							quantity: 10,
							emitting: false,
						}
					);
					emitter.setDepth(4);
					emitter.explode(10);
					this.time.delayedCall(620, () => emitter.destroy());
				}

				/** The miss: the ship shakes and the scene loses a life. */
				private _miss(): void {
					const lives = owner.lives() - 1;
					owner.lives.set(lives);
					this.cameras.main.shake(180, 0.008);
					const player = this._player;
					if (player) {
						this.tweens.add({
							targets: player,
							alpha: 0.45,
							duration: 120,
							yoyo: true,
							repeat: 2,
						});
					}
					if (lives <= 0) {
						this._running = false;
						owner.state.set('over');
					}
				}
			}

			const scene = new CatchScene();
			const game = new phaser.Game({
				type: phaser.AUTO,
				parent: host,
				width: host.clientWidth || 640,
				height: host.clientHeight || 360,
				backgroundColor: palette.surface,
				scale: {
					mode: phaser.Scale.RESIZE,
					autoCenter: phaser.Scale.CENTER_BOTH,
				},
				/*
				 * The buffer is preserved so the rendered scene can be
				 * captured: without it the canvas is cleared before the
				 * browser reads it, and the evidence of the tile would
				 * be a blank frame.
				 */
				render: { preserveDrawingBuffer: false, antialias: true },
				scene: [scene],
			});
			this._start = (): void => scene.begin();
			this.track(() => game.destroy(true));
			/*
			 * Phaser removes its canvas from the document when the game is
			 * destroyed, but the buffer and the context behind it are the
			 * browser's until the garbage collector reaches them. The release
			 * is registered before the game exists, so a tile destroyed while
			 * the game is still booting runs it too.
			 */
			this.collect(() => releaseCanvas(game.canvas));
			/*
			 * Phaser owns the loop, so the tile puts it to sleep while it is out
			 * of view. A game that keeps stepping for nobody is what made this
			 * route run at 3 frames per second with the laboratory scrolled away.
			 */
			this.watchVisibility((visible) => {
				if (visible) game.loop.wake();
				else game.loop.sleep();
			});
			this.markReady();
		} catch (reason) {
			if (this.destroyed) return;
			this.markFailed(reason);
		}
	}
}
