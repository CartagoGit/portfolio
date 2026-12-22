import type * as Phaser from 'phaser';
import {
	BLOCK_TEXTURE,
	GROUND_TEXTURE,
	HERO_TEXTURE,
	type IPhaser2dPalette,
	type IPhaser2dTextures,
	ORB_TEXTURE,
	paintTexture,
	SHIP_TEXTURE,
	SHOT_TEXTURE,
	SPARK_TEXTURE,
	TARGET_TEXTURE,
} from './phaser-2d-textures.model';

/** What a scene reports to the tile while it plays. */
export interface IPhaser2dSceneHost {
	/** The score the tile shows. */
	score(): number;
	/** The lives the tile shows. */
	lives(): number;
	setScore(value: number): void;
	setLives(value: number): void;
	state(value: 'ready' | 'running' | 'over'): void;
}

/** A scene the tile can start. */
export interface IPhaser2dScene extends Phaser.Scene {
	/** Starts the game over. */
	begin(): void;
}

/** The textures every game draws with. */
export function paintAll(
	textures: IPhaser2dTextures,
	palette: IPhaser2dPalette,
): void {
	paintTexture({ textures, shape: {
		name: ORB_TEXTURE,
		width: 48,
		height: 48,
		body: (context) => {
			const gradient = context.createRadialGradient(24, 24, 2, 24, 24, 24);
			gradient.addColorStop(0, '#ffffff');
			gradient.addColorStop(0.35, palette.lime);
			gradient.addColorStop(1, 'rgba(185, 239, 115, 0)');
			context.fillStyle = gradient;
			context.beginPath();
			context.arc(24, 24, 22, 0, Math.PI * 2);
			context.fill();
		},
	}});

	paintTexture({ textures, shape: {
		name: SHIP_TEXTURE,
		width: 96,
		height: 96,
		body: (context) => {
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
			context.fillStyle = palette.surface;
			context.beginPath();
			context.moveTo(48, 22);
			context.lineTo(55, 44);
			context.lineTo(48, 40);
			context.lineTo(41, 44);
			context.closePath();
			context.fill();
			context.fillStyle = palette.lime;
			context.beginPath();
			context.ellipse(48, 74, 9, 5, 0, 0, Math.PI * 2);
			context.fill();
		},
	}});

	paintTexture({ textures, shape: {
		name: SPARK_TEXTURE,
		width: 24,
		height: 24,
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
	}});

	paintTexture({ textures, shape: {
		name: GROUND_TEXTURE,
		width: 64,
		height: 52,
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
	}});

	paintTexture({ textures, shape: {
		name: BLOCK_TEXTURE,
		width: 48,
		height: 48,
		body: (context) => {
			context.fillStyle = palette.surface2;
			context.fillRect(4, 10, 40, 38);
			context.fillStyle = palette.cyan;
			context.globalAlpha = 0.55;
			context.fillRect(4, 10, 40, 3);
			context.globalAlpha = 0.22;
			context.fillRect(10, 18, 8, 6);
			context.fillRect(26, 18, 8, 6);
			context.fillRect(10, 30, 8, 6);
			context.fillRect(26, 30, 8, 6);
			context.globalAlpha = 1;
		},
	}});

	paintTexture({ textures, shape: {
		name: HERO_TEXTURE,
		width: 48,
		height: 48,
		body: (context) => {
			context.fillStyle = palette.lime;
			context.beginPath();
			context.arc(24, 13, 8, 0, Math.PI * 2);
			context.fill();
			context.fillRect(19, 21, 10, 14);
			context.fillStyle = palette.cyan;
			context.fillRect(12, 22, 7, 4);
			context.fillRect(29, 22, 7, 4);
			context.fillStyle = palette.ink;
			context.fillRect(19, 35, 4, 12);
			context.fillRect(25, 35, 4, 12);
		},
	}});

	paintTexture({ textures, shape: {
		name: TARGET_TEXTURE,
		width: 64,
		height: 64,
		body: (context) => {
			for (const [radius, colour] of [
				[28, palette.coral],
				[19, palette.surface],
				[10, palette.coral],
			] as const) {
				context.fillStyle = colour;
				context.beginPath();
				context.arc(32, 32, radius, 0, Math.PI * 2);
				context.fill();
			}
		},
	}});

	paintTexture({ textures, shape: {
		name: SHOT_TEXTURE,
		width: 16,
		height: 16,
		body: (context) => {
			context.fillStyle = palette.cyan;
			context.beginPath();
			context.arc(8, 8, 6, 0, Math.PI * 2);
			context.fill();
			context.fillStyle = '#ffffff';
			context.beginPath();
			context.arc(8, 8, 3, 0, Math.PI * 2);
			context.fill();
		},
	}});
}

