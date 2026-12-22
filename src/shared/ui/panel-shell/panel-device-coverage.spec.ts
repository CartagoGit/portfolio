import { type ComponentFixture, TestBed } from '@angular/core/testing';
import {
	DEVICE_COMFORT_TARGET,
	DEVICE_TOUCH_TARGET,
	DEVICE_VIEWPORT_PRESETS,
	type IDevicePointerType,
	type IDeviceViewportClass,
	type IDeviceViewportPreset,
} from '../../../core/platform/device-capabilities.helper';
import { FullscreenCoordinatorService } from '../../../core/platform/fullscreen-coordinator.service';
import { DemoGamesComponent } from '../../../pages/demos/games/demo-games.component';
import { ShowcaseComponent } from '../../../pages/demos/showcase/showcase.component';
import { HeroMonitorComponent } from '../../../pages/home/hero-monitor/hero-monitor.component';
import { PanelDeviceContextService } from './panel-device-context.service';

/**
 * The device contract of every focus surface that is not the laboratory.
 *
 * The laboratory has its own named states; the showcase, the games and the
 * monitor of the home page are focus surfaces too, and a device mode they
 * never answer to is a device mode nobody proved. This spec applies the two
 * ends of the contract — a desktop driven by a mouse and the smallest coarse
 * touch screen — and observes what each surface does with them.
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
	{
		name: 'desktop',
		viewport: 'desktop',
		pointer: 'mouse',
		preset: presetOf('desktop'),
	},
	{
		name: 'small-touch',
		viewport: 'small-touch',
		pointer: 'touch',
		preset: presetOf('small-touch'),
	},
];

const ORIGINAL_INNER_WIDTH = Object.getOwnPropertyDescriptor(window, 'innerWidth');
const ORIGINAL_INNER_HEIGHT = Object.getOwnPropertyDescriptor(window, 'innerHeight');
const ORIGINAL_MATCH_MEDIA = Object.getOwnPropertyDescriptor(window, 'matchMedia');

/** A declared length in pixels, whatever unit the stylesheet wrote it in. */
function cssPixels(value: string): number {
	const declared = value.trim();
	if (declared.endsWith('rem')) return Number.parseFloat(declared) * 16;
	if (declared.endsWith('px')) return Number.parseFloat(declared);
	return Number.NaN;
}

/**
 * A file of the repository, read from the root of the workspace.
 *
 * The unit bench builds the components, not `src/styles.scss`, so a control
 * the global sheet draws has no computed geometry here. The declaration that
 * gives it a touch floor is read from the sheet instead.
 */
function repositoryFile(relativePath: string): string {
	const { readFileSync } = process.getBuiltinModule('node:fs') as {
		readFileSync: (path: string, encoding: 'utf8') => string;
	};
	const { resolve } = process.getBuiltinModule('node:path') as {
		resolve: (...parts: string[]) => string;
	};
	let directory = process.cwd();
	for (let depth = 0; depth < 6; depth += 1) {
		const candidate = resolve(directory, relativePath);
		try {
			return readFileSync(candidate, 'utf8');
		} catch {
			const parent = resolve(directory, '..');
			if (parent === directory) break;
			directory = parent;
		}
	}
	throw new Error(`The file ${relativePath} was not found in the workspace.`);
}

/** The global stylesheet of the application. */
function globalStyles(): string {
	return repositoryFile('src/styles.scss');
}

/**
 * The comfortable touch target the device primitives declare.
 *
 * The size has one owner: the partial that the stylesheets consume. The
 * helper that classifies the device declares the same number in TypeScript,
 * and the two are read together so a drift between them is a failure.
 */
function declaredComfortTarget(): number {
	const partial = repositoryFile('src/styles/motion/_device-interaction.scss');
	const declared = /\$device-comfort-target:\s*(\d+)px;/.exec(partial)?.[1];
	if (!declared)
		throw new Error('The device partial does not declare a comfort target.');
	return Number.parseInt(declared, 10);
}

