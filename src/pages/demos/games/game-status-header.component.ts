import {
	ChangeDetectionStrategy,
	Component,
	input,
	output,
} from '@angular/core';
import { TranslatePipe } from '../../../lang/translate.pipe';
import type { ICompactGameStat } from './compact-game.contract';

/**
 * The compact games' read-out.
 *
 * The score, the lives, the time and the state sit to the right of the game's
 * title, where the player is already looking, and the start or restart is one
 * icon action at the far right of the same row.
 */
@Component({
	selector: 'app-game-status-header',
	imports: [TranslatePipe],
	template: `
		<output
			class="game-status"
			[attr.aria-label]="label()">
			@for (stat of stats(); track stat.labelKey) {
				<span class="game-status__stat">
					<small>{{ stat.labelKey | translate }}</small>
					<b>
						{{
							stat.valueKey
								? (stat.valueKey | translate)
								: stat.value
						}}
					</b>
				</span>
			}
		</output>
		<button
			type="button"
			class="game-status__action"
			[attr.aria-label]="actionLabel()"
			(click)="restart.emit()">
			<svg
				viewBox="0 0 24 24"
				aria-hidden="true">
				<path d="M4 12a8 8 0 1 0 2.6-5.9M4 4v5h5" />
			</svg>
		</button>
	`,
	styleUrl: './game-status-header.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GameStatusHeaderComponent {
	readonly stats = input.required<readonly ICompactGameStat[]>();
	/** The accessible name of the read-out. */
	readonly label = input('');
	/** The accessible name of the icon action. */
	readonly actionLabel = input('');
	readonly restart = output<void>();
}