/**
 * The catch: the ship moves and the orbs fall.
 *
 * The orbs burst into particles when they are caught, and the ship shakes when
 * one is missed.
 */
export function createCatchScene(
	phaser: typeof Phaser,
	options: { palette: IPhaser2dPalette; host: IPhaser2dSceneHost },
): IPhaser2dScene {
	const { palette, host } = options;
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
			paintAll(this.textures, palette);
			const bounds = this.scale.gameSize;
			this._ground = this.add
				.tileSprite(0, bounds.height - 26, bounds.width, 52, GROUND_TEXTURE)
				.setOrigin(0, 0.5)
				.setDepth(0);
			this._player = this.add
				.sprite(bounds.width / 2, bounds.height - 62, SHIP_TEXTURE)
				.setScale(0.72)
				.setDepth(3);
			this._cursors = this.input.keyboard?.createCursorKeys();
			this._keyA = this.input.keyboard?.addKey(
				phaser.Input.Keyboard.KeyCodes.A,
			);
			this._keyD = this.input.keyboard?.addKey(
				phaser.Input.Keyboard.KeyCodes.D,
			);
			this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
				this._pointerX = pointer.x;
			});
			this.scale.on('resize', (size: Phaser.Structs.Size) => {
				this._ground
					?.setPosition(0, size.height - 26)
					.setSize(size.width, 52);
				const player = this._player;
				if (!player) return;
				player.setPosition(
					phaser.Math.Clamp(player.x, 36, size.width - 36),
					size.height - 62,
				);
			});
		}

		/** Starts the game over. */
		begin(): void {
			this._orbs.forEach((orb) => orb.destroy());
			this._orbs = [];
			this._running = true;
			this._spawnAt = 0;
			host.setScore(0);
			host.setLives(3);
			host.state('running');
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
			if (this._pointerX !== undefined) this._player.x = this._pointerX;
			this._player.x = phaser.Math.Clamp(
				this._player.x,
				36,
				bounds.width - 36,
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
							ORB_TEXTURE,
						)
						.setScale(0.8),
				);
			}

			const playerBounds = this._player.getBounds();
			this._orbs = this._orbs.filter((orb) => {
				orb.y += 0.2 * delta;
				orb.rotation += 0.004 * delta;
				if (
					phaser.Geom.Intersects.RectangleToRectangle(
						playerBounds,
						orb.getBounds(),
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

		private _catch(orb: Phaser.GameObjects.Image): void {
			orb.destroy();
			host.setScore(host.score() + 1);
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
			const emitter = this.add.particles(orb.x, orb.y, SPARK_TEXTURE, {
				speed: { min: 40, max: 150 },
				angle: { min: 0, max: 360 },
				scale: { start: 0.8, end: 0 },
				alpha: { start: 1, end: 0 },
				lifespan: 520,
				quantity: 10,
				emitting: false,
			});
			emitter.setDepth(4);
			emitter.explode(10);
			this.time.delayedCall(620, () => emitter.destroy());
		}

		private _miss(): void {
			host.setLives(host.lives() - 1);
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
			if (host.lives() <= 0) {
				this._running = false;
				host.state('over');
			}
		}
	}
	return new CatchScene();
}

/**
 * The dodge: the blocks come and the runner jumps over them.
 *
 * The score is the distance survived, which is the one number a runner can
 * improve without knowing anything else.
 */
export function createDodgeScene(
	phaser: typeof Phaser,
	options: { palette: IPhaser2dPalette; host: IPhaser2dSceneHost },
): IPhaser2dScene {
	const { palette, host } = options;
	class DodgeScene extends phaser.Scene {
		private _hero?: Phaser.GameObjects.Image;
		private _blocks: Phaser.GameObjects.Image[] = [];
		private _cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
		private _keySpace?: Phaser.Input.Keyboard.Key;
		private _pointerY?: number;
		private _spawnAt = 0;
		private _running = false;
		private _jumping = false;
		private _ground?: Phaser.GameObjects.TileSprite;
		private _distance = 0;

		constructor() {
			super('dodge');
		}

		create(): void {
			paintAll(this.textures, palette);
			const bounds = this.scale.gameSize;
			this._ground = this.add
				.tileSprite(0, bounds.height - 26, bounds.width, 52, GROUND_TEXTURE)
				.setOrigin(0, 0.5)
				.setDepth(0);
			this._hero = this.add
				.image(72, bounds.height - 62, HERO_TEXTURE)
				.setScale(0.9)
				.setDepth(3);
			this._cursors = this.input.keyboard?.createCursorKeys();
			this._keySpace = this.input.keyboard?.addKey(
				phaser.Input.Keyboard.KeyCodes.SPACE,
			);
			this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
				this._pointerY = pointer.y;
			});
			this.input.on('pointerdown', () => this._jump());
			this.scale.on('resize', (size: Phaser.Structs.Size) => {
				this._ground
					?.setPosition(0, size.height - 26)
					.setSize(size.width, 52);
				this._hero?.setY(size.height - 62);
			});
		}

		begin(): void {
			this._blocks.forEach((block) => block.destroy());
			this._blocks = [];
			this._running = true;
			this._jumping = false;
			this._spawnAt = 0;
			this._distance = 0;
			host.setScore(0);
			host.setLives(3);
			host.state('running');
		}

		override update(time: number, delta: number): void {
			if (!this._running || !this._hero) return;
			const bounds = this.scale.gameSize;
			const floor = bounds.height - 62;

			// The jump: the space bar, the up arrow, or the pointer.
			const wantsJump =
				this._keySpace?.isDown ||
				this._cursors?.up.isDown ||
				(this._pointerY !== undefined && this._pointerY < bounds.height * 0.7);
			if (wantsJump && !this._jumping) this._jump();
			if (this._pointerY !== undefined && !this._jumping)
				this._hero.setY(phaser.Math.Clamp(this._pointerY, 40, floor));

			const ground = this._ground;
			if (ground) ground.tilePositionX += 0.2 * delta;
			this._distance += 0.06 * delta;
			host.setScore(Math.floor(this._distance));

			if (time > this._spawnAt) {
				this._spawnAt = time + 900;
				this._blocks.push(
					this.add
						.image(bounds.width + 40, floor, BLOCK_TEXTURE)
						.setScale(0.9),
				);
			}

			const heroBounds = this._hero.getBounds();
			this._blocks = this._blocks.filter((block) => {
				block.x -= 0.28 * delta;
				if (
					phaser.Geom.Intersects.RectangleToRectangle(
						heroBounds,
						block.getBounds(),
					)
				) {
					this._hit();
					return false;
				}
				return block.x > -60;
			});
		}

		private _jump(): void {
			if (this._jumping || !this._hero) return;
			this._jumping = true;
			const hero = this._hero;
			this.tweens.add({
				targets: hero,
				y: hero.y - 96,
				duration: 300,
				yoyo: true,
				ease: 'quadratic.out',
				onComplete: () => {
					this._jumping = false;
				},
			});
		}

		private _hit(): void {
			host.setLives(host.lives() - 1);
			this.cameras.main.shake(200, 0.01);
			const hero = this._hero;
			if (hero) {
				this.tweens.add({
					targets: hero,
					alpha: 0.35,
					duration: 140,
					yoyo: true,
					repeat: 2,
				});
			}
			if (host.lives() <= 0) {
				this._running = false;
				host.state('over');
			}
		}
	}
	return new DodgeScene();
}

