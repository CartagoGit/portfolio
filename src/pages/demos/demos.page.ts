import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
	demoPresentations,
	type IDemoPresentation,
} from '../../domain/demo-visuals.constant';
import { TranslatePipe } from '../../lang/translate.pipe';
import { ArcadeGamesComponent } from './arcade/arcade-games.component';
import { DemoGamesComponent } from './games/demo-games.component';
import { ShowcaseComponent } from './showcase/showcase.component';
import { TechnologyLabComponent } from './technology-lab/technology-lab.component';
import { EvidenceCardComponent } from '../../shared/ui/evidence-card/evidence-card.component';

@Component({
	selector: 'app-demos-page',
	imports: [
		ArcadeGamesComponent,
		DemoGamesComponent,
		ShowcaseComponent,
		TechnologyLabComponent,
		TranslatePipe,
		EvidenceCardComponent,
	],
	templateUrl: './demos.page.html',
	styleUrl: './demos.page.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DemosPageComponent {
	/**
	 * The external demo catalogue.
	 *
	 * The registry owns which mark an entry is shown with, so the route only
	 * asks for the catalogue and renders it.
	 */
	readonly demos: readonly IDemoPresentation[] = demoPresentations();
}
