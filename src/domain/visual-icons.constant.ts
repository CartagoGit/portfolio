import { BRAND_MARKS as VECTOR_MARKS } from './icons/brand-marks.constant';
import type { IHeroPanelId } from './types.interface';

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
 * The mark every identity owns.
 *
 * The registry is the only place a mark is declared: the catalogue reads the
 * mark of an identity from here, so the rail, the footer, the directory, the
 * cards and the marquee cannot answer the same identity with two different
 * marks. An identity owns a picture, an inline path, or neither — and an
 * identity that owns neither is a broken registry.
 */
const IDENTITY_MARKS: Readonly<
	Record<IVisualIdentityId, { imageSrc?: string; iconPath?: string }>
> = {
	cartago: { imageSrc: '/icons/cartago.svg' },
	deathblitz: { imageSrc: '/images/games/deathblitz.png' },
	docker: { imageSrc: '/images/projects/docker.svg' },
	github: { iconPath: VECTOR_MARKS.siGithub.path },
	keyer: { imageSrc: '/images/projects/keyer.svg' },
	linkedin: { imageSrc: '/icons/linkedin.svg' },
	minesweeper: { imageSrc: '/images/games/minesweeper.png' },
	npm: { iconPath: VECTOR_MARKS.siNpm.path },
	'print-cv': { imageSrc: '/images/projects/print-cv.svg' },
	quickmodel: { imageSrc: '/images/projects/quickmodel.png' },
	snake: { imageSrc: '/images/games/snake.png' },
	'steam-keys': { imageSrc: '/images/projects/steam-keys.svg' },
	tanit: { imageSrc: '/images/projects/tanit.svg' },
	tetris: { imageSrc: '/images/games/tetris.png' },
	yampdf: { imageSrc: '/images/projects/yampdf.webp' },
};

/**
 * The identity of every demo the catalogue publishes.
 *
 * A demo that is also a public project — Print CV — resolves to that
 * project's identity, so the demo and the project cannot show two marks.
 */
