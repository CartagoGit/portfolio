/**
 * Gives a drawing buffer back to the browser.
 *
 * Four of the eight tiles own a canvas and three of them a WebGL context, and
 * neither is returned by disposing the renderer: `renderer.dispose()` drops the
 * renderer's own state and leaves the context alive until the garbage collector
 * happens to reach it. A browser caps how many live contexts a page may hold,
 * so a laboratory that mounts eight tiles in a row without losing any of them
 * is one that eventually fails to create the ninth.
 *
 * Losing the context returns the GPU resources. Zeroing the backing store
 * returns the memory: a canvas keeps its pixels allocated until it is resized
 * away from them, whether or not anything still draws into it.
 */
export function releaseCanvas(canvas: HTMLCanvasElement | null): void {
	if (!canvas) return;
	try {
		const context =
			canvas.getContext('webgl2') ?? canvas.getContext('webgl');
		context?.getExtension('WEBGL_lose_context')?.loseContext();
	} catch {
		/* A canvas that refuses its context is already released. */
	}
	/*
	 * A zero-sized canvas allocates nothing. The element itself is left in
	 * place: the tile that owned it is already gone, and whoever removes it
	 * from the document is not this function's business.
	 */
	canvas.width = 0;
	canvas.height = 0;
}

/**
 * Releases every canvas under a root the tile owned.
 *
 * Phaser creates its own canvas and removes it from the document when the game
 * is destroyed, so the tile keeps the element and passes it here; a library
 * that leaves its canvas in the page is swept by its container instead.
 */
export function releaseCanvases(root: HTMLElement | null): void {
	if (!root) return;
	for (const canvas of root.querySelectorAll('canvas')) {
		releaseCanvas(canvas);
	}
}
