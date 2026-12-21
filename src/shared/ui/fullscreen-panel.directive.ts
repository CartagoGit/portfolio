import {
	type AfterViewInit,
	Directive,
	effect,
	ElementRef,
	inject,
	input,
	type OnDestroy,
	Renderer2,
	signal,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { FullscreenCoordinatorService } from '../../core/platform/fullscreen-coordinator.service';
import {
	fullscreenMark,
	PANEL_ACTION_TARGET,
} from './panel-shell/panel-action-marks.constant';

/**
 * The fullscreen control of a focus panel.
 *
 * The control is one button that opens and closes the isolated surface. It
 * shares the mark pair of the canonical action rail, it sits in the same
 * top-right corner, and it is a real button: the keyboard reaches it, a
 * pointer presses it and a finger taps it.
 *
 * When the panel owns a canonical action rail, the rail already carries the
 * fullscreen action and this directive adopts that button instead of drawing
 * a second one — a panel never shows two fullscreen controls.
 */
@Directive({
	selector: '[appFullscreenPanel]',
	standalone: true,
	host: { '[class.is-fallback-fullscreen]': '_fallback()' },
})
export class FullscreenPanelDirective implements AfterViewInit, OnDestroy {
	readonly fullscreenLabel = input('Open interactive panel fullscreen');
	readonly fullscreenExitLabel = input('Restore interactive panel size');
	private readonly _element = inject(ElementRef<HTMLElement>);
	private readonly _renderer = inject(Renderer2);
	private readonly _document = inject(DOCUMENT);
	private readonly _fullscreen = inject(FullscreenCoordinatorService);
	private _button?: HTMLButtonElement;
	private _adopted = false;
	private _removeClick?: () => void;
	private _removeFullscreenChange?: () => void;
	private readonly _fallback = signal(false);
	private readonly _stateSync = effect(() => {
		const active = this._fullscreen.active() === this._element.nativeElement;
		this._fallback.set(active);
		this._updateButton(active);
	});

	ngAfterViewInit(): void {
		const host = this._element.nativeElement;
		this._renderer.addClass(host, 'interactive-fullscreen-host');
		const button = this._resolveButton(host);
		this._button = button;
		this._adopted = this._isAdopted(button);
		if (!this._adopted) {
			button.type = 'button';
			button.className = 'interactive-fullscreen-control';
			button.setAttribute('data-fullscreen-control', 'panel');
			if (!button.parentElement) this._renderer.appendChild(host, button);
		}
		this._updateButton(this._fullscreen.active() === host);
		this._removeClick = this._renderer.listen(button, 'click', (event: MouseEvent) => {
			void this._toggle(event);
		});
		this._removeFullscreenChange = this._renderer.listen(this._document, 'fullscreenchange', () => this._sync());
	}

	ngOnDestroy(): void {
		this._removeClick?.();
		this._removeFullscreenChange?.();
		this._fullscreen.deactivate(this._element.nativeElement);
		if (!this._adopted) this._button?.remove();
		this._stateSync.destroy();
	}

	/**
	 * The button the control lives in.
	 *
	 * A canonical action rail carries the fullscreen action already, so that
	 * button is adopted. A panel without a rail gets its own control.
	 */
	private _resolveButton(host: HTMLElement): HTMLButtonElement {
		const adopted = host.querySelector<HTMLButtonElement>(
			'[data-fullscreen-control="panel"]',
		);
		if (adopted) return adopted;
		const children = Array.from(host.children as unknown as Element[]).filter(
			(child): child is HTMLButtonElement =>
				child.nodeName === 'BUTTON' && child.getAttribute('data-fullscreen-control') === 'panel',
		);
		const button = children.shift() ?? this._document.createElement('button');
		for (const duplicate of children) duplicate.remove();
		return button;
	}

	/** True when the button belongs to a canonical action rail. */
	private _isAdopted(button: HTMLButtonElement): boolean {
		return button.closest('[data-panel-action-rail]') !== null;
	}

	private async _toggle(event: MouseEvent): Promise<void> {
		event.stopPropagation();
		const host = this._element.nativeElement;
		if (this._fullscreen.active() === host) this._fullscreen.deactivate(host);
		else this._fullscreen.activate(host);
	}

	private _sync(): void {
		const active = this._fullscreen.active() === this._element.nativeElement;
		this._fallback.set(active);
		this._updateButton(active);
	}

	private _updateButton(active: boolean): void {
		if (!this._button) return;
		const label = active ? this.fullscreenExitLabel() : this.fullscreenLabel();
		this._button.setAttribute('aria-pressed', String(active));
		this._button.setAttribute('aria-label', label);
		this._button.setAttribute('title', label);
		this._button.setAttribute('data-panel-action-state', active ? 'exit' : 'enter');
		this._applyMark(active);
	}

	/**
	 * The one icon pair of the control.
	 *
	 * The corners open when the panel is normal and close when it is
	 * fullscreen. An adopted button keeps its own tooltip, so only the paths
	 * of the mark are written.
	 */
	private _applyMark(active: boolean): void {
		const button = this._button;
		if (!button) return;
		const mark = fullscreenMark(active);
		const paths = Array.from(button.querySelectorAll('svg path'));
		if (paths.length === mark.length) {
			paths.forEach((path, index) => path.setAttribute('d', mark[index] ?? ''));
			return;
		}
		const svg = mark.map((path) => `<path d="${path}" />`).join('');
		button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${svg}</svg>`;
	}
}
