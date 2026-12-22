import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { computed, inject, Injectable, PLATFORM_ID, signal } from '@angular/core';

interface IInertSnapshot {
	readonly element: HTMLElement;
	readonly inert: boolean;
}

/** The attribute that tells a surface it owns the gesture capture. */
export const FULLSCREEN_GESTURE_ATTRIBUTE = 'data-fullscreen-gesture-capture';

/** The class the document carries while a surface is isolated. */
export const FULLSCREEN_MODE_CLASS = 'portfolio-fullscreen-mode';

/**
 * Owns one isolated product surface and disables every unrelated branch.
 *
 * The coordinator is also the boundary of the gesture capture. A fullscreen
 * surface owns the gestures — the page does not scroll under a finger and
 * the surface does not scroll past its own edge — but only while it is
 * active. In normal mode the coordinator owns nothing: the page scrolls
 * vertically as it always did, and the capture is released.
 */
@Injectable({ providedIn: 'root' })
export class FullscreenCoordinatorService {
	private readonly _document = inject(DOCUMENT);
	private readonly _platformId = inject(PLATFORM_ID);
	private readonly _active = signal<HTMLElement | null>(null);
	private readonly _snapshots: IInertSnapshot[] = [];
	private _previousFocus?: HTMLElement;
	private _previousOverflow = '';
	private _listening = false;

	readonly active = this._active.asReadonly();

	/**
	 * True only while a surface owns the gesture capture.
	 *
	 * The stylesheet reads this through the attribute the coordinator writes,
	 * so the capture can never outlive the fullscreen it belongs to.
	 */
	readonly gestureCapture = computed(() => this._active() !== null);

	activate(target: HTMLElement): void {
		if (!isPlatformBrowser(this._platformId)) return;
		if (this._active() === target) return;
		this.deactivate();
		this._previousFocus = this._document.activeElement instanceof HTMLElement
			? this._document.activeElement
			: undefined;
		this._previousOverflow = this._document.body.style.overflow;
		this._document.body.style.overflow = 'hidden';
		this._document.documentElement.classList.add(FULLSCREEN_MODE_CLASS);
		this._document.documentElement.setAttribute(FULLSCREEN_GESTURE_ATTRIBUTE, '');
		target.setAttribute(FULLSCREEN_GESTURE_ATTRIBUTE, '');

		let branch: Element | null = target;
		while (branch?.parentElement && branch.parentElement !== this._document.body) {
			for (const sibling of Array.from(branch.parentElement.children)) {
				if (sibling === branch || !(sibling instanceof HTMLElement)) continue;
				this._snapshots.push({ element: sibling, inert: sibling.inert });
				sibling.inert = true;
				sibling.setAttribute('data-fullscreen-inert', '');
			}
			branch = branch.parentElement;
		}

		this._active.set(target);
		if (!this._listening) {
			this._document.addEventListener('keydown', this._onKeydown, true);
			this._listening = true;
		}
	}

	deactivate(target?: HTMLElement): void {
		if (target && this._active() !== target) return;
		for (const snapshot of this._snapshots.splice(0)) {
			snapshot.element.inert = snapshot.inert;
			snapshot.element.removeAttribute('data-fullscreen-inert');
		}
		const active = this._active();
		this._active.set(null);
		this._document.documentElement.classList.remove(FULLSCREEN_MODE_CLASS);
		this._document.documentElement.removeAttribute(FULLSCREEN_GESTURE_ATTRIBUTE);
		active?.removeAttribute(FULLSCREEN_GESTURE_ATTRIBUTE);
		this._document.body.style.overflow = this._previousOverflow;
		if (this._listening) {
			this._document.removeEventListener('keydown', this._onKeydown, true);
			this._listening = false;
		}
		const focus = this._previousFocus;
		queueMicrotask(() => {
			if (focus && this._document.contains(focus)) focus.focus();
		});
		this._previousFocus = undefined;
	}

	private readonly _onKeydown = (event: KeyboardEvent): void => {
		if (event.key !== 'Escape') return;
		event.preventDefault();
		event.stopImmediatePropagation();
		this.deactivate();
	};
}
