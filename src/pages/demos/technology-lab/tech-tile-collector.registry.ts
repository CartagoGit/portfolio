/**
 * The second half of a tile's teardown.
 *
 * A tile owns the instance it creates, and `track()` already disposes it. What
 * `track()` cannot reach is the state a library keeps outside that instance: a
 * WebGL context the renderer merely drops a reference to, the models and workers
 * Monaco holds in its own registries, the instances ECharts indexes by DOM node,
 * the React root Excalidraw mounts. The tile never held those, so it cannot
 * dispose them, and the library does not dispose them because it does not know
 * the page is done with it.
 *
 * A collector is the missing owner. Each tile registers the library-level
 * releases it needs next to its instance-level disposers, and they run after
 * them, in reverse order, when the tile goes away.
 */
export type ITechTileRelease = () => void;

/** How many releases a collector ran, and how many of them failed. */
export interface ITechTileCollection {
	readonly ran: number;
	readonly failed: number;
}

/**
 * Holds the library-level releases of one tile and runs them once.
 *
 * The order is not arbitrary: a library's own teardown expects its instance to
 * still exist, so sweeping Monaco's models before disposing the editor would
 * leave the editor pointing at a disposed model. Releases therefore run after
 * the instance disposers, newest first.
 *
 * A release that throws is caught and counted, because a collector must never
 * be the reason the next tile fails to mount.
 */
export class TechTileCollector {
	private readonly _releases: ITechTileRelease[] = [];
	private _collected = false;

	/**
	 * Registers a release.
	 *
	 * A release registered after the tile is already gone runs immediately, the
	 * way `track()` behaves: a tile destroyed while its library was still
	 * booting is the case that leaks most, and the resource that arrives late
	 * is exactly the one nobody would otherwise release.
	 */
	register(release: ITechTileRelease): void {
		if (this._collected) {
			runRelease(release);
			return;
		}
		this._releases.push(release);
	}

	/**
	 * Runs every registered release, newest first, and empties the list.
	 *
	 * Calling it again is a no-op, so a tile that is both destroyed by the
	 * laboratory and collected on departure releases once.
	 */
	collect(): ITechTileCollection {
		if (this._collected) return { ran: 0, failed: 0 };
		this._collected = true;
		let ran = 0;
		let failed = 0;
		for (const release of this._releases.splice(0).reverse()) {
			ran += 1;
			if (!runRelease(release)) failed += 1;
		}
		return { ran, failed };
	}

	/** Whether the collector has already run. */
	get collected(): boolean {
		return this._collected;
	}
}

/**
 * Runs one release and reports whether it survived.
 *
 * A failed teardown must never break the remaining releases, so the error is
 * swallowed here rather than in the loop: the loop has to keep going either
 * way, and the count is what the caller reads.
 */
function runRelease(release: ITechTileRelease): boolean {
	try {
		release();
		return true;
	} catch (error) {
		console.warn('A technology-lab release failed', error);
		return false;
	}
}
