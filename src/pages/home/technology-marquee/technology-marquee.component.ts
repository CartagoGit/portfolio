import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { contentKey } from '../../../lang/content-key.helper';
import { TranslatePipe } from '../../../lang/translate.pipe';
import { TranslateService } from '../../../lang/translate.service';
import { type IVisualMark, technologyMark } from '../../../domain/visual-icons.constant';
import type { IMonitorPreview, ITechnology } from '../../../domain/types.interface';

/** One token of the marquee: the label the copy shows and the mark the registry owns. */
export interface IMarqueeToken {
	readonly label: string;
	readonly mark: IVisualMark;
}

@Component({
	selector: 'app-technology-marquee',
	imports: [TranslatePipe],
	templateUrl: './technology-marquee.component.html',
	styleUrl: './technology-marquee.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TechnologyMarqueeComponent {
	private readonly _translate = inject(TranslateService);

	readonly technologies = input.required<readonly ITechnology[]>();
	readonly reverse = input(false);
	readonly tooltip = signal<IMarqueeToken | null>(null);
	readonly tooltipX = signal(0);
	readonly tooltipY = signal(0);
	readonly preview = output<IMonitorPreview | null>();

	/**
	 * The canonical mark of every technology the marquee shows.
	 *
	 * The registry answers, so the marquee, the chips and the monitor cannot
	 * paint the same technology with two marks — and an identity whose mark
	 * is a picture, Docker, is painted as that picture instead of the path of
	 * another brand. A technology the registry does not know, or one it
	 * answers for without a mark, fails here instead of painting an empty
	 * glyph.
	 */
	readonly tokens = computed<readonly IMarqueeToken[]>(() =>
		this.technologies().map((technology) => {
			const mark = technologyMark(technology.label);
			if (!mark.imageSrc && !mark.iconPath) {
				throw new Error(
					`Missing canonical mark for technology: ${technology.label}`,
				);
			}
			return { label: technology.label, mark };
		}),
	);

	showTooltip(token: IMarqueeToken, event: Event): void {
		const target = event.currentTarget;
		if (!(target instanceof HTMLElement)) return;
		const rect = target.getBoundingClientRect();
		this.tooltipX.set(Math.min(window.innerWidth - 100, Math.max(100, rect.left + rect.width / 2)));
		this.tooltipY.set(Math.max(12, rect.top - 10));
		this.tooltip.set(token);
		this.preview.emit({
			kind: 'technology',
			label: token.label,
			detail: this._translate.instant(
				`content.technologies.${contentKey(token.label)}`,
			),
			status: this._translate.instant('pages.home.monitorTechnologyStatus'),
			stack: [token.label],
			imageSrc: token.mark.imageSrc,
			iconPath: token.mark.iconPath,
			color: token.mark.color,
		});
	}

	hideTooltip(): void {
		this.tooltip.set(null);
		this.preview.emit(null);
	}
}