const DEMO_IDENTITY: Readonly<Record<string, IVisualIdentityId>> = {
	DeathBlitz: 'deathblitz',
	Tetris: 'tetris',
	Snake: 'snake',
	Minesweeper: 'minesweeper',
	'Print CV': 'print-cv',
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

/**
 * The canonical identity.
 *
 * The registry owns the metadata and the mark, so one identity answers with
 * one mark, one colour and one label on every surface. An identity without a
 * mark is a broken registry, so it throws.
 *
 * The medium is derived from the mark — a picture is an asset, an inline
 * path is a vector — and the declared medium has to agree with it: a
 * declaration that disagrees with the mark is a registry that lies about
 * what it paints.
 */
export function visualIdentity(id: IVisualIdentityId): IVisualIdentity {
	const metadata = IDENTITY_METADATA[id];
	if (!metadata) throw new Error(`Missing canonical visual identity: ${id}`);
	const mark = IDENTITY_MARKS[id];
	const imageSrc = mark?.imageSrc;
	const iconPath = mark?.iconPath;
	if (!imageSrc && !iconPath) {
		throw new Error(`Missing canonical mark for visual identity: ${id}`);
	}
	const medium: IVisualIdentityMedium = imageSrc ? 'asset' : 'vector';
	if (metadata.medium !== medium) {
		throw new Error(`The declared medium of ${id} is not the medium of its mark`);
	}
	return { ...metadata, id, imageSrc, iconPath, medium };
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
 * platforms; the registry resolves them by identity — never by label — so
 * the three surfaces cannot disagree about a mark, and a renamed label
 * cannot leave a mark without an owner.
 */
export function publicLinkIdentity(identity: IVisualIdentityId): IVisualIdentity {
	return visualIdentity(identity);
}

/**
 * The identity of a demo.
 *
 * A demo that is also a public project shows the mark of that project, so
 * the Print CV mark is declared once, by the identity it belongs to.
 */
export function demoIdentity(title: string): IVisualIdentity {
	const id = DEMO_IDENTITY[title];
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
 * The technologies that are also a canonical identity.
 *
 * A technology the portfolio publishes as a platform — Docker, GitHub, npm —
 * is the same identity the registry answers for, so the technology mark is
 * the identity mark: one identity, one mark, one colour. Without this join a
 * technology lookup and a link lookup would answer for the same identity with
 * two different declarations.
 */
const TECHNOLOGY_IDENTITY = {
	Docker: 'docker',
	GitHub: 'github',
	npm: 'npm',
} as const satisfies Readonly<Record<string, IVisualIdentityId>>;

/** The path and the colour a marquee brand declares. */
interface IMarqueeBrand {
	readonly path: string;
	readonly color: string;
}

/**
 * The brands the marquee shows that are not a canonical identity.
 *
 * A brand that is also a platform — Docker, GitHub, npm — is deliberately
 * absent: its mark belongs to its identity, and a second declaration here is
 * exactly the drift this registry exists to prevent.
 */
const MARQUEE_MARKS = {
	'Angular Material': { path: VECTOR_MARKS.siMaterialdesign.path, color: '#757575' },
	Angular: { path: VECTOR_MARKS.siAngular.path, color: '#ff2d95' },
	Bun: { path: VECTOR_MARKS.siBun.path, color: '#f9f1e1' },
	Capacitor: { path: VECTOR_MARKS.siCapacitor.path, color: '#119eff' },
	Claude: { path: VECTOR_MARKS.siClaude.path, color: '#d97757' },
	ESLint: { path: VECTOR_MARKS.siEslint.path, color: '#4b32c3' },
	Electron: { path: VECTOR_MARKS.siElectron.path, color: '#47848f' },
	Firebase: { path: VECTOR_MARKS.siFirebase.path, color: '#dd2c00' },
	Git: { path: VECTOR_MARKS.siGit.path, color: '#f05032' },
	'GitHub Actions': { path: VECTOR_MARKS.siGithubactions.path, color: '#2088ff' },
	'GitHub Copilot': { path: VECTOR_MARKS.siGithubcopilot.path, color: '#ffffff' },
	'GitLab CI': { path: VECTOR_MARKS.siGitlab.path, color: '#fc6d26' },
	Grok: { path: VECTOR_MARKS.siX.path, color: '#e8e8e8' },
	Ionic: { path: VECTOR_MARKS.siIonic.path, color: '#3880ff' },
	Jest: { path: VECTOR_MARKS.siJest.path, color: '#c21325' },
	Kotlin: { path: VECTOR_MARKS.siKotlin.path, color: '#7f52ff' },
	Linux: { path: VECTOR_MARKS.siLinux.path, color: '#fcc624' },
	MiniMax: { path: VECTOR_MARKS.siMinimax.path, color: '#e8e8e8' },
	'Model Context Protocol': {
		path: VECTOR_MARKS.siModelcontextprotocol.path,
		color: '#ffffff',
	},
	MongoDB: { path: VECTOR_MARKS.siMongodb.path, color: '#47a248' },
	Mongoose: { path: VECTOR_MARKS.siMongoose.path, color: '#880000' },
	NestJS: { path: VECTOR_MARKS.siNestjs.path, color: '#e0234e' },
	'Node.js': { path: VECTOR_MARKS.siNodedotjs.path, color: '#339933' },
	Nx: { path: VECTOR_MARKS.siNx.path, color: '#143055' },
	OpenCode: { path: VECTOR_MARKS.siOpencode.path, color: '#e8e8e8' },
	Prettier: { path: VECTOR_MARKS.siPrettier.path, color: '#f7b93e' },
	PrimeNG: { path: VECTOR_MARKS.siPrimeng.path, color: '#dd0031' },
	Prisma: { path: VECTOR_MARKS.siPrisma.path, color: '#2d3748' },
	React: { path: VECTOR_MARKS.siReact.path, color: '#61dafb' },
	RxJS: { path: VECTOR_MARKS.siReactivex.path, color: '#b7178c' },
	Sass: { path: VECTOR_MARKS.siSass.path, color: '#cc6699' },
	Storybook: { path: VECTOR_MARKS.siStorybook.path, color: '#ff4785' },
	'Tailwind CSS': { path: VECTOR_MARKS.siTailwindcss.path, color: '#06b6d4' },
	TypeScript: { path: VECTOR_MARKS.siTypescript.path, color: '#3178c6' },
	Vite: { path: VECTOR_MARKS.siVite.path, color: '#646cff' },
	Vitest: { path: VECTOR_MARKS.siVitest.path, color: '#6e9f18' },
	Vue: { path: VECTOR_MARKS.siVuedotjs.path, color: '#4fc08d' },
	Zod: { path: VECTOR_MARKS.siZod.path, color: '#3e67b1' },
} as const satisfies Readonly<Record<string, IMarqueeBrand>>;

/** Every technology the marquee shows. */
export type IMarqueeTechnology =
	| keyof typeof MARQUEE_MARKS
	| keyof typeof TECHNOLOGY_IDENTITY;

/** The labels of the technologies the marquee shows. */
export const MARQUEE_TECHNOLOGIES: readonly IMarqueeTechnology[] = Object.freeze([
	...(Object.keys(MARQUEE_MARKS) as Array<keyof typeof MARQUEE_MARKS>),
	...(Object.keys(TECHNOLOGY_IDENTITY) as Array<keyof typeof TECHNOLOGY_IDENTITY>),
]);

/** The identity a technology resolves to, when it is a canonical identity. */
function technologyIdentity(label: string): IVisualIdentityId | undefined {
	return (TECHNOLOGY_IDENTITY as Readonly<Record<string, IVisualIdentityId>>)[label];
}

/** The mark a marquee brand declares, when the marquee declares it. */
function marqueeMark(label: string): IMarqueeBrand | undefined {
	return (MARQUEE_MARKS as Readonly<Record<string, IMarqueeBrand>>)[label];
}

/**
 * The marks of the concepts that have no brand of their own.
 *
 * A concept such as a CLI or a desktop target is not an identity, so it has
 * no canonical colour; it has a canonical *shape*, and the shape is declared
 * once, here. The key is the label the copy uses: a label that is not
 * declared here does not resolve onto a concept by accident.
 */
const CONCEPT_MARKS: Readonly<Record<string, IVisualMark>> = {
	Plugins: {
		label: 'Plugins',
		medium: 'vector',
		iconPath:
			'M8 3h3v3H8V3Zm5 15h3v3h-3v-3ZM3 13h3v3H3v-3Zm15-5h3v3h-3V8ZM8.7 6.3l1.4 1.4L7 10.8 5.6 9.4l3.1-3.1Zm5.6 11.4-1.4-1.4 3.1-3.1 1.4 1.4-3.1 3.1Z',
		color: 'var(--cyan)',
	},
	CI: {
		label: 'CI',
		medium: 'vector',
		iconPath:
			'M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm0 2v14h10V5H7Zm2 3h6v2H9V8Zm0 4h4v2H9v-2Z',
		color: 'var(--lime)',
	},
	'Static analysis': {
		label: 'Static analysis',
		medium: 'vector',
		iconPath:
			'M4 3h11l5 5v13H4V3Zm11 2.4V9h3.6L15 5.4ZM7 12v2h8v-2H7Zm0 4v2h5v-2H7Z',
		color: 'var(--cyan)',
	},
	SOLID: {
		label: 'SOLID',
		medium: 'vector',
		iconPath:
			'm12 2 9 5v10l-9 5-9-5V7l9-5Zm0 2.3L5.8 8 12 11.7 18.2 8 12 4.3ZM5 9.7v6.1l6 3.4v-6.1L5 9.7Zm8 9.5 6-3.4V9.7l-6 3.5v6Z',
		color: '#7c6cff',
	},
	CLI: {
		label: 'CLI',
		medium: 'vector',
		iconPath:
			'M3 4h18v16H3V4Zm2 2v12h14V6H5Zm2 3 4 3-4 3v-3Zm6 5h4v2h-4v-2Z',
		color: 'var(--ink)',
	},
	'CSS print': {
		label: 'CSS print',
		medium: 'vector',
		iconPath:
			'M6 2h9l3 3v7h-2V6h-2V4H8v16h6v-2h2v4H6V2Zm6 8h10v4h-2v6H10v-10h2Zm2 2v6h4v-4h-4v-2Z',
		color: '#1572b6',
	},
	Desktop: {
		label: 'Desktop',
		medium: 'vector',
		iconPath:
			'M3 4h18v13H3V4Zm2 2v9h14V6H5Zm5 13h4v3h-4v-3Z',
		color: 'var(--cyan)',
	},
	'Docker Compose': {
		label: 'Docker Compose',
		medium: 'vector',
		iconPath:
			'M3 4h18v16H3V4Zm2 2v12h14V6H5Zm2 3 4 3-4 3v-3Zm6 5h4v2h-4v-2Z',
		color: 'var(--cyan)',
	},
	SDK: {
		label: 'SDK',
		medium: 'vector',
		iconPath:
			'M8.7 6.3 3 12l5.7 5.7 1.4-1.4L5.8 12l4.3-4.3-1.4-1.4ZM15.3 6.3 21 12l-5.7 5.7-1.4-1.4 4.3-4.3-4.3-4.3 1.4-1.4Z',
		color: 'var(--cyan)',
	},
};

/**
 * The mark of a technology.
 *
 * An identity resolves first, so a technology the portfolio publishes as a
 * platform is answered with the mark the registry owns for that identity.
 * Everything else is resolved here: the brands the marquee declares, the
 * brands the marquee does not declare, the concepts without a brand, and the
 * names a technology is known by.
 *
 * A technology the registry does not know throws: a missing mark is a broken
 * registry, and a broken registry fails loudly instead of painting a
 * substitute glyph. Nothing is normalised into a concept key — an
 * unregistered label never paints a concept's glyph.
 */
export function technologyMark(label: string): IVisualMark {
	const identity = technologyIdentity(label);
	if (identity) return visualIdentity(identity);
	const marquee = marqueeMark(label);
	if (marquee) {
		return {
			label,
			medium: 'vector',
			iconPath: marquee.path,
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
	const concept = CONCEPT_MARKS[label];
	if (concept) return concept;
	throw new Error(`Missing canonical technology mark: ${label}`);
}
