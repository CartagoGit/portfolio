import { TestBed } from '@angular/core/testing';
import {
	capabilitiesForPreset,
	DEVICE_ALTERNATIVE_ATTRIBUTE,
	DEVICE_COMFORT_TARGET,
	DEVICE_TOUCH_TARGET,
	DEVICE_VIEWPORT_PRESETS,
	type IDevicePointerType,
	type IDeviceViewportClass,
	type IDeviceViewportPreset,
} from '../../core/platform/device-capabilities.helper';
import { FullscreenCoordinatorService } from '../../core/platform/fullscreen-coordinator.service';
import { PANEL_ACTION_TARGET } from '../../shared/ui/panel-shell/panel-action-marks.constant';
import { PanelDeviceContextService } from '../../shared/ui/panel-shell/panel-device-context.service';
import { LabPageComponent } from './lab.page';

/**
 * The devices the laboratory answers to.
 *
 * The named states are the six the visual audit measures and the device
 * helper names: a desktop, a laptop, a tablet held upright, a tablet held
 * sideways, a 390 pixel phone and the very small touch screen.
 */
interface IDeviceState {
	readonly name: string;
	readonly viewport: IDeviceViewportClass;
	readonly pointer: IDevicePointerType;
	readonly preset: IDeviceViewportPreset;
}

function presetOf(id: IDeviceViewportClass): IDeviceViewportPreset {
	const found = DEVICE_VIEWPORT_PRESETS.find((entry) => entry.id === id);
	if (!found) throw new Error(`Unknown viewport preset: ${id}`);
	return found;
}

const DEVICE_STATES: readonly IDeviceState[] = [
	{ name: 'desktop', viewport: 'desktop', pointer: 'mouse', preset: presetOf('desktop') },
	{ name: 'laptop', viewport: 'laptop', pointer: 'mouse', preset: presetOf('laptop') },
	{ name: 'tablet', viewport: 'tablet', pointer: 'touch', preset: presetOf('tablet') },
	{
		name: 'tablet-landscape',
		viewport: 'tablet-landscape',
		pointer: 'touch',
		preset: presetOf('tablet-landscape'),
	},
	{
		name: 'smartphone',
		viewport: 'smartphone',
		pointer: 'touch',
		preset: presetOf('smartphone'),
	},
	{
		name: 'small-touch',
		viewport: 'small-touch',
		pointer: 'touch',
		preset: presetOf('small-touch'),
	},
];

/** The browser the suite finds, before a viewport is applied to it. */
const ORIGINAL_INNER_WIDTH = Object.getOwnPropertyDescriptor(window, 'innerWidth');
const ORIGINAL_INNER_HEIGHT = Object.getOwnPropertyDescriptor(window, 'innerHeight');
const ORIGINAL_MATCH_MEDIA = Object.getOwnPropertyDescriptor(window, 'matchMedia');

/** One box of an action, as the rail publishes it. */
interface IBox {
	readonly x: number;
	readonly y: number;
	readonly width: number;
	readonly height: number;
}

/** What the rail of a panel publishes about itself. */
interface IRailGeometry {
	readonly size: number;
	readonly gap: number;
	readonly required: number;
	readonly available: number;
	readonly overflow: string;
	readonly boxes: readonly IBox[];
}

