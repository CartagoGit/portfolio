/**
 * The sample data of the chart tile.
 *
 * A charting library is only worth loading when the same numbers can be read
 * in more than one way, so the tile keeps three metrics, five chart types and
 * one distribution that is computed from the metric the visitor selected —
 * never a fixed picture that only looks like it belongs to the chart beside
 * it.
 */

/** One metric of the analysis. */
export interface IEChartsDataset {
	readonly id: string;
	/** The translation key of the metric's name. */
	readonly labelKey: string;
	/** The values of this period. */
	readonly current: readonly number[];
	/** The values of the previous period, which are the comparison. */
	readonly previous: readonly number[];
}

/** The way the same data is drawn. */
export type IEChartsChartType =
	| 'bar'
	| 'line'
	| 'area'
	| 'stacked'
	| 'scatter';

/** One choice of the chart-type control. */
export interface IEChartsChartTypeChoice {
	readonly id: IEChartsChartType;
	/** The translation key of the choice's name. */
	readonly labelKey: string;
}

/** The buckets of a distribution, and the percentile drawn on them. */
export interface IEChartsDistribution {
	/** The lower bound of every bucket. */
	readonly edges: readonly number[];
	/** How many samples of this period fall in every bucket. */
	readonly current: readonly number[];
	/** How many samples of the previous period fall in every bucket. */
	readonly previous: readonly number[];
	/** The bucket that holds the 95th percentile of this period. */
	readonly p95Bucket: number;
	/** The 95th percentile of this period. */
	readonly p95: number;
}

/** The metric the analysis opens with. */
const THROUGHPUT: IEChartsDataset = {
	id: 'throughput',
	labelKey: 'pages.demos.techLabEchartsThroughput',
	current: [120, 138, 151, 143, 168, 182, 196],
	previous: [104, 121, 129, 134, 141, 150, 158],
};

/** The id of the metric the analysis opens with. */
export const DEFAULT_ECHARTS_DATASET_ID = THROUGHPUT.id;

/** The chart type the analysis opens with. */
export const DEFAULT_ECHARTS_CHART_TYPE: IEChartsChartType = 'bar';

/** The index of the deploy in the time axis. */
export const INCIDENT_INDEX = 4;

/** How many buckets a distribution is cut into. */
const BUCKET_COUNT = 6;

/** The three metrics of the analysis. */
export const ECHARTS_DATASETS: readonly IEChartsDataset[] = [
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

/** The five ways the same data can be drawn. */
export const ECHARTS_CHART_TYPES: readonly IEChartsChartTypeChoice[] = [
	{ id: 'bar', labelKey: 'pages.demos.techLabEchartsTypeBar' },
	{ id: 'line', labelKey: 'pages.demos.techLabEchartsTypeLine' },
	{ id: 'area', labelKey: 'pages.demos.techLabEchartsTypeArea' },
	{ id: 'stacked', labelKey: 'pages.demos.techLabEchartsTypeStacked' },
	{ id: 'scatter', labelKey: 'pages.demos.techLabEchartsTypeScatter' },
] as const;

/** The dataset behind an id, falling back to the one the tile opens with. */
export function echartsDataset(id: string): IEChartsDataset {
	return ECHARTS_DATASETS.find((entry) => entry.id === id) ?? THROUGHPUT;
}

/**
 * The type the comparison series takes for the chosen type.
 *
 * The chosen type always owns the series of this period; the comparison
 * either keeps its own overlay (a line reads against bars and areas) or
 * follows the choice when the two series have to share a shape.
 */
export function echartsComparisonType(
	type: IEChartsChartType
): IEChartsChartType {
	return type === 'stacked' || type === 'scatter' ? type : 'line';
}

/**
 * The moving average of a series.
 *
 * The average is what tells the visitor whether a spike is a trend or an
 * incident, so the chart shows the raw series, the period before it and
 * the average over them.
 */
export function movingAverage(
	values: readonly number[],
	window: number
): readonly number[] {
	return values.map((_, index) => {
		const from = Math.max(0, index - window + 1);
		const slice = values.slice(from, index + 1);
		return slice.reduce((total, value) => total + value, 0) / slice.length;
	});
}

/**
 * The distribution of a dataset.
 *
 * The buckets are cut over both periods, so the two histograms share their
 * edges and can be read against each other — and stacked, when the visitor
 * asks for it. The percentile is taken over this period, which is the one
 * the main chart marks.
 */
export function echartsDistribution(
	dataset: IEChartsDataset
): IEChartsDistribution {
	const samples = [...dataset.current, ...dataset.previous];
	const low = Math.min(...samples);
	const high = Math.max(...samples);
	const width = high > low ? (high - low) / BUCKET_COUNT : 1;
	const bucketOf = (value: number): number =>
		Math.min(BUCKET_COUNT - 1, Math.max(0, Math.floor((value - low) / width)));
	const count = (values: readonly number[]): readonly number[] =>
		Array.from({ length: BUCKET_COUNT }, (_, index) =>
			values.filter((value) => bucketOf(value) === index).length
		);
	const ordered = [...dataset.current].sort((left, right) => left - right);
	const rank = Math.ceil(ordered.length * 0.95) - 1;
	const p95 = ordered[Math.min(ordered.length - 1, Math.max(0, rank))] ?? 0;
	return {
		edges: Array.from({ length: BUCKET_COUNT }, (_, index) =>
			Math.round(low + index * width)
		),
		current: count(dataset.current),
		previous: count(dataset.previous),
		p95Bucket: bucketOf(p95),
		p95,
	};
}
