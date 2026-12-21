import {
	ChangeDetectionStrategy,
	Component,
	computed,
	inject,
	input,
	output,
} from '@angular/core';
import {
	isCompactViewportClass,
	resolveDeviceRailLayout,
} from '../../../core/platform/device-capabilities.helper';
import { PanelDeviceContextService } from './panel-device-context.service';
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
 *
 * The rail also owns the geometry of the device it is drawn on: it resolves
 * the size of its actions, the gap between them and the width it needs, and
 * it publishes the answer on the DOM. The stylesheet draws the published
 * numbers, so the button a finger reaches is exactly the button the device
 * asked for.
 */
@Component({
	selector: 'app-panel-action-rail',
	template: `
		<div
			class="panel-action-rail"
			role="group"
			[attr.aria-label]="label()"
			[attr.data-panel-action-size]="layout().actionTarget"
			[attr.data-panel-action-gap]="layout().actionGap"
			[attr.data-panel-action-count]="layout().actionCount"
			[attr.data-panel-action-required-width]="layout().requiredWidth"
			[attr.data-panel-action-available-width]="layout().availableWidth"
			[attr.data-panel-action-overflow]="layout().overflow ? 'horizontal' : 'none'"
			[attr.data-device-class]="device().viewportClass"
			[attr.data-interaction-mode]="device().interactionMode"
			[attr.data-pointer]="device().pointer"
			[style.--panel-action-size]="sizeVariable()"
			[style.--panel-action-gap]="gapVariable()"
			data-panel-action-rail>
			@for (action of actions(); track action.id; let index = $index) {
				<button
					type="button"
					class="panel-action-rail__action"
					[attr.data-panel-action]="action.id"
					[attr.data-panel-action-state]="action.state ?? null"
					[attr.data-panel-action-box]="boxOf(index)"
					[attr.data-device-alternative]="alternativeOf(action)"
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

	private readonly _device = inject(PanelDeviceContextService);

	/** The canonical order, exposed so a panel can assert it. */
	readonly order = PANEL_ACTION_ORDER;

	/** The device the rail is drawn on. */
	readonly device = computed(() => this._device.capabilities());

	/**
	 * The geometry of the rail on this device.
	 *
	 * The size of the actions is the comfort target when a finger is the
	 * pointer and the touch floor otherwise; the width the rail needs is
	 * compared with the width the viewport has, so an overflow is published
	 * instead of drawn.
	 */
	readonly layout = computed(() => {
		const capabilities = this.device();
		return resolveDeviceRailLayout({
			viewportWidth: capabilities.viewportWidth,
			actionCount: this.actions().length,
			touchTarget: capabilities.touchTarget,
			desiredTarget: capabilities.comfortTarget,
			compact: isCompactViewportClass(capabilities.viewportClass),
		});
	});

	/** The size of one action, as the stylesheet draws it. */
	readonly sizeVariable = computed(() => `${this.layout().actionTarget}px`);

	/** The gap between two actions, as the stylesheet draws it. */
	readonly gapVariable = computed(() => `${this.layout().actionGap}px`);

	activate(action: IPanelAction, event: MouseEvent): void {
		event.stopPropagation();
		this.activated.emit(action);
	}

	/**
	 * The box of one action, measured from the left of the rail.
	 *
	 * The rail draws its actions in a row, so the box of an action is the
	 * size of the action and the distance it keeps from the one before it.
	 */
	boxOf(index: number): string {
		const box = this.layout().boxes[index];
		if (!box) return '';
		return `${box.x} ${box.y} ${box.width} ${box.height}`;
	}

	/**
	 * The affordance an action replaces, when it replaces one.
	 *
	 * The information action is the answer to a device that cannot hover:
	 * the panel explains itself when the button is pressed, not when the
	 * pointer wanders over it.
	 */
	alternativeOf(action: IPanelAction): string | null {
		return action.id === 'information' ? 'hover' : null;
	}
}
