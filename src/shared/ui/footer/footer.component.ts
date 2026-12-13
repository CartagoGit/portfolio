import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { TranslatePipe } from '../../../lang/translate.pipe';
import type { ILocale, IPublicLink } from '../../../domain/types.interface';
import { PORTFOLIO_VERSION } from '../../../core/platform/version.constant';
import { ProfileLinksComponent } from '../../../pages/home/profile-links/profile-links.component';

@Component({
	selector: 'app-shell-footer',
	imports: [TranslatePipe, ProfileLinksComponent],
	templateUrl: './footer.component.html',
	styleUrl: './footer.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FooterComponent {
	readonly locale = input.required<ILocale>();
	readonly links = input.required<readonly IPublicLink[]>();
	readonly backToTop = output<void>();
	/**
	 * What is live can always be named.
	 *
	 * A visitor who finds a defect has to be able to say which build they are
	 * looking at, and a maintainer has to be able to tell what changed between
	 * two visits, so the version the page was built with is on the page.
	 */
	readonly version = PORTFOLIO_VERSION;
}
