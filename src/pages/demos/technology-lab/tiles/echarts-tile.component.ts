import {
	afterNextRender,
	ChangeDetectionStrategy,
	Component,
	effect,
	type ElementRef,
	input,
	signal,
	viewChild,
} from '@angular/core';
import { TranslatePipe } from '../../../../lang/translate.pipe';
import { TechTileBase } from '../tech-tile.directive';
import { TechTileStatusComponent } from '../tech-tile-status.component';
import { readTechLabPalette } from '../tech-lab.theme';

interface IEChartsDataset {
	readonly id: string;
	readonly labelKey: string;
	readonly values: readonly number[];
}

const LATENCY: IEChartsDataset = {
	id: 'latency',
	labelKey: 'pages.demos.techLabEchartsLatency',
	values: [38, 52, 47, 61, 74, 69, 88],
};

const DATASETS: readonly IEChartsDataset[] = [
	LATENCY,
	{
		id: 'throughput',
		labelKey: 'pages.demos.techLabEchartsThroughput',
		values: [120, 138, 151, 143, 168, 182, 196],
	},
	{
		id: 'errors',
		labelKey: 'pages.demos.techLabEchartsErrors',
		values: [9, 7, 12, 5, 8, 4, 3],
	},
] as const;

@Component({
	selector: 'app-echarts-tile',
	imports: [TranslatePipe, TechTileStatusComponent],
	template: `
		<div class="tech-tile">
			<div class="tech-tile__viewport">
				<div
					#chart
					class="tech-tile__canvas"></div>
				<app-tech-tile-status
					[status]="status()"
					[library]="library"
					[reason]="failure()"
					(retry)="retry()" />
			</div>
			<div class="tech-tile__controls">
				@for (dataset of datasets; track dataset.id) {
					<button
						type="button"
						[attr.aria-pressed]="active() === dataset.id"
						(click)="select(dataset.id)">
						{{ dataset.labelKey | translate }}
					</button>
				}
			</div>
		</div>
	`,
	styleUrl: '../tech-tile.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EChartsTileComponent extends TechTileBase {
	readonly resetToken = input.required<number>();
	/** The library this tile demonstrates. */
	readonly library = 'Apache ECharts';
	readonly datasets = DATASETS;
	readonly active = signal(LATENCY.id);

	private readonly _chart = viewChild<ElementRef<HTMLDivElement>>('chart');
	private _apply?: (id: string) => void;

	constructor() {
		super();
		afterNextRender(() => void this._boot());
		effect(() => {
			this.resetToken();
			this.active.set(LATENCY.id);
			this._apply?.(LATENCY.id);
		});
	}

	select(id: string): void {
		this.active.set(id);
		this._apply?.(id);
	}

	/** Boots the library again after a failure. */
	retry(): void {
		this.status.set('loading');
		void this._boot();
	}

	private async _boot(): Promise<void> {
		const host = this._chart()?.nativeElement;
		if (!host) return;
		try {
			const [core, charts, components, renderers] = await Promise.all([
				import('echarts/core'),
				import('echarts/charts'),
				import('echarts/components'),
				import('echarts/renderers'),
			]);
			core.use([
				charts.BarChart,
				charts.LineChart,
				components.GridComponent,
				components.TooltipComponent,
				components.LegendComponent,
				renderers.CanvasRenderer,
			]);
			if (this.destroyed) return;
			const chart = core.init(host);
			const palette = readTechLabPalette(host);

			this._apply = (id: string): void => {
				const dataset =
					DATASETS.find((entry) => entry.id === id) ?? LATENCY;
				chart.setOption({
					animationDuration: 420,
					grid: { left: 38, right: 14, top: 18, bottom: 26 },
					tooltip: {
						trigger: 'axis',
						backgroundColor: palette.surface,
						borderColor: palette.cyan,
						textStyle: { color: palette.ink, fontSize: 12 },
					},
					xAxis: {
						type: 'category',
						data: dataset.values.map((_, index) => `T${index + 1}`),
						axisLine: { lineStyle: { color: palette.line } },
						axisLabel: { color: palette.muted },
					},
					yAxis: {
						type: 'value',
						splitLine: { lineStyle: { color: palette.line } },
						axisLabel: { color: palette.muted },
					},
					series: [
						{
							type: 'bar',
							data: [...dataset.values],
							itemStyle: {
								color: palette.cyan,
								borderRadius: [4, 4, 0, 0],
							},
						},
						{
							type: 'line',
							data: [...dataset.values],
							smooth: true,
							lineStyle: { color: palette.lime, width: 2 },
							itemStyle: { color: palette.lime },
						},
					],
				});
			};
			this._apply(this.active());

			const observer = new ResizeObserver(() => chart.resize());
			observer.observe(host);
			this.track(() => {
				observer.disconnect();
				chart.dispose();
			});
			this.markReady();
		} catch (reason) {
			if (this.destroyed) return;
			this.markFailed(reason);
		}
	}
}
