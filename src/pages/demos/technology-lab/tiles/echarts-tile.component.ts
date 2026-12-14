import {
	afterNextRender,
	ChangeDetectionStrategy,
	Component,
	effect,
	type ElementRef,
	inject,
	input,
	signal,
	untracked,
	viewChild,
} from '@angular/core';
import type {
	EChartsOption,
	MarkLineComponentOption,
	MarkPointComponentOption,
	SeriesOption,
} from 'echarts';
import { TranslatePipe } from '../../../../lang/translate.pipe';
import { TranslateService } from '../../../../lang/translate.service';
import { releaseCanvases } from '../canvas-release.helper';
import { TechTileBase } from '../tech-tile.directive';
import { TechTileStatusComponent } from '../tech-tile-status.component';
import { type ITechLabPalette, readTechLabPalette } from '../tech-lab.theme';
import {
	DEFAULT_ECHARTS_CHART_TYPE,
	DEFAULT_ECHARTS_DATASET_ID,
	ECHARTS_CHART_TYPES,
	ECHARTS_DATASETS,
	echartsComparisonType,
	echartsDataset,
	echartsDistribution,
	type IEChartsChartType,
	type IEChartsDataset,
	INCIDENT_INDEX,
	movingAverage,
} from './echarts-sample.model';

/** Everything an option builder needs to draw one state of the tile. */
interface IEChartsRender {
	readonly dataset: IEChartsDataset;
	readonly type: IEChartsChartType;
	readonly palette: ITechLabPalette;
	/** Resolves a translation key in the active locale. */
	readonly label: (key: string) => string;
}

/** One series of either chart, drawn in the chosen type. */
interface IEChartsSeriesInput {
	readonly name: string;
	readonly data: readonly number[];
	readonly type: IEChartsChartType;
	readonly color: string;
	/** The stack the series belongs to, when the chosen type stacks. */
	readonly stack?: string;
	/** The average is the one series that is always a dashed line. */
	readonly dashed?: boolean;
	readonly markPoint?: MarkPointComponentOption;
	readonly markLine?: MarkLineComponentOption;
}

/**
 * The series of the chosen type.
 *
 * The type is the only thing that changes: the name, the numbers and the
 * colour stay, so the visitor reads the same data in another shape.
 */
function seriesOption(input: IEChartsSeriesInput): SeriesOption {
	const { name, data, type, color, stack, dashed, markPoint, markLine } = input;
	const values = [...data];
	if (type === 'scatter') {
		return {
			name,
			type: 'scatter',
			data: values,
			symbolSize: 9,
			itemStyle: { color, opacity: 0.85 },
			markPoint,
			markLine,
		};
	}
	if (type === 'area') {
		return {
			name,
			type: 'line',
			data: values,
			smooth: true,
			symbolSize: 6,
			lineStyle: { color, width: 2 },
			itemStyle: { color },
			areaStyle: { color, opacity: 0.22 },
			markPoint,
			markLine,
		};
	}
	if (type === 'line') {
		return {
			name,
			type: 'line',
			data: values,
			smooth: true,
			symbolSize: 6,
			lineStyle: { color, width: 2, type: dashed ? 'dashed' : 'solid' },
			itemStyle: { color },
			markPoint,
			markLine,
		};
	}
	return {
		name,
		type: 'bar',
		data: values,
		stack,
		itemStyle: { color, borderRadius: [4, 4, 0, 0], opacity: 0.6 },
		markPoint,
		markLine,
	};
}

/**
 * The comparison of the two periods.
 *
 * The legend is left to the library, so it lists every series with its own
 * name; the deploy is a mark, not a series, so it carries its own label on
 * the pin instead of a legend entry the library would never fill.
 */
