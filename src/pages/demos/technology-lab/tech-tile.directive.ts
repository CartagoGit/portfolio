import { Directive, input, type OnDestroy, signal } from '@angular/core';

/** The state a tile reports while its library boots. */
export type ITechTileStatus = 'loading' | 'ready' | 'failed';

/**
 * Base for technology-lab tiles.
 *
 * Tiles boot asynchronously, so a visitor can switch away before a library
 * finishes loading. Every resource registers a disposer immediately and a late
 * resource is released the moment it appears, so no WebGL context, Phaser game
 * or observer ever leaks.
 *
 * The base also owns the tile's status: a tile says which library it is
 * loading, names the reason when it fails, and can be asked to try again.
 */
@Directive()
export abstract class TechTileBase implements OnDestroy {
	/** Active locale, so third-party demos can speak the visitor's language. */
	readonly locale = input('en');
	/** What the tile is doing right now. */
	readonly status = signal<ITechTileStatus>('loading');
	/** Why the library failed, when the browser gave a reason. */
	readonly failure = signal('');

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

	/** The tile is ready and showing content. */
	protected markReady(): void {
		if (this._destroyed) return;
		this.failure.set('');
		this.status.set('ready');
	}

	/** The library failed; the reason is shown and the tile can be retried. */
	protected markFailed(reason: unknown): void {
		if (this._destroyed) return;
		this.failure.set(describeFailure(reason));
		this.status.set('failed');
	}

	/** Boots the library again, after a failure. */
	abstract retry(): void;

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

/** A short, honest description of why a library failed to boot. */
function describeFailure(reason: unknown): string {
	if (reason instanceof Error && reason.message.length > 0)
		return reason.message;
	if (typeof reason === 'string' && reason.length > 0) return reason;
	return '';
}
