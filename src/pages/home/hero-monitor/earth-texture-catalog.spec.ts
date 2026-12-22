import { describe, expect, it } from 'vitest';
import { LOCALES } from '../../../core/platform/locale.helper';
import type { IEarthTextureStyle } from '../../../domain/types.interface';
import { closeSphereLabel, EARTH_TEXTURE_CATEGORIES, EARTH_TEXTURE_OPTIONS, earthCategoryLabel, earthTextureIsModel, earthTextureLabel, earthTextureOriginLabel } from './earth-texture.catalog';

/**
 * The name of an exoplanet is the name of the star system it orbits, and
 * that name is the same in every language.
 */
const EXOPLANETS: ReadonlyArray<readonly [IEarthTextureStyle, string]> = [
	['kepler-186f', 'Kepler-186f'],
	['proxima-b', 'Proxima b'],
	['trappist-1e', 'TRAPPIST-1e'],
];

/**
 * The phrases that used to say that an exoplanet was an artist's impression,
 * in every language they were written in. The origin line of the panel says
 * it once, so the name of the star system does not repeat it.
 */
const ARTIST_IMPRESSION_PHRASES: readonly string[] = [
	'artist impression',
	'illustration',
	'impresión artística',
	'Künstlerdarstellung',
	'تصور فني',
	'শিল্পীর কল্পনা',
	'कलाकार कल्पना',
	'umjetnički prikaz',
	'impresi seniman',
	'impressione artistica',
	'アーティスト想像図',
	'아티스트 상상도',
	'wizja artystyczna',
	'impressão artística',
	'художественное изображение',
	'sanatçı betimlemesi',
	'художнє зображення',
	'艺术想象',
	'藝術構想',
];

describe('earth texture catalog', () => {
	it('owns one unique 33-preset catalogue across six categories', () => {
		expect(EARTH_TEXTURE_OPTIONS).toHaveLength(33);
		expect(new Set(EARTH_TEXTURE_OPTIONS.map(({ id }) => id)).size).toBe(33);
		expect(new Set(EARTH_TEXTURE_OPTIONS.map(({ category }) => category))).toEqual(new Set(EARTH_TEXTURE_CATEGORIES));
		expect(EARTH_TEXTURE_OPTIONS.filter(({ category }) => category === 'figures').map(({ id }) => id)).toEqual([
			'beach-ball', 'disco', 'model-gamepad', 'model-football', 'model-elephant', 'model-moon-rock',
		]);
	});

	it('tells the figures from the textures', () => {
		expect(earthTextureIsModel('model-gamepad')).toBe(true);
		expect(earthTextureIsModel('model-football')).toBe(true);
		expect(earthTextureIsModel('model-elephant')).toBe(true);
		expect(earthTextureIsModel('model-moon-rock')).toBe(true);
		for (const option of EARTH_TEXTURE_OPTIONS.filter(
			({ id }) => !id.startsWith('model-')
		))
			expect(earthTextureIsModel(option.id), option.id).toBe(false);
	});

	it('localizes every preset, category, origin and close action in all 20 locales', () => {
		expect(LOCALES).toHaveLength(20);
		for (const { id: locale } of LOCALES) {
			for (const category of EARTH_TEXTURE_CATEGORIES) expect(earthCategoryLabel(locale, category)).toBeTruthy();
			for (const option of EARTH_TEXTURE_OPTIONS) {
				expect(earthTextureLabel(locale, option.id), `${locale}/${option.id} label`).toBeTruthy();
				expect(earthTextureOriginLabel(locale, option.id), `${locale}/${option.id} origin`).toBeTruthy();
			}
			expect(closeSphereLabel(locale)).toBeTruthy();
		}
	});

	it('names every exoplanet after its star system, without repeating the origin', () => {
		for (const { id: locale } of LOCALES) {
			for (const [style, name] of EXOPLANETS) {
				const label = earthTextureLabel(locale, style);
				expect(label, `${locale}/${style} label`).toBe(name);
				for (const phrase of ARTIST_IMPRESSION_PHRASES)
					expect(label.toLowerCase(), `${locale}/${style} label`).not.toContain(phrase.toLowerCase());
			}
		}
	});
});
