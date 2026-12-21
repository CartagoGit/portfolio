import {
	ChangeDetectionStrategy,
	Component,
	computed,
	inject,
	input,
	output,
} from '@angular/core';
import { TranslatePipe } from '../../../lang/translate.pipe';
import type { IMonitorPreview, IPublicLink } from '../../../domain/types.interface';
import { contentKey } from '../../../lang/content-key.helper';
import { TranslateService } from '../../../lang/translate.service';
import { catalogueIdentity } from '../../../domain/demo-visuals.constant';
import { type IVisualIdentity, publicLinkIdentity } from '../../../domain/visual-icons.constant';

@Component({
	selector: 'app-profile-links',
	imports: [TranslatePipe],
	templateUrl: './profile-links.component.html',
	styleUrl: './profile-links.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		'[class.profile-links-host--compact]': 'compact()',
	},
})
export class ProfileLinksComponent {
	private readonly _translate = inject(TranslateService);

	readonly links = input.required<readonly IPublicLink[]>();
	readonly compact = input(false);
	readonly preview = output<IMonitorPreview | null>();
	readonly platformLinks = computed(() =>
		this.links().filter((link) => link.group === 'platform')
	);
	readonly projectLinks = computed(() =>
		this.links().filter((link) => link.group === 'project')
	);

	/**
	 * The canonical identity of a link the rail shows.
	 *
	 * The entry declares its own identity, so the rail paints the mark, the
	 * colour and the label the registry owns for it. A link that declares no
	 * identity is resolved by the label the catalogue publishes, and a label
	 * that belongs to no entry throws instead of painting an empty mark.
	 */
	linkIdentity(link: IPublicLink): IVisualIdentity {
		return link.identity
			? publicLinkIdentity(link.identity)
			: catalogueIdentity(link.label);
	}

	showPreview(link: IPublicLink): void {
		const identity = this.linkIdentity(link);
		this.preview.emit({
			kind: link.group,
			label: link.label,
			detail: this._translate.instant(
				`content.publicLinkDetails.${contentKey(link.label)}`,
			),
			href: link.href,
			status: this._translate.instant(
				link.group === 'platform'
					? 'pages.home.monitorPlatformStatus'
					: 'pages.home.monitorProjectStatus',
			),
			stack: link.group === 'platform'
				? [this._translate.instant('pages.home.monitorPublicProfile')]
				: [this._translate.instant('pages.home.monitorOpenSource')],
			imageSrc: identity.imageSrc,
			iconPath: identity.iconPath,
			color: identity.color,
		});
	}

	clearPreview(): void {
		this.preview.emit(null);
	}
}
