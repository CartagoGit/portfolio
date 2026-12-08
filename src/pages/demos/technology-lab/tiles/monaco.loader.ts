import type * as MonacoApi from 'monaco-editor/editor/editor.api';

/**
 * Isolates Monaco's dynamic import so the editor lands in its own chunk
 * instead of being inlined into the tile that uses it.
 *
 * The tile offers three languages, so the syntax definition of TypeScript
 * is loaded with it: JSON ships with the editor itself and plain text
 * needs none.
 */
export async function loadMonacoEditor(): Promise<typeof MonacoApi> {
	const [api] = await Promise.all([
		import('monaco-editor/editor/editor.api'),
		import('monaco-editor/languages/definitions/javascript/register.js'),
	]);
	return api;
}
