import {
	ChangeDetectionStrategy,
	Component,
	computed,
	inject,
	type OnDestroy,
	signal,
} from '@angular/core';
import { TranslateService } from '../../../lang/translate.service';
import { TranslatePipe } from '../../../lang/translate.pipe';
import { PanelFullscreenComponent } from '../../../shared/ui/panel-shell/panel-fullscreen.component';
import { PanelFullscreenHost } from '../../../shared/ui/panel-shell/panel-fullscreen-host';
import { PanelShellComponent } from '../../../shared/ui/panel-shell/panel-shell.component';
import {
	type ITabItem,
	TabStripComponent,
} from '../../../shared/ui/tab-strip/tab-strip.component';
import { ColorGameComponent } from './color-game.component';
import { DiceGameComponent } from './dice-game.component';
import { GuessGameComponent } from './guess-game.component';
import { MemoryGameComponent } from './memory-game.component';
import { ReactionGameComponent } from './reaction-game.component';
import { ReflexGameComponent } from './reflex-game.component';
import { RpsGameComponent } from './rps-game.component';
import { TapGameComponent } from './tap-game.component';

type IDemoGameId =
	| 'reflex'
	| 'reaction'
	| 'memory'
	| 'dice'
	| 'rps'
	| 'color'
	| 'tap'
	| 'guess';

@Component({
	selector: 'app-demo-games',
	imports: [
		ColorGameComponent,
		DiceGameComponent,
		GuessGameComponent,
		MemoryGameComponent,
		PanelFullscreenComponent,
		PanelShellComponent,
		ReactionGameComponent,
		ReflexGameComponent,
		RpsGameComponent,
		TapGameComponent,
		TranslatePipe,
		TabStripComponent,
	],
	templateUrl: './demo-games.component.html',
	styleUrl: './demo-games.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { '[class.is-panel-fullscreen]': 'fullscreen()' },
})
export class DemoGamesComponent
	extends PanelFullscreenHost
	implements OnDestroy
{
	private readonly _translate = inject(TranslateService);
	readonly activeGame = signal<IDemoGameId>('reflex');
	readonly transitionAlternate = signal(false);
	readonly transitionDirection = signal(1);
	/** The tab items the shared strip renders. */
	readonly tabItems = computed<readonly ITabItem[]>(() =>
		this.games.map((game) => ({
			id: game.id,
			label: this._translate.instant(game.labelKey),
		}))
	);
	readonly games = [
		{ id: 'reflex' as const, labelKey: 'pages.demos.tabReflex' },
		{ id: 'reaction' as const, labelKey: 'pages.demos.tabReaction' },
		{ id: 'memory' as const, labelKey: 'pages.demos.tabMemory' },
		{ id: 'dice' as const, labelKey: 'pages.demos.tabDice' },
		{ id: 'rps' as const, labelKey: 'pages.demos.tabRps' },
		{ id: 'color' as const, labelKey: 'pages.demos.tabColor' },
		{ id: 'tap' as const, labelKey: 'pages.demos.tabTap' },
		{ id: 'guess' as const, labelKey: 'pages.demos.tabGuess' },
	] as const;

	select(id: IDemoGameId | string): void {
		const next = id as IDemoGameId;
		if (next === this.activeGame()) return;
		const currentIndex = this.games.findIndex(
			(game) => game.id === this.activeGame()
		);
		const nextIndex = this.games.findIndex((game) => game.id === id);
		this.transitionDirection.set(nextIndex >= currentIndex ? 1 : -1);
		this.activeGame.set(next);
		this.transitionAlternate.update((alternate) => !alternate);
	}

	onTabKeydown(event: KeyboardEvent, index: number): void {
		const delta =
			event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
		if (!delta && event.key !== 'Home' && event.key !== 'End') return;
		event.preventDefault();
		const nextIndex =
			event.key === 'Home'
				? 0
				: event.key === 'End'
					? this.games.length - 1
					: (index + delta + this.games.length) % this.games.length;
		const game = this.games[nextIndex];
		if (!game) return;
		const tabs = (
			event.currentTarget as HTMLElement
		).parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]');
		this.select(game.id);
		queueMicrotask(() => tabs?.[nextIndex]?.focus());
	}

	override ngOnDestroy(): void {
		super.ngOnDestroy();
	}
}
