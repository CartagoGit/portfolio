import { TestBed } from '@angular/core/testing';
import { THEMES } from '../../../core/platform/theme.config';
import { PUBLIC_LINKS } from '../../../domain/data.constant';
import {
	projectIdentity,
	publicLinkIdentity,
	technologyMark,
} from '../../../domain/visual-icons.constant';
import { WorkPageComponent } from '../../work/work.page';
import { ProfileLinksComponent } from '../profile-links/profile-links.component';
import { TechnologyMarqueeComponent } from './technology-marquee.component';

/** The floor the silhouette of a mark keeps against the surface behind it. */
const MARK_CONTRAST = 3;

/** The token sheet the palettes live in. */
const THEMES_FILE = 'src/styles/tokens/_themes.scss';

/** The technologies the marquee is drawn with, in every theme. */
const MARQUEE_TECHNOLOGIES = [
	{ label: 'GitHub Copilot' },
	{ label: 'Prisma' },
	{ label: 'Docker' },
];

/**
 * The file system of the runner.
 *
 * The token sheet is a file of the repository, and the spec bundle is built
 * for the browser: the built-in modules of the runner are reached through
 * the process instead of through an import.
 */
function runnerFs(): {
	readFileSync: (path: string, encoding: 'utf8') => string;
} {
	return process.getBuiltinModule('node:fs');
}

/** The path helpers of the runner. */
function runnerPath(): { resolve: (...parts: string[]) => string } {
	return process.getBuiltinModule('node:path');
}

/** Reads the token sheet of the themes. */
function themeSource(): string {
	const { readFileSync } = runnerFs();
	const { resolve } = runnerPath();
	let directory = process.cwd();
	for (let depth = 0; depth < 6; depth += 1) {
		const candidate = resolve(directory, THEMES_FILE);
		try {
			return readFileSync(candidate, 'utf8');
		} catch {
			const parent = resolve(directory, '..');
			if (parent === directory) break;
			directory = parent;
		}
	}
	throw new Error(`The theme tokens were not found at ${THEMES_FILE}.`);
}

/** The palette of every theme, by name. */
function paletteTokens(): Map<string, Map<string, string>> {
	const palettes = new Map<string, Map<string, string>>();
	const source = themeSource();
	const pattern = /\$portfolio-tokens-([a-z]+):\s*\(([\s\S]*?)\n\);/g;
	for (const match of source.matchAll(pattern)) {
		const tokens = new Map<string, string>();
		for (const token of (match[2] ?? '').matchAll(
			/'(--[a-z0-9-]+)':\s*([^,\n]+),/g,
		)) {
			tokens.set(token[1] ?? '', (token[2] ?? '').trim());
		}
		palettes.set(match[1] ?? '', tokens);
	}
	return palettes;
}

/** A colour as six hexadecimal digits. */
function normaliseHex(value: string): string {
	const clean = value.replace('#', '').trim();
	if (/^[0-9a-f]{3}$/i.test(clean)) {
		return `#${clean.split('').map((channel) => channel + channel).join('')}`;
	}
	return `#${clean}`;
}

/** The relative luminance of a colour. */
function luminance(hex: string): number {
	const clean = hex.replace('#', '');
	const channels = [0, 2, 4].map((offset) => {
		const value = Number.parseInt(clean.slice(offset, offset + 2), 16);
		const ratio = (Number.isNaN(value) ? 0 : value) / 255;
		return ratio <= 0.03928 ? ratio / 12.92 : ((ratio + 0.055) / 1.055) ** 2.4;
	});
	return (
		0.2126 * (channels[0] ?? 0) +
		0.7152 * (channels[1] ?? 0) +
		0.0722 * (channels[2] ?? 0)
	);
}

/** The contrast between two colours, from 1 to 21. */
function contrastRatio(first: string, second: string): number {
	const a = luminance(first);
	const b = luminance(second);
	const lighter = Math.max(a, b);
	const darker = Math.min(a, b);
	return (lighter + 0.05) / (darker + 0.05);
}

describe('TechnologyMarqueeComponent', () => {
	it('renders supplied technologies twice for seamless motion', async () => {
		await TestBed.configureTestingModule({
			imports: [TechnologyMarqueeComponent],
		}).compileComponents();
		const fixture = TestBed.createComponent(TechnologyMarqueeComponent);
		fixture.componentRef.setInput('technologies', [{ label: 'Angular' }]);
		fixture.detectChanges();
		expect(
			fixture.nativeElement.querySelectorAll('.technology-marquee__token')
		).toHaveLength(2);
		const previews: unknown[] = [];
		fixture.componentInstance.preview.subscribe((preview) => previews.push(preview));
		fixture.componentInstance.hideTooltip();
		expect(previews).toEqual([null]);
	});

	it('paints the mark the registry owns, never the mark the caller passed', async () => {
		await TestBed.configureTestingModule({
			imports: [TechnologyMarqueeComponent],
		}).compileComponents();
		const fixture = TestBed.createComponent(TechnologyMarqueeComponent);
		fixture.componentRef.setInput('technologies', [
			{ label: 'Docker', iconPath: 'M0 0', color: '#000000' },
		]);
		fixture.detectChanges();
		const element = fixture.nativeElement as HTMLElement;
		expect(element.querySelector('path')).toBeNull();
		expect(
			element
				.querySelector('.technology-marquee__token img')
				?.getAttribute('src'),
		).toBe(technologyMark('Docker').imageSrc);
	});

	it('fails loudly for a technology the registry does not know', async () => {
		await TestBed.configureTestingModule({
			imports: [TechnologyMarqueeComponent],
		}).compileComponents();
		const fixture = TestBed.createComponent(TechnologyMarqueeComponent);
		fixture.componentRef.setInput('technologies', [{ label: 'Not registered' }]);
		expect(() => fixture.componentInstance.tokens()).toThrow(
			'Missing canonical technology mark: Not registered',
		);
	});
});

