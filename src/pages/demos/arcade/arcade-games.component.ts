import {
	ChangeDetectionStrategy,
	Component,
	computed,
	inject,
	type OnDestroy,
	signal,
} from '@angular/core';
import { TranslateService } from '../../../lang/translate.service';
import { PanelFullscreenComponent } from '../../../shared/ui/panel-shell/panel-fullscreen.component';
import { PanelFullscreenHost } from '../../../shared/ui/panel-shell/panel-fullscreen-host.directive';
import { PanelShellComponent } from '../../../shared/ui/panel-shell/panel-shell.component';
import {
	type ITabItem,
	TabStripComponent,
} from '../../../shared/ui/tab-strip/tab-strip.component';
import { PanelUtilityComponent } from '../../../shared/ui/panel-shell/panel-utility.component';
import {
	arcadeLocalCopy,
	isArcadeLocalCopyKey,
} from './arcade-copy.translation';
import { ArcadeTextPipe } from './arcade-text.pipe';
import type { IArcadeTab, IArcadeTabId } from './arcade.types';
import { LaneRushGameComponent } from './games/lane-rush-game.component';
import { LunarRoverGameComponent } from './games/lunar-rover-game.component';
import { MazeCollectorGameComponent } from './games/maze-collector-game.component';
import { PenaltyGameComponent } from './games/penalty-game.component';
import { RunnerGameComponent } from './games/runner-game.component';
import { RpgBattleGameComponent } from './games/rpg-battle-game.component';
import { ShooterGameComponent } from './games/shooter-game.component';

const ARCADE_TABS: readonly IArcadeTab[] = [
	{ id: 'runner', labelKey: 'runner' },
	{ id: 'shooter', labelKey: 'shooter' },
	{ id: 'lanes', labelKey: 'lanes' },
	{ id: 'penalty', labelKey: 'penalty' },
	{ id: 'rpg', labelKey: 'rpg' },
	{ id: 'maze', labelKey: 'maze' },
	{ id: 'lunar', labelKey: 'lunarRover' },
];

/** 24×24 path data for the informational arcade chips. */
const GAMEPAD_ICON =
	'M8 8h8a5 5 0 0 1 5 5v3a3 3 0 0 1-5 2l-2-2h-4l-2 2a3 3 0 0 1-5-2v-3a5 5 0 0 1 5-5ZM8 12v4m-2-2h4m7-1h.01m2 2h.01M9 8l1-3h4l1 3';
const KEYBOARD_ICON = 'M3 6h18v12H3zM7 10h2m2 0h2m2 0h2M7 14h2m2 0h6';

@Component({
	selector: 'app-arcade-games',
	imports: [
		ArcadeTextPipe,
		PanelFullscreenComponent,
		PanelShellComponent,
		PanelUtilityComponent,
		LaneRushGameComponent,
		LunarRoverGameComponent,
		MazeCollectorGameComponent,
		PenaltyGameComponent,
		RunnerGameComponent,
		RpgBattleGameComponent,
		ShooterGameComponent,
		TabStripComponent,
	],
	templateUrl: './arcade-games.component.html',
	styleUrl: './arcade-games.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { '[class.is-panel-fullscreen]': 'fullscreen()' },
})
export class ArcadeGamesComponent
	extends PanelFullscreenHost
	implements OnDestroy
{
	private readonly _translate = inject(TranslateService);
	readonly tabs = ARCADE_TABS;
	/** The tab items the shared strip renders. */
	readonly tabItems = computed<readonly ITabItem[]>(() =>
		this.tabs.map((tab, index) => ({
			id: tab.id,
			/*
			 * The seventh game owns its copy inside the arcade, so its label is
			 * read from that copy; the six first games keep reading the corpus.
			 */
			label: isArcadeLocalCopyKey(tab.labelKey)
				? arcadeLocalCopy(this._translate.locale(), tab.labelKey)
				: this._translate.instant(tab.labelKey),
			badge: (index + 1).toString().padStart(2, '0'),
		}))
	);
	readonly activeGame = signal<IArcadeTabId>('runner');
	/** 24×24 path data for the informational arcade chips. */
	readonly GAMEPAD_ICON = GAMEPAD_ICON;
	readonly KEYBOARD_ICON = KEYBOARD_ICON;

	select(id: IArcadeTabId | string): void {
		const next = id as IArcadeTabId;
		if (next === this.activeGame()) return;
		this.activeGame.set(next);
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
					? this.tabs.length - 1
					: (index + delta + this.tabs.length) % this.tabs.length;
		const next = this.tabs[nextIndex];
		if (!next) return;
		const tabs = (
			event.currentTarget as HTMLElement
		).parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]');
		this.select(next.id);
		queueMicrotask(() => tabs?.[nextIndex]?.focus());
	}

	override ngOnDestroy(): void {
		super.ngOnDestroy();
	}
}
