import { BRAND_MARKS as VECTOR_MARKS } from './icons/brand-marks.constant';
import { PUBLIC_LINKS, TECHNOLOGY_MARQUEE } from './data.constant';
import type { IHeroPanelId, IPublicLink } from './types.interface';

/**
 * The canonical visual-identity registry.
 *
 * A portfolio shows a lot of marks: the platforms it publishes on, the
 * projects it ships, the games it plays and the technologies it builds with.
 * Every one of those marks has a name, a colour, a source and a destination,
 * and a mark that two surfaces declare is a mark whose two declarations can
 * drift apart. The Docker mark drifted between the footer and the Docker
 * cards once; the Print CV mark was written out twice.
 *
 * This module is the one place where an identity is declared. A surface asks
 * the registry for the mark of an identity and paints what it is given: the
 * registry owns the mark, the surface owns the layout.
 *
 * The registry is total over the identities the portfolio uses. The
 * identities are a closed union, so a new identity without an entry is a
 * compile error, and a lookup for an identity that is not there throws
 * instead of painting a substitute. A missing entry is a loud failure, never
 * a fallback glyph.
 */

/** How a mark reaches the screen. */
export type IVisualIdentityMedium = 'asset' | 'vector';

/**
 * `asset` is a file the browser paints as a picture — a raster logo or an
 * SVG document. `vector` is an SVG path the template paints inline, which
 * is the only way a mark can carry a stroke.
 *
 * Both halves of the adaptive-icon contract exist because an SVG document
 * loaded through `img` cannot receive a CSS stroke: an asset keeps its
 * canonical colour and gains a token-derived halo, an inline path keeps its
 * canonical colour and gains a token-derived outline.
 */
export type IVisualIdentityId =
	| 'cartago'
	| 'deathblitz'
	| 'docker'
	| 'github'
	| 'keyer'
	| 'linkedin'
	| 'minesweeper'
	| 'npm'
	| 'print-cv'
	| 'quickmodel'
	| 'snake'
	| 'steam-keys'
	| 'tanit'
	| 'tetris'
	| 'yampdf';

/** The mark of an identity, without the metadata that describes it. */
export interface IVisualMark {
	readonly label: string;
	readonly medium: IVisualIdentityMedium;
	readonly imageSrc?: string;
	readonly iconPath?: string;
	readonly color?: string;
}

/** Everything the portfolio knows about one identity. */
export interface IVisualIdentity extends IVisualMark {
	readonly id: IVisualIdentityId;
	/** Where the identity lives: the repository, the profile, the published game. */
	readonly repository?: string;
	/** Where the artwork came from, when the mark is a borrowed asset. */
	readonly source?: string;
}

/** The identity of a mark, without the fields that describe where it lives. */
type IVisualIdentityMetadata = Omit<IVisualIdentity, 'id' | 'imageSrc' | 'iconPath'>;

/**
 * The identities the portfolio shows.
 *
 * The record is typed against the closed union of identity ids, so an
 * identity that is declared in the union and missing here does not compile.
 */
const IDENTITY_METADATA: Readonly<
	Record<IVisualIdentityId, IVisualIdentityMetadata>
