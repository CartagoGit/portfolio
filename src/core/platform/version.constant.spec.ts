import { describe, expect, it } from 'vitest';
import packageJson from '../../../package.json';
import { PORTFOLIO_VERSION } from './version.constant';

/**
 * The version lives in two places on purpose: the tools read `package.json` and
 * the browser bundle imports this constant, so the page never has to ship a
 * JSON file to name itself. Nothing but this test keeps the two together, and a
 * release cut from a repository whose versions disagree would publish a page
 * that names a build nobody made.
 */
describe('PORTFOLIO_VERSION', () => {
	it('carries a major.minor.patch version', () => {
		expect(PORTFOLIO_VERSION).toMatch(/^\d+\.\d+\.\d+$/);
	});

	it('is the version package.json declares', () => {
		expect(PORTFOLIO_VERSION).toBe(packageJson.version);
	});

	it('is not the placeholder the repository started with', () => {
		expect(PORTFOLIO_VERSION).not.toBe('0.0.0');
	});
});
