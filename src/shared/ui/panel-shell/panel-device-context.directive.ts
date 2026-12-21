import {
	type AfterViewInit,
	computed,
	Directive,
	ElementRef,
	inject,
} from '@angular/core';
import { DEVICE_ALTERNATIVE_ATTRIBUTE } from '../../../core/platform/device-capabilities.helper';
import { PanelDeviceContextService } from './panel-device-context.service';

/**
 * The controls a visitor can operate.
 *
 * An alternative that sits on anything else — a group, a wrapper, a figure —
 * is a claim about something the visitor cannot press, so it is not an
 * alternative at all.
 */
const OPERABLE_CONTROL =
	'button, input, select, textarea, a[href], [role="button"], [role="slider"], [role="switch"], [role="checkbox"], [tabindex]';

/**
 * The device, written on the host.
 *
 * A stylesheet reads the classification from the host instead of guessing
 * from a width, so the rules of a tablet, a phone and a desktop are the same
 * rules the helper produces for them.
 *
 * The directive also keeps the answer of a panel honest: an alternative to an
 * affordance has to sit on something the visitor can operate, so an
 * alternative declared on a wrapper is handed to the controls it holds.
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
export class PanelDeviceContextDirective implements AfterViewInit {
	private readonly _context = inject(PanelDeviceContextService);
	private readonly _element = inject(ElementRef<HTMLElement>);

	/** The viewport class, named as the audit names it. */
	readonly viewportClass = this._context.viewportClass;
	/** What the pointer can do. */
	readonly pointer = computed(() => this._context.pointer());
	/** How the portfolio talks to this device. */
	readonly interactionMode = this._context.interactionMode;
	/** True when the visitor asked for reduced motion. */
	readonly reducedMotion = this._context.reducedMotion;

	ngAfterViewInit(): void {
		this._settleAlternatives();
	}

	/**
	 * Hands every alternative to a control the visitor can operate.
	 *
	 * The template says which affordance an element answers; the runtime makes
	 * sure the element can be pressed. The wrapper keeps the name of what it
	 * handed over, so the origin of the answer stays readable.
	 */
	private _settleAlternatives(): void {
		const host = this._element.nativeElement as HTMLElement;
		const declared = Array.from(
			host.querySelectorAll<HTMLElement>(`[${DEVICE_ALTERNATIVE_ATTRIBUTE}]`),
		);
		for (const element of declared) {
			if (element.matches(OPERABLE_CONTROL)) continue;
			const affordance = element.getAttribute(DEVICE_ALTERNATIVE_ATTRIBUTE);
			if (!affordance) continue;
			const controls = Array.from(
				element.querySelectorAll<HTMLElement>(OPERABLE_CONTROL),
			).filter((control) => !control.hasAttribute('disabled'));
			if (controls.length === 0) continue;
			element.removeAttribute(DEVICE_ALTERNATIVE_ATTRIBUTE);
			element.setAttribute('data-device-alternative-wrapper', affordance);
			for (const control of controls) {
				control.setAttribute(DEVICE_ALTERNATIVE_ATTRIBUTE, affordance);
			}
		}
	}
}
