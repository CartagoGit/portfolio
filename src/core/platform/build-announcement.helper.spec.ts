import { describe, expect, it, vi } from 'vitest';
import {
	announceBuild,
	buildAnnouncement,
} from './build-announcement.helper';
import { PORTFOLIO_VERSION } from './version.constant';

describe('buildAnnouncement', () => {
	it('names the version, the locale and the page', () => {
		const line = buildAnnouncement({ locale: 'es', page: 'demos' });

		expect(line).toContain(PORTFOLIO_VERSION);
		expect(line).toContain('es');
		expect(line).toContain('demos');
	});

	it('says which version is running', () => {
		expect(buildAnnouncement({ locale: 'en', page: 'home' })).toContain(
			`v${PORTFOLIO_VERSION}`,
		);
	});
});

describe('announceBuild', () => {
	it('writes the line in the console of the browser', () => {
		const debug = vi.spyOn(console, 'debug').mockImplementation(() => undefined);

		announceBuild({ locale: 'es', page: 'work' });

		expect(debug).toHaveBeenCalledOnce();
		expect(debug.mock.calls[0]?.[0]).toContain(PORTFOLIO_VERSION);
		debug.mockRestore();
	});
});