describe('the laboratory on every device', () => {
	let fixture: ReturnType<typeof TestBed.createComponent<LabPageComponent>>;

	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [LabPageComponent],
		}).compileComponents();
		fixture = TestBed.createComponent(LabPageComponent);
		fixture.detectChanges();
	});

	afterEach(() => {
		/* The surface is closed and the browser is the browser again. */
		TestBed.inject(FullscreenCoordinatorService).deactivate();
		document.body.style.overflow = '';
		if (ORIGINAL_INNER_WIDTH) {
			Object.defineProperty(window, 'innerWidth', ORIGINAL_INNER_WIDTH);
		}
		if (ORIGINAL_INNER_HEIGHT) {
			Object.defineProperty(window, 'innerHeight', ORIGINAL_INNER_HEIGHT);
		}
		if (ORIGINAL_MATCH_MEDIA) {
			Object.defineProperty(window, 'matchMedia', ORIGINAL_MATCH_MEDIA);
		} else {
			delete (window as unknown as { matchMedia?: unknown }).matchMedia;
		}
	});

	function panels(): HTMLElement[] {
		return Array.from(
			fixture.nativeElement.querySelectorAll(
				'[appfullscreenpanel]',
			) as NodeListOf<HTMLElement>,
		);
	}

	it('gives every laboratory panel a focus surface', () => {
		expect(panels()).toHaveLength(8);
	});

	it('gives every laboratory panel exactly one fullscreen control', () => {
		for (const panel of panels()) {
			expect(panel.querySelectorAll('[data-fullscreen-control="panel"]')).toHaveLength(1);
		}
	});

	it('gives every laboratory panel one canonical action rail', () => {
		for (const panel of panels()) {
			const rails = panel.querySelectorAll('[data-panel-action-rail]');
			expect(rails).toHaveLength(1);
			const rail = rails[0] as HTMLElement;
			const ids = Array.from(
				rail.querySelectorAll('[data-panel-action]'),
			).map((action) => action.getAttribute('data-panel-action'));
			expect(ids[0]).toBe('information');
			expect(ids.at(-1)).toBe('fullscreen');
		}
	});

	it('gives every action of every rail a tooltip and an accessible name', () => {
		for (const panel of panels()) {
			const actions = Array.from(
				panel.querySelectorAll('[data-panel-action]'),
			);
			expect(actions.length).toBeGreaterThanOrEqual(3);
			for (const action of actions) {
				expect(action.nodeName).toBe('BUTTON');
				expect(action.getAttribute('title')).toBeTruthy();
				expect(action.getAttribute('aria-label')).toBe(action.getAttribute('title'));
				expect(action.querySelectorAll('svg path').length).toBeGreaterThan(0);
			}
		}
	});

	it('keeps the actions of a panel at the top of the panel', () => {
		for (const panel of panels()) {
			const rail = panel.querySelector('[data-panel-action-rail]');
			expect(rail).not.toBeNull();
			const first = panel.firstElementChild;
			expect(first?.contains(rail as Node)).toBe(true);
		}
	});

	it('never asks for more width than the narrowest viewport', () => {
		const elements: HTMLElement[] = Array.from(
			fixture.nativeElement.querySelectorAll('*'),
		);
		for (const element of elements) {
			const width = element.style.width;
			if (!width) continue;
			const pixels = Number.parseFloat(width);
			if (Number.isNaN(pixels)) continue;
			expect(pixels).toBeLessThanOrEqual(320);
		}
	});

	it('keeps a functional alternative to the drag a finger cannot use', () => {
		const workflow = fixture.nativeElement.querySelector(
			'app-workflow-playground',
		) as HTMLElement;
		const handles = workflow.querySelectorAll('.workflow-playground__handle');
		const alternatives = workflow.querySelectorAll(
			'.workflow-playground__move-controls button',
		);
		expect(handles.length).toBe(4);
		expect(alternatives.length).toBe(8);
		for (const alternative of Array.from(
			alternatives as NodeListOf<HTMLButtonElement>,
		)) {
			expect(alternative.hidden).toBe(false);
			expect(alternative.getAttribute('aria-label')).toBeTruthy();
		}
		/*
		 * Every step keeps at least one way to move: the step that is first
		 * cannot move earlier, but it can move later. A button that cannot
		 * act is disabled, never out of reach.
		 */
		const enabled = Array.from(
			alternatives as NodeListOf<HTMLButtonElement>,
		).filter((alternative) => !alternative.hasAttribute('disabled'));
		expect(enabled.length).toBeGreaterThanOrEqual(4);
	});

	it('keeps the reset of every experiment in the rail of the panel', () => {
		for (const panel of panels()) {
			const reset = panel.querySelector('[data-panel-action="reset"]');
			expect(reset).not.toBeNull();
		}
	});

	/**
	 * Applies a viewport to the page.
	 *
	 * The browser is told the size of the window and the kind of pointer it
	 * carries; the device context reads it again, so the route answers as the
	 * device it was given instead of as the device the server rendered.
	 */
	function applyViewport(state: IDeviceState): void {
		Object.defineProperty(window, 'innerWidth', {
			configurable: true,
			value: state.preset.width,
		});
		Object.defineProperty(window, 'innerHeight', {
			configurable: true,
			value: state.preset.height,
		});
		window.matchMedia = (query: string): MediaQueryList => {
			const coarse = query.includes('any-pointer: coarse');
			const fine = query.includes('any-pointer: fine');
			const hover = query.includes('hover: hover');
			const matches = coarse
				? state.pointer === 'touch'
				: fine
					? state.pointer !== 'touch'
					: hover
						? state.pointer !== 'touch'
						: false;
			return {
				matches,
				media: query,
				onchange: null,
				addListener: () => undefined,
				removeListener: () => undefined,
				addEventListener: () => undefined,
				removeEventListener: () => undefined,
				dispatchEvent: () => false,
			};
		};
		TestBed.inject(PanelDeviceContextService).refresh();
	}

	/** The rails of the route. */
	function rails(): HTMLElement[] {
		return Array.from(
			fixture.nativeElement.querySelectorAll(
				'[data-panel-action-rail]',
			) as NodeListOf<HTMLElement>,
		);
	}

	/** What one rail publishes about itself. */
	function readRail(rail: HTMLElement): IRailGeometry {
		const boxes = Array.from(
			rail.querySelectorAll<HTMLElement>('[data-panel-action-box]'),
		).map((action) => {
			const parts = (action.getAttribute('data-panel-action-box') ?? '')
				.split(' ')
				.map((value) => Number(value));
			return {
				x: parts[0] ?? 0,
				y: parts[1] ?? 0,
				width: parts[2] ?? 0,
				height: parts[3] ?? 0,
			};
		});
		return {
			size: Number(rail.getAttribute('data-panel-action-size')),
			gap: Number(rail.getAttribute('data-panel-action-gap')),
			required: Number(rail.getAttribute('data-panel-action-required-width')),
			available: Number(rail.getAttribute('data-panel-action-available-width')),
			overflow: rail.getAttribute('data-panel-action-overflow') ?? '',
			boxes,
		};
	}

	/** The expectations of the device the state names. */
	function expectations(state: IDeviceState): {
		readonly size: number;
		readonly alternatives: readonly string[];
	} {
		const capabilities = capabilitiesForPreset(state.preset, {
			pointerType: state.pointer,
			hover: state.pointer !== 'touch',
		});
		expect(capabilities.viewportClass).toBe(state.viewport);
		return {
			size: state.pointer === 'touch' ? DEVICE_COMFORT_TARGET : DEVICE_TOUCH_TARGET,
			alternatives: capabilities.alternativesRequired,
		};
	}

	it.each(DEVICE_STATES)(
		'draws the actions of a $name so they never overlap and never fall below the touch floor',
		(state) => {
			applyViewport(state);
			fixture.detectChanges();
			const expected = expectations(state);

			/* The route answers as the device it was given. */
			for (const panel of panels()) {
				expect(panel.getAttribute('data-device-class')).toBe(state.viewport);
			}

			for (const rail of rails()) {
				const geometry = readRail(rail);

				/* The geometry: the actions are as big as the device asks for. */
				expect(geometry.size).toBe(expected.size);
				expect(geometry.size).toBeGreaterThanOrEqual(DEVICE_TOUCH_TARGET);
				expect(geometry.size).toBeGreaterThanOrEqual(PANEL_ACTION_TARGET);
				expect(rail.style.getPropertyValue('--panel-action-size')).toBe(
					`${geometry.size}px`,
				);

				/* The stylesheet draws the published size, not another one. */
				const action = rail.querySelector(
					'[data-panel-action]',
				) as HTMLElement;
				expect(getComputedStyle(action).minWidth).toContain(
					'var(--panel-action-size',
				);
				expect(getComputedStyle(action).minHeight).toContain(
					'var(--panel-action-size',
				);

				/* The hit targets: every action is at least the floor. */
				for (const box of geometry.boxes) {
					expect(box.width).toBeGreaterThanOrEqual(DEVICE_TOUCH_TARGET);
					expect(box.height).toBeGreaterThanOrEqual(DEVICE_TOUCH_TARGET);
					if (state.pointer === 'touch') {
						expect(box.width).toBeGreaterThanOrEqual(DEVICE_COMFORT_TARGET);
						expect(box.height).toBeGreaterThanOrEqual(DEVICE_COMFORT_TARGET);
					}
				}

				/* The overlap: no action stands on the one before it. */
				for (let index = 1; index < geometry.boxes.length; index += 1) {
					const previous = geometry.boxes[index - 1];
					const current = geometry.boxes[index];
					expect(previous).toBeDefined();
					expect(current).toBeDefined();
					expect(current?.x).toBeGreaterThanOrEqual(
						(previous?.x ?? 0) + (previous?.width ?? 0),
					);
				}

				/* The horizontal overflow of the route: the rail fits. */
				expect(geometry.overflow).toBe('none');
				expect(geometry.required).toBeLessThanOrEqual(geometry.available);
			}
		},
	);

	it.each(DEVICE_STATES)(
		'keeps the page of a $name scrollable and every action of it reachable',
		(state) => {
			applyViewport(state);
			fixture.detectChanges();

			/* The vertical scroll of the page is the page's own. */
			expect(document.body.style.overflow).not.toBe('hidden');
			expect(document.documentElement.hasAttribute('data-fullscreen-gesture-capture')).toBe(
				false,
			);

			for (const panel of panels()) {
				const actions = Array.from(
					panel.querySelectorAll('[data-panel-action]'),
				);
				expect(actions.length).toBeGreaterThanOrEqual(3);
				for (const action of actions) {
					/* The accessibility of the action in the route. */
					expect(action.nodeName).toBe('BUTTON');
					expect(action.getAttribute('title')).toBeTruthy();
					expect(action.getAttribute('aria-label')).toBe(
						action.getAttribute('title'),
					);
					expect(action.hasAttribute('disabled')).toBe(false);
					expect(action.querySelectorAll('svg path').length).toBeGreaterThan(0);
				}
				expect(
					panel.querySelectorAll('[data-fullscreen-control="panel"]'),
				).toHaveLength(1);
			}
		},
	);

	it.each(DEVICE_STATES)(
		'keeps the geometry of a $name and locks the scroll while a panel is isolated',
		(state) => {
			applyViewport(state);
			fixture.detectChanges();
			const expected = expectations(state);

			const host = fixture.nativeElement.querySelector(
				'[appfullscreenpanel]',
			) as HTMLElement;
			expect(host).not.toBeNull();
			const before = rails().map((rail) => readRail(rail));

			const coordinator = TestBed.inject(FullscreenCoordinatorService);
			coordinator.activate(host);
			fixture.detectChanges();

			/* The vertical scroll of the page belongs to the isolated surface. */
			expect(document.body.style.overflow).toBe('hidden');
			expect(document.documentElement.hasAttribute('data-fullscreen-gesture-capture')).toBe(
				true,
			);
			expect(host.hasAttribute('data-fullscreen-gesture-capture')).toBe(true);

			/* The other branches of the route are inert, the isolated one is not. */
			const inert = fixture.nativeElement.querySelectorAll(
				'[data-fullscreen-inert]',
			);
			expect(inert.length).toBeGreaterThan(0);
			expect(host.closest('[data-fullscreen-inert]')).toBeNull();

			/* The geometry of the rail is the same in the isolated state. */
			const after = rails().map((rail) => readRail(rail));
			expect(after.length).toBe(before.length);
			after.forEach((geometry, index) => {
				const previous = before[index];
				expect(geometry.size).toBe(expected.size);
				expect(geometry.size).toBe(previous?.size);
				expect(geometry.overflow).toBe('none');
				expect(geometry.required).toBeLessThanOrEqual(geometry.available);
				for (const box of geometry.boxes) {
					expect(box.width).toBeGreaterThanOrEqual(DEVICE_TOUCH_TARGET);
					expect(box.height).toBeGreaterThanOrEqual(DEVICE_TOUCH_TARGET);
				}
				for (let index2 = 1; index2 < geometry.boxes.length; index2 += 1) {
					expect(geometry.boxes[index2]?.x).toBeGreaterThanOrEqual(
						(geometry.boxes[index2 - 1]?.x ?? 0) +
							(geometry.boxes[index2 - 1]?.width ?? 0),
					);
				}
			});

			/* The actions of the isolated panel stay reachable. */
			const actions = Array.from(
				host.querySelectorAll('[data-panel-action]'),
			);
			expect(actions.length).toBeGreaterThanOrEqual(3);
			for (const action of actions) {
				expect(action.closest('[data-fullscreen-inert]')).toBeNull();
				expect(action.getAttribute('aria-label')).toBeTruthy();
				expect(action.getAttribute('title')).toBeTruthy();
				expect(action.hasAttribute('disabled')).toBe(false);
			}

			/* The exit control says it exits. */
			const exit = host.querySelector(
				'[data-fullscreen-control="panel"]',
			) as HTMLElement;
			expect(exit.getAttribute('data-panel-action-state')).toBe('exit');
			expect(exit.getAttribute('aria-pressed')).toBe('true');

			coordinator.deactivate(host);
			fixture.detectChanges();
			expect(document.body.style.overflow).not.toBe('hidden');
		},
	);

	it.each(DEVICE_STATES)(
		'offers a $name an alternative for every interaction it cannot use',
		(state) => {
			applyViewport(state);
			fixture.detectChanges();
			const expected = expectations(state);

			for (const affordance of expected.alternatives) {
				const alternatives = Array.from(
					fixture.nativeElement.querySelectorAll(
						`[${DEVICE_ALTERNATIVE_ATTRIBUTE}="${affordance}"]`,
					) as NodeListOf<HTMLElement>,
				);
				expect(alternatives.length).toBeGreaterThan(0);
				/*
				 * At least one of them can be used: a step that cannot move
				 * earlier may keep its button disabled, the affordance
				 * itself must not be out of reach.
				 */
				const usable = alternatives.filter(
					(alternative) =>
						alternative.getAttribute('aria-label') &&
						!alternative.hasAttribute('disabled'),
				);
				expect(usable.length).toBeGreaterThan(0);
			}
		},
	);
});
