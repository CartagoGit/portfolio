import {
	afterNextRender,
	Directive,
	effect,
	ElementRef,
	inject,
	type OnDestroy,
	signal,
} from '@angular/core';
import { FullscreenCoordinatorService } from '../../../core/platform/fullscreen-coordinator.service';

/**
 * Fullscreen state for every panel that owns a `panel-shell`.
 *
 * The shell is the element the coordinator isolates, so a panel knows it is in
 * fallback fullscreen by asking the coordinator whether its own shell is the
 * active surface. Panels use that state to apply their own stage geometry,
 * because each panel owns the ratio of the content it shows.
 *
 * The shared `app-panel-fullscreen` action owns the toggle; this base only
 * observes it, so the action and the visual state can never disagree.
 */
@Directive()
export abstract class PanelFullscreenHost implements OnDestroy {
	protected readonly _fullscreenCoordinator = inject(FullscreenCoordinatorService);
	private readonly _element = inject(ElementRef<HTMLElement>);
	private readonly _shell = signal<HTMLElement | null>(null);

	/** True while this panel's shell is the isolated fullscreen surface. */
	readonly fullscreen = signal(false);

	private readonly _fullscreenSync = effect(() => {
		const shell = this._shell();
		this.fullscreen.set(shell !== null && this._fullscreenCoordinator.active() === shell);
	});

	constructor() {
		// The shell element only exists once the view has been created.
		afterNextRender(() => {
			this._shell.set(this._element.nativeElement.querySelector('app-panel-shell'));
		});
	}

	ngOnDestroy(): void {
		this._fullscreenSync.destroy();
	}
}
