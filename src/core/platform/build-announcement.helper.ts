import { PORTFOLIO_VERSION } from './version.constant';

/** What the announcement says about the build that is running. */
export interface IBuildAnnouncement {
	readonly version: string;
	/** The locale the visitor arrived at. */
	readonly locale: string;
	/** The route the visitor arrived at. */
	readonly page: string;
}

/**
 * The line the console shows when a visitor arrives.
 *
 * A visitor who finds a defect has to be able to say which build they are
 * looking at, and a maintainer has to be able to tell two visits apart. The
 * version travels in the footer and in a meta tag, but neither of them is
 * where a maintainer looks first: the console is.
 *
 * It is a `debug` and not a `log` because it is meant for the person who is
 * looking for it, not for the visitor: the console stays quiet unless it is
 * open.
 */
export function buildAnnouncement(
	details: { readonly locale: string; readonly page: string },
): string {
	return `Cartago v${PORTFOLIO_VERSION} · ${details.locale} · ${details.page}`;
}

/**
 * Announces the build in the console of the browser.
 *
 * The server does not announce it: what the visitor's console shows is what
 * the visitor is looking at, and a line on the machine that serves the site
 * would only confuse the two.
 */
export function announceBuild(details: {
	readonly locale: string;
	readonly page: string;
}): void {
	if (typeof console === 'undefined') return;
	console.debug(buildAnnouncement(details));
}
