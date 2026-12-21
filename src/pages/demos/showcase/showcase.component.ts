import {
	ChangeDetectionStrategy,
	Component,
	computed,
	inject,
	type OnDestroy,
	signal,
} from '@angular/core';
import { TranslatePipe } from '../../../lang/translate.pipe';
import { TranslateService } from '../../../lang/translate.service';
import { PanelFullscreenComponent } from '../../../shared/ui/panel-shell/panel-fullscreen.component';
import { PanelFullscreenHost } from '../../../shared/ui/panel-shell/panel-fullscreen-host.directive';
import { PanelShellComponent } from '../../../shared/ui/panel-shell/panel-shell.component';
import {
	type ITabItem,
	TabStripComponent,
} from '../../../shared/ui/tab-strip/tab-strip.component';
import { PanelUtilityComponent } from '../../../shared/ui/panel-shell/panel-utility.component';

type IShowcaseScene =
	'depth' | 'flow' | 'signal' | 'latency' | 'particles' | 'orbits';

interface IShowcaseTab {
	readonly id: IShowcaseScene;
	readonly index: string;
	readonly labelKey: string;
}

const SHOWCASE_TABS: readonly IShowcaseTab[] = [
	{ id: 'depth', index: '01', labelKey: 'pages.demos.showcaseTabDepth' },
	{ id: 'flow', index: '02', labelKey: 'pages.demos.showcaseTabFlow' },
	{ id: 'signal', index: '03', labelKey: 'pages.demos.showcaseTabSignal' },
	{ id: 'latency', index: '04', labelKey: 'pages.demos.showcaseTabLatency' },
	{
		id: 'particles',
		index: '05',
		labelKey: 'pages.demos.showcaseTabParticles',
	},
	{ id: 'orbits', index: '06', labelKey: 'pages.demos.showcaseTabOrbits' },
];
const INITIAL_SIGNAL_BARS = [42, 68, 36, 84, 57, 76, 48, 92] as const;
/** The level the bars were drawn at, so the control starts where the scene does. */
const INITIAL_SIGNAL_LEVEL = 70;
/** The particles the field starts with. */
const INITIAL_PARTICLE_COUNT = 12;
/** The three routes the flow can take. */
const FLOW_ROUTES = 3 as const;

/** 24×24 path data for the shared panel actions. */
const INTERACT_ICON = 'M12 8h.01M11 12h1v5h1';
const RESET_ICON = 'M4 12a8 8 0 1 0 2.6-5.9M4 4v5h5';

