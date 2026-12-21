import { describe, expect, it } from 'vitest';
import { TECHNOLOGY_MARQUEE } from '../../domain/data.constant';
import { technologyMark } from '../../domain/visual-icons.constant';
import { workTechnologyVisual } from './work-visuals.constant';

describe('workTechnologyVisual', () => {
	it('answers every marquee technology with the mark the registry owns', () => {
		for (const technology of TECHNOLOGY_MARQUEE) {
			const visual = workTechnologyVisual(technology.label);
			const mark = technologyMark(technology.label);
			expect(visual.imageSrc ?? visual.iconPath, technology.label).toBeTruthy();
			expect(visual.imageSrc, technology.label).toBe(mark.imageSrc);
			expect(visual.iconPath, technology.label).toBe(mark.iconPath);
			expect(visual.color, technology.label).toBe(mark.color);
		}
	});

	it('answers Docker with the picture of its identity and no empty path', () => {
		const visual = workTechnologyVisual('Docker');
		expect(visual.imageSrc).toBe('/images/projects/docker.svg');
		expect(visual.iconPath).toBeUndefined();
		expect(visual.color).toBe('#2496ed');
	});

	it('owns the concept visuals for the labels the marquee does not declare', () => {
		expect(workTechnologyVisual('Plugins').color).toBe('var(--cyan)');
		expect(workTechnologyVisual('SDK').iconPath).toBeTruthy();
	});

	it('fails loudly for a technology the registry does not know', () => {
		expect(() => workTechnologyVisual('Not registered')).toThrow(
			'Missing canonical technology mark: Not registered',
		);
	});

	it('never resolves an unregistered label onto the glyph of a concept', () => {
		expect(() => workTechnologyVisual('docker compose')).toThrow();
		expect(() => workTechnologyVisual('Static-analysis')).toThrow();
	});
});