> = {
	cartago: {
		label: 'Cartago',
		medium: 'asset',
		color: 'var(--cyan)',
		source: 'Original Cartago brand artwork.',
	},
	docker: {
		label: 'Docker',
		medium: 'asset',
		color: '#2496ed',
		repository: 'https://hub.docker.com/u/cartagodocker',
	},
	github: {
		label: 'GitHub',
		medium: 'vector',
		color: '#ffffff',
		repository: 'https://github.com/CartagoGit',
	},
	linkedin: {
		label: 'LinkedIn',
		medium: 'asset',
		color: '#0a66c2',
		repository: 'https://www.linkedin.com/in/mario-cabrero-volarich',
	},
	npm: {
		label: 'npm',
		medium: 'vector',
		color: '#cb3837',
		repository: 'https://www.npmjs.com/~cartago-git',
	},
	/*
	 * The four arcade games are the only identities the portfolio owns
	 * outright: they have no public project of their own, so their marks are
	 * declared here, with the address the artwork was taken from and the
	 * published project it identifies.
	 */
	deathblitz: {
		label: 'DeathBlitz',
		medium: 'asset',
		repository: 'https://deathblitz.netlify.app/',
		source: 'https://deathblitz.netlify.app/favicon.png',
	},
	tetris: {
		label: 'Tetris',
		medium: 'asset',
		repository: 'https://cartago-tetris.netlify.app/',
		source: 'https://cartago-tetris.netlify.app/favicon.ico',
	},
	snake: {
		label: 'Snake',
		medium: 'asset',
		repository: 'https://cartago-snake.netlify.app/',
		source: 'https://cartago-snake.netlify.app/icon.png',
	},
	minesweeper: {
		label: 'Minesweeper',
		medium: 'asset',
		repository: 'https://cartago-minesweeper.netlify.app/',
		source: 'https://cartago-minesweeper.netlify.app/icon.png',
	},
	yampdf: {
		label: 'YamPdf',
		medium: 'asset',
		repository: 'https://github.com/CartagoGit/yampdf',
		source: 'Original YamPdf project artwork.',
	},
	tanit: {
		label: 'Tanit',
		medium: 'asset',
		repository: 'https://github.com/CartagoGit/api-source-tanit',
		source: 'Original Tanit project artwork.',
	},
	quickmodel: {
		label: 'QuickModel',
		medium: 'asset',
		repository: 'https://github.com/CartagoGit/quickmodel',
		source: 'Original QuickModel project artwork.',
	},
	'print-cv': {
		label: 'Print CV',
		medium: 'asset',
		repository: 'https://cartagogit.github.io/print-cv/',
		source: 'Original Print CV project artwork.',
	},
	'steam-keys': {
		label: 'Steam Keys',
		medium: 'asset',
		repository: 'https://github.com/CartagoGit/steam-keys',
		source: 'Original Steam Keys project artwork.',
	},
	keyer: {
		label: 'Keyer',
		medium: 'asset',
		repository: 'https://github.com/CartagoGit/Keyer',
		source: 'Original Keyer project artwork.',
	},
};

/**
 * The marks the identities own.
 *
 * The platform and the project marks belong to the public catalogue, which
 * already publishes the asset address of every link; the catalogue stays the
 * owner of those addresses and the registry stays the owner of the identity.
 * The game marks and the brand mark have no catalogue entry, so they are
 * declared here.
 */
const GAME_MARKS: Readonly<Record<string, string>> = {
	deathblitz: '/images/games/deathblitz.png',
	tetris: '/images/games/tetris.png',
	snake: '/images/games/snake.png',
	minesweeper: '/images/games/minesweeper.png',
};

/**
 * The marks of the identities that are drawn as an asset of the portfolio.
 */
const ASSET_MARKS: Readonly<Record<string, string>> = {
	cartago: '/icons/cartago.svg',
};

/**
 * The catalogue entry of every identity the public catalogue publishes.
 *
 * The catalogue label is the key: a platform or a project is named by its
 * label in the link rail, in the directory and in the footer, so the label
 * is what the surfaces ask the registry about.
 */
const CATALOGUE_IDENTITY: Readonly<Record<string, IVisualIdentityId>> = {
	LinkedIn: 'linkedin',
	GitHub: 'github',
	'Docker Hub': 'docker',
	npm: 'npm',
	YamPdf: 'yampdf',
        Tanit: 'tanit',
	QuickModel: 'quickmodel',
	'Print CV': 'print-cv',
	'Steam Keys': 'steam-keys',
	Keyer: 'keyer',
};

/** The reverse of the catalogue map, so an identity finds its own entry. */
const CATALOGUE_LABEL_BY_IDENTITY: ReadonlyMap<IVisualIdentityId, string> = new Map(
	Object.entries(CATALOGUE_IDENTITY).map(([label, id]) => [id, label]),
);

