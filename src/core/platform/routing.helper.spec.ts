import { NAVIGATION_ENTRIES, PAGE_ORDER, transitionDirection } from './routing.helper';

describe('routing.helper', () => {
	it('derives the page order from the route metadata', () => {
		expect(PAGE_ORDER).toEqual([
			'home',
			'work',
			'demos',
			'lab',
			'approach',
			'knowledge',
			'docker',
			'contact',
		]);
	});

	it('puts Demos immediately after Projects in the navigation', () => {
		const pages = NAVIGATION_ENTRIES.map((entry) => entry.page);
		expect(pages.indexOf('demos')).toBe(pages.indexOf('work') + 1);
		expect(pages.indexOf('lab')).toBe(pages.indexOf('demos') + 1);
	});

	it('gives every navigation entry a label key of its own', () => {
		const keys = NAVIGATION_ENTRIES.map((entry) => entry.labelKey);
		expect(new Set(keys).size).toBe(keys.length);
		expect(keys.every((key) => key.startsWith('chrome.header.nav'))).toBe(true);
	});

	it('reads the direction of a transition from that order', () => {
		expect(transitionDirection('work', 'demos')).toBe('forward');
		expect(transitionDirection('demos', 'work')).toBe('backward');
		expect(transitionDirection('demos', 'lab')).toBe('forward');
	});
});