/**
 * The shoot: the targets come at the ship and the visitor fires at them.
 *
 * The gun follows the pointer, and a click or the space bar fires.
 */
export function createShootScene(
	phaser: typeof Phaser,
	options: { palette: IPhaser2dPalette; host: IPhaser2dSceneHost },
): IPhaser2dScene {
	const { palette, host } = options;
	class ShootScene extends phaser.Scene {
		private _ship?: Phaser.GameObjects.Sprite;
		private _targets: Phaser.GameObjects.Image[] = [];
		private _shots: Phaser.GameObjects.Image[] = [];
		private _spawnAt = 0;
		private _running = false;
		private _ground?: Phaser.GameObjects.TileSprite;
		private _pointerX?: number;
		private _cooldown = 0;

		constructor() {
			super('shoot');
		}

		create(): void {
			paintAll(this.textures, palette);
			const bounds = this.scale.gameSize;
			this._ground = this.add
				.tileSprite(0, bounds.height - 26, bounds.width, 52, GROUND_TEXTURE)
				.setOrigin(0, 0.5)
				.setDepth(0);
			this._ship = this.add
				.sprite(bounds.width / 2, bounds.height - 62, SHIP_TEXTURE)
				.setScale(0.72)
				.setDepth(3);
			this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
				this._pointerX = pointer.x;
			});
			this.input.on('pointerdown', () => this._fire());
			const space = this.input.keyboard?.addKey(
				phaser.Input.Keyboard.KeyCodes.SPACE,
			);
			if (space) space.on('down', () => this._fire());
			this.scale.on('resize', (size: Phaser.Structs.Size) => {
				this._ground
					?.setPosition(0, size.height - 26)
					.setSize(size.width, 52);
				this._ship?.setY(size.height - 62);
			});
		}

		begin(): void {
			this._targets.forEach((target) => target.destroy());
			this._shots.forEach((shot) => shot.destroy());
			this._targets = [];
			this._shots = [];
			this._running = true;
			this._spawnAt = 0;
			this._cooldown = 0;
			host.setScore(0);
			host.setLives(3);
			host.state('running');
		}

		override update(time: number, delta: number): void {
			if (!this._running || !this._ship) return;
			const bounds = this.scale.gameSize;

			// The gun follows the pointer, and the keyboard moves it too.
			if (this._pointerX !== undefined)
				this._ship.x = phaser.Math.Clamp(this._pointerX, 36, bounds.width - 36);
			const cursors = this.input.keyboard?.createCursorKeys();
			if (cursors?.left.isDown) this._ship.x -= 0.3 * delta;
			if (cursors?.right.isDown) this._ship.x += 0.3 * delta;
			this._ship.x = phaser.Math.Clamp(
				this._ship.x,
				36,
				bounds.width - 36,
			);

			const ground = this._ground;
			if (ground) ground.tilePositionX += 0.18 * delta;
			this._cooldown -= delta;

			if (time > this._spawnAt) {
				this._spawnAt = time + 780;
				this._targets.push(
					this.add
						.image(
							phaser.Math.Between(48, bounds.width - 48),
							-30,
							TARGET_TEXTURE,
						)
						.setScale(0.8),
				);
			}

			this._shots = this._shots.filter((shot) => {
				shot.y -= 0.62 * delta;
				return shot.y > -20;
			});
			this._targets = this._targets.filter((target) => {
				target.y += 0.13 * delta;
				target.rotation += 0.003 * delta;
				if (
					this._shots.some((shot) =>
						phaser.Geom.Intersects.RectangleToRectangle(
							shot.getBounds(),
							target.getBounds(),
						),
					)
				) {
					this._hit(target);
					return false;
				}
				if (target.y > bounds.height + 20) {
					this._miss();
					return false;
				}
				return true;
			});
		}

		private _fire(): void {
			if (!this._running || !this._ship || this._cooldown > 0) return;
			this._cooldown = 180;
			const shot = this.add
				.image(this._ship.x, this._ship.y - 26, SHOT_TEXTURE)
				.setDepth(4);
			this._shots.push(shot);
			this.tweens.add({
				targets: this._ship,
				scaleX: 0.62,
				scaleY: 0.8,
				duration: 90,
				yoyo: true,
				ease: 'quadratic.out',
			});
		}

		private _hit(target: Phaser.GameObjects.Image): void {
			target.destroy();
			host.setScore(host.score() + 1);
			const emitter = this.add.particles(target.x, target.y, SPARK_TEXTURE, {
				speed: { min: 60, max: 190 },
				angle: { min: 0, max: 360 },
				scale: { start: 0.9, end: 0 },
				alpha: { start: 1, end: 0 },
				lifespan: 460,
				quantity: 12,
				emitting: false,
			});
			emitter.setDepth(4);
			emitter.explode(12);
			this.time.delayedCall(560, () => emitter.destroy());
		}

		private _miss(): void {
			host.setLives(host.lives() - 1);
			this.cameras.main.shake(180, 0.009);
			if (host.lives() <= 0) {
				this._running = false;
				host.state('over');
			}
		}
	}
	return new ShootScene();
}
