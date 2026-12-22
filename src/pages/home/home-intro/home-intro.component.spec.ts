import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TranslateService } from '../../../lang/translate.service';
import { HomeIntroComponent } from './home-intro.component';

async function renderHomeIntro(): Promise<HTMLElement> {
	await TestBed.configureTestingModule({
		imports: [HomeIntroComponent],
		providers: [provideRouter([])],
	}).compileComponents();
	TestBed.inject(TranslateService).setLocale('en');
	const fixture = TestBed.createComponent(HomeIntroComponent);
	fixture.componentRef.setInput('locale', 'en');
	fixture.componentRef.setInput('technologies', []);
	fixture.componentRef.setInput('links', []);
	fixture.detectChanges();
	return fixture.nativeElement as HTMLElement;
}

describe('HomeIntroComponent', () => {
	it('renders the product introduction', async () => {
		const host = await renderHomeIntro();
		expect(host.textContent).toContain('Mario Cabrero');
	});

	it('offers Projects, Demos and then the rest', async () => {
		const host = await renderHomeIntro();
		const actions = Array.from(
			host.querySelectorAll<HTMLAnchorElement>('.home-intro__actions a')
		);
		expect(
			actions.map((action) => action.getAttribute('href')),
			'the entries are the pages the routes declare, in their order'
		).toEqual(['/en/work', '/en/demos', '/en/contact']);
		const labels = actions.map(
			(action) => action.textContent?.trim() ?? ''
		);
		expect(labels[0]).toContain('View work');
		expect(labels[1]).toContain('View demos');
		expect(labels[2]).toContain('Start a conversation');
		const projects = actions.findIndex(
			(action) => action.getAttribute('href') === '/en/work'
		);
		const demos = actions.findIndex(
			(action) => action.getAttribute('href') === '/en/demos'
		);
		expect(demos, 'Demos sits immediately after Projects').toBe(
			projects + 1
		);
	});
});
