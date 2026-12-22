import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { TranslateService } from '../../../lang/translate.service';
import {
	ContactDeliveryError,
	ContactDeliveryService,
} from '../contact-delivery.service';
import { ContactFormComponent } from './contact-form.component';

async function createForm(delivery: Partial<ContactDeliveryService>) {
	await TestBed.configureTestingModule({
		imports: [ContactFormComponent],
		providers: [
			{
				provide: ContactDeliveryService,
				// The direct route is always on screen, so every form needs it.
				useValue: {
					fallbackHref: () => 'mailto:hello@example.test',
					...delivery,
				},
			},
		],
	}).compileComponents();
	TestBed.inject(TranslateService).setLocale('es');
	const fixture = TestBed.createComponent(ContactFormComponent);
	fixture.detectChanges();
	return fixture;
}

describe('ContactFormComponent', () => {
	afterEach(() => TestBed.inject(TranslateService).setLocale('en'));

	it('blocks invalid data before the delivery boundary', async () => {
		const submit = vi.fn();
		const fixture = await createForm({ submit });
		fixture.componentInstance.form.setValue({ email: 'wrong', message: 'short' });
		fixture.componentInstance.submit();
		fixture.detectChanges();
		expect(submit).not.toHaveBeenCalled();
		expect(fixture.nativeElement.textContent).toContain('dirección de email válida');
		expect(fixture.nativeElement.textContent).toContain('20 y 2000');
	});

	it('reports success only after the delivery service accepts the message', async () => {
		const submit = vi.fn(() => of({ accepted: true as const }));
		const fixture = await createForm({ submit });
		fixture.componentInstance.form.setValue({
			email: 'person@example.test',
			message: 'A sufficiently detailed project brief.',
		});
		fixture.componentInstance.submit();
		fixture.detectChanges();
		expect(submit).toHaveBeenCalledTimes(1);
		expect(fixture.componentInstance.status()).toBe('success');
		expect(fixture.nativeElement.textContent).toContain('aceptó tu mensaje');
	});

	it('never claims success and exposes a mailto fallback after failure', async () => {
		const fallbackHref = vi.fn(() => 'mailto:hello@example.test?subject=Portfolio');
		const submit = vi.fn(() =>
			throwError(() => new ContactDeliveryError('network')),
		);
		const fixture = await createForm({ submit, fallbackHref });
		fixture.componentInstance.form.setValue({
			email: 'person@example.test',
			message: 'A sufficiently detailed project brief.',
		});
		fixture.componentInstance.submit();
		fixture.detectChanges();
		expect(fixture.componentInstance.status()).toBe('error');
		expect(fixture.nativeElement.textContent).toContain('No se envió nada');
		expect(fixture.nativeElement.querySelector('a')?.getAttribute('href')).toContain('mailto:');
	});

	it('offers the direct route before anything is typed and before any failure', async () => {
		const fallbackHref = vi.fn(
			(message: { email: string; message: string }) =>
				`mailto:hello@example.test?body=${encodeURIComponent(message.message)}`,
		);
		const fixture = await createForm({ submit: vi.fn(), fallbackHref });
		const direct = fixture.nativeElement.querySelector('.contact-form__direct');

		expect(direct).not.toBeNull();
		expect(direct.getAttribute('href')).toContain('mailto:');

		fixture.componentInstance.form.patchValue({
			message: 'A sufficiently detailed project brief.',
		});
		fixture.detectChanges();

		expect(direct.getAttribute('href')).toContain(
			encodeURIComponent('A sufficiently detailed project brief.'),
		);
	});

	it('names the action plainly and puts the message icon in front of it', async () => {
		const fixture = await createForm({ submit: vi.fn() });
		const button = fixture.nativeElement.querySelector(
			'button[type="submit"]',
		) as HTMLButtonElement;
		const icon = button.querySelector('svg.contact-form__action-icon');

		expect(button.textContent?.trim()).toBe('Enviar');
		expect(icon).not.toBeNull();
		expect(icon?.getAttribute('aria-hidden')).toBe('true');
		expect(button.firstElementChild).toBe(icon);
	});

	it('never names a delivery address in the view', async () => {
		const fixture = await createForm({ submit: vi.fn() });
		const markup = fixture.nativeElement.innerHTML as string;

		expect(markup).not.toContain('@gmail.com');
		expect(markup).not.toContain('formsubmit.co');
	});
});
