import { TestBed } from '@angular/core/testing';
import { TranslateService } from '../../../lang/translate.service';
import { ShowcaseComponent } from './showcase.component';

describe('ShowcaseComponent', () => {
	it('provides six keyboard-navigable premium scenes', async () => {
		await TestBed.configureTestingModule({
			imports: [ShowcaseComponent],
		}).compileComponents();
		TestBed.inject(TranslateService).setLocale('es');
		const fixture = TestBed.createComponent(ShowcaseComponent);
		fixture.detectChanges();
		const component = fixture.componentInstance;
		const tabs = (
			fixture.nativeElement as HTMLElement
		).querySelectorAll<HTMLButtonElement>('[role="tab"]');

		expect(tabs).toHaveLength(6);
		expect(
			fixture.nativeElement.querySelector('.showcase__cube')
		).toBeTruthy();
		tabs[0]?.dispatchEvent(
			new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })
		);
		fixture.detectChanges();
		expect(component.activeScene()).toBe('flow');
		expect(
			fixture.nativeElement.querySelector('.showcase__flow')
		).toBeTruthy();
	});

	it('preserves work between scenes and resets only the active scene', async () => {
		await TestBed.configureTestingModule({
			imports: [ShowcaseComponent],
		}).compileComponents();
		const fixture = TestBed.createComponent(ShowcaseComponent);
		fixture.detectChanges();
		const component = fixture.componentInstance;
		component.pointer.set({ x: 1, y: -1 });
		component.selectScene('flow');
		component.interactScene();
		component.interactScene();
		component.selectScene('depth');
		expect(component.pointer()).toEqual({ x: 1, y: -1 });
		component.selectScene('flow');
		component.resetScene();

		expect(component.pointer()).toEqual({ x: 1, y: -1 });
		expect(component.flowRoute()).toBe(0);
		expect(component.activeScene()).toBe('flow');
	});

	it('changes the reading every time the experiment is changed', async () => {
		await TestBed.configureTestingModule({
			imports: [ShowcaseComponent],
		}).compileComponents();
		TestBed.inject(TranslateService).setLocale('es');
		const fixture = TestBed.createComponent(ShowcaseComponent);
		fixture.detectChanges();
		const component = fixture.componentInstance;
		const scenes = [
			'depth',
			'flow',
			'signal',
			'latency',
			'particles',
			'orbits',
		] as const;
		/*
		 * The button says it changes the experiment, so the reading has to
		 * change every single time. A draw that landed on the value already
		 * on screen would leave the reading as it was, and the button would
		 * promise something it did not do. The scene is reset before every
		 * attempt, because that is what a visitor who reads the scene,
		 * changes it and reads it again does.
		 */
		for (const scene of scenes) {
			component.selectScene(scene);
			for (let attempt = 0; attempt < 40; attempt += 1) {
				component.resetScene();
				const before = component.sceneReadout();
				component.interactScene();
				expect(
					component.sceneReadout(),
					`${scene} changes its reading on attempt ${attempt + 1}`
				).not.toBe(before);
			}
		}
	});

	it('renders and changes every distinct scene', async () => {
		await TestBed.configureTestingModule({
			imports: [ShowcaseComponent],
		}).compileComponents();
		const fixture = TestBed.createComponent(ShowcaseComponent);
		fixture.detectChanges();
		const component = fixture.componentInstance;
		const scenes = [
			'depth',
			'flow',
			'signal',
			'latency',
			'particles',
			'orbits',
		] as const;
		for (const scene of scenes) {
			component.selectScene(scene);
			component.interactScene();
			fixture.detectChanges();
			expect(
				fixture.nativeElement.querySelector(`.showcase__${scene}`)
			).toBeTruthy();
		}
		expect(component.sceneReadout()).not.toBe('');
	});
});

	it('drives the parameters of every scene from its own controls', async () => {
		await TestBed.configureTestingModule({
			imports: [ShowcaseComponent],
		}).compileComponents();
		TestBed.inject(TranslateService).setLocale('es');
		const fixture = TestBed.createComponent(ShowcaseComponent);
		fixture.detectChanges();
		const component = fixture.componentInstance;

		const slide = (value: number): Event =>
			({
				target: { value: String(value) },
			}) as unknown as Event;

		component.selectScene('depth');
		component.setDepthGain(slide(1.5));
		expect(component.depthGain()).toBe(1.5);

		component.selectScene('flow');
		component.selectRoute(2);
		component.setFlowRate(slide(1.4));
		expect(component.flowRoute()).toBe(2);
		expect(component.flowRate()).toBe(1.4);

		component.selectScene('signal');
		const barsBefore = component.signalBars();
		component.setSignalLevel(slide(90));
		expect(component.signalLevel()).toBe(90);
		expect(component.signalBars()).not.toEqual(barsBefore);

		component.selectScene('latency');
		component.setLatencyPercentile(slide(99));
		expect(component.latencyPercentile()).toBe(99);

		component.selectScene('particles');
		component.setParticleCount(slide(5));
		expect(component.particleCount()).toBe(5);
		expect(component.particleIndexes()).toHaveLength(5);

		component.selectScene('orbits');
		component.setOrbitSpeed(slide(1.8));
		component.setOrbitTilt(slide(12));
		expect(component.orbitSpeed()).toBe(1.8);
		expect(component.orbitTilt()).toBe(12);
	});

	it('leaves the keyboard of a control to the visitor', async () => {
		await TestBed.configureTestingModule({
			imports: [ShowcaseComponent],
		}).compileComponents();
		TestBed.inject(TranslateService).setLocale('es');
		const fixture = TestBed.createComponent(ShowcaseComponent);
		fixture.detectChanges();
		const component = fixture.componentInstance;
		const stage = (
			fixture.nativeElement as HTMLElement
		).querySelector<HTMLElement>('.showcase__stage');
		const slider = (
			fixture.nativeElement as HTMLElement
		).querySelector<HTMLInputElement>('#showcase-depth-gain');

		expect(stage).toBeTruthy();
		expect(slider).toBeTruthy();
		component.selectScene('depth');
		fixture.detectChanges();

		// The arrows move the cube when the stage has the keyboard.
		stage?.dispatchEvent(
			new KeyboardEvent('keydown', {
				key: 'ArrowRight',
				bubbles: true,
			})
		);
		fixture.detectChanges();
		expect(component.pointer().x).toBeCloseTo(0.15);

		// They move the slider instead when a control has the keyboard.
		slider?.dispatchEvent(
			new KeyboardEvent('keydown', {
				key: 'ArrowRight',
				bubbles: true,
			})
		);
		fixture.detectChanges();
		expect(component.pointer().x).toBeCloseTo(0.15);
	});

	it('holds the flow and lets it go again', async () => {
		await TestBed.configureTestingModule({
			imports: [ShowcaseComponent],
		}).compileComponents();
		TestBed.inject(TranslateService).setLocale('es');
		const fixture = TestBed.createComponent(ShowcaseComponent);
		fixture.detectChanges();
		const component = fixture.componentInstance;
		const element = fixture.nativeElement as HTMLElement;

		/* The flow scene is the one that owns the control. */
		component.activeScene.set('flow');
		fixture.detectChanges();

		const button = element.querySelector<HTMLButtonElement>(
			'.showcase__pause',
		);
		expect(button).toBeTruthy();
		expect(button?.getAttribute('aria-pressed')).toBe('false');
		expect(
			element.querySelector('.showcase__flow')?.getAttribute('data-paused'),
		).toBeNull();

		button?.click();
		fixture.detectChanges();
		expect(component.flowPaused()).toBe(true);
		expect(button?.getAttribute('aria-pressed')).toBe('true');
		expect(
			element.querySelector('.showcase__flow')?.getAttribute('data-paused'),
		).toBe('true');

		button?.click();
		fixture.detectChanges();
		expect(component.flowPaused()).toBe(false);
		expect(button?.getAttribute('aria-pressed')).toBe('false');
		expect(
			element.querySelector('.showcase__flow')?.getAttribute('data-paused'),
		).toBeNull();
	});