/** The identity of every demo that is not also a public project. */
const DEMO_IDENTITY: Readonly<Record<string, IVisualIdentityId>> = {
	DeathBlitz: 'deathblitz',
	Tetris: 'tetris',
	Snake: 'snake',
	Minesweeper: 'minesweeper',
};

/**
 * The identity of every project the Work page shows.
 *
 * The blocked panel has no public identity yet, so it is declared as such
 * instead of borrowing a mark from another project.
 */
const WORK_PROJECT_IDENTITY: Readonly<
	Record<IHeroPanelId, IVisualIdentityId | null>
> = {
	// DELENDAI-BLOCKED: the panel is not public yet, so it owns no mark.
	overview: null,
	documents: 'yampdf',
	workflows: 'tanit',
	quality: 'quickmodel',
	mobile: 'keyer',
	tooling: 'print-cv',
	delivery: 'steam-keys',
};

/** The catalogue entry of an identity, when the catalogue publishes it. */
function catalogueLink(id: IVisualIdentityId): IPublicLink | undefined {
	/*
	 * The entry declares its own identity, so the join survives a label that
	 * is renamed: the label of a link is copy, the identity is not.
	 */
	const byIdentity = PUBLIC_LINKS.find((link) => link.identity === id);
	if (byIdentity) return byIdentity;
	const label = CATALOGUE_LABEL_BY_IDENTITY.get(id);
	if (!label) return undefined;
	return PUBLIC_LINKS.find((link) => link.label === label);
}

/**
 * The canonical identity.
 *
 * The metadata is the registry's; the mark is the catalogue's when the
 * catalogue publishes the identity, and the registry's own when it does not.
 * An identity without a mark is a broken registry, so it throws.
 */
export function visualIdentity(id: IVisualIdentityId): IVisualIdentity {
	const metadata = IDENTITY_METADATA[id];
	if (!metadata) throw new Error(`Missing canonical visual identity: ${id}`);
	const link = catalogueLink(id);
	const imageSrc = link?.imageSrc ?? GAME_MARKS[id] ?? ASSET_MARKS[id];
	const iconPath = link?.iconPath;
	if (!imageSrc && !iconPath) {
		throw new Error(`Missing canonical mark for visual identity: ${id}`);
	}
	return {
		...metadata,
		id,
		imageSrc,
		iconPath,
		medium: imageSrc ? 'asset' : 'vector',
	};
}

/** Every identity the portfolio knows, in the order of the registry. */
export function visualIdentities(): readonly IVisualIdentity[] {
	return (Object.keys(IDENTITY_METADATA) as IVisualIdentityId[]).map((id) =>
		visualIdentity(id),
	);
}

/**
 * The identity of a public link.
 *
 * The footer, the work directory and the Docker cards all show the same
 * platforms; the registry resolves them so the three surfaces cannot
 * disagree about a mark.
 */
export function publicLinkIdentity(label: string): IVisualIdentity {
	const id = CATALOGUE_IDENTITY[label];
	if (!id) throw new Error(`Missing canonical public link identity: ${label}`);
	return visualIdentity(id);
}

/**
 * The identity of a demo.
 *
 * A demo that is also a public project shows the mark of that project, so
 * the Print CV path is declared by the public catalogue and not a second
 * time here.
 */
export function demoIdentity(title: string): IVisualIdentity {
	const id = DEMO_IDENTITY[title] ?? CATALOGUE_IDENTITY[title];
	if (!id) throw new Error(`Missing canonical demo identity: ${title}`);
	return visualIdentity(id);
}

/**
 * The identity of a Work project panel.
 *
 * The blocked panel is declared as having no identity; any other panel
 * without an entry is a broken registry and throws.
 */
export function projectIdentity(panelId: IHeroPanelId): IVisualIdentity | null {
	const id = WORK_PROJECT_IDENTITY[panelId];
	if (id === null) return null;
	return visualIdentity(id);
}

