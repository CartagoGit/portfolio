import {
	computed,
	Directive,
	inject,
} from '@angular/core';
import { PanelDeviceContextService } from './panel-device-context.service';

/**
 * The device, written on the host.
 *
 * A stylesheet reads the classification from the host instead of guessing
 * from a width, so the rules of a tablet, a phone and a desktop are the same
 * rules the helper produces for them.
 */
@Directive({
	selector: '[appPanelDeviceContext]',
	host: {
		'[attr.data-device-class]': 'viewportClass()',
		'[attr.data-pointer]': 'pointer()',
		'[attr.data-interaction-mode]': 'interactionMode()',
		'[attr.data-reduced-motion]': 'reducedMotion() ? \'reduce\' : null',
	},
})
export class PanelDeviceContextDirective {
	private readonly _context = inject(PanelDeviceContextService);

	/** The viewport class, named as the audit names it. */
	readonly viewportClass = this._context.viewportClass;
	/** What the pointer can do. */
	readonly pointer = computed(() => this._context.pointer());
	/** How the portfolio talks to this device. */
	readonly interactionMode = this._context.interactionMode;
	/** True when the visitor asked for reduced motion. */
	readonly reducedMotion = this._context.reducedMotion;
}
