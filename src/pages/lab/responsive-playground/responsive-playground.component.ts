import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TranslatePipe } from '../../../lang/translate.pipe';
import { LabFullscreenEvidenceComponent } from '../../../shared/ui/lab-fullscreen-evidence/lab-fullscreen-evidence.component';
import { LabActionRailComponent } from '../lab-action-rail.component';

@Component({
	selector: 'app-responsive-playground',
	imports: [LabActionRailComponent, LabFullscreenEvidenceComponent, TranslatePipe],
	templateUrl: './responsive-playground.component.html',
	styleUrl: './responsive-playground.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResponsivePlaygroundComponent {
	readonly columns = signal(3);
	readonly compact = signal(false);
	/** Whether the explanation of the panel is open. */
	readonly informationOpen = signal(true);
	readonly tiles = [1, 2, 3, 4, 5, 6] as const;

	setColumns(event: Event): void {
		this.columns.set(Number((event.currentTarget as HTMLInputElement).value));
	}

	setCompact(event: Event): void {
		this.compact.set((event.currentTarget as HTMLInputElement).checked);
	}

	/** Switches the compact density on and off. */
	toggle(): void {
		this.compact.update((value) => !value);
	}

	/** Restores the layout the panel was drawn with. */
	reset(): void {
		this.columns.set(3);
		this.compact.set(false);
	}
}
