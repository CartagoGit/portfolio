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

interface ID3Series {
	readonly id: string;
	readonly labelKey: string;
	readonly values: readonly number[];
}

const STEADY: ID3Series = {
	id: 'steady',
	labelKey: 'pages.demos.techLabD3Steady',
	values: [12, 18, 15, 24, 22, 31, 28, 36],
};

const SERIES: readonly ID3Series[] = [
	STEADY,
	{
		id: 'burst',
		labelKey: 'pages.demos.techLabD3Burst',
		values: [8, 9, 14, 40, 44, 30, 18, 12],
	},
	{
		id: 'decay',
		labelKey: 'pages.demos.techLabD3Decay',
		values: [42, 36, 30, 25, 21, 17, 14, 11],
	},
] as const;

@Component({
	selector: 'app-d3-tile',
	imports: [TranslatePipe, TechTileStatusComponent],
	template: `
		<div class="tech-tile">
			<div class="tech-tile__viewport">
				<svg
					#svg
					class="tech-tile__canvas"
					role="img"
					[attr.aria-label]="
						'pages.demos.techLabD3Detail' | translate
					"></svg>
				<app-tech-tile-status
					[status]="status()"
					[library]="library"
					[reason]="failure()"
					(retry)="retry()" />
			</div>
			<div class="tech-tile__controls">
				@for (series of series; track series.id) {
					<button
						type="button"
						[attr.aria-pressed]="active() === series.id"
						(click)="select(series.id)">
						{{ series.labelKey | translate }}
					</button>
				}
			</div>
		</div>
	`,
	styleUrl: '../tech-tile.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class D3TileComponent extends TechTileBase {
	readonly resetToken = input.required<number>();
	/** The library this tile demonstrates. */
	readonly library = 'D3.js';
	readonly series = SERIES;
	readonly active = signal(STEADY.id);

	private readonly _svg = viewChild<ElementRef<SVGSVGElement>>('svg');
	private _draw?: (id: string) => void;

	constructor() {
		super();
		afterNextRender(() => void this._boot());
		effect(() => {
			this.resetToken();
			this.active.set(STEADY.id);
			this._draw?.(STEADY.id);
		});
	}

	select(id: string): void {
		this.active.set(id);
		this._draw?.(id);
	}

	/** Boots the library again after a failure. */
	retry(): void {
		this.status.set('loading');
		void this._boot();
	}

	private async _boot(): Promise<void> {
		const svg = this._svg()?.nativeElement;
		if (!svg) return;
		try {
			const [
				{ select },
				{ scaleLinear },
				{ line, area, curveMonotoneX },
				{ extent, max },
				{ axisBottom, axisLeft },
			] = await Promise.all([
				import('d3-selection'),
				import('d3-scale'),
				import('d3-shape'),
				import('d3-array'),
				import('d3-axis'),
			]);
			if (this.destroyed) return;
			const palette = readTechLabPalette(svg);
			const root = select(svg);

			this._draw = (id: string): void => {
				const dataset =
					SERIES.find((entry) => entry.id === id) ?? STEADY;
				const width = svg.clientWidth || 640;
				const height = svg.clientHeight || 340;
				const margin = { top: 18, right: 16, bottom: 26, left: 38 };
				root.attr('viewBox', `0 0 ${width} ${height}`);
				root.selectAll('*').remove();

				const x = scaleLinear()
					.domain(
						extent(dataset.values, (_, index) => index) as [
							number,
							number,
						]
					)
					.range([margin.left, width - margin.right]);
				const y = scaleLinear()
					.domain([0, max(dataset.values) ?? 1])
					.nice()
					.range([height - margin.bottom, margin.top]);

				root.append('g')
					.attr('transform', `translate(0,${height - margin.bottom})`)
					.call(axisBottom(x).ticks(6))
					.attr('color', palette.muted);
				root.append('g')
					.attr('transform', `translate(${margin.left},0)`)
					.call(axisLeft(y).ticks(5))
					.attr('color', palette.muted);

				root.append('path')
					.datum([...dataset.values])
					.attr('fill', palette.cyan)
					.attr('fill-opacity', 0.16)
					.attr(
						'd',
						area<number>()
							.x((_, index) => x(index))
							.y0(y(0))
							.y1((value) => y(value))
							.curve(curveMonotoneX)
					);

				root.append('path')
					.datum([...dataset.values])
					.attr('fill', 'none')
					.attr('stroke', palette.cyan)
					.attr('stroke-width', 2)
					.attr(
						'd',
						line<number>()
							.x((_, index) => x(index))
							.y((value) => y(value))
							.curve(curveMonotoneX)
					);

				root.selectAll('circle')
					.data([...dataset.values])
					.join('circle')
					.attr('cx', (_, index) => x(index))
					.attr('cy', (value) => y(value))
					.attr('r', 4)
					.attr('fill', palette.lime)
					.append('title')
					.text((value) => `${value}`);
			};
			this._draw(this.active());

			const observer = new ResizeObserver(() =>
				this._draw?.(this.active())
			);
			observer.observe(svg);
			this.track(() => observer.disconnect());
			this.markReady();
		} catch (reason) {
			if (this.destroyed) return;
			this.markFailed(reason);
		}
	}
}
