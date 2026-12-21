import {
	LINK_DETAILS,
	PROJECT_DETAILS,
	PROJECT_STATUSES,
} from '../../domain/catalogue-copy.constant';
import type { ITranslationMap } from '../types.interface';

/**
 * The English copy of a catalogue entry is read from the catalogue.
 *
 * The public catalogue owns the public facts; this file localises them.
 * Writing the same English sentence in both places is how the two copies
 * drift apart — and they had: the catalogue said "deliberately exhaustive
 * test surface" where this file said "exhaustive test surface", and the
 * catalogue called a project open source that ships a proprietary licence.
 * One owner, one sentence, one truth.
 *
 * The sentences are read from the module that carries the words alone, so
 * importing them here does not drag the marks of every technology into the
 * chunk that carries the twenty locales.
 */
const projectCopy = (id: string): { detail: string; status: string } => {
	const detail = PROJECT_DETAILS[id];
	const status = PROJECT_STATUSES[id];
	if (!detail || !status)
		throw new Error(`Missing project copy for panel: ${id}`);
	return { detail, status };
};

const linkCopy = (label: string): string => {
	const detail = LINK_DETAILS[label];
	if (!detail) throw new Error(`Missing public link copy for: ${label}`);
	return detail;
};

export const contentEn: ITranslationMap['content'] = {
	projects: {
		/*
		 * DELENDAI-BLOCKED: the panel is not in the catalogue while the
		 * repository is blocked, so its copy has no catalogue to read.
		 */
		overview: {
			detail: 'A project-agnostic MCP server that exposes isolated capabilities for structured agent workflows.',
			status: 'Open source · CLI + MCP server',
		},
		documents: projectCopy('documents'),
		workflows: projectCopy('workflows'),
		quality: projectCopy('quality'),
		mobile: projectCopy('mobile'),
		tooling: projectCopy('tooling'),
		delivery: projectCopy('delivery'),
	},
	capabilities: {
		product: {
			eyebrow: '01 / Product interfaces',
			title: 'Operational by design.',
			detail: 'Interfaces for people who use them all day: dense information, clear next actions and graceful empty states.',
			proof: 'Workflow interfaces · complex forms · interaction design',
			example: 'Dense workflows with clear next actions, role-aware forms and deliberate empty states.',
		},
		architecture: {
			eyebrow: '02 / Angular architecture',
			title: 'Explicitly reactive.',
			detail: 'Standalone components, signals and typed boundaries make state changes understandable, testable and fast.',
			proof: 'Zoneless Calculator · production Angular patterns',
			example: 'Standalone Angular, explicit signals and typed boundaries keep monitor, renderer and shell independently testable.',
		},
		mobile: {
			eyebrow: '03 / Mobile delivery',
			title: 'One product, more surfaces.',
			detail: 'Web workflows designed for touch, constrained space and release-ready Android delivery.',
			proof: 'Web + Android operational delivery',
			example: 'Responsive web journeys can move to Android with Capacitor without merely shrinking the desktop interface.',
		},
		quality: {
			eyebrow: '04 / Testing & quality',
			title: 'Confidence is a feature.',
			detail: 'A focused testing pyramid, semantic HTML and performance budgets keep product work reliable as it grows.',
			proof: 'Unit → integration → dependable releases',
			example: 'Unit gates, browser smoke, focus checks and production/SSR builds validate the states users receive.',
		},
		systems: {
			eyebrow: '05 / Design systems',
			title: 'Consistent, not repetitive.',
			detail: 'Flexible primitives turn a visual language into reusable, accessible interfaces without flattening every screen.',
			proof: 'Reusable UI patterns · states · responsive rules',
			example: 'Tokens, card contracts and shared motion primitives keep routes coherent rather than cloned.',
		},
		tooling: {
			eyebrow: '06 / Developer tooling',
			title: 'The frontend has an engine room.',
			detail: 'Typed contracts, CLIs and MCP tooling turn repeated engineering work into dependable workflows.',
			proof: 'YamPdf · QuickModel · Keyer',
			example: 'YamPdf, QuickModel and Keyer turn repeated work into typed, reviewable CLI and MCP workflows.',
		},
	},
	knowledgeExamples: {
		frontend: 'A print-safe Vue CV and this zoneless Angular portfolio show component state, typography and delivery constraints.',
		mobile: 'The constrained monitor and a local-first desktop workflow cover touch sizing, offline state and platform boundaries.',
		quality: 'QuickModel’s transformation matrix and Print CV’s end-to-end surface show how contracts and tests share one quality gate.',
		tooling: 'YamPdf exposes typed MCP capabilities while Keyer publishes a focused encryption CLI.',
		systems: 'YamPdf plugin boundaries and QuickModel adapters demonstrate ownership, composition and testable fault lines.',
		backend: 'Tanit exports portable API contracts while Keyer isolates secret handling in a small public package.',
	},
	dockerImages: {
		nodebun: {
			status: 'Maintained · updated 2026',
			purpose: 'Reproducible JavaScript development image with Node.js, Bun, npm, fnm and zsh.',
		},
		zsh: {
			status: 'Maintained · updated 2026',
			purpose: 'Batteries-included zsh environment for existing or newly created container users.',
		},
		'ionic-cover': {
			status: 'Ready toolchain',
			purpose: 'Complete Ionic and Capacitor workspace with Angular, Gradle and Android tooling.',
		},
		angular: {
			status: 'Ready toolchain',
			purpose: 'Preconfigured Angular CLI environment for clean, repeatable frontend tasks.',
		},
		'nestjs-cover': {
			status: 'Ready toolchain',
			purpose: 'NestJS-oriented container that separates development tooling from application code.',
		},
		'docker-graphql': {
			status: 'Archived integration example',
			purpose: 'Container example for learning how GraphQL services and Docker networking fit together.',
		},
	},
	publicLinkDetails: {
		linkedin: linkCopy('LinkedIn'),
		github: linkCopy('GitHub'),
		'docker-hub': linkCopy('Docker Hub'),
		npm: linkCopy('npm'),
		/*
		 * DELENDAI-BLOCKED: the link is not in the catalogue while the
		 * repository is blocked, so its copy has no catalogue to read.
		 */
		delendai: 'MCP server and plugin system with explicit agent capabilities.',
		yampdf: linkCopy('YamPdf'),
		tanit: linkCopy('Tanit'),
		quickmodel: linkCopy('QuickModel'),
		'print-cv': linkCopy('Print CV'),
		'steam-keys': linkCopy('Steam Keys'),
		keyer: linkCopy('Keyer'),
	},
	terms: {
		bun: 'Bun',
		sdk: 'SDK',
		angular: 'Angular', scss: 'SCSS', 'responsive-ui': 'Responsive UI', 'angular-22': 'Angular 22', signals: 'Signals', zoneless: 'Zoneless', ionic: 'Ionic', capacitor: 'Capacitor', android: 'Android', vitest: 'Vitest', accessibility: 'Accessibility', performance: 'Performance', tokens: 'Tokens', cdk: 'CDK', storybook: 'Storybook', typescript: 'TypeScript', mcp: 'MCP', docker: 'Docker', plugins: 'Plugins', ci: 'CI', 'static-analysis': 'Static analysis', openapi: 'OpenAPI', solid: 'SOLID', npm: 'npm', cli: 'CLI', vue: 'Vue', zod: 'Zod', 'css-print': 'CSS print', 'tauri-2': 'Tauri 2', sqlite: 'SQLite', desktop: 'Desktop',
	},
	technologies: {
		angular: 'Framework for typed standalone applications, signals, SSR and lazy routes.',
		'angular-material': 'Accessible primitives for dense forms, tables and keyboard-ready controls.',
		bun: 'Fast JavaScript runtime and package manager for tools, tests and local workflows.',
		capacitor: 'Bridge that packages web workflows as native mobile applications.',
		claude: 'External AI collaboration tool used for structured development reviews.',
		docker: 'Container packaging for reproducible development and delivery environments.',
		electron: 'Desktop shell for TypeScript interfaces that require local operating-system APIs.',
		eslint: 'Static analysis for shared correctness and consistency rules.',
		firebase: 'Managed backend services for authentication, storage and realtime data.',
		git: 'Distributed version control for traceable changes and collaboration.',
		github: 'Source, issue, action and Pages platform for public delivery.',
		'github-actions': 'CI/CD automation for repeatable checks and gated deployments.',
		'github-copilot': 'AI coding assistant used with tests, type checks and review gates.',
		'gitlab-ci': 'Pipeline runner for repositories and delivery jobs hosted on GitLab.',
		grok: 'Research model evaluated for code and product exploration, not a runtime dependency.',
		ionic: 'Touch-first UI components and navigation for hybrid mobile products.',
		jest: 'JavaScript test runner used where an existing ecosystem requires it.',
		kotlin: 'Android and backend-adjacent language for platform-specific integrations.',
		linux: 'Primary development and deployment environment for reproducible tooling.',
		minimax: 'External multimodal AI platform evaluated for media and generation experiments.',
		'model-context-protocol': 'Standard for exposing typed tools and resources to agents.',
		mongodb: 'Document database for aggregate-shaped operational data.',
		mongoose: 'Typed modelling layer for MongoDB validation and persistence.',
		nestjs: 'Structured Node framework for APIs with explicit modules and validation.',
		'node-js': 'JavaScript server runtime for SSR and package ecosystems.',
		npm: 'Package registry and client used to publish and consume tooling.',
		nx: 'Monorepo orchestration with task graphs and dependency boundaries.',
		opencode: 'Coding agent used to exercise and compare repository workflows.',
		prettier: 'Deterministic formatter for stable and low-noise source reviews.',
		primeng: 'Mature Angular components for themeable operational interfaces.',
		prisma: 'Typed database toolkit with schema-driven clients and migrations.',
		react: 'Component library used by evidenced public experiments and projects.',
		rxjs: 'Observable streams for cancellable and composable asynchronous work.',
		sass: 'Structured CSS language for tokens, mixins and owned visual layers.',
		storybook: 'Isolated component workbench for states, themes and accessibility.',
		'tailwind-css': 'Token-oriented utility styling for rapid interface composition.',
		typescript: 'Typed language for frontend, backend, tooling and domain contracts.',
		vite: 'Fast development and build tool for modern frontend packages.',
		vitest: 'Fast test runner for component, domain and integration coverage.',
		vue: 'Progressive framework used for the publicly delivered print CV.',
		zod: 'Runtime schema validation for untrusted form, data and integration boundaries.',
	},
};
