import {
	ChangeDetectionStrategy,
	Component,
	computed,
	ElementRef,
	inject,
	input,
	output,
} from '@angular/core';
import { FullscreenCoordinatorService } from '../../core/platform/fullscreen-coordinator.service';
import {
	canonicalPanelActions,
	type IPanelAction,
	PanelActionRailComponent,
} from '../../shared/ui/panel-shell/panel-action-rail.component';

/**
 * The action rail of a laboratory panel.
 *
 * The laboratory keeps the canonical rail of the portfolio — information,
 * start and stop, reset, fullscreen — in the top-right corner of every
 * panel. The rail is drawn once, here, so a panel only has to say what its
 * actions are called and what they do.
 *
 * The fullscreen action is the same button the shared fullscreen directive
 * owns: the rail hands it over, the directive opens and closes the isolated
 * surface, and the panel never shows two fullscreen controls.
 */
@Component({
	selector: 'app-lab-action-rail',
	imports: [PanelActionRailComponent],
	template: `
		<app-panel-action-rail
			[label]="panelLabel()"
			[actions]="actions()"
			(activated)="activate($event)" />
	`,
	styles: `
		:host {
			display: flex;
			justify-content: flex-end;
			width: 100%;
			min-width: 0;
		}
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LabActionRailComponent {
	/** The name of the panel the rail belongs to. */
	readonly panelLabel = input.required<string>();
	/** The label of the information action. */
	readonly informationLabel = input.required<string>();
	/** Whether the explanation of the panel is open. */
	readonly informationOpen = input(true);
	/** The label of the start and stop action; empty leaves the action out. */
	readonly toggleLabel = input('');
	/** The label of the start and stop action while the panel runs. */
	readonly toggleRunningLabel = input('');
	/** Whether the panel is running. */
	readonly running = input(false);
	/** The label of the reset action; empty leaves the action out. */
	readonly resetLabel = input('');
	/** The label of the fullscreen action. */
	readonly fullscreenLabel = input.required<string>();
	/** The label of the fullscreen action while the panel is fullscreen. */
	readonly fullscreenExitLabel = input.required<string>();

	/** Emitted when the information action is pressed. */
	readonly informationToggled = output<void>();
	/** Emitted when the start and stop action is pressed. */
	readonly toggled = output<void>();
	/** Emitted when the reset action is pressed. */
	readonly reset = output<void>();

	private readonly _coordinator = inject(FullscreenCoordinatorService);
	private readonly _element = inject(ElementRef<HTMLElement>);

	/**
	 * True while this panel is the isolated fullscreen surface.
	 *
	 * The rail reads it from the coordinator, so the control and the surface
	 * can never disagree about whether the panel is open.
	 */
	readonly fullscreenActive = computed(() => {
		const active = this._coordinator.active();
		return active !== null && active.contains(this._element.nativeElement);
	});

	/** The actions of the rail, in the canonical order. */
	readonly actions = computed(() =>
		canonicalPanelActions({
			information: {
				label: this.informationLabel(),
				pressed: this.informationOpen(),
			},
			toggle: this.toggleLabel()
				? {
					label: this.toggleLabel(),
					runningLabel: this.toggleRunningLabel() || undefined,
					running: this.running(),
				}
				: undefined,
			reset: this.resetLabel() ? { label: this.resetLabel() } : undefined,
			fullscreen: {
				label: this.fullscreenLabel(),
				exitLabel: this.fullscreenExitLabel(),
				active: this.fullscreenActive(),
			},
		}),
	);

	activate(action: IPanelAction): void {
		switch (action.id) {
			case 'information':
				this.informationToggled.emit();
				break;
			case 'toggle':
				this.toggled.emit();
				break;
			case 'reset':
				this.reset.emit();
				break;
			default:
				break;
		}
	}
}
