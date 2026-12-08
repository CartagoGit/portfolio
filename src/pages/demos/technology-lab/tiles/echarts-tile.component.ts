import {
	afterNextRender,
	ChangeDetectionStrategy,
	Component,
	effect,
	type ElementRef,
	inject,
	input,
	signal,
	viewChild,
} from '@angular/core';
import { TranslatePipe } from '../../../../lang/translate.pipe';
import { TranslateService } from '../../../../lang/translate.service';
import { TechTileBase } from '../tech-tile.directive';
import { TechTileStatusComponent } from '../tech-tile-status.component';
import { readTechLabPalette } from '../tech-lab.theme';

/** One metric of the analysis. */
interface IEChartsDataset {
	readonly id: string;
	readonly labelKey: string;
	/** The values of this period. */
	readonly current: readonly number[];
	/** The values of the previous period, which are the comparison. */
	readonly previous: readonly number[];
}

/** The metric the analysis opens with. */
const THROUGHPUT: IEChartsDataset = {
	id: 'throughput',
	labelKey: 'pages.demos.techLabEchartsThroughput',
	current: [120, 138, 151, 143, 168, 182, 196],
	previous: [104, 121, 129, 134, 141, 150, 158],
};

/** The three metrics of the analysis. */
const DATASETS: readonly IEChartsDataset[] = [
	THROUGHPUT,
	{
		id: 'latency',
		labelKey: 'pages.demos.techLabEchartsLatency',
		current: [38, 52, 47, 61, 74, 69, 88],
		previous: [44, 49, 55, 52, 58, 63, 61],
	},
	{
		id: 'errors',
		labelKey: 'pages.demos.techLabEchartsErrors',
		current: [9, 7, 12, 5, 8, 4, 3],
		previous: [11, 12, 9, 10, 8, 9, 7],
	},
] as const;

/** The index of the deploy in the time axis. */
const INCIDENT_INDEX = 4;

/** The buckets of the latency distribution. */
const DISTRIBUTION_BUCKETS: readonly number[] = [
	8, 21, 44, 78, 96, 71, 52, 33, 19, 11, 6,
] as const;

/** The lower bound of every bucket, in milliseconds. */
const BUCKET_START = 20;

/** The width of every bucket, in milliseconds. */
const BUCKET_WIDTH = 20;

/**
 * The moving average of a series.
 *
 * The average is what tells the visitor whether a spike is a trend or an
 * incident, so the chart shows the raw series, the period before it and
 * the average over them.
 */
function movingAverage(
	values: readonly number[],
	window: number,
): readonly number[] {
	return values.map((_, index) => {
		const from = Math.max(0, index - window + 1);
		const slice = values.slice(from, index + 1);
		return (
			slice.reduce((total, value) => total + value, 0) / slice.length
		);
	});
}

/**
 * The chart tile.
 *
 * One series with three tabs is the weakest possible use of a charting
 * library: it proves that the library loads, not that it is worth
 * loading. The tile is an analysis instead.
 *
 * The main chart compares this period with the one before it and draws
 * the moving average over both, so a spike reads as a spike. The deploy
 * is marked on the time axis and named in the legend. The second chart
 * shows the distribution of the latency with its percentiles, which is
 * the view a percentile is made for.
 *
 * Both charts animate when the data changes, which is the reason to use
 * this library instead of drawing the bars by hand.
 */
