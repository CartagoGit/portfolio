import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import {
	capabilitiesForPreset,
	DEVICE_AFFORDANCE_ATTRIBUTE,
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
import { PanelActionRailComponent } from '../../shared/ui/panel-shell/panel-action-rail.component';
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
	/**
	 * The width the bench gives a panel at this viewport.
	 *
	 * It is the width the grid really leaves: two columns on the wide classes,
	 * one column on the compact ones, always inside the page frame.
	 */
	readonly panelWidth: number;
}

function presetOf(id: IDeviceViewportClass): IDeviceViewportPreset {
	const found = DEVICE_VIEWPORT_PRESETS.find((entry) => entry.id === id);
	if (!found) throw new Error(`Unknown viewport preset: ${id}`);
	return found;
}

const DEVICE_STATES: readonly IDeviceState[] = [
	{
		name: 'desktop',
		viewport: 'desktop',
		pointer: 'mouse',
		preset: presetOf('desktop'),
		panelWidth: 682,
	},
	{
		name: 'laptop',
		viewport: 'laptop',
		pointer: 'mouse',
		preset: presetOf('laptop'),
		panelWidth: 480,
	},
	{
		name: 'tablet',
		viewport: 'tablet',
		pointer: 'touch',
		preset: presetOf('tablet'),
		panelWidth: 720,
	},
	{
		name: 'tablet-landscape',
		viewport: 'tablet-landscape',
		pointer: 'touch',
		preset: presetOf('tablet-landscape'),
		panelWidth: 976,
	},
	{
		name: 'smartphone',
		viewport: 'smartphone',
		pointer: 'touch',
		preset: presetOf('smartphone'),
		panelWidth: 342,
	},
	{
		name: 'small-touch',
		viewport: 'small-touch',
		pointer: 'touch',
		preset: presetOf('small-touch'),
		panelWidth: 272,
	},
];

/** The browser the suite finds, before a viewport is applied to it. */
const ORIGINAL_INNER_WIDTH = Object.getOwnPropertyDescriptor(window, 'innerWidth');
const ORIGINAL_INNER_HEIGHT = Object.getOwnPropertyDescriptor(window, 'innerHeight');
const ORIGINAL_MATCH_MEDIA = Object.getOwnPropertyDescriptor(window, 'matchMedia');
const ORIGINAL_CLIENT_WIDTH = Object.getOwnPropertyDescriptor(
	HTMLElement.prototype,
	'clientWidth',
);

/**
 * The width the bench reports for the box a rail is laid out in.
 *
 * The unit bench is jsdom: it has no layout engine, so `clientWidth` is zero
 * for every element and nothing would ever be measured. The bench publishes
 * the width a browser would report for the panel — the page frame minus the
 * columns the grid keeps — so the measurement the rail performs is exercised
 * instead of being replaced by the model of the component. Every other
 * measurement the suite needs comes from the stylesheet the browser would
 * apply.
 */
let panelWidth = 1024;

/** The controls a visitor can operate. */
const OPERABLE_CONTROL =
	'button, input, select, textarea, a[href], [role="button"], [role="slider"], [role="switch"], [role="checkbox"], [tabindex]';

/** What the rail of a panel publishes about itself. */
interface IRailGeometry {
	readonly size: number;
	readonly gap: number;
	readonly count: number;
	readonly required: number;
	readonly available: number;
	readonly source: string;
	readonly overflow: string;
}

