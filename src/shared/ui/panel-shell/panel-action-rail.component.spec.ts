import { TestBed } from '@angular/core/testing';
import { DEVICE_TOUCH_TARGET } from '../../../core/platform/device-capabilities.helper';
import {
	canonicalPanelActions,
	PanelActionRailComponent,
} from './panel-action-rail.component';
import {
	fullscreenMark,
	PANEL_ACTION_MARKS,
	PANEL_ACTION_ORDER,
	PANEL_ACTION_TARGET,
	toggleMark,
} from './panel-action-marks.constant';

/**
 * The canonical action rail.
 *
 * The rail is the one place a focus panel keeps its actions, so the contract
 * is proved here: the order, the marks, the tooltip and the touch floor.
 */
describe('the canonical action rail', () => {
	const actions = canonicalPanelActions({
		information: { label: 'What this panel does' },
		toggle: { label: 'Start', runningLabel: 'Stop', running: false },
		reset: { label: 'Reset' },
		fullscreen: { label: 'Open fullscreen', exitLabel: 'Exit fullscreen', active: false },
	});

	it('keeps the canonical order from left to right', () => {
		expect([...PANEL_ACTION_ORDER]).toEqual([
			'information',
			'toggle',
			'reset',
			'fullscreen',
		]);
	});

	it('builds the actions in the canonical order', () => {
		expect(actions.map((action) => action.id)).toEqual([
			'information',
			'toggle',
			'reset',
			'fullscreen',
		]);
	});

	it('leaves out the actions a panel does not have', () => {
		const partial = canonicalPanelActions({
			information: { label: 'What this panel does' },
			fullscreen: { label: 'Open fullscreen', exitLabel: 'Exit fullscreen', active: false },
		});
		expect(partial.map((action) => action.id)).toEqual(['information', 'fullscreen']);
	});

	it('shares one icon pair for entering and leaving fullscreen', () => {
		expect(fullscreenMark(false)).toEqual(PANEL_ACTION_MARKS.fullscreen.enter);
		expect(fullscreenMark(true)).toEqual(PANEL_ACTION_MARKS.fullscreen.exit);
		expect(fullscreenMark(false)).not.toEqual(fullscreenMark(true));
		expect(PANEL_ACTION_MARKS.fullscreen.enter).toHaveLength(
			PANEL_ACTION_MARKS.fullscreen.exit.length,
		);
	});

	it('shares one icon pair for starting and stopping', () => {
		expect(toggleMark(false)).toEqual(PANEL_ACTION_MARKS.toggle.idle);
		expect(toggleMark(true)).toEqual(PANEL_ACTION_MARKS.toggle.running);
		expect(toggleMark(false)).not.toEqual(toggleMark(true));
	});

	it('gives every action one mark and one tooltip', () => {
		for (const action of actions) {
			expect(action.paths.length).toBeGreaterThan(0);
			expect(action.label).not.toBe('');
		}
	});

	it('honours the 44 pixel touch floor of the portfolio', () => {
		expect(PANEL_ACTION_TARGET).toBe(44);
		expect(PANEL_ACTION_TARGET).toBe(DEVICE_TOUCH_TARGET);
	});

	it('renders one button per action, each with a tooltip and an accessible name', async () => {
		await TestBed.configureTestingModule({
			imports: [PanelActionRailComponent],
		}).compileComponents();
		const fixture = TestBed.createComponent(PanelActionRailComponent);
		fixture.componentRef.setInput('label', 'Panel actions');
		fixture.componentRef.setInput('actions', actions);
		fixture.detectChanges();

		const buttons = Array.from(
			fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
		);
		expect(buttons).toHaveLength(4);
		for (const button of buttons) {
			expect(button.getAttribute('type')).toBe('button');
			expect(button.getAttribute('title')).toBeTruthy();
			expect(button.getAttribute('aria-label')).toBe(button.getAttribute('title'));
			expect(button.querySelectorAll('svg path').length).toBeGreaterThan(0);
		}
	});

	it('draws the actions in the canonical order and keeps the exit control rightmost', async () => {
		await TestBed.configureTestingModule({
			imports: [PanelActionRailComponent],
		}).compileComponents();
		const fixture = TestBed.createComponent(PanelActionRailComponent);
		fixture.componentRef.setInput('actions', actions);
		fixture.detectChanges();

		const ids = Array.from(
			fixture.nativeElement.querySelectorAll('[data-panel-action]') as NodeListOf<HTMLElement>,
		).map((element) => element.getAttribute('data-panel-action'));
		expect(ids).toEqual(['information', 'toggle', 'reset', 'fullscreen']);
		expect(ids.at(-1)).toBe('fullscreen');
	});

	it('hands the fullscreen action to the shared fullscreen directive', async () => {
		await TestBed.configureTestingModule({
			imports: [PanelActionRailComponent],
		}).compileComponents();
		const fixture = TestBed.createComponent(PanelActionRailComponent);
		fixture.componentRef.setInput('actions', actions);
		fixture.detectChanges();

		const control = fixture.nativeElement.querySelector(
			'[data-panel-action="fullscreen"]',
		) as HTMLElement;
		expect(control).not.toBeNull();
		expect(control.getAttribute('data-fullscreen-control')).toBe('panel');
	});

	it('swaps the mark of the fullscreen action when the panel is isolated', async () => {
		await TestBed.configureTestingModule({
			imports: [PanelActionRailComponent],
		}).compileComponents();
		const fixture = TestBed.createComponent(PanelActionRailComponent);
		fixture.componentRef.setInput(
			'actions',
			canonicalPanelActions({
				fullscreen: { label: 'Open fullscreen', exitLabel: 'Exit fullscreen', active: true },
			}),
		);
		fixture.detectChanges();

		const control = fixture.nativeElement.querySelector(
			'[data-panel-action="fullscreen"]',
		) as HTMLElement;
		expect(control.getAttribute('data-panel-action-state')).toBe('exit');
		expect(control.getAttribute('aria-pressed')).toBe('true');
	});
});
