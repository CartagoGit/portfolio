import {
	ChangeDetectionStrategy,
	Component,
	input,
	output,
} from '@angular/core';
import {
	fullscreenMark,
	type IPanelActionKind,
	PANEL_ACTION_MARKS,
	PANEL_ACTION_ORDER,
	toggleMark,
} from './panel-action-marks.constant';

/** One action of the rail. */
export interface IPanelAction {
	/** The kind of the action, and the key its button carries. */
	readonly id: IPanelActionKind;
	/** The name of the action, spoken and printed in the tooltip. */
	readonly label: string;
	/** The 24×24 path data of the mark. */
	readonly paths: readonly string[];
	/** The pressed state of a toggle; null when the action is not a toggle. */
	readonly pressed?: boolean | null;
	/** The state of the action, printed on the button for the stylesheet. */
	readonly state?: string;
}

/** What a panel hands to the rail to build its row of actions. */
export interface IPanelActionOptions {
	/** The action that explains the panel. */
	readonly information?: { readonly label: string; readonly pressed?: boolean | null };
	/** The action that starts and stops the panel. */
	readonly toggle?: {
		readonly label: string;
		readonly runningLabel?: string;
		readonly running: boolean;
	};
	/** The action that resets or restarts the panel. */
	readonly reset?: { readonly label: string };
	/** The action that enters and leaves the isolated surface. */
	readonly fullscreen?: {
		readonly label: string;
		readonly exitLabel?: string;
		readonly active: boolean;
	};
}

/**
 * The canonical row of actions of a focus panel.
 *
 * The order is the one the contract names — information, start and stop,
 * reset, fullscreen — and it never changes with the device: the rail is the
 * same on a desktop and on a 320px phone, only the marks of the fullscreen
 * action swap when the panel is isolated.
 */
export function canonicalPanelActions(
	options: IPanelActionOptions,
): readonly IPanelAction[] {
	const actions: IPanelAction[] = [];
	if (options.information) {
		actions.push({
			id: 'information',
			label: options.information.label,
			paths: PANEL_ACTION_MARKS.information,
			pressed: options.information.pressed ?? null,
		});
	}
	if (options.toggle) {
		actions.push({
			id: 'toggle',
			label: options.toggle.running
				? (options.toggle.runningLabel ?? options.toggle.label)
				: options.toggle.label,
			paths: toggleMark(options.toggle.running),
			pressed: options.toggle.running,
			state: options.toggle.running ? 'running' : 'idle',
		});
	}
	if (options.reset) {
		actions.push({
			id: 'reset',
			label: options.reset.label,
			paths: PANEL_ACTION_MARKS.reset,
		});
	}
	if (options.fullscreen) {
		actions.push({
			id: 'fullscreen',
			label: options.fullscreen.active
				? (options.fullscreen.exitLabel ?? options.fullscreen.label)
				: options.fullscreen.label,
			paths: fullscreenMark(options.fullscreen.active),
			pressed: options.fullscreen.active,
			state: options.fullscreen.active ? 'exit' : 'enter',
		});
	}
	return actions;
}

/**
 * The canonical action rail of a focus panel.
 *
 * The rail is one group of icon buttons in the top-right corner of the panel.
 * Every button is a real button — reachable by keyboard, by pointer and by
 * finger — it carries a tooltip, and it honours the 44px touch floor the
 * device helper defines.
 */
@Component({
	selector: 'app-panel-action-rail',
	template: `
		<div
			class="panel-action-rail"
			role="group"
			[attr.aria-label]="label()"
			data-panel-action-rail>
			@for (action of actions(); track action.id) {
				<button
					type="button"
					class="panel-action-rail__action"
					[attr.data-panel-action]="action.id"
					[attr.data-panel-action-state]="action.state ?? null"
					[attr.data-fullscreen-control]="action.id === 'fullscreen' ? 'panel' : null"
					[attr.aria-label]="action.label"
					[attr.aria-pressed]="action.pressed ?? null"
					[attr.title]="action.label"
					(click)="activate(action, $event)">
					<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
						@for (path of action.paths; track path) {
							<path [attr.d]="path" />
						}
					</svg>
					<span class="panel-action-rail__tip" aria-hidden="true">
						{{ action.label }}
					</span>
				</button>
			}
		</div>
	`,
	styleUrl: './panel-action-rail.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PanelActionRailComponent {
	/** The name of the group of actions, read by a screen reader. */
	readonly label = input('Panel actions');
	/** The actions of the rail, in the canonical order. */
	readonly actions = input.required<readonly IPanelAction[]>();
	/** Emitted when an action is pressed. */
	readonly activated = output<IPanelAction>();

	/** The canonical order, exposed so a panel can assert it. */
	readonly order = PANEL_ACTION_ORDER;

	activate(action: IPanelAction, event: MouseEvent): void {
		event.stopPropagation();
		this.activated.emit(action);
	}
}
