import { TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { vi } from 'vitest';
import { PORTFOLIO_VERSION } from '../../../core/platform/version.constant';
import { FooterComponent } from './footer.component';

describe('FooterComponent', () => {
	it('renders every supplied public link', async () => {
		await TestBed.configureTestingModule({
			imports: [FooterComponent, RouterTestingModule],
		}).compileComponents();
		const fixture = TestBed.createComponent(FooterComponent);
		fixture.componentRef.setInput('locale', 'en');
		fixture.componentRef.setInput('links', [
			{
				label: 'GitHub',
				href: 'https://github.com/CartagoGit',
				group: 'platform',
				iconPath: 'M0 0',
			},
		]);
		fixture.detectChanges();
		expect(
			fixture.nativeElement.querySelector('.profile-links__badge')?.textContent
		).toContain('GitHub');
	});

	it('names the build the page came from', async () => {
		await TestBed.configureTestingModule({
			imports: [FooterComponent, RouterTestingModule],
		}).compileComponents();
		const fixture = TestBed.createComponent(FooterComponent);
		fixture.componentRef.setInput('locale', 'en');
		fixture.componentRef.setInput('links', []);
		fixture.detectChanges();
		const version = fixture.nativeElement.querySelector('.footer__version');
		expect(version?.textContent?.trim()).toBe(`v${PORTFOLIO_VERSION}`);
		expect(version?.getAttribute('data-version')).toBe(PORTFOLIO_VERSION);
	});

	it('keeps the version inside the copyright, so the footer does not grow', async () => {
		await TestBed.configureTestingModule({
			imports: [FooterComponent, RouterTestingModule],
		}).compileComponents();
		const fixture = TestBed.createComponent(FooterComponent);
		fixture.componentRef.setInput('locale', 'en');
		fixture.componentRef.setInput('links', []);
		fixture.detectChanges();
		const version = fixture.nativeElement.querySelector('.footer__version');
		const copyright = fixture.nativeElement.querySelector('.footer__copyright');
		/*
		 * The version lives inside the copyright, so it cannot become a cell
		 * of its own in the footer's grid: the footer keeps the height it
		 * always had.
		 */
		expect(version?.parentElement).toBe(copyright);
		expect(
			fixture.nativeElement.querySelectorAll('.footer > *').length,
			'the footer has three cells: the copyright, the links and the button'
		).toBe(3);
	});

	it('scrolls to top without changing the route', async () => {
		await TestBed.configureTestingModule({
			imports: [FooterComponent, RouterTestingModule],
		}).compileComponents();
		const fixture = TestBed.createComponent(FooterComponent);
		fixture.componentRef.setInput('locale', 'en');
		fixture.componentRef.setInput('links', []);
		fixture.detectChanges();
		const emitted = vi.fn();
		fixture.componentInstance.backToTop.subscribe(emitted);
		const button = fixture.nativeElement.querySelector(
			'.footer__top'
		) as HTMLButtonElement;
		expect(button.tagName).toBe('BUTTON');
		expect(button.getAttribute('href')).toBeNull();
		button.click();
		expect(emitted).toHaveBeenCalledOnce();
	});
});
