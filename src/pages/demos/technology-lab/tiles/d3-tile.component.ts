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

/** One node of the graph. */
interface ID3Node {
	readonly id: string;
	readonly group: string;
	/** The weight of the node, which is its radius. */
	readonly weight: number;
}

/** A node of the simulation, with the position the force writes into it. */
interface IGraphNode extends ID3Node {
	x: number;
	y: number;
	fx?: number | null;
	fy?: number | null;
}

/** One edge of the simulation. */
interface IGraphLink {
	source: IGraphNode | string;
	target: IGraphNode | string;
}

/** The position of the end of an edge, before the simulation resolves it. */
function endpoint(value: IGraphNode | string): IGraphNode {
	return typeof value === 'string'
		? { id: value, group: '', weight: 0, x: 0, y: 0 }
		: value;
}

/** One edge of the graph. */
interface ID3Link {
	readonly source: string;
	readonly target: string;
}

/** The examples the tile can show. */
type ID3Example = 'graph' | 'treemap';

/** One choice of the example control. */
interface ID3ExampleChoice {
	readonly id: ID3Example;
	readonly labelKey: string;
}

/** The two layouts the tile computes. */
const D3_EXAMPLES: readonly ID3ExampleChoice[] = [
	{ id: 'graph', labelKey: 'pages.demos.techLabD3ExampleGraph' },
	{ id: 'treemap', labelKey: 'pages.demos.techLabD3ExampleTreemap' },
];

/** One node of the hierarchy, before the layout resolves it. */
interface ID3TreeDatum {
	readonly name: string;
	readonly group: string;
	readonly weight: number;
	readonly children?: readonly ID3TreeDatum[];
}

/** One group of the graph, with the key of its label. */
interface ID3Group {
	readonly id: string;
	readonly labelKey: string;
}

/** The three groups of the graph. */
const GROUPS: readonly ID3Group[] = [
	{ id: 'core', labelKey: 'pages.demos.techLabD3GroupCore' },
	{ id: 'interface', labelKey: 'pages.demos.techLabD3GroupInterface' },
	{ id: 'data', labelKey: 'pages.demos.techLabD3GroupData' },
] as const;

/** The nodes of the graph: a small front-end and what it depends on. */
const NODES: readonly ID3Node[] = [
	{ id: 'app', group: 'core', weight: 9 },
	{ id: 'router', group: 'core', weight: 6 },
	{ id: 'state', group: 'core', weight: 7 },
	{ id: 'shell', group: 'interface', weight: 6 },
	{ id: 'tiles', group: 'interface', weight: 5 },
	{ id: 'motion', group: 'interface', weight: 5 },
	{ id: 'tokens', group: 'interface', weight: 4 },
	{ id: 'content', group: 'data', weight: 6 },
	{ id: 'assets', group: 'data', weight: 4 },
	{ id: 'i18n', group: 'data', weight: 5 },
	{ id: 'tests', group: 'data', weight: 4 },
	{ id: 'build', group: 'core', weight: 5 },
] as const;

/** The edges of the graph. */
const LINKS: readonly ID3Link[] = [
	{ source: 'app', target: 'router' },
	{ source: 'app', target: 'state' },
	{ source: 'app', target: 'shell' },
	{ source: 'router', target: 'tiles' },
	{ source: 'shell', target: 'tiles' },
	{ source: 'shell', target: 'motion' },
	{ source: 'shell', target: 'tokens' },
	{ source: 'tiles', target: 'content' },
	{ source: 'tiles', target: 'assets' },
	{ source: 'state', target: 'i18n' },
	{ source: 'content', target: 'i18n' },
	{ source: 'tests', target: 'app' },
	{ source: 'tests', target: 'content' },
	{ source: 'build', target: 'app' },
	{ source: 'build', target: 'assets' },
] as const;