/** Applies a device to the browser the specs run in. */
function applyDevice(state: IDeviceState): void {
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

describe('the device contract of the showcase, the games and the monitor', () => {
	afterEach(() => {
		/*
		 * The coordinator is read from the bed of the surface under test, and
		 * the bed is reset before the next surface configures it, so the
		 * deactivation happens while the bed still exists.
		 */
		try {
			TestBed.inject(FullscreenCoordinatorService).deactivate();
		} catch {
			/* A surface that never built has no coordinator to deactivate. */
		}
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

	/** The surfaces that render through the canonical panel shell. */
	const SHELL_SURFACES: ReadonlyArray<{
		readonly name: string;
		readonly create: () => Promise<ComponentFixture<unknown>>;
	}> = [
		{
			name: 'showcase',
			create: async () => {
				TestBed.resetTestingModule();
				await TestBed.configureTestingModule({
					imports: [ShowcaseComponent],
				}).compileComponents();
				return TestBed.createComponent(ShowcaseComponent);
			},
		},
		{
			name: 'games',
			create: async () => {
				TestBed.resetTestingModule();
				await TestBed.configureTestingModule({
					imports: [DemoGamesComponent],
				}).compileComponents();
				return TestBed.createComponent(DemoGamesComponent);
			},
		},
	];

	it.each(SHELL_SURFACES)(
		'answers a $name with the device it was given and keeps its exit control',
		async (surface) => {
			for (const state of DEVICE_STATES) {
				const fixture = await surface.create();
				applyDevice(state);
				fixture.detectChanges();
				const element = fixture.nativeElement as HTMLElement;

				/* The surface publishes the classification the helper produced. */
				const shell = element.querySelector('app-panel-shell');
				expect(shell).not.toBeNull();
				expect(shell?.getAttribute('data-device-class')).toBe(state.viewport);
				expect(shell?.getAttribute('data-interaction-mode')).toBe(
					state.pointer === 'touch' ? 'direct' : 'precision',
				);

				/* One fullscreen control, reachable by a finger and by a mouse. */
				const controls = element.querySelectorAll('app-panel-fullscreen button');
				expect(controls).toHaveLength(1);
				const control = controls[0] as HTMLButtonElement;
				expect(control.nodeName).toBe('BUTTON');
				expect(control.getAttribute('aria-label')).toBeTruthy();
				expect(control.hasAttribute('disabled')).toBe(false);

				/* The touch floor of the chip, in the device that reads it. */
				const style = getComputedStyle(control);
				const floor = Math.min(
					cssPixels(style.minHeight),
					cssPixels(style.height),
				);
				expect(floor).toBeGreaterThanOrEqual(DEVICE_TOUCH_TARGET);

				/*
				 * The control is drawn by the global sheet, which the bench
				 * does not build, so the floor it declares is proved where it
				 * is written: the base rule carries the floor of the
				 * portfolio, and the rule that answers a coarse pointer
				 * carries the comfortable target of the device primitives.
				 */
				const sheet = globalStyles();
				const base = sheet.match(
					/\.interactive-fullscreen-control\s*\{([\s\S]*?)\n\}/,
				);
				expect(base).not.toBeNull();
				for (const property of ['width', 'height', 'min-width', 'min-height']) {
					const declared = base?.[1]?.match(
						new RegExp(`(?:^|\\s)${property}:\\s*([^;]+);`),
					);
					expect(declared).not.toBeNull();
					expect(cssPixels(declared?.[1] ?? '')).toBeGreaterThanOrEqual(
						DEVICE_TOUCH_TARGET,
					);
				}

				if (state.pointer === 'touch') {
					const comfort = declaredComfortTarget();
					expect(comfort).toBe(DEVICE_COMFORT_TARGET);
					const direct = sheet.match(
						/\[data-interaction-mode='direct'\]\s*\.interactive-fullscreen-control\s*\{([\s\S]*?)\n\}/,
					);
					expect(direct).not.toBeNull();
					/* The rule takes the size from the one owner of the number. */
					expect(direct?.[1]).toContain('device.$device-comfort-target');
					expect(direct?.[1]).toContain('device.device-touch-height');
				}

				/* The isolated state: the exit control stays inside the panel. */
				control.click();
				fixture.detectChanges();
				const isolatedSurface = element.querySelector(
					'app-panel-shell .panel-shell',
				);
				expect(isolatedSurface?.classList.contains('is-fallback-fullscreen')).toBe(
					true,
				);
				expect(control.getAttribute('aria-pressed')).toBe('true');
				expect(isolatedSurface?.contains(control)).toBe(true);
				const isolatedStyle = getComputedStyle(control);
				expect(isolatedStyle.display).not.toBe('none');
				expect(isolatedStyle.visibility).not.toBe('hidden');

				control.click();
				fixture.detectChanges();
				expect(
					element
						.querySelector('app-panel-shell .panel-shell')
						?.classList.contains('is-fallback-fullscreen'),
				).toBe(false);
				fixture.destroy();
			}
		},
		30_000,
	);

	it.each(DEVICE_STATES)(
		'lets a $name open and leave the monitor with a visible control',
		async (state) => {
			await TestBed.configureTestingModule({
				imports: [HeroMonitorComponent],
			}).compileComponents();
			const fixture = TestBed.createComponent(HeroMonitorComponent);
			fixture.componentRef.setInput('locale', 'es');
			fixture.componentRef.setInput('technologies', []);
			applyDevice(state);
			fixture.detectChanges();
			const element = fixture.nativeElement as HTMLElement;

			/* The control is a real button with a touch floor. */
			const control = element.querySelector<HTMLButtonElement>(
				'.hero-monitor__fullscreen',
			);
			expect(control).not.toBeNull();
			if (!control) return;
			expect(control.nodeName).toBe('BUTTON');
			expect(control.hasAttribute('disabled')).toBe(false);

			/*
			 * The floor comes from the global sheet, which the bench does not
			 * build: the declaration that gives the control its 44px is proved
			 * where it is written.
			 */
			const sheet = globalStyles();
			const block = sheet.match(
				/\.interactive-fullscreen-control\s*\{([\s\S]*?)\n\}/,
			);
			expect(block).not.toBeNull();
			const declarations = block?.[1] ?? '';
			for (const property of ['width', 'height', 'min-width', 'min-height']) {
				const declared = declarations.match(
					new RegExp(`(?:^|\\s)${property}:\\s*([^;]+);`),
				);
				expect(declared).not.toBeNull();
				expect(cssPixels(declared?.[1] ?? '')).toBeGreaterThanOrEqual(
					DEVICE_TOUCH_TARGET,
				);
			}

			/* A finger opens the isolated state and the control stays visible. */
			control.click();
			fixture.detectChanges();
			expect(fixture.componentInstance.monitorFullscreen()).toBe(true);
			expect(element.classList.contains('app-hero-monitor--fullscreen')).toBe(true);
			const isolated = getComputedStyle(control);
			expect(isolated.display).not.toBe('none');
			expect(isolated.visibility).not.toBe('hidden');

			/* The same control leaves it. */
			control.click();
			fixture.detectChanges();
			expect(fixture.componentInstance.monitorFullscreen()).toBe(false);
			fixture.destroy();
		},
	);
});
