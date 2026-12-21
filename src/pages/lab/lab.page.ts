import {
	ChangeDetectionStrategy,
	Component,
} from '@angular/core';
import { TranslatePipe } from '../../lang/translate.pipe';
import { FullscreenPanelDirective } from '../../shared/ui/fullscreen-panel.directive';
import { PanelDeviceContextDirective } from '../../shared/ui/panel-shell/panel-device-context.directive';
import { AccessibilityPlaygroundComponent } from './accessibility-playground/accessibility-playground.component';
import { ConcurrencyPlaygroundComponent } from './concurrency-playground/concurrency-playground.component';
import { DataPlaygroundComponent } from './data-playground/data-playground.component';
import { LabDashboardComponent } from './lab-dashboard/lab-dashboard.component';
import { MotionPlaygroundComponent } from './motion-playground/motion-playground.component';
import { ResponsivePlaygroundComponent } from './responsive-playground/responsive-playground.component';
import { StateMachinePlaygroundComponent } from './state-machine-playground/state-machine-playground.component';
import { WorkflowPlaygroundComponent } from './workflow-playground/workflow-playground.component';

@Component({
	selector: 'app-lab-page',
	imports: [
		AccessibilityPlaygroundComponent,
		ConcurrencyPlaygroundComponent,
		DataPlaygroundComponent,
		FullscreenPanelDirective,
		LabDashboardComponent,
		PanelDeviceContextDirective,
		MotionPlaygroundComponent,
		ResponsivePlaygroundComponent,
		StateMachinePlaygroundComponent,
		TranslatePipe,
		WorkflowPlaygroundComponent,
	],
	templateUrl: './lab.page.html',
	styleUrl: './lab.page.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LabPageComponent {
	readonly motionNote = 'pages.lab.motionNote';
}
