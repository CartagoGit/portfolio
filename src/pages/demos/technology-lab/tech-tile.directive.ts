import {
	Directive,
	ElementRef,
	inject,
	input,
	type OnDestroy,
	signal,
} from '@angular/core';
import {
	type ITechTileRelease,
	TechTileCollector,
} from './tech-tile-collector.registry';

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
	/**
	 * Whether the tile is on screen and the tab is in front.
	 *
	 * A tile that keeps drawing while the visitor is somewhere else is the
	 * whole cost of this route: measured in production, the page ran at 3
	 * frames per second with the laboratory scrolled out of view and at 2.5
	 * with the tab hidden, because the WebGL tile was still rendering a
	 * 1115 x 483 buffer nobody was looking at. A render loop reads this and
	 * skips the frame.
	 */
	readonly visible = signal(true);

	private _onScreen = true;
	private readonly _hostElement = inject<ElementRef<HTMLElement>>(ElementRef);

	private readonly _disposers: Array<() => void> = [];
	private readonly _collector = new TechTileCollector();
	private _destroyed = false;

	protected get destroyed(): boolean {
		return this._destroyed;
	}

	/**
	 * Starts watching whether the tile is on screen and the tab in front.
	 *
	 * Called once the surface exists, because the tile's own element is what
	 * the observer watches.
	 */
	protected watchVisibility(onChange?: (visible: boolean) => void): void {
		if (typeof IntersectionObserver === 'undefined') return;
		const observer = new IntersectionObserver(
			(entries) => {
				const entry = entries.at(-1);
				if (entry) this._onScreen = entry.isIntersecting;
				this._syncVisibility(onChange);
			},
			{ rootMargin: '120px' },
		);
		observer.observe(this._hostElement.nativeElement);
		this.track(() => observer.disconnect());

		const onVisibility = (): void => this._syncVisibility(onChange);
		document.addEventListener('visibilitychange', onVisibility);
		this.track(() =>
			document.removeEventListener('visibilitychange', onVisibility),
		);
	}

	private _syncVisibility(onChange?: (visible: boolean) => void): void {
		const next = this._onScreen && !document.hidden;
		if (next === this.visible()) return;
		this.visible.set(next);
		onChange?.(next);
	}

	/** Registers a cleanup callback; runs at once when the tile is already gone. */
	protected track(dispose: () => void): void {
		if (this._destroyed) {
			dispose();
			return;
		}
		this._disposers.push(dispose);
	}

	/**
	 * Registers a release for what the library keeps outside the tile's own
	 * instance: a context, a registry, a worker, a root.
	 *
	 * It runs after every `track()` disposer, newest first, and at once when the
	 * tile is already gone — a tile destroyed while its library was still
	 * booting is the case that leaks most, and the resource that arrives late is
	 * exactly the one nobody would otherwise release.
	 */
	protected collect(release: ITechTileRelease): void {
		this._collector.register(release);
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
		/*
		 * The library-level releases run last: a library's own teardown expects
		 * its instance to still exist, so sweeping a registry before the
		 * instance is gone would leave the instance pointing at what was swept.
		 */
		this._collector.collect();
	}
}

/** A short, honest description of why a library failed to boot. */
function describeFailure(reason: unknown): string {
	if (reason instanceof Error && reason.message.length > 0)
		return reason.message;
	if (typeof reason === 'string' && reason.length > 0) return reason;
	return '';
}
