import { TestBed } from '@angular/core/testing';
import { THEMES } from '../../core/platform/theme.config';
import {
	capabilitiesForPreset,
	DEVICE_COMFORT_TARGET,
	DEVICE_TOUCH_TARGET,
	DEVICE_VIEWPORT_PRESETS,
	type IDevicePointerType,
	type IDeviceViewportClass,
} from '../../core/platform/device-capabilities.helper';
import { PANEL_ACTION_TARGET } from '../../shared/ui/panel-shell/panel-action-marks.constant';
import { LabPageComponent } from './lab.page';

/**
 * The devices the laboratory answers to.
 *
 * The named states below are the ones the visual audit measures: a laptop, a
 * tablet held upright, a 390 pixel phone, a tablet held sideways and the two
 * very small touch screens.
 */
const DEVICE_STATES: ReadonlyArray<{
	readonly name: string;
	readonly viewport: IDeviceViewportClass;
	readonly pointer: IDevicePointerType;
}> = [
	{ name: 'laptop', viewport: 'laptop', pointer: 'mouse' },
	{ name: 'tablet portrait', viewport: 'tablet', pointer: 'touch' },
	{ name: '390px smartphone', viewport: 'smartphone', pointer: 'touch' },
	{ name: 'very small coarse touch', viewport: 'small-touch', pointer: 'touch' },
	{ name: 'tablet landscape', viewport: 'tablet-landscape', pointer: 'touch' },
	{ name: '320px coarse touch', viewport: 'small-touch', pointer: 'touch' },
];

/** The smallest viewport the portfolio has to survive. */
const NARROWEST_VIEWPORT = 320;

describe('the laboratory on every device', () => {
	let fixture: ReturnType<typeof TestBed.createComponent<LabPageComponent>>;

	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [LabPageComponent],
		}).compileComponents();
		fixture = TestBed.createComponent(LabPageComponent);
		fixture.detectChanges();
	});

	function panels(): HTMLElement[] {
		return Array.from(
			fixture.nativeElement.querySelectorAll(
				'[appfullscreenpanel]',
			) as NodeListOf<HTMLElement>,
		);
	}

	it('gives every laboratory panel a focus surface', () => {
		expect(panels()).toHaveLength(8);
	});

	it('gives every laboratory panel exactly one fullscreen control', () => {
		for (const panel of panels()) {
			expect(panel.querySelectorAll('[data-fullscreen-control="panel"]')).toHaveLength(1);
		}
	});

	it('gives every laboratory panel one canonical action rail', () => {
		for (const panel of panels()) {
			const rails = panel.querySelectorAll('[data-panel-action-rail]');
			expect(rails).toHaveLength(1);
			const rail = rails[0] as HTMLElement;
			const ids = Array.from(
				rail.querySelectorAll('[data-panel-action]') as NodeListOf<HTMLElement>,
			).map((action) => action.getAttribute('data-panel-action'));
			expect(ids[0]).toBe('information');
			expect(ids.at(-1)).toBe('fullscreen');
		}
	});

	it('gives every action of every rail a tooltip and an accessible name', () => {
		for (const panel of panels()) {
			const actions = Array.from(
				panel.querySelectorAll('[data-panel-action]') as NodeListOf<HTMLButtonElement>,
			);
			expect(actions.length).toBeGreaterThanOrEqual(3);
			for (const action of actions) {
				expect(action.nodeName).toBe('BUTTON');
				expect(action.getAttribute('title')).toBeTruthy();
				expect(action.getAttribute('aria-label')).toBe(action.getAttribute('title'));
				expect(action.querySelectorAll('svg path').length).toBeGreaterThan(0);
			}
		}
	});

	it('keeps the actions of a panel at the top of the panel', () => {
		for (const panel of panels()) {
			const rail = panel.querySelector('[data-panel-action-rail]');
			expect(rail).not.toBeNull();
			const first = panel.firstElementChild;
			expect(first?.contains(rail as Node)).toBe(true);
		}
	});

	it('never asks for more width than the narrowest viewport', () => {
		for (const element of Array.from(
			fixture.nativeElement.querySelectorAll('*') as NodeListOf<HTMLElement>,
		)) {
			const width = element.style.width;
			if (!width) continue;
			const pixels = Number.parseFloat(width);
			if (Number.isNaN(pixels)) continue;
			expect(pixels).toBeLessThanOrEqual(NARROWEST_VIEWPORT);
		}
	});

	it('keeps a functional alternative to the drag a finger cannot use', () => {
		const workflow = fixture.nativeElement.querySelector(
			'app-workflow-playground',
		) as HTMLElement;
		const handles = workflow.querySelectorAll('.workflow-playground__handle');
		const alternatives = workflow.querySelectorAll(
			'.workflow-playground__move-controls button',
		);
		expect(handles.length).toBe(4);
		expect(alternatives.length).toBe(8);
		for (const alternative of Array.from(
			alternatives as NodeListOf<HTMLButtonElement>,
		)) {
			expect(alternative.hidden).toBe(false);
			expect(alternative.getAttribute('aria-label')).toBeTruthy();
		}
		/*
		 * Every step keeps at least one way to move: the step that is first
		 * cannot move earlier, but it can move later. A button that cannot
		 * act is disabled, never out of reach.
		 */
		const enabled = Array.from(
			alternatives as NodeListOf<HTMLButtonElement>,
		).filter((alternative) => !alternative.hasAttribute('disabled'));
		expect(enabled.length).toBeGreaterThanOrEqual(4);
	});

	it('keeps the reset of every experiment in the rail of the panel', () => {
		for (const panel of panels()) {
			const reset = panel.querySelector('[data-panel-action="reset"]');
			expect(reset).not.toBeNull();
		}
	});

	it.each(DEVICE_STATES)(
		'keeps every action reachable on a $name',
		({ viewport, pointer }) => {
			const preset = DEVICE_VIEWPORT_PRESETS.find(
				(entry) => entry.id === viewport,
			);
			expect(preset).toBeDefined();
			const capabilities = capabilitiesForPreset(
				preset!,
				pointer,
				pointer !== 'touch',
			);

			expect(capabilities.touchTarget).toBeGreaterThanOrEqual(DEVICE_TOUCH_TARGET);
			expect(PANEL_ACTION_TARGET).toBeGreaterThanOrEqual(DEVICE_TOUCH_TARGET);
			if (pointer === 'touch') {
				expect(capabilities.comfortTarget).toBe(DEVICE_COMFORT_TARGET);
				expect(capabilities.alternativesRequired).toContain('drag');
				expect(capabilities.alternativesRequired).toContain('hover');
			} else {
				expect(capabilities.interactionMode).toBe('precision');
			}

			for (const panel of panels()) {
				const actions = Array.from(
					panel.querySelectorAll(
						'[data-panel-action]',
					) as NodeListOf<HTMLButtonElement>,
				);
				expect(actions.length).toBeGreaterThanOrEqual(3);
				for (const action of actions) {
					expect(action.getAttribute('aria-label')).toBeTruthy();
					expect(action.getAttribute('title')).toBeTruthy();
				}
				expect(
					panel.querySelectorAll('[data-fullscreen-control="panel"]'),
				).toHaveLength(1);
			}
		},
	);
});
