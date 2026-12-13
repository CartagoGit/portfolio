import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, map, type Observable, throwError, timeout } from 'rxjs';
import { CONTACT_DELIVERY_CONFIG } from './contact-delivery.config';

export interface IContactMessage {
	email: string;
	message: string;
}

export interface IContactDeliveryReceipt {
	accepted: true;
}

interface IContactDeliveryResponse {
	success?: boolean | string;
}

export class ContactDeliveryError extends Error {
	constructor(readonly kind: 'not-configured' | 'rejected' | 'network') {
		super(`Contact delivery failed: ${kind}`);
		this.name = 'ContactDeliveryError';
	}
}

@Injectable({ providedIn: 'root' })
export class ContactDeliveryService {
	private readonly _http = inject(HttpClient);
	private readonly _config = inject(CONTACT_DELIVERY_CONFIG);

	submit(message: IContactMessage): Observable<IContactDeliveryReceipt> {
		if (!this._config.endpoint) {
			return throwError(
				() => new ContactDeliveryError('not-configured'),
			);
		}
		return this._http
			.post<IContactDeliveryResponse>(
				this._config.endpoint,
				{
					email: message.email,
					message: message.message,
					_subject: this._config.subject,
					_template: 'table',
					_gotcha: '',
				},
				{ headers: { Accept: 'application/json' } },
			)
			.pipe(
				timeout({ first: 10_000 }),
				map((response) => {
					const accepted = response.success === true || response.success === 'true';
					if (!accepted) throw new ContactDeliveryError('rejected');
					return { accepted: true } as const;
				}),
				catchError((error: unknown) =>
					throwError(() =>
						error instanceof ContactDeliveryError
							? error
							: new ContactDeliveryError('network'),
					),
				),
			);
	}

	/**
	 * The route to the inbox that depends on nothing but the visitor's own mail
	 * client.
	 *
	 * It carries what they have already typed, so a delivery service that
	 * refuses the message never costs them what they wrote, and an empty form
	 * produces a clean link instead of a body full of blank lines.
	 */
	fallbackHref(message: IContactMessage): string {
		const subject = encodeURIComponent(this._config.subject);
		const lines = [
			message.email.trim() ? `Reply to: ${message.email.trim()}` : '',
			message.message.trim(),
		].filter((line) => line.length > 0);
		const body =
			lines.length > 0
				? `&body=${encodeURIComponent(lines.join('\n\n'))}`
				: '';
		return `mailto:${this._config.fallbackEmail}?subject=${subject}${body}`;
	}
}
