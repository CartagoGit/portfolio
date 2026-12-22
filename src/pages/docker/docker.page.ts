import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import {
	publicLinkImage,
	statusParts,
} from '../../domain/demo-visuals.constant';
import { TranslatePipe } from '../../lang/translate.pipe';
import { TranslateService } from '../../lang/translate.service';

/** The two public destinations every image exposes. */
type IDockerDestinationKind = 'hub' | 'source';

interface IDockerDestination {
	readonly kind: IDockerDestinationKind;
	readonly href: string;
}

interface IDockerImage {
	readonly name: string;
	readonly purpose: string;
	readonly command: string;
	readonly technologies: readonly string[];
	readonly destinations: readonly IDockerDestination[];
}

/**
 * The copy of each destination.
 *
 * The destinations are data, so the labels they are shown with are too:
 * the template reads one label key per kind instead of repeating the link
 * markup once per destination.
 */
const DESTINATION_LABELS: Readonly<Record<IDockerDestinationKind, string>> = {
	hub: 'pages.docker.hubLink',
	source: 'pages.docker.sourceLink',
};

/**
 * The public image catalogue.
 *
 * The status of an image is not written here: the localized copy lives with
 * the other content of the route, and one owner for the status is one owner
 * for the truth about it.
 */
const DOCKER_IMAGES: readonly IDockerImage[] = [
	{
		name: 'nodebun',
		purpose: 'Reproducible JavaScript development image with Node.js, Bun, npm, fnm and a configured zsh shell.',
		command: 'docker pull cartagodocker/nodebun:latest',
		technologies: ['Node.js', 'Bun', 'npm', 'zsh'],
		destinations: [
			{ kind: 'hub', href: 'https://hub.docker.com/r/cartagodocker/nodebun' },
			{ kind: 'source', href: 'https://github.com/CartagoGit/DockerNodeBun' },
		],
	},
	{
		name: 'zsh',
		purpose: 'Batteries-included zsh environment that can become the default shell for existing or newly created container users.',
		command: 'docker pull cartagodocker/zsh:latest',
		technologies: ['zsh', 'Linux', 'Shell'],
		destinations: [
			{ kind: 'hub', href: 'https://hub.docker.com/r/cartagodocker/zsh' },
			{ kind: 'source', href: 'https://github.com/CartagoGit/DockerZsh' },
		],
	},
	{
		name: 'ionic-cover',
		purpose: 'Complete Ionic and Capacitor workspace with Angular, Gradle and Android tooling ready for mobile builds.',
		command: 'docker pull cartagodocker/ionic-cover:latest',
		technologies: ['Ionic', 'Capacitor', 'Angular', 'Android'],
		destinations: [
			{ kind: 'hub', href: 'https://hub.docker.com/r/cartagodocker/ionic-cover' },
			{ kind: 'source', href: 'https://github.com/CartagoGit/DockerIonicCover' },
		],
	},
	{
		name: 'angular',
		purpose: 'Preconfigured Angular CLI development environment for clean installations and repeatable frontend tasks.',
		command: 'docker pull cartagodocker/angular:latest',
		technologies: ['Angular', 'TypeScript', 'Node.js'],
		destinations: [
			{ kind: 'hub', href: 'https://hub.docker.com/r/cartagodocker/angular' },
			{ kind: 'source', href: 'https://github.com/CartagoGit/DockerAngular' },
		],
	},
	{
		name: 'nestjs-cover',
		purpose: 'NestJS-oriented container for API work, with the development tooling separated from application code.',
		command: 'docker pull cartagodocker/nestjs-cover:latest',
		technologies: ['NestJS', 'TypeScript', 'Node.js'],
		destinations: [
			{ kind: 'hub', href: 'https://hub.docker.com/r/cartagodocker/nestjs-cover' },
			{ kind: 'source', href: 'https://github.com/CartagoGit/DockerNestJsCover' },
		],
	},
	{
		name: 'docker-graphql',
		purpose: 'Container composition example for learning how GraphQL services and Docker networking fit together.',
		command: 'docker pull cartagodocker/docker-graphql:latest',
		technologies: ['GraphQL', 'Docker Compose', 'Node.js'],
		destinations: [
			{ kind: 'hub', href: 'https://hub.docker.com/r/cartagodocker/docker-graphql' },
			{ kind: 'source', href: 'https://github.com/CartagoGit/docker-graphql' },
		],
	},
];

@Component({
	selector: 'app-docker-page',
	imports: [TranslatePipe],
	templateUrl: './docker.page.html',
	styleUrl: './docker.page.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DockerPageComponent {
	private readonly _translate = inject(TranslateService);
	readonly images = DOCKER_IMAGES;
	/** The Docker mark, resolved by the registry the footer also reads. */
	readonly dockerVisualSrc = publicLinkImage('Docker Hub');

	imageStatus(image: IDockerImage): string {
		return this._translate.instant(`content.dockerImages.${image.name}.status`);
	}

	/** The badges a status is shown with; the split itself lives in the registry. */
	imageStatusParts(image: IDockerImage): readonly string[] {
		return statusParts(this.imageStatus(image));
	}

	imagePurpose(image: IDockerImage): string {
		return this._translate.instant(`content.dockerImages.${image.name}.purpose`);
	}

	destinationLabel(destination: IDockerDestination): string {
		return this._translate.instant(DESTINATION_LABELS[destination.kind]);
	}
}
