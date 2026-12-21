import { describe, expect, it } from 'vitest';
import { TECHNOLOGY_MARQUEE } from '../../domain/data.constant';
import { workTechnologyVisual } from './work-visuals.constant';

describe('workTechnologyVisual', () => {
	it('reuses the canonical technology registry without per-template paths', () => {
		for (const technology of TECHNOLOGY_MARQUEE) {
			const visual = workTechnologyVisual(technology.label);
			expect(visual.color).toBe(technology.color);
			/*
			 * Docker is a canonical identity whose mark is a picture, so the
			 * registry answers with that picture and no inline path: one
			 * identity, one mark. Every other marquee technology keeps the
			 * path the marquee declares.
			 */
			if (technology.label === 'Docker') {
				expect(visual.iconPath).toBe('');
				expect(visual.imageSrc).toBe('/images/projects/docker.svg');
				continue;
			}
			expect(visual.iconPath).toBe(technology.iconPath);
		}
	});

	it('owns the concept visuals for the labels the marquee does not declare', () => {
		expect(workTechnologyVisual('Plugins').color).toBe('var(--cyan)');
		expect(workTechnologyVisual('SDK').iconPath).not.toBe('');
	});

	it('fails loudly for a technology the registry does not know', () => {
		expect(() => workTechnologyVisual('Not registered')).toThrow(
			'Missing canonical technology mark: Not registered',
		);
	});
});