@Component({
	selector: 'app-echarts-tile',
	imports: [TranslatePipe, TechTileStatusComponent],
	template: `
		<div class="tech-tile">
			<div class="tech-tile__viewport tech-tile__split">
				<div
					#chart
					class="tech-tile__canvas"></div>
				<div
					#distribution
					class="tech-tile__canvas tech-tile__distribution"></div>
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
				<p class="tech-tile__hint">
					{{ 'pages.demos.techLabHintChart' | translate }}
				</p>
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
	readonly active = signal(THROUGHPUT.id);

	private readonly _translate = inject(TranslateService);

	private readonly _chart = viewChild<ElementRef<HTMLDivElement>>('chart');
	private readonly _distribution =
		viewChild<ElementRef<HTMLDivElement>>('distribution');
	private _apply?: (id: string) => void;

	constructor() {
		super();
		afterNextRender(() => void this._boot());
		effect(() => {
			this.resetToken();
			this.active.set(THROUGHPUT.id);
			this._apply?.(THROUGHPUT.id);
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
		const distributionHost = this._distribution()?.nativeElement;
		if (!host || !distributionHost) return;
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
				components.MarkPointComponent,
				components.MarkLineComponent,
				components.TitleComponent,
				renderers.CanvasRenderer,
			]);
			if (this.destroyed) return;
			const chart = core.init(host);
			const distribution = core.init(distributionHost);
			const palette = readTechLabPalette(host);

			this._apply = (id: string): void => {
				const dataset =
					DATASETS.find((entry) => entry.id === id) ?? THROUGHPUT;
				const average = movingAverage(dataset.current, 3);
				chart.setOption({
					animationDuration: 420,
					animationDurationUpdate: 420,
					animationEasingUpdate: 'cubicOut',
					color: [palette.cyan, palette.lime, palette.ice],
					grid: { left: 40, right: 16, top: 30, bottom: 26 },
					/*
					 * The legend is left to the library, so it lists the
					 * series and the marked incident with their own names.
					 */
					legend: {
						top: 0,
						textStyle: { color: palette.muted, fontSize: 10 },
						itemWidth: 12,
						itemHeight: 8,
					},
					tooltip: {
						trigger: 'axis',
						backgroundColor: palette.surface,
						borderColor: palette.cyan,
						textStyle: { color: palette.ink, fontSize: 12 },
					},
					xAxis: {
						type: 'category',
						data: dataset.current.map((_, index) => `T${index + 1}`),
						axisLine: { lineStyle: { color: palette.line } },
						axisLabel: { color: palette.muted, fontSize: 10 },
					},
					yAxis: {
						type: 'value',
						splitLine: { lineStyle: { color: palette.line } },
						axisLabel: { color: palette.muted, fontSize: 10 },
					},
					series: [
						{
							name: this._translate.instant(
							'pages.demos.techLabEchartsCurrent'
						),
							type: 'bar',
							data: [...dataset.current],
							itemStyle: {
								color: palette.cyan,
								borderRadius: [4, 4, 0, 0],
								opacity: 0.55,
							},
							markPoint: {
								symbol: 'pin',
								symbolSize: 34,
								itemStyle: { color: palette.danger },
								label: {
									color: palette.surface,
									fontSize: 9,
								},
								data: [
									{
										name: 'pages.demos.techLabEchartsIncident',
										coord: [
											INCIDENT_INDEX,
											dataset.current[INCIDENT_INDEX] ?? 0,
										],
										value: 'pages.demos.techLabEchartsIncident',
									},
								],
							},
						},
						{
							name: this._translate.instant(
							'pages.demos.techLabEchartsPrevious'
						),
							type: 'line',
							data: [...dataset.previous],
							smooth: true,
							lineStyle: { color: palette.lime, width: 2 },
							itemStyle: { color: palette.lime },
						},
						{
							name: this._translate.instant(
							'pages.demos.techLabEchartsAverage'
						),
							type: 'line',
							data: [...average],
							smooth: true,
							lineStyle: {
								color: palette.ice,
								width: 2,
								type: 'dashed',
							},
							itemStyle: { color: palette.ice },
						},
					],
				});
			};
			this._apply(this.active());

			/**
			 * The distribution of the latency, with its percentiles.
			 *
			 * A percentile is the number the reader cares about, so the
			 * three of them are marked on the axis of the histogram.
			 */
			distribution.setOption({
				animationDuration: 420,
				title: {
					text: this._translate.instant(
						'pages.demos.techLabEchartsDistribution'
					),
					textStyle: {
						color: palette.muted,
						fontSize: 11,
						fontWeight: 'normal',
					},
					left: 4,
					top: 0,
				},
				grid: { left: 30, right: 8, top: 26, bottom: 20 },
				tooltip: {
					trigger: 'axis',
					backgroundColor: palette.surface,
					borderColor: palette.cyan,
					textStyle: { color: palette.ink, fontSize: 11 },
				},
				xAxis: {
					type: 'category',
					data: DISTRIBUTION_BUCKETS.map(
						(_, index) =>
							`${BUCKET_START + index * BUCKET_WIDTH}`,
					),
					axisLine: { lineStyle: { color: palette.line } },
					axisLabel: { color: palette.muted, fontSize: 9 },
				},
				yAxis: {
					type: 'value',
					splitLine: { lineStyle: { color: palette.line } },
					axisLabel: { color: palette.muted, fontSize: 9 },
				},
				series: [
					{
						type: 'bar',
						data: [...DISTRIBUTION_BUCKETS],
						itemStyle: {
							color: palette.cyan,
							borderRadius: [3, 3, 0, 0],
							opacity: 0.7,
						},
						markLine: {
							symbol: 'none',
							label: {
								color: palette.lime,
								fontSize: 9,
								position: 'insideEndTop',
							},
							lineStyle: { color: palette.lime, width: 1 },
							data: [
								{
									name: this._translate.instant(
										'pages.demos.techLabEchartsP95'
									),
									xAxis: 4,
									label: { formatter: 'p95' },
								},
							],
						},
					},
				],
			});

			const observer = new ResizeObserver(() => {
				chart.resize();
				distribution.resize();
			});
			observer.observe(host);
			observer.observe(distributionHost);
			this.track(() => {
				observer.disconnect();
				chart.dispose();
				distribution.dispose();
			});
			this.markReady();
		} catch (reason) {
			if (this.destroyed) return;
			this.markFailed(reason);
		}
	}
}
