import { vi } from 'vitest';
import {
	defaultThemeForSystem,
	detectPreferredTheme,
	THEME_STORAGE_KEY,
} from './theme.config';

describe('theme preference boundary', () => {
	it('maps browser colour schemes to Midnight and Paper defaults', () => {
		expect(defaultThemeForSystem(false)).toBe('dark');
		expect(defaultThemeForSystem(true)).toBe('light');
	});

	it('keeps an explicit stored or cookie theme above the system default', () => {
		const storage = {
			getItem: vi.fn((key: string) => key === THEME_STORAGE_KEY ? 'ocean' : null),
		} as unknown as Storage;
		expect(detectPreferredTheme(storage, 'cartago_theme=forest', 'light')).toBe('ocean');
		storage.getItem = vi.fn(() => null);
		expect(detectPreferredTheme(storage, 'cartago_theme=forest', 'light')).toBe('forest');
	});

	it('falls back to the supplied system theme when no explicit preference exists', () => {
		expect(detectPreferredTheme(null, null, 'light')).toBe('light');
		expect(detectPreferredTheme(null, null, 'dark')).toBe('dark');
	});
});
