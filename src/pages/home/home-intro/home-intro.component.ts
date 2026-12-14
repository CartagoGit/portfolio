import {
	ChangeDetectionStrategy,
	Component,
	input,
	output,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '../../../lang/translate.pipe';
import { HOME_ACTION_ENTRIES } from '../../../core/platform/routing.helper';
import type {
	ILocale,
	IMonitorPreview,
	IPageComponentId,
	IPublicLink,
	ITechnology,
} from '../../../domain/types.interface';
import { ProfileLinksComponent } from '../profile-links/profile-links.component';
import { TechnologyMarqueeComponent } from '../technology-marquee/technology-marquee.component';

/** One action the home page offers. */
interface IHomeAction {
	readonly page: IPageComponentId;
	readonly labelKey: string;
	readonly glyph: string;
}

/** The label and the mark each home action carries. */
const ACTION_SHAPES: Readonly<Record<string, IHomeAction>> = {
	work: { page: 'work', labelKey: 'pages.home.ctaWork', glyph: '↘' },
	demos: { page: 'demos', labelKey: 'pages.home.ctaDemos', glyph: '→' },
	contact: { page: 'contact', labelKey: 'pages.home.ctaContact', glyph: '→' },
};

@Component({
	selector: 'app-home-intro',
	imports: [
		RouterLink,
		ProfileLinksComponent,
		TechnologyMarqueeComponent,
		TranslatePipe,
	],
	templateUrl: './home-intro.component.html',
	styleUrl: './home-intro.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeIntroComponent {
	readonly locale = input.required<ILocale>();
	readonly technologies = input.required<readonly ITechnology[]>();
	readonly links = input.required<readonly IPublicLink[]>();
	readonly navigate = output<IPageComponentId>();
	readonly preview = output<IMonitorPreview | null>();
	/**
	 * The actions the home page offers, in the order the routes declare.
	 *
	 * The order comes from the same route metadata the header reads, so
	 * the home page and the header cannot disagree about where a page
	 * sits.
	 */
	protected readonly _actions: readonly IHomeAction[] =
		HOME_ACTION_ENTRIES.map((entry) => ({
			...ACTION_SHAPES[entry.page],
			page: entry.page,
			labelKey: ACTION_SHAPES[entry.page]?.labelKey ?? entry.labelKey,
			glyph: ACTION_SHAPES[entry.page]?.glyph ?? '→',
		}));
}