/**
 * The technologies the portfolio shows that the marquee does not declare.
 *
 * A brand with an icon of its own is shown with that icon; a concept
 * without one is shown with the concept glyph below.
 */
const ADDITIONAL_TECHNOLOGIES: Readonly<Record<string, IVisualMark>> = {
	Android: {
		label: 'Android',
		medium: 'vector',
		iconPath: VECTOR_MARKS.siAndroid.path,
		color: `#${VECTOR_MARKS.siAndroid.hex}`,
	},
	GraphQL: {
		label: 'GraphQL',
		medium: 'vector',
		iconPath: VECTOR_MARKS.siGraphql.path,
		color: `#${VECTOR_MARKS.siGraphql.hex}`,
	},
	'OpenAPI Initiative': {
		label: 'OpenAPI Initiative',
		medium: 'vector',
		iconPath: VECTOR_MARKS.siOpenapiinitiative.path,
		color: `#${VECTOR_MARKS.siOpenapiinitiative.hex}`,
	},
	Shell: {
		label: 'Shell',
		medium: 'vector',
		iconPath: VECTOR_MARKS.siShell.path,
		color: `#${VECTOR_MARKS.siShell.hex}`,
	},
	SQLite: {
		label: 'SQLite',
		medium: 'vector',
		iconPath: VECTOR_MARKS.siSqlite.path,
		color: `#${VECTOR_MARKS.siSqlite.hex}`,
	},
	Tauri: {
		label: 'Tauri',
		medium: 'vector',
		iconPath: VECTOR_MARKS.siTauri.path,
		color: `#${VECTOR_MARKS.siTauri.hex}`,
	},
	Zsh: {
		label: 'Zsh',
		medium: 'vector',
		iconPath: VECTOR_MARKS.siZsh.path,
		color: `#${VECTOR_MARKS.siZsh.hex}`,
	},
};

/**
 * The names a technology is known by in the product copy.
 *
 * The marquee publishes the long name of a technology; the interface chips
 * use the short one. Both resolve to the same identity.
 */
const TECHNOLOGY_ALIAS: Readonly<Record<string, string>> = {
	MCP: 'Model Context Protocol',
	OpenAPI: 'OpenAPI Initiative',
	'Tauri 2': 'Tauri',
};

/**
 * The marks of the concepts that have no brand of their own.
 *
 * A concept such as a CLI or a desktop target is not an identity, so it has
 * no canonical colour; it has a canonical *shape*, and the shape is declared
 * once, here.
 */