/**
 * The marks in every theme.
 *
 * The palette of a theme lives in the token sheet, so the audit that reads it
 * reads the sheet: the browser never sees the source of a token. The marquee,
 * the platform rail and a project card are drawn in each of the eight themes,
 * and the mark each one paints is observed — a very light mark and a very
 * dark one — against the surface of the theme.
 */
describe('the marks in every theme', () => {
	const palettes = paletteTokens();

	afterEach(() => {
		document.documentElement.removeAttribute('data-theme');
	});

	it('publishes a palette for every theme the registry knows', () => {
		expect(palettes.size).toBe(THEMES.length);
		for (const theme of THEMES) {
			expect(palettes.get(theme.id)).toBeDefined();
		}
	});

	it.each(THEMES)(
		'draws the marquee, the platform rail and a project card in the $id theme and observes the mark',
		async (theme) => {
			const tokens = palettes.get(theme.id);
			expect(tokens).toBeDefined();

			/* The theme is applied the way the shell applies it. */
			document.documentElement.setAttribute('data-theme', theme.id);
			expect(document.documentElement.getAttribute('data-theme')).toBe(theme.id);

			await TestBed.configureTestingModule({
				imports: [
					TechnologyMarqueeComponent,
					ProfileLinksComponent,
					WorkPageComponent,
				],
			}).compileComponents();

			/* The marquee: a white mark, a dark mark and a picture. */
			const marquee = TestBed.createComponent(TechnologyMarqueeComponent);
			marquee.componentRef.setInput('technologies', MARQUEE_TECHNOLOGIES);
			marquee.detectChanges();
			const marqueeElement = marquee.nativeElement as HTMLElement;
			expect(
				marqueeElement.querySelectorAll('.technology-marquee__token'),
			).toHaveLength(MARQUEE_TECHNOLOGIES.length * 2);
			const light = technologyMark('GitHub Copilot');
			const dark = technologyMark('Prisma');
			const docker = technologyMark('Docker');
			expect(light.color).toBe('#ffffff');
			expect(dark.color).toBe('#2d3748');
			expect(
				marqueeElement.querySelector(
					`.technology-marquee__token path[fill="${light.color}"]`,
				),
			).not.toBeNull();
			expect(
				marqueeElement.querySelector(
					`.technology-marquee__token path[fill="${dark.color}"]`,
				),
			).not.toBeNull();
			expect(
				marqueeElement
					.querySelector('.technology-marquee__token img')
					?.getAttribute('src'),
			).toBe(docker.imageSrc);
			expect(
				marqueeElement.querySelector(
					'.technology-marquee__token [fill="currentColor"]',
				),
			).toBeNull();

			/* The platform rail: the same identity, the same mark and colour. */
			const rail = TestBed.createComponent(ProfileLinksComponent);
			rail.componentRef.setInput('links', PUBLIC_LINKS);
			rail.detectChanges();
			const railElement = rail.nativeElement as HTMLElement;
			const github = publicLinkIdentity('github');
			const hub = publicLinkIdentity('docker');
			expect(
				railElement.querySelector(
					`.profile-links__badge path[fill="${github.color}"]`,
				),
			).not.toBeNull();
			expect(
				railElement.querySelector(
					`.profile-links__badge img[src="${hub.imageSrc}"]`,
				),
			).not.toBeNull();
			expect(
				railElement.querySelector('.profile-links__badge [fill="currentColor"]'),
			).toBeNull();

			/* A project card: the registry mark, and the Docker chip as a picture. */
			const work = TestBed.createComponent(WorkPageComponent);
			work.detectChanges();
			const workElement = work.nativeElement as HTMLElement;
			const card = workElement.querySelector(
				'.work-page__card[data-project="documents"]',
			);
			expect(card).not.toBeNull();
			const identity = projectIdentity('documents');
			expect(
				card?.querySelector(
					`.work-page__identity img[src="${identity?.imageSrc}"]`,
				),
			).not.toBeNull();
			expect(card?.querySelector('.work-page__content li img')).not.toBeNull();
			expect(workElement.querySelector('[fill="currentColor"]')).toBeNull();

			/*
			 * The silhouette of a mark is drawn in the ink of the theme, so a
			 * mark that is nearly the colour of the surface — white on a light
			 * palette, dark on a dark one — still separates from it.
			 */
			const ink = normaliseHex(tokens?.get('--ink') ?? '');
			const surface = normaliseHex(tokens?.get('--surface') ?? '');
			expect(contrastRatio(ink, surface)).toBeGreaterThanOrEqual(MARK_CONTRAST);
		},
	);
});
