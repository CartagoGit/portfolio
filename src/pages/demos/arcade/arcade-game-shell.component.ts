import {
	ChangeDetectionStrategy,
	Component,
	input,
	output,
} from '@angular/core';
import { TranslatePipe } from '../../../lang/translate.pipe';
import type { IArcadeTextKey } from './arcade-copy.translation';
import type { IArcadePhase } from './arcade.types';
import { ArcadeTextPipe } from './arcade-text.pipe';

@Component({
	selector: 'app-arcade-game-shell',
	imports: [ArcadeTextPipe, TranslatePipe],
	templateUrl: './arcade-game-shell.component.html',
	styleUrl: './arcade-game-shell.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ArcadeGameShellComponent {
	readonly titleKey = input.required<IArcadeTextKey>();
	readonly descriptionKey = input.required<IArcadeTextKey>();
	readonly score = input(0);
	readonly lives = input(0);
	readonly livesLabelKey = input<IArcadeTextKey>('lives');
	readonly time = input(0);
	readonly phase = input<IArcadePhase>('ready');
	readonly statusKey = input<IArcadeTextKey>('ready');
	readonly startGame = output<void>();
	readonly resetGame = output<void>();

	start(event: MouseEvent): void {
		this.startGame.emit();
		const shell = (
			event.currentTarget as Element | null
		)?.closest<HTMLElement>('.arcade-game-shell');
		queueMicrotask(() =>
			shell
				?.querySelector<HTMLElement>('[arcade-stage]')
				?.focus({ preventScroll: true })
		);
	}
}