const CONCEPT_MARKS: Readonly<Record<string, IVisualMark>> = {
	plugins: {
		label: 'Plugins',
		medium: 'vector',
		iconPath:
			'M8 3h3v3H8V3Zm5 15h3v3h-3v-3ZM3 13h3v3H3v-3Zm15-5h3v3h-3V8ZM8.7 6.3l1.4 1.4L7 10.8 5.6 9.4l3.1-3.1Zm5.6 11.4-1.4-1.4 3.1-3.1 1.4 1.4-3.1 3.1Z',
		color: 'var(--cyan)',
	},
	ci: {
		label: 'CI',
		medium: 'vector',
		iconPath:
			'M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm0 2v14h10V5H7Zm2 3h6v2H9V8Zm0 4h4v2H9v-2Z',
		color: 'var(--lime)',
	},
	'static-analysis': {
		label: 'Static analysis',
		medium: 'vector',
		iconPath:
			'M4 3h11l5 5v13H4V3Zm11 2.4V9h3.6L15 5.4ZM7 12v2h8v-2H7Zm0 4v2h5v-2H7Z',
		color: 'var(--cyan)',
	},
	solid: {
		label: 'SOLID',
		medium: 'vector',
		iconPath:
			'm12 2 9 5v10l-9 5-9-5V7l9-5Zm0 2.3L5.8 8 12 11.7 18.2 8 12 4.3ZM5 9.7v6.1l6 3.4v-6.1L5 9.7Zm8 9.5 6-3.4V9.7l-6 3.5v6Z',
		color: '#7c6cff',
	},
	cli: {
		label: 'CLI',
		medium: 'vector',
		iconPath:
			'M3 4h18v16H3V4Zm2 2v12h14V6H5Zm2 3 4 3-4 3v-3Zm6 5h4v2h-4v-2Z',
		color: 'var(--ink)',
	},
	'css-print': {
		label: 'CSS print',
		medium: 'vector',
		iconPath:
			'M6 2h9l3 3v7h-2V6h-2V4H8v16h6v-2h2v4H6V2Zm6 8h10v4h-2v6H10v-10h2Zm2 2v6h4v-4h-4v-2Z',
		color: '#1572b6',
	},
	desktop: {
		label: 'Desktop',
		medium: 'vector',
		iconPath:
			'M3 4h18v13H3V4Zm2 2v9h14V6H5Zm5 13h4v3h-4v-3Z',
		color: 'var(--cyan)',
	},
	'docker-compose': {
		label: 'Docker Compose',
		medium: 'vector',
		iconPath:
			'M3 4h18v16H3V4Zm2 2v12h14V6H5Zm2 3 4 3-4 3v-3Zm6 5h4v2h-4v-2Z',
		color: 'var(--cyan)',
	},
};

/**
 * The mark of a technology that has no brand of its own.
 *
 * It is a declared identity, not a substitute for a missing one: a
 * technology the portfolio has never heard of is shown with this shape, and
 * the shape is registered here like every other mark.
 */
const GENERIC_TECHNOLOGY_MARK: IVisualMark = {
	label: 'Technology',
	medium: 'vector',
	iconPath:
		'M12 2 3 7v10l9 5 9-5V7l-9-5Zm0 2.3L17.7 7 12 9.7 6.3 7 12 4.3ZM5 8.7l6 3.3v7.2l-6-3.3V8.7Zm8 10.5V12l6-3.3v7.2l-6 3.3Z',
	color: 'var(--cyan)',
};

/** The identity slug of a technology name. */
function technologySlug(label: string): string {
	return label
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');
}

/**
 * The mark of a technology.
 *
 * The marquee is the owner of the technologies it declares, so a marquee
 * technology keeps its own path and its own colour. Everything else is
 * resolved here: the brands the marquee does not declare, the concepts
 * without a brand, and the names a technology is known by.
 */
export function technologyMark(label: string): IVisualMark {
	const marquee = TECHNOLOGY_MARQUEE.find(
		(technology) => technology.label === label,
	);
	if (marquee) {
		return {
			label: marquee.label,
			medium: 'vector',
			iconPath: marquee.iconPath,
			color: marquee.color,
		};
	}
	const alias = TECHNOLOGY_ALIAS[label];
	if (alias) {
		const aliased = technologyMark(alias);
		return { ...aliased, label };
	}
	const additional = ADDITIONAL_TECHNOLOGIES[label];
	if (additional) return additional;
	const concept = CONCEPT_MARKS[technologySlug(label)];
	if (concept) return concept;
	return GENERIC_TECHNOLOGY_MARK;
}

/**
 * The vector rendering of a brand the portfolio publishes.
 *
 * The catalogue paints GitHub and npm as inline paths; the registry keeps
 * those paths next to the identity that owns them, so a surface that paints
 * an identity inline and a surface that paints it as a picture agree.
 */
export function brandPath(label: string): string | undefined {
	const marquee = TECHNOLOGY_MARQUEE.find(
		(technology) => technology.label === label,
	);
	if (marquee) return marquee.iconPath;
	if (label === 'Docker') return VECTOR_MARKS.siDocker.path;
	if (label === 'GitHub') return VECTOR_MARKS.siGithub.path;
	if (label === 'npm') return VECTOR_MARKS.siNpm.path;
	return undefined;
}