function mainOption(render: IEChartsRender): EChartsOption {
	const { dataset, type, palette, label } = render;
	const average = movingAverage(dataset.current, 3);
	const incident = label('pages.demos.techLabEchartsIncident');
	const peak =
		type === 'stacked'
			? Math.max(
					...dataset.current.map(
						(value, index) => value + (dataset.previous[index] ?? 0)
					)
				)
			: Math.max(...dataset.current, ...dataset.previous, ...average);
	return {
		animationDuration: 420,
		animationDurationUpdate: 420,
		animationEasingUpdate: 'cubicOut',
		color: [palette.cyan, palette.lime, palette.ice],
		grid: { left: 46, right: 18, top: 34, bottom: 28 },
		legend: {
			top: 0,
			left: 0,
			itemWidth: 12,
			itemHeight: 8,
			itemGap: 14,
			textStyle: { color: palette.muted, fontSize: 10 },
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
			axisLabel: {
				color: palette.muted,
				fontSize: 10,
				interval: 0,
				hideOverlap: false,
			},
		},
		yAxis: {
			type: 'value',
			/* Headroom, so the pin and its label never reach the legend. */
			max: Math.ceil(peak * 1.25),
			splitLine: { lineStyle: { color: palette.line } },
			axisLabel: { color: palette.muted, fontSize: 10 },
		},
		series: [
			seriesOption({
				name: label('pages.demos.techLabEchartsCurrent'),
				data: dataset.current,
				type,
				color: palette.cyan,
				stack: type === 'stacked' ? 'periods' : undefined,
				markPoint: {
					symbol: 'pin',
					symbolSize: 30,
					itemStyle: { color: palette.danger },
					label: {
						position: 'top',
						distance: 4,
						color: palette.danger,
						fontSize: 10,
					},
					data: [
						{
							name: incident,
							coord: [INCIDENT_INDEX, dataset.current[INCIDENT_INDEX] ?? 0],
							value: incident,
						},
					],
				},
			}),
			seriesOption({
				name: label('pages.demos.techLabEchartsPrevious'),
				data: dataset.previous,
				type: echartsComparisonType(type),
				color: palette.lime,
				stack: type === 'stacked' ? 'periods' : undefined,
			}),
			seriesOption({
				name: label('pages.demos.techLabEchartsAverage'),
				data: average,
				type: 'line',
				color: palette.ice,
				dashed: true,
			}),
		],
	};
}

/**
 * The distribution of the selected metric, with its percentile.
 *
 * A percentile is the number the reader cares about, so it is marked on the
 * buckets of this period. Both periods share the buckets, which is what
 * makes the two histograms — and the stacked one — readable.
 */
