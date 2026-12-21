import { TestBed } from '@angular/core/testing';
import { HERO_PANELS, PUBLIC_LINKS } from '../../domain/data.constant';
import { catalogueIdentity } from '../../domain/demo-visuals.constant';
import { projectIdentity } from '../../domain/visual-icons.constant';
import { ProfileLinksComponent } from '../home/profile-links/profile-links.component';
import { WorkPageComponent } from './work.page';
import { TranslateService } from '../../lang/translate.service';

describe('WorkPageComponent', () => {
	it('renders the public pinned projects as one evidence system', async () => {
		await TestBed.configureTestingModule({
			imports: [WorkPageComponent],
		}).compileComponents();
		const fixture = TestBed.createComponent(WorkPageComponent);
		fixture.detectChanges();
		const element = fixture.nativeElement as HTMLElement;
		const cards = element.querySelectorAll('.work-page__card');

		expect(fixture.componentInstance.projects).toHaveLength(6);
		expect(cards).toHaveLength(6);
		expect(
			[...cards].map((card) => card.querySelector('h3')?.textContent?.trim())
		).toEqual(['YamPdf', 'Tanit', 'QuickModel', 'Print CV', 'Steam Keys', 'Keyer']);
		for (const card of cards) {
			expect(card.querySelector('.work-page__status')?.textContent).toBeTruthy();
			expect(card.querySelector('.work-page__identity img')).toBeTruthy();
			expect(card.querySelector('app-work-project-visual .work-project-visual > div')).toBeTruthy();
			expect(card.querySelectorAll('.work-page__content li').length).toBeGreaterThan(1);
			expect(card.querySelectorAll('.work-page__content li svg, .work-page__content li img').length).toBe(
				card.querySelectorAll('.work-page__content li').length
			);
			expect(card.querySelectorAll('.work-page__destinations a').length).toBeGreaterThan(1);
		}
		expect(new Set([...cards].map((card) => card.getAttribute('data-project'))).size).toBe(6);
		expect(fixture.componentInstance.experiments).toHaveLength(4);
		expect(element.querySelectorAll('.work-page__experiment-grid app-evidence-card')).toHaveLength(4);
		expect(element.querySelector('#main-content')).toBeNull();
	});
	it('paints the mark the registry owns, and the same mark on two surfaces', async () => {
		await TestBed.configureTestingModule({
			imports: [WorkPageComponent, ProfileLinksComponent],
		}).compileComponents();
		const fixture = TestBed.createComponent(WorkPageComponent);
		fixture.detectChanges();
		const element = fixture.nativeElement as HTMLElement;

		/* Every card paints the mark of its own identity. */
		for (const panel of HERO_PANELS) {
			const identity = projectIdentity(panel.id);
			const card = element.querySelector(
				`.work-page__card[data-project="${panel.id}"]`,
			);
			expect(
				card?.querySelector(
					`.work-page__identity img[src="${identity?.imageSrc}"]`,
				),
				panel.label,
			).not.toBeNull();
		}

		/* The Docker chip of the YamPdf card is the picture of the identity. */
		expect(
			element
				.querySelector(
					'.work-page__card[data-project="documents"] .work-page__content li img',
				)
				?.getAttribute('src'),
		).toBe('/images/projects/docker.svg');

		/* The directory and the rail answer one identity with one mark. */
		const rail = TestBed.createComponent(ProfileLinksComponent);
		rail.componentRef.setInput('links', PUBLIC_LINKS);
		rail.detectChanges();
		const railElement = rail.nativeElement as HTMLElement;
		for (const link of PUBLIC_LINKS.filter(({ group }) => group === 'platform')) {
			const identity = catalogueIdentity(link.label);
			expect(
				element.querySelector(
					`.work-page__directory-icon img[src="${identity.imageSrc}"], .work-page__directory-icon path[fill="${identity.color}"]`,
				),
				link.label,
			).not.toBeNull();
			expect(
				railElement.querySelector(
					`.profile-links__badge img[src="${identity.imageSrc}"], .profile-links__badge path[fill="${identity.color}"]`,
				),
				link.label,
			).not.toBeNull();
		}

		/* No surface of the page paints a mark with the colour of the text. */
		expect(element.querySelector('[fill="currentColor"]')).toBeNull();
		expect(railElement.querySelector('[fill="currentColor"]')).toBeNull();
	});

	it('localizes project and platform copy from the content catalogue', async () => {
		await TestBed.configureTestingModule({ imports: [WorkPageComponent] }).compileComponents();
		TestBed.inject(TranslateService).setLocale('es');
		const fixture = TestBed.createComponent(WorkPageComponent);
		fixture.detectChanges();
		const element = fixture.nativeElement as HTMLElement;
		expect(element.querySelector('.work-page__status')?.textContent).toContain('Pre-alfa funcional');
		expect(element.querySelector('.work-page__content p')?.textContent).toContain('PDF reales');
		expect(element.querySelector('.work-page__directory-grid small')?.textContent).toContain('Perfil profesional');
		TestBed.inject(TranslateService).setLocale('en');
	});
});
