import type * as MonacoApi from 'monaco-editor/editor/editor.api';

/**
 * Isolates Monaco's dynamic import so the editor lands in its own chunk
 * instead of being inlined into the tile that uses it.
 */
export async function loadMonacoEditor(): Promise<typeof MonacoApi> {
	const [api] = await Promise.all([
		import('monaco-editor/editor/editor.api'),
		import('monaco-editor/languages/definitions/javascript/register.js'),
	]);
	return api;
}