/**
 * The layout tile.
 *
 * A curve drawn by hand proves that the library loads, not that it is
 * worth loading. The value of a layout library is that it computes, so
 * the demonstration has to be about the computation: a force-directed
 * graph whose layout is the library's own simulation.
 *
 * The visitor can drag a node and the graph re-settles around it, and a
 * filter dims the nodes that do not match, so the shape of the graph is
 * something the visitor changes rather than something they watch.
 */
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
				<div
					class="tech-tile__choices"
					role="group"
					[attr.aria-label]="'pages.demos.techLabD3Examples' | translate">
					@for (choice of examples; track choice.id) {
						<button
							type="button"
							[attr.aria-pressed]="example() === choice.id"
							(click)="selectExample(choice.id)">
							{{ choice.labelKey | translate }}
						</button>
					}
				</div>
				<div
					class="tech-tile__choices"
					role="group"
					[attr.aria-label]="'pages.demos.techLabD3Filter' | translate">
					@for (group of groups; track group.id) {
						<button
							type="button"
							[attr.aria-pressed]="filter() === group.id"
							(click)="toggleFilter(group.id)">
							{{ group.labelKey | translate }}
						</button>
					}
				</div>
				<p class="tech-tile__hint">
					{{ 'pages.demos.techLabHintDrag' | translate }}
				</p>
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
	readonly groups = GROUPS;
	/** The two layouts the tile can compute. */
	readonly examples = D3_EXAMPLES;
	/** The layout on screen. */
	readonly example = signal<ID3Example>('graph');
	/** The group that is highlighted, or none. */
	readonly filter = signal<string | null>(null);

	private readonly _svg = viewChild<ElementRef<SVGSVGElement>>('svg');
	private _draw?: () => void;

	constructor() {
		super();
		afterNextRender(() => void this._boot());
		effect(() => {
			this.resetToken();
			this.filter.set(null);
			this._draw?.();
		});
	}

	/** Shows the other layout the tile computes. */
	selectExample(id: ID3Example): void {
		if (id === this.example()) return;
		this.example.set(id);
		this._draw?.();
	}

	/** Highlights a group, or clears the highlight when it is already on. */
	toggleFilter(group: string): void {
		this.filter.set(this.filter() === group ? null : group);
		this._draw?.();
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
				{ scaleOrdinal },
				{
					forceSimulation,
					forceLink,
					forceManyBody,
					forceCenter,
					forceCollide,
					forceX,
					forceY,
				},
				{ drag },
				{ hierarchy, treemap, treemapSquarify },
			] = await Promise.all([
				import('d3-selection'),
				import('d3-scale'),
				import('d3-force'),
				import('d3-drag'),
				import('d3-hierarchy'),
			]);
			if (this.destroyed) return;
			const palette = readTechLabPalette(svg);
			const root = select(svg);

			const colour = scaleOrdinal<string, string>()
				.domain(GROUPS.map(({ id }) => id))
				.range([palette.cyan, palette.lime, palette.ice]);

			/*
			 * The nodes are copies, because the simulation writes their
			 * positions into them and the catalogue stays untouched.
			 */
			const nodes: IGraphNode[] = NODES.map((node) => ({
				...node,
				x: 0,
				y: 0,
			}));
			const links: IGraphLink[] = LINKS.map((link) => ({
				source: link.source,
				target: link.target,
			}));

			const simulation = forceSimulation(nodes)
				.force(
					'link',
					forceLink<IGraphNode, IGraphLink>(links)
						.id((node) => node.id)
						.distance(132)
						.strength(0.4)
				)
				.force('charge', forceManyBody().strength(-380))
				.force('center', forceCenter(557, 174))
				/*
				 * The graph stays in the frame.
				 *
				 * The two forces pull every node towards the centre of the
				 * frame, so the simulation settles inside the box the tile
				 * gives it instead of drifting out of the view.
				 */
				.force('x', forceX(557).strength(0.03))
				.force('y', forceY(174).strength(0.085))
				.force(
					'collide',
					forceCollide<IGraphNode>().radius(
						(node) => node.weight * 4 + 20
					)
				);

			const linkGroup = root
				.append('g')
				.attr('class', 'tech-tile__graph-links');
			const link = linkGroup
				.selectAll('line')
				.data(links)
				.join('line')
				.attr('stroke', palette.line)
				.attr('stroke-width', 1.4);

			const nodeGroup = root
				.append('g')
				.attr('class', 'tech-tile__graph-nodes');
			const node = nodeGroup
				.selectAll<SVGCircleElement, (typeof nodes)[number]>('circle')
				.data(nodes)
				.join('circle')
				.attr('r', (datum) => datum.weight * 1.9)
				.attr('fill', (datum) => colour(datum.group))
				.attr('stroke', palette.surface)
				.attr('stroke-width', 1.5)
				.style('cursor', 'grab');
			node.append('title').text((datum) => datum.id);

			/*
			 * The simulation writes the positions and the drawing follows.
			 * Every change of the filter reheats it, so the graph settles
			 * into its new shape instead of jumping.
			 */
				/**
				 * Keeps every node inside the frame, radius included.
				 *
				 * The simulation may push a node past the edge of the box,
				 * and a node that is half out of the view is a node the
				 * visitor cannot see or drag, so the position is clamped
				 * before it is drawn.
				 */
				const clamp = (): void => {
					const width = svg.clientWidth || 1115;
					const height = svg.clientHeight || 348;
					for (const item of nodes) {
						const radius = item.weight * 1.9;
						item.x = Math.min(
							Math.max(item.x, radius + 2),
							width - radius - 2
						);
						item.y = Math.min(
							Math.max(item.y, radius + 2),
							height - radius - 2
						);
					}
				};

				const paint = (): void => {
					clamp();
					link
						.attr('x1', (datum) => endpoint(datum.source).x)
						.attr('y1', (datum) => endpoint(datum.source).y)
						.attr('x2', (datum) => endpoint(datum.target).x)
						.attr('y2', (datum) => endpoint(datum.target).y);
					node.attr('cx', (datum) => datum.x).attr('cy', (datum) => datum.y);
				};
			simulation.on('tick', paint);

			/*
			 * The drag fixes the node under the pointer and lets the rest
			 * of the graph re-settle around it.
			 */
			node.call(
				drag<SVGCircleElement, IGraphNode>()
					.on('start', (event) => {
						if (!event.active) simulation.alphaTarget(0.3).restart();
						event.subject.fx = event.subject.x;
						event.subject.fy = event.subject.y;
					})
					.on('drag', (event) => {
						event.subject.fx = event.x;
						event.subject.fy = event.y;
					})
					.on('end', (event) => {
						if (!event.active) simulation.alphaTarget(0);
						event.subject.fx = null;
						event.subject.fy = null;
					})
			);

			/*
			 * The second layout the tile computes.
			 *
			 * The same nodes, grouped, and the library decides how much room each
			 * one gets: a treemap is a different computation from a simulation —
			 * it is a partition of an area by weight, not a balance of forces —
			 * and the visitor can compare the two readings of the same data.
			 */
			const treeDatum: ID3TreeDatum = {
				name: 'app',
				group: '',
				weight: 0,
				children: GROUPS.map(({ id: group }) => ({
					name: group,
					group,
					weight: 0,
					children: NODES.filter((node) => node.group === group).map(
						(node) => ({
							name: node.id,
							group: node.group,
							weight: node.weight,
						})
					),
				})),
			};
			const tree = hierarchy<ID3TreeDatum>(treeDatum)
				.sum((datum) => datum.weight)
				.sort((left, right) => (right.value ?? 0) - (left.value ?? 0));
			const layout = treemap<ID3TreeDatum>().tile(treemapSquarify);
			const leaves = layout(tree).leaves();

			const treeGroup = root.append('g').attr('class', 'tech-tile__tree');
			const treeRects = treeGroup
				.selectAll<SVGRectElement, (typeof leaves)[number]>('rect')
				.data(leaves)
				.join('rect')
				.attr('rx', 5)
				.attr('fill', (datum) => colour(datum.data.group))
				.attr('stroke', palette.surface)
				.attr('stroke-width', 1.5);
			const treeLabels = treeGroup
				.selectAll<SVGTextElement, (typeof leaves)[number]>('text')
				.data(leaves)
				.join('text')
				.attr('fill', palette.surface)
				.attr('font-size', 11)
				.attr('font-family', 'ui-monospace, monospace')
				.text((datum) => datum.data.name);

			const paintTree = (): void => {
				const width = svg.clientWidth || 640;
				const height = svg.clientHeight || 340;
				layout
					.size([width, height])
					.paddingInner(4)
					.paddingOuter(4)
					.round(true);
				layout(tree);
				treeRects
					.attr('x', (datum) => datum.x0)
					.attr('y', (datum) => datum.y0)
					.attr('width', (datum) => Math.max(0, datum.x1 - datum.x0))
					.attr('height', (datum) => Math.max(0, datum.y1 - datum.y0));
				treeLabels
					.attr('x', (datum) => datum.x0 + 7)
					.attr('y', (datum) => datum.y0 + 17)
					.attr('opacity', (datum) =>
						datum.x1 - datum.x0 > 44 && datum.y1 - datum.y0 > 22 ? 1 : 0
					);
			};

			this._draw = (): void => {
				const active = this.filter();
				const graph = this.example() === 'graph';
				linkGroup.attr('display', graph ? null : 'none');
				nodeGroup.attr('display', graph ? null : 'none');
				treeGroup.attr('display', graph ? 'none' : null);
				treeRects.attr('opacity', (datum) =>
					active === null || datum.data.group === active ? 1 : 0.18
				);
				node
					.attr('opacity', (datum) =>
						active === null || datum.group === active ? 1 : 0.18
					)
					.attr('stroke', (datum) =>
						active !== null && datum.group === active
							? palette.ink
							: palette.surface
					);
				link.attr('opacity', (datum) => {
					if (active === null) return 1;
					const source = endpoint(datum.source);
					const target = endpoint(datum.target);
					return source.group === active || target.group === active
						? 0.9
						: 0.12;
				});
				if (graph) {
					simulation.alpha(0.6).restart();
					return;
				}
				paintTree();
			};
			this._draw();

			/*
			 * The graph fills the frame it is given.
			 *
			 * The size is read when the tile is drawn and again on every
			 * resize, because the tile is mounted before the panel gives
			 * it its frame: a graph laid out in the wrong box settles
			 * outside the view and the visitor sees nothing.
			 */
			const resize = (): void => {
				const width = svg.clientWidth || 640;
				const height = svg.clientHeight || 340;
				root.attr('viewBox', `0 0 ${width} ${height}`);
				paintTree();
				simulation.force('center', forceCenter(width / 2, height / 2));
				simulation.force('x', forceX(width / 2).strength(0.03));
				simulation.force('y', forceY(height / 2).strength(0.085));
				simulation.alpha(0.4).restart();
			};
			resize();

			const observer = new ResizeObserver(resize);
			observer.observe(svg);
			this.track(() => {
				observer.disconnect();
				simulation.stop();
			});
			this.markReady();
		} catch (reason) {
			if (this.destroyed) return;
			this.markFailed(reason);
		}
	}
}
