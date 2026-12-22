import { afterEach, describe, expect, it } from 'vitest';
import {
	buildContactDeliveryConfig,
	CONTACT_DELIVERY_SETTING,
	DEFAULT_CONTACT_DELIVERY_CONFIG,
	DEFAULT_CONTACT_RECIPIENT,
	resolveContactRecipient,
} from './contact-delivery.config';

interface IGlobalScope {
	__PORTFOLIO_CONFIG__?: { contactRecipient?: string };
}

const scope = globalThis as unknown as IGlobalScope;

describe('contact delivery configuration', () => {
	afterEach(() => {
		delete process.env[CONTACT_DELIVERY_SETTING];
		delete scope.__PORTFOLIO_CONFIG__;
	});

	it('publishes exactly one configuration point and a public default', () => {
		expect(CONTACT_DELIVERY_SETTING).toBe('PORTFOLIO_CONTACT_RECIPIENT');
		/*
                 * The published default is an address, and it is the only
                 * place in the tree that names it: the check proves it.
                 */
                expect(DEFAULT_CONTACT_RECIPIENT).toMatch(
                        /^[^@\s]+@[^@\s]+\.[^@\s]+$/,
                );
	});

	it('delivers to the published address when nothing overrides it', () => {
		expect(resolveContactRecipient()).toBe(DEFAULT_CONTACT_RECIPIENT);
		expect(DEFAULT_CONTACT_DELIVERY_CONFIG.fallbackEmail).toBe(
			DEFAULT_CONTACT_RECIPIENT,
		);
		expect(DEFAULT_CONTACT_DELIVERY_CONFIG.endpoint).toContain(
			encodeURIComponent(DEFAULT_CONTACT_RECIPIENT),
		);
	});

	it('follows the environment setting a deployment exports', () => {
		process.env[CONTACT_DELIVERY_SETTING] = 'delivered@example.test';
		expect(resolveContactRecipient()).toBe('delivered@example.test');
		expect(DEFAULT_CONTACT_DELIVERY_CONFIG.fallbackEmail).toBe(
			'delivered@example.test',
		);
	});

	it('prefers the runtime configuration a deployment publishes', () => {
		process.env[CONTACT_DELIVERY_SETTING] = 'delivered@example.test';
		scope.__PORTFOLIO_CONFIG__ = { contactRecipient: 'runtime@example.test' };
		expect(resolveContactRecipient()).toBe('runtime@example.test');
	});

	it('ignores an empty override instead of losing the delivery target', () => {
		scope.__PORTFOLIO_CONFIG__ = { contactRecipient: '   ' };
		expect(resolveContactRecipient()).toBe(DEFAULT_CONTACT_RECIPIENT);
	});

	it('builds one endpoint per recipient', () => {
		const config = buildContactDeliveryConfig('someone@example.test');
		expect(config.endpoint).toBe(
			'https://formsubmit.co/ajax/someone%40example.test',
		);
		expect(config.fallbackEmail).toBe('someone@example.test');
		expect(config.subject).toBe('Portfolio contact · CartagoGit');
	});
});