@Component({
	selector: 'app-demos-showcase',
	imports: [
		PanelFullscreenComponent,
		PanelShellComponent,
		PanelUtilityComponent,
		TranslatePipe,
		TabStripComponent,
	],
	templateUrl: './showcase.component.html',
	styleUrl: './showcase.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { '[class.is-panel-fullscreen]': 'fullscreen()' },
})
export class ShowcaseComponent
	extends PanelFullscreenHost
	implements OnDestroy
{
	readonly tabs = SHOWCASE_TABS;
	/** The tab items the shared strip renders. */
	readonly tabItems = computed<readonly ITabItem[]>(() =>
		this.tabs.map((tab) => ({
			id: tab.id,
			label: this._translate.instant(tab.labelKey),
			badge: tab.index,
		}))
	);
	readonly activeScene = signal<IShowcaseScene>('depth');
	readonly pointer = signal({ x: 0, y: 0 });
	readonly signalRevision = signal(0);
	/** How fast the flow moves: 0.5 is half the speed, 2 is twice. */
	readonly flowRate = signal(1);
	/** The route the flow takes, of three. */
	readonly flowRoute = signal(0);
	/**
	 * Whether the flow is held.
	 *
	 * A flow that can only be rerouted and never stopped is a picture:
	 * the pause is the control that says the motion can be held, and the
	 * scene answers with the attribute the stylesheet reads.
	 */
	readonly flowPaused = signal(false);
	/** How much the cube follows the pointer: 1 is as it was. */
	readonly depthGain = signal(1);
	/** The level of the signal, in percent of the drawn bars. */
	readonly signalLevel = signal(INITIAL_SIGNAL_LEVEL);
	/** The latency in milliseconds. */
	readonly latency = signal(48);
	/** The percentile the latency is read at. */
	readonly latencyPercentile = signal(95);
	/** The seed that turns the field. */
	readonly particleSeed = signal(0);
	/** How many particles the field holds. */
	readonly particleCount = signal(INITIAL_PARTICLE_COUNT);
	/** How fast the orbits turn: 0.5 is half the speed, 2 is twice. */
	readonly orbitSpeed = signal(1);
	readonly orbitTilt = signal(0);
	private readonly _bars = signal<readonly number[]>(INITIAL_SIGNAL_BARS);
	/**
	 * The bars of the signal.
	 *
	 * The level the visitor drives scales the bars that were drawn, so the
	 * control raises and lowers the whole signal instead of replacing it.
	 */
	readonly signalBars = computed<readonly number[]>(() =>
		this._bars().map((value) =>
			Math.round(Math.min(100, Math.max(8, (value * this.signalLevel()) / INITIAL_SIGNAL_LEVEL)))
		)
	);
	/** The particles the field paints, one entry per particle. */
	readonly particleIndexes = computed<readonly number[]>(() =>
		Array.from({ length: this.particleCount() }, (_, index) => index)
	);
	/** 24×24 path data for the shared panel actions. */
	readonly INTERACT_ICON = INTERACT_ICON;
	readonly RESET_ICON = RESET_ICON;
	/** Panel title: lead and emphasis read as one sentence. */
	readonly titleText = computed(
		() =>
			`${this._translate.instant('pages.demos.showcaseTitleLead')} ${this._translate.instant('pages.demos.showcaseTitleEmphasis')}`
	);
	readonly rotateX = computed(() => `${-this.pointer().y * 13}deg`);
	readonly rotateY = computed(() => `${this.pointer().x * 15}deg`);
	readonly sceneLabelKey = computed(
		() =>
			SHOWCASE_TABS.find(({ id }) => id === this.activeScene())
				?.labelKey ?? 'pages.demos.showcaseTabDepth'
	);
	readonly sceneReadout = computed(() => {
		switch (this.activeScene()) {
			case 'depth':
				return `${this.depthGain().toFixed(1)}× · X ${this.pointer().x.toFixed(2)} · Y ${this.pointer().y.toFixed(2)}`;
			case 'flow':
				return `${String(this.flowRoute() + 1).padStart(2, '0')} / 03 · ${this.flowRate().toFixed(1)}×`;
			case 'signal': {
				const average =
					this.signalBars().reduce(
						(total, value) => total + value,
						0
					) / this.signalBars().length;
				return `${this.signalLevel()}% · AVG ${Math.round(average)}%`;
			}
			case 'latency':
				return `p${this.latencyPercentile()} · ${this.latency()} ms`;
			case 'particles':
				return `FIELD ${String(this.particleCount()).padStart(2, '0')} · ${this.particleSeed() * 8}°`;
			case 'orbits':
				return `${this.orbitSpeed().toFixed(1)}× · ${this.orbitTilt()}°`;
		}
	});

	private readonly _translate = inject(TranslateService);
	private _dragging = false;

	override ngOnDestroy(): void {
		super.ngOnDestroy();
	}

	selectScene(scene: IShowcaseScene | string): void {
		const next = scene as IShowcaseScene;
		if (next === this.activeScene()) return;
		this.activeScene.set(next);
	}

	moveScene(event: PointerEvent): void {
		if (!this._dragging || this.activeScene() !== 'depth') return;
		const target = event.currentTarget;
		if (!(target instanceof HTMLElement)) return;
		const bounds = target.getBoundingClientRect();
		this.pointer.set({
			x:
				((event.clientX - bounds.left) / Math.max(1, bounds.width) -
					0.5) *
				2,
			y:
				((event.clientY - bounds.top) / Math.max(1, bounds.height) -
					0.5) *
				2,
		});
	}

	beginScene(event: PointerEvent): void {
		if (this.activeScene() !== 'depth') return;
		this._dragging = true;
		(event.currentTarget as HTMLElement).setPointerCapture?.(
			event.pointerId
		);
		this.moveScene(event);
	}

	endScene(event: PointerEvent): void {
		this._dragging = false;
		const target = event.currentTarget as HTMLElement;
		if (target.hasPointerCapture?.(event.pointerId))
			target.releasePointerCapture(event.pointerId);
	}

	interactScene(): void {
		switch (this.activeScene()) {
			case 'depth':
				this.pointer.set(this._anotherPointer());
				break;
			case 'flow':
				this.stepFlow(1);
				break;
			case 'signal':
				this._bars.set(
					this._bars().map(
						(value, index) =>
							30 +
							((value + this.signalRevision() * 11 + index * 7) %
								66)
					)
				);
				break;
			case 'latency':
				this.latency.set(this._anotherLatency());
				break;
			case 'particles':
				this.particleSeed.update((seed) => seed + 1);
				break;
			case 'orbits':
				this.stepOrbit(1);
				break;
		}
		this.signalRevision.update((revision) => revision + 1);
	}

	onStageKeydown(event: KeyboardEvent): void {
		/*
		 * A control that has the keyboard belongs to the visitor: the
		 * arrows move a slider and the space presses a button, so the
		 * stage stays out of the way.
		 */
		if (
			event.target instanceof HTMLElement &&
			event.target.closest('button, input, select, textarea')
		)
			return;
		if (event.key === 'Enter' || event.key === ' ') {
			event.preventDefault();
			this.interactScene();
			return;
		}
		if (!event.key.startsWith('Arrow')) return;
		event.preventDefault();
		const direction =
			event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : -1;
		if (this.activeScene() === 'depth') {
			const pointer = this.pointer();
			this.pointer.set({
				x: Math.max(
					-1,
					Math.min(
						1,
						pointer.x +
							(event.key === 'ArrowRight'
								? 0.15
								: event.key === 'ArrowLeft'
									? -0.15
									: 0)
					)
				),
				y: Math.max(
					-1,
					Math.min(
						1,
						pointer.y +
							(event.key === 'ArrowDown'
								? 0.15
								: event.key === 'ArrowUp'
									? -0.15
									: 0)
					)
				),
			});
			return;
		}
		this.stepScene(direction);
	}

	stepScene(direction: 1 | -1): void {
		switch (this.activeScene()) {
			case 'flow':
				this.stepFlow(direction);
				break;
			case 'signal':
				this._bars.set(
					direction > 0
						? [...this._bars().slice(1), this._bars()[0] ?? 42]
						: [this._bars().at(-1) ?? 92, ...this._bars().slice(0, -1)]
				);
				break;
			case 'latency':
				this.latency.update((latency) =>
					Math.max(12, Math.min(132, latency + direction * 8))
				);
				break;
			case 'particles':
				this.particleSeed.update((seed) =>
					Math.max(0, seed + direction)
				);
				break;
			case 'orbits':
				this.stepOrbit(direction);
				break;
			case 'depth':
				break;
		}
		this.signalRevision.update((revision) => revision + 1);
	}

	resetPointer(): void {
		this.pointer.set({ x: 0, y: 0 });
	}

	resetScene(): void {
		switch (this.activeScene()) {
			case 'depth':
				this.resetPointer();
				break;
			case 'flow':
				this.flowRoute.set(0);
				this.flowRate.set(1);
				break;
			case 'signal':
				this._bars.set(INITIAL_SIGNAL_BARS);
				this.signalLevel.set(INITIAL_SIGNAL_LEVEL);
				break;
			case 'latency':
				this.latency.set(48);
				this.latencyPercentile.set(95);
				break;
			case 'particles':
				this.particleSeed.set(0);
				this.particleCount.set(INITIAL_PARTICLE_COUNT);
				break;
			case 'orbits':
				this.orbitTilt.set(0);
				this.orbitSpeed.set(1);
				break;
		}
		this.signalRevision.update((revision) => revision + 1);
	}

	/**
	 * The depth of the scene follows the pointer, and this is how much it
	 * follows it: at 1 the cube turns as it did, at 2 it turns twice as far.
	 */
	setDepthGain(event: Event): void {
		this.depthGain.set(this._number(event));
	}

	/** How fast the flow runs. */
	setFlowRate(event: Event): void {
		this.flowRate.set(this._number(event));
	}

	/**
	 * Holds the flow and lets it go.
	 *
	 * The scene is not rebuilt: the attribute changes and the stylesheet
	 * stops the animation, so the flow keeps the place it was at.
	 */
	toggleFlowPaused(): void {
		this.flowPaused.update((paused) => !paused);
	}


	/** The route the flow takes. */
	selectRoute(route: number): void {
		this.flowRoute.set(route);
	}

	/** The level of the signal. */
	setSignalLevel(event: Event): void {
		this.signalLevel.set(this._number(event));
	}

	/** The percentile the latency is read at. */
	setLatencyPercentile(event: Event): void {
		this.latencyPercentile.set(this._number(event));
	}

	/** How many particles the field holds. */
	setParticleCount(event: Event): void {
		this.particleCount.set(this._number(event));
	}

	/** How fast the orbits turn. */
	setOrbitSpeed(event: Event): void {
		this.orbitSpeed.set(this._number(event));
	}

	/** How far the orbits lean. */
	setOrbitTilt(event: Event): void {
		this.orbitTilt.set(this._number(event));
	}

	onTabsKeydown(event: KeyboardEvent, index: number): void {		const delta =
			event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
		if (!delta && event.key !== 'Home' && event.key !== 'End') return;
		event.preventDefault();
		const nextIndex =
			event.key === 'Home'
				? 0
				: event.key === 'End'
					? this.tabs.length - 1
					: (index + delta + this.tabs.length) % this.tabs.length;
		const scene = this.tabs[nextIndex];
		if (!scene) return;
		const tabs = (
			event.currentTarget as HTMLElement | null
		)?.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]');
		this.selectScene(scene.id);
		queueMicrotask(() => tabs?.[nextIndex]?.focus());
	}

	private stepFlow(direction: 1 | -1): void {
		this.flowRoute.update((route) => (route + direction + FLOW_ROUTES) % FLOW_ROUTES);
	}

	/**
	 * A latency that is not the one already on screen.
	 *
	 * The button says it changes the experiment, so it has to change it: a
	 * draw that landed on the same millisecond would leave the reading
	 * exactly as it was and the button would be a lie.
	 */
	private _anotherLatency(): number {
		let value = 12 + Math.round(Math.random() * 120);
		for (let attempt = 0; attempt < 8; attempt += 1) {
			if (value !== this.latency()) return value;
			value = 12 + Math.round(Math.random() * 120);
		}
		return value;
	}

	/**
	 * A pointer that is not the one already on screen.
	 *
	 * The reading shows two decimals, so the draw has to differ in what the
	 * reading shows and not only in what the scene holds. The loop is
	 * bounded: a draw that repeats the reading is rare, but a scene that
	 * never changes is worse than a scene that rarely does.
	 */
	private _anotherPointer(): { readonly x: number; readonly y: number } {
		const current = this.pointer();
		let x = Math.random() * 1.6 - 0.8;
		let y = Math.random() * 1.2 - 0.6;
		for (let attempt = 0; attempt < 8; attempt += 1) {
			if (
				x.toFixed(2) !== current.x.toFixed(2) ||
				y.toFixed(2) !== current.y.toFixed(2)
			)
				return { x, y };
			x = Math.random() * 1.6 - 0.8;
			y = Math.random() * 1.2 - 0.6;
		}
		return { x, y };
	}

	private stepOrbit(direction: 1 | -1): void {
		this.orbitTilt.update((tilt) => (tilt + direction * 6 + 24) % 24);
	}

	/** The number a control carries. */
	private _number(event: Event): number {
		const input = event.target as HTMLInputElement | null;
		const value = Number(input?.value);
		return Number.isFinite(value) ? value : 0;
	}
}