describe('the laboratory on every device', () => {
	let fixture: ComponentFixture<LabPageComponent>;

	beforeAll(() => {
		Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
			configurable: true,
			get(): number {
				return panelWidth;
			},
		});
	});

	afterAll(() => {
		if (ORIGINAL_CLIENT_WIDTH) {
			Object.defineProperty(
				HTMLElement.prototype,
				'clientWidth',
				ORIGINAL_CLIENT_WIDTH,
			);
		}
	});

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
		panelWidth = 1024;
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

	/**
	 * Applies a viewport to the page.
	 *
	 * The browser is told the size of the window and the kind of pointer it
	 * carries; the device context reads it again, so the route answers as the
	 * device it was given instead of as the device the server rendered.
	 */
	function applyViewport(state: IDeviceState, width = state.panelWidth): void {
		panelWidth = width;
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
		refreshRails();
		fixture.detectChanges();
	}

	/** Reads the width of every panel again, the way a resize would. */
	function refreshRails(): void {
		for (const rail of fixture.debugElement.queryAll(
			By.directive(PanelActionRailComponent),
		)) {
			(rail.componentInstance as PanelActionRailComponent).refresh();
		}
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
		return {
			size: Number(rail.getAttribute('data-panel-action-size')),
			gap: Number(rail.getAttribute('data-panel-action-gap')),
			count: Number(rail.getAttribute('data-panel-action-count')),
			required: Number(rail.getAttribute('data-panel-action-required-width')),
			available: Number(rail.getAttribute('data-panel-action-available-width')),
			source: rail.getAttribute('data-panel-action-available-source') ?? '',
			overflow: rail.getAttribute('data-panel-action-overflow') ?? '',
		};
	}

	/**
	 * The width the stylesheet draws one action with.
	 *
	 * The stylesheet paints `min-width: var(--panel-action-size)`, so the
	 * number the browser would use is the custom property the rail publishes.
	 */
	function paintedSize(rail: HTMLElement): number {
		const declared = rail.style.getPropertyValue('--panel-action-size').trim();
		expect(declared).toMatch(/^\d+px$/);
		return Number.parseFloat(declared);
	}

	/** The gap the stylesheet draws between two actions. */
	function paintedGap(rail: HTMLElement): number {
		const declared = rail.style.getPropertyValue('--panel-action-gap').trim();
		expect(declared).toMatch(/^\d+px$/);
		return Number.parseFloat(declared);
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
			const found = panel.querySelectorAll('[data-panel-action-rail]');
			expect(found).toHaveLength(1);
			const rail = found[0] as HTMLElement;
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

	it('measures the panel a rail lives in instead of the viewport', () => {
		const state = DEVICE_STATES.find((entry) => entry.name === 'laptop');
		expect(state).toBeDefined();
		if (!state) return;
		applyViewport(state);

		for (const rail of rails()) {
			const geometry = readRail(rail);
			/*
			 * The available width is the width of the panel the bench reports,
			 * not the 1024px viewport the same device carries.
			 */
			expect(geometry.source).toBe('measured');
			expect(geometry.available).toBe(state.panelWidth);
			expect(geometry.available).not.toBe(state.preset.width);
		}
	});

	it('overflows in the width two columns left at 320px, and wraps there', () => {
		const state = DEVICE_STATES.find((entry) => entry.name === 'small-touch');
		expect(state).toBeDefined();
		if (!state) return;
		/* Two columns of a 272px frame left 128px inside a card. */
		applyViewport(state, 128);

		for (const rail of rails()) {
			const geometry = readRail(rail);
			expect(geometry.source).toBe('measured');
			expect(geometry.available).toBe(128);
			expect(geometry.required).toBeGreaterThan(geometry.available);
			expect(geometry.overflow).toBe('horizontal');
			/* An action a finger cannot reach is not an action: it wraps. */
			expect(getComputedStyle(rail).flexWrap).toBe('wrap');
		}
	});

	it.each(DEVICE_STATES)(
		'draws the actions of a $name so they never overlap and never fall below the touch floor',
		(state) => {
			applyViewport(state);
			const expected = expectations(state);

			/* The route answers as the device it was given. */
			for (const panel of panels()) {
				expect(panel.getAttribute('data-device-class')).toBe(state.viewport);
			}

			for (const rail of rails()) {
				const geometry = readRail(rail);
				const size = paintedSize(rail);
				const gap = paintedGap(rail);
				const actions = Array.from(
					rail.querySelectorAll<HTMLElement>('[data-panel-action]'),
				);

				/* The geometry: the actions are as big as the device asks for. */
				expect(geometry.size).toBe(expected.size);
				expect(size).toBe(expected.size);
				expect(size).toBeGreaterThanOrEqual(DEVICE_TOUCH_TARGET);
				expect(size).toBeGreaterThanOrEqual(PANEL_ACTION_TARGET);
				expect(geometry.gap).toBe(gap);

				/* The stylesheet draws the published size, not another one. */
				for (const action of actions) {
					const style = getComputedStyle(action);
					expect(style.minWidth).toContain('var(--panel-action-size');
					expect(style.minHeight).toContain('var(--panel-action-size');
				}

				/*
				 * The hit targets: every action is at least the floor.
				 *
				 * The bench has no layout engine, so a box cannot be measured
				 * here: what is measured is the width the panel reports and the
				 * size the stylesheet paints with it.
				 */
				expect(actions.length).toBe(geometry.count);
				expect(size).toBeGreaterThanOrEqual(DEVICE_TOUCH_TARGET);
				if (state.pointer === 'touch') {
					expect(size).toBeGreaterThanOrEqual(DEVICE_COMFORT_TARGET);
				}

				/*
				 * The overlap, from the values the stylesheet paints and the
				 * width the panel was measured with — not from the boxes the
				 * component computes for itself.
				 */
				const painted = actions.length * size + (actions.length - 1) * gap;
				expect(painted).toBe(geometry.required);
				expect(painted).toBeLessThanOrEqual(geometry.available);
				expect(getComputedStyle(rail).flexWrap).toBe('nowrap');

				/* The horizontal overflow of the panel: the rail fits. */
				expect(geometry.overflow).toBe('none');
				expect(geometry.source).toBe('measured');
			}
		},
	);

	it.each(DEVICE_STATES)(
		'keeps the page of a $name scrollable and every action of it reachable',
		(state) => {
			applyViewport(state);

			/*
			 * The vertical scroll of the page is the page's own: nothing in the
			 * route takes the gesture of a finger while no panel is isolated.
			 */
			expect(getComputedStyle(document.body).overflow).not.toBe('hidden');
			expect(document.documentElement.hasAttribute('data-fullscreen-gesture-capture')).toBe(
				false,
			);
			for (const element of Array.from(
				fixture.nativeElement.querySelectorAll('*') as NodeListOf<HTMLElement>,
			)) {
				const style = getComputedStyle(element);
				expect(style.touchAction).not.toBe('none');
				/* The evidence matrix owns its own scroll, and only in fullscreen. */
				if (element.closest('app-lab-fullscreen-evidence')) continue;
				expect(style.overscrollBehavior).not.toBe('contain');
			}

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
		'keeps the geometry of a $name and locks the scroll while every panel is isolated',
		(state) => {
			applyViewport(state);
			const expected = expectations(state);

			for (const host of panels()) {
				const before = rails().map((rail) => readRail(rail));

				const coordinator = TestBed.inject(FullscreenCoordinatorService);
				coordinator.activate(host);
				/* The isolated surface is the whole viewport, so the panel is wide. */
				panelWidth = state.preset.width;
				refreshRails();
				fixture.detectChanges();

				/* The vertical scroll of the page belongs to the isolated surface. */
				expect(getComputedStyle(document.body).overflow).toBe('hidden');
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
					expect(geometry.source).toBe('measured');
					expect(geometry.overflow).toBe('none');
					expect(geometry.required).toBeLessThanOrEqual(geometry.available);
					expect(geometry.available).toBe(state.preset.width);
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
				panelWidth = state.panelWidth;
				refreshRails();
				fixture.detectChanges();
				expect(getComputedStyle(document.body).overflow).not.toBe('hidden');
			}
		},
	);

	it.each(DEVICE_STATES.filter((state) => state.pointer === 'touch'))(
		'lets a finger of a $name leave the isolated surface from a visible control',
		(state) => {
			applyViewport(state);
			const coordinator = TestBed.inject(FullscreenCoordinatorService);

			for (const host of panels()) {
				coordinator.activate(host);
				fixture.detectChanges();

				const exit = host.querySelector(
					'[data-fullscreen-control="panel"]',
				) as HTMLButtonElement;
				expect(exit).not.toBeNull();

				/* The control is visible, inside the panel and out of the inert tree. */
				const style = getComputedStyle(exit);
				expect(style.display).not.toBe('none');
				expect(style.visibility).not.toBe('hidden');
				expect(style.opacity).not.toBe('0');
				expect(exit.closest('[data-fullscreen-inert]')).toBeNull();
				expect(host.contains(exit)).toBe(true);
				expect(exit.getAttribute('aria-label')).toBeTruthy();
				expect(exit.hasAttribute('disabled')).toBe(false);

				/* A coarse pointer activates it: the surface closes. */
				const tap =
					typeof PointerEvent === 'function'
						? new PointerEvent('click', {
								bubbles: true,
								cancelable: true,
								pointerType: 'touch',
							})
						: Object.assign(
								new MouseEvent('click', { bubbles: true, cancelable: true }),
								{ pointerType: 'touch' },
							);
				expect((tap as PointerEvent).pointerType).toBe('touch');
				exit.dispatchEvent(tap);
				fixture.detectChanges();
				expect(coordinator.gestureCapture()).toBe(false);
				expect(getComputedStyle(document.body).overflow).not.toBe('hidden');
			}
		},
	);

	it.each(DEVICE_STATES)(
		'offers a $name an alternative for every interaction it cannot use',
		(state) => {
			applyViewport(state);
			const expected = expectations(state);

			/*
			 * An alternative only makes sense where the interaction exists: the
			 * route owes an answer for the affordances it declares or already
			 * answers, and it owes none for an interaction it does not have.
			 */
			const declared = new Set(
				Array.from(
					fixture.nativeElement.querySelectorAll(
						`[${DEVICE_AFFORDANCE_ATTRIBUTE}]`,
					) as NodeListOf<HTMLElement>,
				).map((element) => element.getAttribute(DEVICE_AFFORDANCE_ATTRIBUTE) ?? ''),
			);
			const answered = new Set(
				Array.from(
					fixture.nativeElement.querySelectorAll(
						`[${DEVICE_ALTERNATIVE_ATTRIBUTE}]`,
					) as NodeListOf<HTMLElement>,
				).map((element) => element.getAttribute(DEVICE_ALTERNATIVE_ATTRIBUTE) ?? ''),
			);

			for (const affordance of expected.alternatives) {
				if (!declared.has(affordance) && !answered.has(affordance)) continue;
				const alternatives = Array.from(
					fixture.nativeElement.querySelectorAll(
						`[${DEVICE_ALTERNATIVE_ATTRIBUTE}="${affordance}"]`,
					) as NodeListOf<HTMLElement>,
				);
				expect(alternatives.length).toBeGreaterThan(0);
				/* Every answer sits on something the visitor can operate. */
				for (const alternative of alternatives) {
					expect(alternative.matches(OPERABLE_CONTROL)).toBe(true);
				}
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
