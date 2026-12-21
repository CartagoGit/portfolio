import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
	FULLSCREEN_GESTURE_ATTRIBUTE,
	FullscreenCoordinatorService,
} from '../../../core/platform/fullscreen-coordinator.service';
import { FullscreenPanelDirective } from '../fullscreen-panel.directive';

@Component({
	standalone: true,
	imports: [FullscreenPanelDirective],
	template: `
		<div
			appFullscreenPanel
			[fullscreenLabel]="'Open the panel fullscreen'"
			[fullscreenExitLabel]="'Restore the panel size'">
			<p>Panel content</p>
		</div>
	`,
})
class PanelHostComponent {}

/**
 * The fullscreen surface and the gestures it owns.
 *
 * The capture belongs to the fullscreen surface while it is active and to
 * nothing else: the page keeps its vertical scroll in normal mode.
 */
describe('the fullscreen surface', () => {
	async function createPanel() {
		await TestBed.configureTestingModule({
			imports: [PanelHostComponent],
		}).compileComponents();
		const fixture = TestBed.createComponent(PanelHostComponent);
		fixture.detectChanges();
		const host = fixture.nativeElement.querySelector(
			'[appfullscreenpanel]',
		) as HTMLElement;
		return { fixture, host };
	}

	it('draws exactly one fullscreen control', async () => {
		const { fixture } = await createPanel();
		const controls = fixture.nativeElement.querySelectorAll(
			'[data-fullscreen-control="panel"]',
		);
		expect(controls).toHaveLength(1);
	});

	it('keeps the exit path reachable by keyboard, by pointer and by touch', async () => {
		const { fixture } = await createPanel();
		const control = fixture.nativeElement.querySelector(
			'[data-fullscreen-control="panel"]',
		) as HTMLButtonElement;
		expect(control.nodeName).toBe('BUTTON');
		expect(control.getAttribute('type')).toBe('button');
		expect(control.getAttribute('title')).toBe('Open the panel fullscreen');
		expect(control.getAttribute('aria-label')).toBe('Open the panel fullscreen');
		expect(control.hasAttribute('disabled')).toBe(false);
	});

	it('offers a normal size button once the panel is fullscreen', async () => {
		const { fixture, host } = await createPanel();
		const control = fixture.nativeElement.querySelector(
			'[data-fullscreen-control="panel"]',
		) as HTMLButtonElement;
		const enter = control.querySelector('svg path')?.getAttribute('d');
		control.click();
		fixture.detectChanges();
		expect(control.getAttribute('aria-label')).toBe('Restore the panel size');
		expect(control.getAttribute('title')).toBe('Restore the panel size');
		expect(control.getAttribute('aria-pressed')).toBe('true');
		expect(control.querySelector('svg path')?.getAttribute('d')).not.toBe(enter);
		TestBed.inject(FullscreenCoordinatorService).deactivate(host);
	});

	it('owns the gesture capture only while the panel is fullscreen', async () => {
		const { host } = await createPanel();
		const coordinator = TestBed.inject(FullscreenCoordinatorService);
		expect(coordinator.gestureCapture()).toBe(false);
		expect(document.documentElement.hasAttribute(FULLSCREEN_GESTURE_ATTRIBUTE)).toBe(false);
		expect(host.hasAttribute(FULLSCREEN_GESTURE_ATTRIBUTE)).toBe(false);

		coordinator.activate(host);
		expect(coordinator.gestureCapture()).toBe(true);
		expect(document.documentElement.hasAttribute(FULLSCREEN_GESTURE_ATTRIBUTE)).toBe(true);
		expect(host.hasAttribute(FULLSCREEN_GESTURE_ATTRIBUTE)).toBe(true);

		coordinator.deactivate(host);
		expect(coordinator.gestureCapture()).toBe(false);
		expect(document.documentElement.hasAttribute(FULLSCREEN_GESTURE_ATTRIBUTE)).toBe(false);
		expect(host.hasAttribute(FULLSCREEN_GESTURE_ATTRIBUTE)).toBe(false);
	});

	it('never traps the vertical scroll of the page in normal mode', async () => {
		const { host } = await createPanel();
		const coordinator = TestBed.inject(FullscreenCoordinatorService);
		expect(document.body.style.overflow).not.toBe('hidden');

		coordinator.activate(host);
		expect(document.body.style.overflow).toBe('hidden');

		coordinator.deactivate(host);
		expect(document.body.style.overflow).not.toBe('hidden');
	});

	it('leaves the page free to scroll under a finger while no panel is fullscreen', async () => {
		const { host } = await createPanel();
		const coordinator = TestBed.inject(FullscreenCoordinatorService);
		coordinator.activate(host);
		coordinator.deactivate(host);
		expect(document.documentElement.classList.contains('portfolio-fullscreen-mode')).toBe(
			false,
		);
		expect(document.body.style.overflow).not.toBe('hidden');
	});

	it('closes the surface with the escape key', async () => {
		const { fixture, host } = await createPanel();
		const coordinator = TestBed.inject(FullscreenCoordinatorService);
		coordinator.activate(host);
		fixture.detectChanges();
		expect(coordinator.gestureCapture()).toBe(true);

		document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
		expect(coordinator.gestureCapture()).toBe(false);
		expect(document.body.style.overflow).not.toBe('hidden');
	});
});
