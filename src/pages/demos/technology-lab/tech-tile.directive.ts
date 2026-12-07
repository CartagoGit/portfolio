import { Directive, input, type OnDestroy } from '@angular/core';

/**
 * Base for technology-lab tiles.
 *
 * Tiles boot asynchronously, so a visitor can switch away before a library
 * finishes loading. Every resource registers a disposer immediately and a late
 * resource is released the moment it appears, so no WebGL context, Phaser game
 * or observer ever leaks.
 */
@Directive()
export abstract class TechTileBase implements OnDestroy {
	/** Active locale, so third-party demos can speak the visitor's language. */
	readonly locale = input('en');

	private readonly _disposers: Array<() => void> = [];
	private _destroyed = false;

	protected get destroyed(): boolean {
		return this._destroyed;
	}

	/** Registers a cleanup callback; runs at once when the tile is already gone. */
	protected track(dispose: () => void): void {
		if (this._destroyed) {
			dispose();
			return;
		}
		this._disposers.push(dispose);
	}

	ngOnDestroy(): void {
		this._destroyed = true;
		for (const dispose of this._disposers.splice(0).reverse()) {
			try {
				dispose();
			} catch {
				/* A failed teardown must never break the remaining cleanups. */
			}
		}
	}
}
