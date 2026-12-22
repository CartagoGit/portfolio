/**
 * The words of the catalogue.
 *
 * The catalogue carries the facts of every project and every public link:
 * its address, its mark and its sentence. The sentences are the only part
 * the translations need, and a translation file that imports the whole
 * catalogue drags every mark of every technology into the chunk that carries
 * the twenty locales — one shared chunk that every visitor downloads.
 *
 * So the words live here, on their own, and the catalogue reads them. The
 * two copies cannot drift: the catalogue has one sentence per entry, and
 * this file declares the same one.
 */

/** The sentence of a public link, by its label. */
export const LINK_DETAILS: Readonly<Record<string, string>> = {
	'LinkedIn': 'Professional profile, product engineering background and direct contact.',
	'GitHub': 'Public repositories, source history and delivery evidence for open-source work.',
	'Docker Hub': 'Public container images for reproducible development and deployment.',
	'npm': 'Published TypeScript packages and command-line tooling for real use.',
	'YamPdf': 'Real PDFs from your language, with real CSS: render, merge and compose documents, with no server and no template language.',
	'Tanit': 'Static API discovery across backend frameworks with portable exports.',
	'QuickModel': 'Typed serialization and validation around SOLID transformation adapters.',
	'Print CV': 'Bilingual Vue CV builder with validation, tests and a deliberate paper layout.',
	'Steam Keys': 'Local-first desktop manager for private game-key records.',
	'Keyer': 'Published CLI and library for encrypting secrets and environment files.',
};

/** The sentence of a project, by its id. */
export const PROJECT_DETAILS: Readonly<Record<string, string>> = {
	'documents': 'Real PDFs from your language, with real CSS. One Rust core behind a C ABI, with thin adapters per language: render, merge, split and compose documents from HTML and CSS, with no server, no daemon and no template language.',
	'workflows': 'Static API source discovery with exports for Postman, Bruno, Insomnia, HAR, OpenAPI and cURL.',
	'quality': 'SOLID modelling, transformation and validation adapters with an exhaustive test surface.',
	'mobile': 'A published TypeScript package for encrypting keys and environment files before delivery.',
	'tooling': 'A bilingual, Zod-validated CV application with a print layout tuned for real paper.',
	'delivery': 'A local-first Tauri and SQLite desktop manager with no cloud account or telemetry.',
};

/** The status of a project, by its id. */
export const PROJECT_STATUSES: Readonly<Record<string, string>> = {
	'documents': 'Working pre-alpha · public repository',
	'workflows': 'Public repository · multi-format exports',
	'quality': 'Pre-release · public repository',
	'mobile': 'Published package · public CLI',
	'tooling': 'Live demo · print-ready',
	'delivery': 'Desktop source · local-first',
};

/**
 * The sentence of a public link.
 *
 * A link without a sentence is a broken catalogue, so the lookup says so
 * instead of answering with nothing.
 */
export function linkDetail(label: string): string {
	const detail = LINK_DETAILS[label];
	if (!detail) throw new Error(`Missing catalogue sentence for link: ${label}`);
	return detail;
}

/** The sentence of a project. */
export function projectDetail(id: string): string {
	const detail = PROJECT_DETAILS[id];
	if (!detail) throw new Error(`Missing catalogue sentence for project: ${id}`);
	return detail;
}
