import type * as MonacoApi from 'monaco-editor/editor/editor.api';

/**
 * Isolates Monaco's dynamic import so the editor lands in its own chunk
 * instead of being inlined into the tile that uses it.
 *
 * The editor API is the only module the tile cannot do without. The syntax
 * definition travels in a chunk of its own, so a chunk that fails to arrive
 * has to cost the highlighting and never the editor: the two imports are
 * awaited one after the other and the optional one is caught.
 */
export async function loadMonacoEditor(): Promise<typeof MonacoApi> {
	const api = await import('monaco-editor/editor/editor.api');
	await loadSyntaxDefinitions();
	return api;
}

/**
 * Loads the syntax definition of the languages the samples are written in.
 *
 * JSON ships with the editor itself and plain text needs none, so this is
 * the TypeScript definition alone.
 */
async function loadSyntaxDefinitions(): Promise<void> {
	try {
		await import('monaco-editor/languages/definitions/javascript/register.js');
	} catch (error) {
		console.warn('Monaco started without its syntax definitions', error);
	}
}
