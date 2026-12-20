import { TestBed } from '@angular/core/testing';
import { TranslateService } from '../../lang/translate.service';
import { PUBLIC_LINKS } from '../../domain/data.constant';
import {
	demoPresentations,
	demoVisual,
	publicLinkImage,
	publicLinkVisual,
	statusParts,
} from '../../domain/demo-visuals.constant';
import { DockerPageComponent } from './docker.page';

describe('DockerPageComponent', () => {
	it('renders the verified public image catalogue', async () => {
		await TestBed.configureTestingModule({
			imports: [DockerPageComponent],
		}).compileComponents();
		const fixture = TestBed.createComponent(DockerPageComponent);
		fixture.detectChanges();
		const element = fixture.nativeElement as HTMLElement;
		const cards = element.querySelectorAll<HTMLElement>('.docker-page__image');

		expect(fixture.componentInstance.images).toHaveLength(6);
		expect(cards).toHaveLength(6);
		expect(element.querySelector('#main-content')).toBeNull();
		expect(
			fixture.componentInstance.images.map(({ name }) => name)
		).toEqual([
			'nodebun',
			'zsh',
			'ionic-cover',
			'angular',
			'nestjs-cover',
			'docker-graphql',
		]);
		for (const image of fixture.componentInstance.images) {
			expect(image.command).toContain(
				`docker pull cartagodocker/${image.name}:latest`
			);
			expect(image.destinations.map(({ kind }) => kind)).toEqual([
				'hub',
				'source',
			]);
			const hub = image.destinations.find(({ kind }) => kind === 'hub');
			const source = image.destinations.find(({ kind }) => kind === 'source');
			expect(hub?.href.startsWith('https://hub.docker.com/')).toBe(true);
			expect(source?.href.startsWith('https://github.com/')).toBe(true);
		}
		const marks = element.querySelectorAll<HTMLImageElement>('.docker-page__image header img');
		const dockerLink = PUBLIC_LINKS.find(({ label }) => label === 'Docker Hub');
		expect(fixture.componentInstance.dockerVisualSrc).toBe(dockerLink?.imageSrc);
		expect(marks).toHaveLength(6);
		for (const mark of marks)
			expect(new URL(mark.src).pathname).toBe(dockerLink?.imageSrc);
	});
	it('localizes image status and purpose', async () => {
		await TestBed.configureTestingModule({ imports: [DockerPageComponent] }).compileComponents();
		TestBed.inject(TranslateService).setLocale('fr');
		const fixture = TestBed.createComponent(DockerPageComponent);
		fixture.detectChanges();
		const card = fixture.nativeElement.querySelector('.docker-page__image') as HTMLElement;
		expect(card.querySelector('.docker-page__status-badges b')?.textContent).toContain('Maintenue');
		expect(card.querySelector('p')?.textContent).toContain('JavaScript reproductible');
		TestBed.inject(TranslateService).setLocale('en');
	});
	it('shows every destination through the same link shape', async () => {
		await TestBed.configureTestingModule({ imports: [DockerPageComponent] }).compileComponents();
		const fixture = TestBed.createComponent(DockerPageComponent);
		fixture.detectChanges();
		const card = fixture.nativeElement.querySelector('.docker-page__image') as HTMLElement;
		const links = [...card.querySelectorAll<HTMLAnchorElement>('.docker-page__image nav a')];
		expect(links).toHaveLength(2);
		expect(links.map((link) => link.getAttribute('href'))).toEqual([
			'https://hub.docker.com/r/cartagodocker/nodebun',
			'https://github.com/CartagoGit/DockerNodeBun',
		]);
		for (const link of links) {
			expect(link.getAttribute('target')).toBe('_blank');
			expect(link.getAttribute('rel')).toBe('noreferrer');
			expect(link.textContent?.trim()).toContain('↗');
		}
	});
	it('keeps the route a composition root: the registry owns the marks', () => {
		const dockerLink = PUBLIC_LINKS.find(({ label }) => label === 'Docker Hub');
		expect(publicLinkImage('Docker Hub')).toBe(dockerLink?.imageSrc);
		expect(publicLinkVisual('Docker Hub')).toEqual({
			imageSrc: dockerLink?.imageSrc,
			iconPath: dockerLink?.iconPath,
		});
		// The Print CV mark is declared by the public catalogue only.
		const printCv = PUBLIC_LINKS.find(({ label }) => label === 'Print CV');
		expect(demoVisual('Print CV')).toEqual({
			imageSrc: printCv?.imageSrc,
			iconPath: printCv?.iconPath,
		});
		expect(demoVisual('DeathBlitz')).toEqual({
			imageSrc: '/images/games/deathblitz.png',
		});
	});
	it('keeps the status split in the registry, not in the route', () => {
		expect(statusParts('Maintained · updated 2026')).toEqual([
			'Maintained',
			'updated 2026',
		]);
		expect(statusParts('Ready toolchain')).toEqual(['Ready toolchain']);
		expect(statusParts('')).toEqual([]);
	});
	it('carries the mark with every catalogue entry', () => {
		const catalogue = demoPresentations();
		expect(catalogue).toHaveLength(5);
		for (const demo of catalogue) {
			expect(Boolean(demo.imageSrc || demo.iconPath), demo.title).toBe(true);
		}
	});
});
