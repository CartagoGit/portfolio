import {
	ChangeDetectionStrategy,
	Component,
	computed,
	ElementRef,
	inject,
	input,
	type OnDestroy,
	type OnInit,
} from '@angular/core';
import { FullscreenCoordinatorService } from '../../../core/platform/fullscreen-coordinator.service';
import { TranslatePipe } from '../../../lang/translate.pipe';
import { fullscreenMark } from './panel-action-marks.constant';
import { PanelUtilityComponent } from './panel-utility.component';

/**
 * Canonical fullscreen action for every focusable panel.
 *
 * One icon pair, one position and one label contract, so opening and closing
 * fullscreen never depends on the panel that owns it. The mark is the pair
 * the canonical action rail draws: the corners open when the panel is
 * normal and close when it is isolated.
 */
@Component({
	selector: 'app-panel-fullscreen',
	imports: [PanelUtilityComponent, TranslatePipe],
	template: `
		<app-panel-utility
			[label]="(active() ? exitLabel() : enterLabel()) | translate"
			[detail]="(active() ? detailExit() : detailEnter()) | translate"
			[iconPaths]="mark()"
			[pressed]="active()"
			(activated)="toggle($event)" />
	`,
	styles: `
		:host {
			display: inline-flex;
			align-self: flex-end;
		}
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PanelFullscreenComponent implements OnInit, OnDestroy {
	/**
	 * Element that becomes the isolated fullscreen surface. Defaults to the
	 * enclosing panel shell, which is the element that owns the fallback state.
	 */
	readonly target = input<HTMLElement | null>(null);
	readonly enterLabel = input('pages.demos.techLabFullscreen');
	readonly exitLabel = input('pages.demos.techLabExitFullscreen');
	readonly detailEnter = input('pages.demos.techLabFullscreen');
	readonly detailExit = input('pages.demos.techLabExitFullscreen');

	private readonly _element = inject(ElementRef<HTMLElement>);
	private readonly _coordinator = inject(FullscreenCoordinatorService);

	readonly active = computed(() => this._coordinator.active() === this._surface());

	/** The canonical fullscreen mark, in the state the panel is in. */
	readonly mark = computed(() => fullscreenMark(this.active()));

	ngOnInit(): void {
		this._sync();
	}

	ngOnDestroy(): void {
		this._coordinator.deactivate(this._surface());
	}

	toggle(event: MouseEvent): void {
		event.stopPropagation();
		const target = this._surface();
		if (this._coordinator.active() === target) this._coordinator.deactivate(target);
		else this._coordinator.activate(target);
		this._sync();
	}

	/** The explicit target, or the closest panel shell in the DOM. */
	private _surface(): HTMLElement {
		const explicit = this.target();
		if (explicit) return explicit;
		return this._element.nativeElement.closest('app-panel-shell')
			?? this._element.nativeElement;
	}

	private _sync(): void {
		/* The coordinator exposes its state as a signal; the computed view
		   above reacts on its own, so nothing else has to be refreshed. */
	}
}
