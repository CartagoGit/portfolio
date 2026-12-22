import { TestBed } from '@angular/core/testing';
import { ApproachPageComponent } from './approach.page';
import { TranslateService } from '../../lang/translate.service';

describe('ApproachPageComponent', () => {
	it('renders one complete visual per capability and stable selection', async () => {
		await TestBed.configureTestingModule({
			imports: [ApproachPageComponent],
		}).compileComponents();
		const fixture = TestBed.createComponent(ApproachPageComponent);
		fixture.detectChanges();
		const element = fixture.nativeElement as HTMLElement;
		const tabs = element.querySelectorAll<HTMLButtonElement>(
			'[role="tab"]'
		);

		expect(tabs).toHaveLength(6);
		expect(element.querySelectorAll('#main-content')).toHaveLength(0);
		tabs[1]?.click();
		fixture.detectChanges();
		const panel = element.querySelector<HTMLElement>('[role="tabpanel"]');
		expect(panel?.dataset['capability']).toBe('architecture');
		expect(panel?.getAttribute('aria-labelledby')).toBe('capability-tab-architecture');
		expect(panel?.querySelector('svg path')?.getAttribute('d')).toBeTruthy();
		expect(panel?.querySelector('.approach-page__example')?.textContent?.trim().length).toBeGreaterThan(40);
		expect(panel?.querySelector('footer')?.textContent?.trim().length).toBeGreaterThan(20);
	});

	it('supports tab keyboard navigation and roving tabindex', async () => {
		await TestBed.configureTestingModule({
			imports: [ApproachPageComponent],
		}).compileComponents();
		const fixture = TestBed.createComponent(ApproachPageComponent);
		fixture.detectChanges();
		const element = fixture.nativeElement as HTMLElement;
		const tabs = element.querySelectorAll<HTMLButtonElement>('[role="tab"]');
		const first = tabs[0];
		first?.focus();
		first?.dispatchEvent(
			new KeyboardEvent('keydown', { key: 'End', bubbles: true })
		);
		fixture.detectChanges();
		await fixture.whenStable();

		expect(fixture.componentInstance.activeCapability()).toBe('tooling');
		expect(tabs[5]?.getAttribute('tabindex')).toBe('0');
		expect(tabs[0]?.getAttribute('tabindex')).toBe('-1');
	});

	it('localizes capability copy and practical examples', async () => {
		await TestBed.configureTestingModule({ imports: [ApproachPageComponent] }).compileComponents();
		TestBed.inject(TranslateService).setLocale('fr');
		const fixture = TestBed.createComponent(ApproachPageComponent);
		fixture.detectChanges();
		const element = fixture.nativeElement as HTMLElement;
		expect(element.querySelector('[role="tabpanel"] h3')?.textContent).toContain('Opérationnel');
		expect(element.querySelector('.approach-page__example')?.textContent).toContain('Parcours');
		TestBed.inject(TranslateService).setLocale('en');
	});
	it('changes the interaction contract with the selected capability', async () => {
		await TestBed.configureTestingModule({ imports: [ApproachPageComponent] }).compileComponents();
		const fixture = TestBed.createComponent(ApproachPageComponent);
		fixture.detectChanges();
		const component = fixture.componentInstance;
		for (const capability of ['product', 'architecture', 'mobile', 'quality', 'systems', 'tooling'] as const) {
			component.selectCapability(capability);
			fixture.detectChanges();
			expect((fixture.nativeElement as HTMLElement).querySelector('.approach-page__playground')?.getAttribute('data-interaction')).toBe(capability);
		}
		component.setMobileViewport('1280');
		component.toggleQualityCheck(2);
		component.setSystemAccent(2);
		expect(component.mobileViewport()).toBe('1280');
		expect(component.qualityChecks()[2]).toBe(true);
		expect(component.systemAccent()).toBe(2);
	});

	it('offers the two named mobile arrangements and keeps both reachable', async () => {
		await TestBed.configureTestingModule({ imports: [ApproachPageComponent] }).compileComponents();
		const fixture = TestBed.createComponent(ApproachPageComponent);
		fixture.detectChanges();
		const component = fixture.componentInstance;
		const element = fixture.nativeElement as HTMLElement;
		component.selectCapability('mobile');
		fixture.detectChanges();

		const arrangements = element.querySelectorAll<HTMLButtonElement>('.approach-page__arrangements button');
		expect(arrangements).toHaveLength(2);
		for (const arrangement of arrangements) {
			expect(arrangement.getAttribute('type')).toBe('button');
			expect(arrangement.tabIndex).toBeGreaterThanOrEqual(0);
			expect(arrangement.getAttribute('aria-label') ?? arrangement.textContent?.trim()).toBeTruthy();
			expect(arrangement.textContent?.trim().length).toBeGreaterThan(0);
		}

		// The widths arrangement shows the three widths side by side.
		expect(component.mobileArrangement()).toBe('widths');
		expect(element.querySelector('.approach-page__scene')?.getAttribute('data-arrangement')).toBe('widths');
		expect(element.querySelectorAll('.approach-page__scene [data-viewport]')).toHaveLength(3);
		expect(element.querySelectorAll('.approach-page__frame')).toHaveLength(3);
		// The device preview is the frame the visitor picked.
		expect(element.querySelectorAll('.approach-page__device')).toHaveLength(1);
		expect(element.querySelector('.approach-page__device')?.getAttribute('data-viewport')).toBe('390');

		// The portrait arrangement stacks the same three frames.
		arrangements[1]?.click();
		fixture.detectChanges();
		expect(component.mobileArrangement()).toBe('portrait');
		expect(element.querySelector('.approach-page__scene')?.getAttribute('data-arrangement')).toBe('portrait');
		expect(element.querySelectorAll('.approach-page__scene [data-viewport]')).toHaveLength(3);

		// The picker still drives the preview in either arrangement.
		component.setMobileViewport('1280');
		fixture.detectChanges();
		expect(element.querySelector('.approach-page__device')?.getAttribute('data-viewport')).toBe('1280');
		expect(element.querySelectorAll('.approach-page__device')).toHaveLength(1);
	});

	it('gives every professional-experience point its own interactive representation', async () => {
		await TestBed.configureTestingModule({ imports: [ApproachPageComponent] }).compileComponents();
		const fixture = TestBed.createComponent(ApproachPageComponent);
		fixture.detectChanges();
		const element = fixture.nativeElement as HTMLElement;

		const points = element.querySelectorAll('.approach-page__experience-point');
		expect(points).toHaveLength(4);
		const representations = element.querySelectorAll<HTMLButtonElement>('.approach-page__experience-rep');
		expect(representations).toHaveLength(4);

		const names = new Set<string>();
		const kinds = new Set<string>();
		for (const representation of representations) {
			const name = representation.getAttribute('aria-label') ?? '';
			expect(name.length).toBeGreaterThan(0);
			expect(representation.getAttribute('type')).toBe('button');
			expect(representation.tabIndex).toBeGreaterThanOrEqual(0);
			expect(representation.querySelector('.approach-page__experience-visual')).toBeTruthy();
			names.add(name);
			kinds.add(representation.getAttribute('data-kind') ?? '');
		}
		expect(names.size).toBe(4);
		expect(kinds.size).toBe(4);

		// Every representation owns its own state: one moves, the others stay.
		representations[0]?.click();
		fixture.detectChanges();
		expect(representations[0]?.getAttribute('data-state')).toBe('1');
		expect(representations[1]?.getAttribute('data-state')).toBe('0');
		expect(representations[3]?.getAttribute('data-state')).toBe('0');
		representations[3]?.click();
		fixture.detectChanges();
		expect(representations[3]?.getAttribute('data-state')).toBe('1');
		expect(representations[0]?.getAttribute('data-state')).toBe('1');
	});
});
