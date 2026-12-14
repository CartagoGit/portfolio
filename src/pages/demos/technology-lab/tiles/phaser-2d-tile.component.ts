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
import {
	type IPhaser2dGame,
	type IPhaser2dGameId,
	PHASER_2D_GAMES,
} from './phaser-2d-games.model';
import {
	createCatchScene,
	createDodgeScene,
	createShootScene,
	type IPhaser2dSceneHost,
} from './phaser-2d-scenes.helper';

type IGameState = 'ready' | 'running' | 'over';

/**
 * The two-dimensional game tile.
 *
 * The tile used to render into a 640 × 360 canvas inside a frame of
 * 1115 × 348, so it floated in an empty box, and its shapes were flat
 * rectangles and circles: it read as a wireframe of a game rather than
 * as a game.
 *
 * It now shows three games in one engine — catching, dodging and shooting —
 * which is what Phaser's scene manager is for: the same engine, the same
 * textures and the same loop, and a different game when the visitor chooses
 * one. Building three engines would have shown three copies of the library
 * instead of the library itself.
 *
 * The shapes are drawn into textures of their own before the game starts, so
 * the games have a look without depending on a downloaded asset. The catch
 * bursts into particles, the runner jumps over the blocks of a skyline, the
 * targets burst when they are hit, and the ground scrolls to give every scene
 * a speed.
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
						{{ activeGame().scoreKey | translate }}:
						{{ score() }}
					</span>
					<span>
						{{ 'pages.demos.techLabLives' | translate }}:
						{{ lives() }}
					</span>
				</div>
				<div class="tech-tile__choices" role="group" [attr.aria-label]="'pages.demos.techLabGamesAria' | translate">
					@for (game of games; track game.id) {
						<button
							type="button"
							[attr.data-tech-game]="game.id"
							[attr.aria-pressed]="active().id === game.id"
							(click)="select(game)">
							{{ game.labelKey | translate }}
						</button>
					}
				</div>
				<button
					type="button"
					data-tech-action="start"
					(click)="start()">
					{{
						(state() === 'running'
							? 'pages.demos.techLabRestart'
							: 'pages.demos.techLabStart'
						) | translate
					}}
				</button>
				<p class="tech-tile__hint">
					{{ activeGame().hintKey | translate }}
				</p>
			</div>
		</div>
	`,
	styleUrl: '../tech-tile.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Phaser2dTileComponent extends TechTileBase {
	/** The score the tile shows; the scenes read it through the host. */
	readonly score = signal(0);
	/** The lives the tile shows; the scenes read it through the host. */
	readonly lives = signal(3);
	readonly resetToken = input.required<number>();
	/** The library this tile demonstrates. */
	readonly library = 'Phaser 2D';
	readonly state = signal<IGameState>('ready');
	/** The three games the tile shows. */
	readonly games = PHASER_2D_GAMES;
	/** The game the visitor is looking at. */
	readonly active = signal<IPhaser2dGame>(PHASER_2D_GAMES[0]!);
	readonly activeGame = this.active;

	private readonly _host = viewChild<ElementRef<HTMLDivElement>>('host');
	/** Starts the game the visitor has chosen, by its id. */
	private _begin: Record<IPhaser2dGameId, () => void> = {
		catch: () => undefined,
		dodge: () => undefined,
		shoot: () => undefined,
	};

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

	/** Shows another game of the three. */
	select(game: IPhaser2dGame): void {
		if (this.active().id === game.id) return;
		this.active.set(game);
		this.score.set(0);
		this.lives.set(3);
		this.state.set('ready');
	}

	start(): void {
		this._begin[this.active().id]?.();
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
			const theme = readTechLabPalette(host);
			const palette = { ...theme, coral: theme.danger };
			const owner = this;

			const sceneHost: IPhaser2dSceneHost = {
				score: () => owner.score(),
				lives: () => owner.lives(),
				setScore: (value) => owner.score.set(value),
				setLives: (value) => owner.lives.set(value),
				state: (value) => owner.state.set(value),
			};

			const catchScene = createCatchScene(phaser, { palette, host: sceneHost });
			const dodgeScene = createDodgeScene(phaser, { palette, host: sceneHost });
			const shootScene = createShootScene(phaser, { palette, host: sceneHost });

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
				render: { preserveDrawingBuffer: false, antialias: true },
				scene: [catchScene, dodgeScene, shootScene],
			});

			/*
			 * Each game is started by stopping the others and waking its own
			 * scene, which is what the scene manager is for: the engine keeps
			 * running and only one of the three games is in front.
			 */
			this._begin = {
				catch: () => this._play({ game, key: 'catch', scene: catchScene }),
				dodge: () => this._play({ game, key: 'dodge', scene: dodgeScene }),
				shoot: () => this._play({ game, key: 'shoot', scene: shootScene }),
			};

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

	/**
	 * Puts one game in front of the other two.
	 *
	 * The scene manager is asked for the other two to stop and for the chosen
	 * one to start, so the engine never runs two games at once.
	 */
	private _play(target: {
		game: {
			scene: {
				start: (key: string) => unknown;
				stop: (key: string) => unknown;
			};
		};
		key: IPhaser2dGameId;
		scene: { begin: () => void };
	}): void {
		const { game, key, scene } = target;
		for (const other of PHASER_2D_GAMES) {
			if (other.id !== key) game.scene.stop(other.id);
		}
		game.scene.start(key);
		scene.begin();
	}
}
