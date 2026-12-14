import { routes } from '../../app/app.routes';
import type { ILocale, IPageComponentId } from '../../domain/types.interface';

/** One entry of the navigation, in the order the routes declare it. */
export interface INavigationEntry {
	readonly page: IPageComponentId;
	readonly labelKey: string;
}

interface IRoutePageData {
	readonly page: IPageComponentId;
	readonly order: number;
	readonly labelKey: string;
}

function isRoutePageData(value: unknown): value is IRoutePageData {
	if (!value || typeof value !== 'object') return false;
	const data = value as Record<string, unknown>;
	return (
		typeof data['page'] === 'string' &&
		typeof data['order'] === 'number' &&
		typeof data['labelKey'] === 'string'
	);
}

/**
 * The page routes, read from the route metadata.
 *
 * The order of the navigation is the order the router declares, so the two
 * cannot disagree: moving a route in `app.routes.ts` moves it in the header
 * and on the home page as well.
 */
function pageRoutes(): readonly IRoutePageData[] {
	const children = routes[0]?.children ?? [];
	return children
		.map((route) => route.data)
		.filter(isRoutePageData)
		.sort((left, right) => left.order - right.order);
}

/**
 * Canonical page order used by the shell to reason about navigation
 * direction (forward vs. backward in the page-rise / route transitions).
 */
export const PAGE_ORDER: readonly IPageComponentId[] = pageRoutes().map(
	(route) => route.page
);

/** The entries the navigation renders, in the order the routes declare. */
export const NAVIGATION_ENTRIES: readonly INavigationEntry[] = pageRoutes().map(
	(route) => ({ page: route.page, labelKey: route.labelKey })
);

/**
 * The pages the home page offers as actions.
 *
 * The home page and the header read the same order, so the two cannot
 * disagree about where a page sits.
 */
const HOME_ACTION_PAGES: ReadonlySet<IPageComponentId> =
	new Set<IPageComponentId>(['work', 'demos', 'contact']);

/** The pages the home page offers as actions, in the order the routes declare. */
export const HOME_ACTION_ENTRIES: readonly INavigationEntry[] =
	NAVIGATION_ENTRIES.filter((entry) => HOME_ACTION_PAGES.has(entry.page));

/// Returns the navigation direction between the active and target page so
/// the view transition can swap its enter animation accordingly.
export function transitionDirection(
	current: IPageComponentId,
	target: IPageComponentId
): 'forward' | 'backward' {
	return PAGE_ORDER.indexOf(target) >= PAGE_ORDER.indexOf(current)
		? 'forward'
		: 'backward';
}

/**
 * Builds the Angular router URL segments for a page + locale pair. Home
 * collapses to `['/', locale]` so the localized home URL never carries the
 * redundant `home` segment.
 */
export function routeFor(page: IPageComponentId, locale: ILocale): string[] {
	return page === 'home' ? ['/', locale] : ['/', locale, page];
}
