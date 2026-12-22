import { InjectionToken } from '@angular/core';

export interface IContactDeliveryConfig {
	endpoint: string;
	fallbackEmail: string;
	subject: string;
}

/**
 * The one setting that decides where a message goes.
 *
 * The repository carries the *name* of the setting and the public default
 * below; it never carries a credential. A deployment that has to deliver
 * somewhere else sets `PORTFOLIO_CONTACT_RECIPIENT` in the environment, or
 * publishes a runtime configuration object before the bundle loads, and the
 * form follows without a code change and without a secret in the tree.
 *
 * This is the single configuration point of the contact delivery. A view, a
 * template and a component never name an address.
 */
export const CONTACT_DELIVERY_SETTING = 'PORTFOLIO_CONTACT_RECIPIENT';

/**
 * The owner's published contact address.
 *
 * It is public, not a secret: the same address is published by the public
 * repository at
 * `https://github.com/CartagoGit/portfolio/blob/develop/src/pages/contact/contact-delivery.config.ts`
 * and was read there on 2026-12-21. `docs/profile-evidence.md` records the
 * observation with its date.
 */
export const DEFAULT_CONTACT_RECIPIENT = 'cv2mario@gmail.com';

/** The subject every delivered message carries. */
export const CONTACT_SUBJECT = 'Portfolio contact · CartagoGit';

/** The public relay that forwards a message to the recipient's inbox. */
export const CONTACT_RELAY_ORIGIN = 'https://formsubmit.co/ajax';

/**
 * The runtime configuration a deployment may publish.
 *
 * It is read from the global scope because the browser bundle has no
 * environment of its own: the deployment publishes the object before the
 * application starts, and the application reads it when it resolves the
 * delivery target.
 */
export interface IRuntimeContactConfiguration {
	readonly contactRecipient?: string;
}

interface IGlobalScope {
	readonly __PORTFOLIO_CONFIG__?: IRuntimeContactConfiguration;
}

function readRuntimeRecipient(): string | undefined {
	const scope = globalThis as unknown as IGlobalScope;
	const value = scope.__PORTFOLIO_CONFIG__?.contactRecipient?.trim();
	return value ? value : undefined;
}

function readEnvironmentRecipient(): string | undefined {
	if (typeof process === 'undefined') return undefined;
	const value = process.env[CONTACT_DELIVERY_SETTING]?.trim();
	return value ? value : undefined;
}

/**
 * The address a message is delivered to.
 *
 * The runtime configuration wins, then the environment, and the published
 * default answers when neither is set — so the application always knows where
 * a message goes and never has to ask a view.
 */
export function resolveContactRecipient(): string {
	return (
		readRuntimeRecipient() ??
		readEnvironmentRecipient() ??
		DEFAULT_CONTACT_RECIPIENT
	);
}

/** The delivery configuration for one recipient. */
export function buildContactDeliveryConfig(
	recipient: string,
): IContactDeliveryConfig {
	return {
		endpoint: `${CONTACT_RELAY_ORIGIN}/${encodeURIComponent(recipient)}`,
		fallbackEmail: recipient,
		subject: CONTACT_SUBJECT,
	};
}

/**
 * The configuration the application uses when nothing overrides it.
 *
 * The recipient is resolved when the value is read, not when this module is
 * loaded, so a deployment that publishes its runtime configuration after the
 * bundle is parsed still reaches the right inbox.
 */
export const DEFAULT_CONTACT_DELIVERY_CONFIG: IContactDeliveryConfig = {
	get endpoint(): string {
		return buildContactDeliveryConfig(resolveContactRecipient()).endpoint;
	},
	get fallbackEmail(): string {
		return resolveContactRecipient();
	},
	subject: CONTACT_SUBJECT,
};

export const CONTACT_DELIVERY_CONFIG = new InjectionToken<IContactDeliveryConfig>(
	'CONTACT_DELIVERY_CONFIG',
);
