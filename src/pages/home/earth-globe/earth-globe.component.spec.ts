import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { EARTH_GLOBE_SHADERS } from '../../../core/rendering/shaders/shaders.barrel';
import { EarthGlobeComponent } from './earth-globe.component';
describe('EarthGlobeComponent', () => {
	it('paints the brand and the face through the body, so they turn with it', async () => {
		/*
		 * The brand and the face are artwork, not a map, and they used to be
		 * sampled in screen space: they stayed flat while the body turned
		 * under the visitor's drag. The shader now places them with the
		 * body's own point, so the artwork travels with the body.
		 */
		expect(EARTH_GLOBE_SHADERS.fragment).toContain('decalUv');
		expect(EARTH_GLOBE_SHADERS.fragment).toContain(
			'0.5 + rotated.x * 0.5'
		);
		expect(EARTH_GLOBE_SHADERS.fragment).not.toContain('frontUv');
	});
	it('paints Pluto from its texture, so no region of its body is a flat colour', async () => {
		/*
		 * The heart was painted over the surface as a flat colour, in a place
		 * where the texture has ordinary ground: the real heart is in the
		 * New Horizons mosaic and the shader covered it with a shape of its
		 * own. Now every part of the body comes from the texture.
		 */
		expect(EARTH_GLOBE_SHADERS.fragment).not.toContain('heartMask');
		expect(EARTH_GLOBE_SHADERS.fragment).not.toContain('0.78, 0.76, 0.66');
	});
	it('renders a canvas', async () => {
		await TestBed.configureTestingModule({
			imports: [EarthGlobeComponent],
		}).compileComponents();
		const fixture = TestBed.createComponent(EarthGlobeComponent);
		fixture.componentRef.setInput('depth', 'behind');
		fixture.detectChanges();
		expect(fixture.nativeElement.querySelector('canvas')).toBeTruthy();
	});
	it('pauses on context loss and resumes only when the foreground globe is visible', async () => {
		await TestBed.configureTestingModule({ imports: [EarthGlobeComponent] }).compileComponents();
		const fixture = TestBed.createComponent(EarthGlobeComponent);
		fixture.componentRef.setInput('depth', 'front');
		fixture.detectChanges();
		const component = fixture.componentInstance;
		const start = vi.spyOn(component, 'start');
		const event = new Event('webglcontextlost', { cancelable: true });
		component.onContextLost(event);
		expect(event.defaultPrevented).toBe(true);
		expect(component.active()).toBe(false);
		component.onContextRestored();
		expect(start).toHaveBeenCalled();
		expect(component.active()).toBe(false);
		expect(component.renderState()).toBe('loading');
		fixture.destroy();
	});
	it('shows the loading status only after 500 ms of real pending work', async () => {
		vi.useFakeTimers();
		try {
			await TestBed.configureTestingModule({ imports: [EarthGlobeComponent] }).compileComponents();
			const fixture = TestBed.createComponent(EarthGlobeComponent);
			fixture.componentRef.setInput('depth', 'front');
			fixture.detectChanges();
			const component = fixture.componentInstance;
			expect(component.renderState()).toBe('loading');
			expect(component.loadingVisible()).toBe(false);
			vi.advanceTimersByTime(499);
			expect(component.loadingVisible()).toBe(false);
			vi.advanceTimersByTime(1);
			expect(component.loadingVisible()).toBe(true);
			fixture.destroy();
		} finally {
			vi.useRealTimers();
		}
	});
});
