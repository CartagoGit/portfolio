import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { IHeroPanelId } from '../../domain/types.interface';
import { projectIdentity } from '../../domain/visual-icons.constant';

@Component({
	selector: 'app-work-project-visual',
	templateUrl: './work-project-visual.component.html',
	styleUrl: './work-project-visual.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		'[attr.data-project]': 'projectId()',
		'[attr.data-project-mark]': 'markId()',
		'[style.--project-mark]': 'markUrl()',
	},
})
export class WorkProjectVisualComponent {
	readonly projectId = input.required<IHeroPanelId>();

	/**
	 * The canonical identity of the project.
	 *
	 * The registry resolves the mark, so the project card and the project
	 * visual always show the same mark for the same project — and a project
	 * without a registered identity is a broken registry that fails loudly
	 * instead of painting a substitute.
	 */
	private readonly _identity = computed(() => projectIdentity(this.projectId()));

	/** The identity of the mark, for the surfaces that read it. */
	readonly markId = computed(() => this._identity()?.id ?? '');

	/** The mark as a CSS image, for the stylesheet that paints it. */
	readonly markUrl = computed(() => {
		const imageSrc = this._identity()?.imageSrc;
		return imageSrc ? `url("${imageSrc}")` : '';
	});
}