function distributionOption(render: IEChartsRender): EChartsOption {
	const { dataset, type, palette, label } = render;
	const distribution = echartsDistribution(dataset);
	const p95 = `${label('pages.demos.techLabEchartsP95')} ${distribution.p95}`;
	return {
		animationDuration: 420,
		animationDurationUpdate: 420,
		animationEasingUpdate: 'cubicOut',
		color: [palette.cyan, palette.lime],
		title: {
			text: `${label('pages.demos.techLabEchartsDistributionOf')} ${label(dataset.labelKey)}`,
			textStyle: {
				color: palette.muted,
				fontSize: 11,
				fontWeight: 'normal',
			},
			left: 4,
			top: 0,
		},
		legend: {
			top: 20,
			left: 4,
			itemWidth: 12,
			itemHeight: 8,
			itemGap: 12,
			textStyle: { color: palette.muted, fontSize: 10 },
		},
		grid: { left: 34, right: 14, top: 52, bottom: 26 },
		tooltip: {
			trigger: 'axis',
			backgroundColor: palette.surface,
			borderColor: palette.cyan,
			textStyle: { color: palette.ink, fontSize: 11 },
		},
		xAxis: {
			type: 'category',
			data: distribution.edges.map((edge) => `${edge}`),
			axisLine: { lineStyle: { color: palette.line } },
			axisLabel: {
				color: palette.muted,
				fontSize: 9,
				interval: 0,
				hideOverlap: false,
			},
		},
		yAxis: {
			type: 'value',
			minInterval: 1,
			splitLine: { lineStyle: { color: palette.line } },
			axisLabel: { color: palette.muted, fontSize: 9 },
		},
		series: [
			seriesOption({
				name: label('pages.demos.techLabEchartsCurrent'),
				data: distribution.current,
				type,
				color: palette.cyan,
				stack: type === 'stacked' ? 'periods' : undefined,
				markLine: {
					symbol: 'none',
					label: {
						color: palette.lime,
						fontSize: 9,
						position: 'end',
						align: 'right',
						distance: 2,
						formatter: p95,
					},
					lineStyle: { color: palette.lime, width: 1 },
					data: [{ name: p95, xAxis: distribution.p95Bucket }],
				},
			}),
			seriesOption({
				name: label('pages.demos.techLabEchartsPrevious'),
				data: distribution.previous,
				type: echartsComparisonType(type),
				color: palette.lime,
				stack: type === 'stacked' ? 'periods' : undefined,
			}),
		],
	};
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
 * is marked on the time axis and named on its pin. The second chart
 * shows the distribution of the selected metric with its percentile,
 * which is the view a percentile is made for.
 *
 * Both charts are drawn from the same dataset and the same chart type, so
 * the metric control and the type control change the two of them together:
 * a chart that keeps its picture while its neighbour changes is a broken
 * chart.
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
					class="tech-tile__canvas"></div>
				<app-tech-tile-status
					[status]="status()"
					[library]="library"
					[reason]="failure()"
					(retry)="retry()" />
			</div>
			<div class="tech-tile__controls">
				<div
					class="tech-tile__choices"
					role="group"
					[attr.aria-label]="'pages.demos.techLabEchartsMetric' | translate">
					@for (dataset of datasets; track dataset.id) {
						<button
							type="button"
							[attr.aria-pressed]="active() === dataset.id"
							(click)="select(dataset.id)">
							{{ dataset.labelKey | translate }}
						</button>
					}
				</div>
				<div
					class="tech-tile__choices"
					role="group"
					[attr.aria-label]="'pages.demos.techLabEchartsChartType' | translate">
					@for (type of chartTypes; track type.id) {
						<button
							type="button"
							[attr.aria-pressed]="chartType() === type.id"
							(click)="selectType(type.id)">
							{{ type.labelKey | translate }}
						</button>
					}
				</div>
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
	readonly datasets = ECHARTS_DATASETS;
	readonly chartTypes = ECHARTS_CHART_TYPES;
	/** The metric both charts are drawn from. */
	readonly active = signal(DEFAULT_ECHARTS_DATASET_ID);
	/** The way both charts draw it. */
	readonly chartType = signal<IEChartsChartType>(DEFAULT_ECHARTS_CHART_TYPE);

	private readonly _translate = inject(TranslateService);

	private readonly _chart = viewChild<ElementRef<HTMLDivElement>>('chart');
	private readonly _distribution =
		viewChild<ElementRef<HTMLDivElement>>('distribution');
	private _apply?: () => void;
	private _release?: () => void;

	constructor() {
		super();
		afterNextRender(() => void this._boot());
		effect(() => {
			this.resetToken();
			this.active.set(DEFAULT_ECHARTS_DATASET_ID);
			this.chartType.set(DEFAULT_ECHARTS_CHART_TYPE);
			this._apply?.();
		});
		effect(() => {
			this.locale();
			this._translate.locale();
			untracked(() => this._apply?.());
		});
	}

	select(id: string): void {
		this.active.set(id);
		this._apply?.();
	}

	selectType(type: IEChartsChartType): void {
		this.chartType.set(type);
		this._apply?.();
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
		/* A retry never leaves the instances of the failed boot behind. */
		this._release?.();
		this._release = undefined;
		this._apply = undefined;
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
				charts.ScatterChart,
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

			/** Draws both charts from the state the visitor chose. */
			this._apply = (): void => {
				const render: IEChartsRender = {
					dataset: echartsDataset(this.active()),
					type: this.chartType(),
					palette: readTechLabPalette(host),
					label: (key: string): string => this._translate.instant(key),
				};
				chart.setOption(mainOption(render), { replaceMerge: ['series'] });
				distribution.setOption(distributionOption(render), {
					replaceMerge: ['series'],
				});
			};
			this._apply();

			const observer = new ResizeObserver(() => {
				chart.resize();
				distribution.resize();
			});
			observer.observe(host);
			observer.observe(distributionHost);
			this._release = () => {
				observer.disconnect();
				chart.dispose();
				distribution.dispose();
			};
			this.track(() => {
				this._release?.();
				this._release = undefined;
				this._apply = undefined;
			});
			/*
			 * The library removes its canvases from the document when the
			 * charts are disposed, but a canvas keeps its pixels allocated
			 * until it is resized away from them. The release gives the
			 * buffers back, and it runs even when the tile was destroyed
			 * before the library answered.
			 */
			this.collect(() => {
				releaseCanvases(host);
				releaseCanvases(distributionHost);
			});
			this.markReady();
		} catch (reason) {
			if (this.destroyed) return;
			this.markFailed(reason);
		}
	}
}
