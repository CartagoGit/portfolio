import {
	capabilitiesForPreset,
	classifyPointer,
	classifyViewportClass,
	DEVICE_AFFORDANCE_ATTRIBUTE,
	DEVICE_AFFORDANCES,
	DEVICE_ALTERNATIVE_ATTRIBUTE,
	DEVICE_COMFORT_TARGET,
	DEVICE_PANEL_EDGE_PADDING,
	DEVICE_RAIL_GAP,
	DEVICE_RAIL_GAP_COMPACT,
	DEVICE_TOUCH_TARGET,
	DEVICE_VIEWPORT_CLASSES,
	DEVICE_VIEWPORT_PRESETS,
	type IDeviceCapabilityInput,
	type IDeviceViewportClass,
	resolveDeviceCapabilities,
	resolveDeviceRailLayout,
	viewportAvailableWidth,
} from './device-capabilities.helper';

/**
 * The device a visitor arrives with, stated as four numbers.
 *
 * The helper never reads the browser, so every device is written down here
 * and the answer is the same on every run.
 */
function device(
	overrides: Partial<IDeviceCapabilityInput> = {},
): IDeviceCapabilityInput {
	return {
		pointerType: 'mouse',
		hover: true,
		width: 1440,
		height: 900,
		orientation: 'landscape',
		reducedMotion: false,
		...overrides,
	};
}

function preset(id: IDeviceViewportClass) {
	const found = DEVICE_VIEWPORT_PRESETS.find((entry) => entry.id === id);
	if (!found) throw new Error(`Unknown viewport preset: ${id}`);
	return found;
}

describe('device capabilities', () => {
	it('names the six viewport classes the visual audit names', () => {
		expect([...DEVICE_VIEWPORT_CLASSES]).toEqual([
			'desktop',
			'laptop',
			'tablet',
			'tablet-landscape',
			'smartphone',
			'small-touch',
		]);
	});

	it.each(DEVICE_VIEWPORT_PRESETS)(
		'classifies the $id viewport ($width by $height) as $id',
		(entry) => {
			expect(classifyViewportClass({
					width: entry.width,
					height: entry.height,
					orientation: entry.orientation,
				})).toBe(
				entry.id,
			);
		},
	);

	it('classifies a laptop as a laptop', () => {
		const laptop = capabilitiesForPreset(preset('laptop'));
		expect(laptop.viewportClass).toBe('laptop');
		expect(laptop.interactionMode).toBe('precision');
		expect(laptop.precision).toBe(true);
		expect(laptop.touchTarget).toBe(DEVICE_TOUCH_TARGET);
	});

	it('classifies a tablet held upright as a tablet', () => {
		const tablet = capabilitiesForPreset(preset('tablet'), { pointerType: 'touch', hover: false });
		expect(tablet.viewportClass).toBe('tablet');
		expect(tablet.interactionMode).toBe('direct');
		expect(tablet.coarsePointer).toBe(true);
		expect(tablet.comfortTarget).toBe(DEVICE_COMFORT_TARGET);
	});

	it('classifies a tablet held sideways as tablet-landscape', () => {
		const tablet = capabilitiesForPreset(preset('tablet-landscape'), { pointerType: 'touch', hover: false });
		expect(tablet.viewportClass).toBe('tablet-landscape');
		expect(tablet.orientation).toBe('landscape');
		expect(tablet.interactionMode).toBe('direct');
	});

	it('classifies a 390 pixel smartphone as a smartphone', () => {
		const phone = capabilitiesForPreset(preset('smartphone'), { pointerType: 'touch', hover: false });
		expect(phone.viewportClass).toBe('smartphone');
		expect(phone.interactionMode).toBe('direct');
		expect(phone.comfortTarget).toBeGreaterThan(phone.touchTarget);
	});

	it('classifies a very small coarse touch viewport as small-touch', () => {
		const small = capabilitiesForPreset(preset('small-touch'), { pointerType: 'touch', hover: false });
		expect(small.viewportClass).toBe('small-touch');
		expect(small.coarsePointer).toBe(true);
		expect(small.comfortTarget).toBe(DEVICE_COMFORT_TARGET);
	});

	it('reads a mouse as a fine pointer that can hover', () => {
		expect(classifyPointer('mouse')).toBe('fine');
		expect(classifyPointer('pen')).toBe('fine');
		expect(classifyPointer('touch')).toBe('coarse');
		expect(classifyPointer('none')).toBe('none');
	});

	it('keeps the precision affordances on a desktop and on a laptop', () => {
		const desktop = resolveDeviceCapabilities(device());
		const laptop = resolveDeviceCapabilities(device({ width: 1024, height: 768 }));
		expect(desktop.precision).toBe(true);
		expect(laptop.precision).toBe(true);
		expect(desktop.directManipulation).toBe(false);
		expect(laptop.directManipulation).toBe(false);
		expect(desktop.alternativesRequired).toEqual([]);
		expect(laptop.alternativesRequired).toEqual([]);
	});

	it('replaces the precision affordances with direct manipulation on a tablet', () => {
		const tablet = resolveDeviceCapabilities(
			device({ pointerType: 'touch', hover: false, width: 768, height: 1024, orientation: 'portrait' }),
		);
		expect(tablet.precision).toBe(false);
		expect(tablet.directManipulation).toBe(true);
		expect(tablet.interactionMode).toBe('direct');
	});

	it('replaces the precision affordances on a smartphone and on a small touch screen', () => {
		const phone = resolveDeviceCapabilities(
			device({ pointerType: 'touch', hover: false, width: 390, height: 844, orientation: 'portrait' }),
		);
		const small = resolveDeviceCapabilities(
			device({ pointerType: 'touch', hover: false, width: 320, height: 568, orientation: 'portrait' }),
		);
		expect(phone.interactionMode).toBe('direct');
		expect(small.interactionMode).toBe('direct');
		expect(phone.comfortTarget).toBe(DEVICE_COMFORT_TARGET);
		expect(small.comfortTarget).toBe(DEVICE_COMFORT_TARGET);
	});

	it('keeps the touch floor on every device, whatever the pointer', () => {
		const presets = DEVICE_VIEWPORT_PRESETS.map((entry) =>
			capabilitiesForPreset(entry, { pointerType: 'touch', hover: false }),
		);
		expect(presets.every((entry) => entry.touchTarget === DEVICE_TOUCH_TARGET)).toBe(true);
	});

	it('asks for a functional alternative for every interaction the device cannot use', () => {
		const touch = resolveDeviceCapabilities(
			device({ pointerType: 'touch', hover: false, width: 390, height: 844, orientation: 'portrait' }),
		);
		expect(touch.alternativesRequired).toEqual([
			'hover',
			'tilt',
			'drag',
			'three-dimensional',
		]);
		expect(touch.alternativesRequired.every((entry) => DEVICE_AFFORDANCES.includes(entry))).toBe(
			true,
		);
	});

	it('asks for a hover and a tilt alternative on a pointer that cannot hover', () => {
		const kiosk = resolveDeviceCapabilities(device({ hover: false }));
		expect(kiosk.alternativesRequired).toEqual(['hover', 'tilt']);
	});

	it('asks for no alternative on a desktop driven by a mouse', () => {
		expect(resolveDeviceCapabilities(device()).alternativesRequired).toEqual([]);
	});

	it('replaces the precision affordances on a large viewport when the pointer is coarse', () => {
		const wide = resolveDeviceCapabilities(
			device({ pointerType: 'touch', hover: false, width: 1440, height: 900 }),
		);
		expect(wide.viewportClass).toBe('desktop');
		expect(wide.interactionMode).toBe('direct');
		expect(wide.precision).toBe(false);
		expect(wide.alternativesRequired).toContain('drag');
	});

	it('reports reduced motion only when the visitor asks for it', () => {
		expect(resolveDeviceCapabilities(device({ reducedMotion: true })).reducedMotion).toBe(
			true,
		);
		expect(resolveDeviceCapabilities(device()).reducedMotion).toBe(false);
	});

	it('returns the same classification for the same device', () => {
		const input = device({ pointerType: 'touch', hover: false, width: 320, height: 568, orientation: 'portrait' });
		expect(resolveDeviceCapabilities(input)).toEqual(resolveDeviceCapabilities(input));
	});

	it('classifies a viewport without reading the browser', () => {
		const trapped: string[] = [];
		const trap = (target: object, key: string): void => {
			Object.defineProperty(target, key, {
				configurable: true,
				get() {
					trapped.push(key);
					throw new Error(`The device helper must not read ${key}.`);
				},
			});
		};
		const innerWidth = Object.getOwnPropertyDescriptor(window, 'innerWidth');
		const innerHeight = Object.getOwnPropertyDescriptor(window, 'innerHeight');
		trap(window, 'innerWidth');
		trap(window, 'innerHeight');
		trap(globalThis, 'matchMedia');
		try {
			expect(resolveDeviceCapabilities(device()).viewportClass).toBe('desktop');
			expect(trapped).toEqual([]);
		} finally {
			if (innerWidth) Object.defineProperty(window, 'innerWidth', innerWidth);
			if (innerHeight) Object.defineProperty(window, 'innerHeight', innerHeight);
			delete (globalThis as { matchMedia?: unknown }).matchMedia;
		}
	});

	it('carries the size of the viewport it was read from', () => {
		const tablet = resolveDeviceCapabilities(
			device({ pointerType: 'touch', hover: false, width: 768, height: 1024 }),
		);
		expect(tablet.viewportWidth).toBe(768);
		expect(tablet.viewportHeight).toBe(1024);
	});

	it('resolves the geometry of a rail inside a wide panel', () => {
		const layout = resolveDeviceRailLayout({
			availableWidth: viewportAvailableWidth(1440),
			actionCount: 4,
			touchTarget: DEVICE_TOUCH_TARGET,
			desiredTarget: DEVICE_TOUCH_TARGET,
			compact: false,
		});
		expect(layout.actionTarget).toBe(DEVICE_TOUCH_TARGET);
		expect(layout.actionGap).toBe(DEVICE_RAIL_GAP);
		expect(layout.requiredWidth).toBe(4 * DEVICE_TOUCH_TARGET + 3 * DEVICE_RAIL_GAP);
		expect(layout.availableWidth).toBe(1440 - 2 * DEVICE_PANEL_EDGE_PADDING);
		expect(layout.overflow).toBe(false);
	});

	it('measures the panel the rail lives in, not the viewport', () => {
		/*
		 * The same device, the same viewport, two panels: a rail that fits the
		 * wide panel overflows the narrow one. A geometry that answered to the
		 * viewport could not tell them apart.
		 */
		const wide = resolveDeviceRailLayout({
			availableWidth: 480,
			actionCount: 4,
			touchTarget: DEVICE_TOUCH_TARGET,
			desiredTarget: DEVICE_COMFORT_TARGET,
			compact: true,
		});
		const narrow = resolveDeviceRailLayout({
			availableWidth: 93,
			actionCount: 4,
			touchTarget: DEVICE_TOUCH_TARGET,
			desiredTarget: DEVICE_COMFORT_TARGET,
			compact: true,
		});
		expect(wide.overflow).toBe(false);
		expect(wide.availableWidth).toBe(480);
		expect(narrow.availableWidth).toBe(93);
		expect(narrow.overflow).toBe(true);
		expect(narrow.actionTarget).toBe(DEVICE_TOUCH_TARGET);
	});

	it('estimates the width of a panel from the viewport until one is measured', () => {
		expect(viewportAvailableWidth(1440)).toBe(1440 - 2 * DEVICE_PANEL_EDGE_PADDING);
		expect(viewportAvailableWidth(320)).toBe(320 - 2 * DEVICE_PANEL_EDGE_PADDING);
		expect(viewportAvailableWidth(10)).toBe(0);
	});

	it('gives a finger the comfortable target and a mouse the floor', () => {
		const finger = resolveDeviceRailLayout({
			availableWidth: viewportAvailableWidth(390),
			actionCount: 4,
			touchTarget: DEVICE_TOUCH_TARGET,
			desiredTarget: DEVICE_COMFORT_TARGET,
			compact: true,
		});
		const mouse = resolveDeviceRailLayout({
			availableWidth: viewportAvailableWidth(1440),
			actionCount: 4,
			touchTarget: DEVICE_TOUCH_TARGET,
			desiredTarget: DEVICE_TOUCH_TARGET,
			compact: false,
		});
		expect(finger.actionTarget).toBe(DEVICE_COMFORT_TARGET);
		expect(finger.actionGap).toBe(DEVICE_RAIL_GAP_COMPACT);
		expect(mouse.actionTarget).toBe(DEVICE_TOUCH_TARGET);
	});

	it('fits a rail of four actions in the narrowest panel of the narrowest viewport', () => {
		/* The page frame of a 320px viewport: 320px minus 3rem of margin. */
		const layout = resolveDeviceRailLayout({
			availableWidth: 272,
			actionCount: 4,
			touchTarget: DEVICE_TOUCH_TARGET,
			desiredTarget: DEVICE_COMFORT_TARGET,
			compact: true,
		});
		expect(layout.overflow).toBe(false);
		expect(layout.requiredWidth).toBeLessThanOrEqual(layout.availableWidth);
		expect(layout.actionTarget).toBeGreaterThanOrEqual(DEVICE_TOUCH_TARGET);
	});

	it('gives up the gap before the size of an action', () => {
		const layout = resolveDeviceRailLayout({
			availableWidth: 182,
			actionCount: 4,
			touchTarget: DEVICE_TOUCH_TARGET,
			desiredTarget: DEVICE_TOUCH_TARGET,
			compact: false,
		});
		/* The gap goes first: the actions keep the floor. */
		expect(layout.actionGap).toBe(0);
		expect(layout.actionTarget).toBe(DEVICE_TOUCH_TARGET);
		expect(layout.overflow).toBe(false);
	});

	it('says so when even the floor does not fit', () => {
		const layout = resolveDeviceRailLayout({
			availableWidth: 152,
			actionCount: 4,
			touchTarget: DEVICE_TOUCH_TARGET,
			desiredTarget: DEVICE_TOUCH_TARGET,
			compact: true,
		});
		expect(layout.overflow).toBe(true);
		expect(layout.actionTarget).toBe(DEVICE_TOUCH_TARGET);
	});

	it('lays the actions of a rail out so that none of them touches another', () => {
		const layout = resolveDeviceRailLayout({
			availableWidth: viewportAvailableWidth(390),
			actionCount: 4,
			touchTarget: DEVICE_TOUCH_TARGET,
			desiredTarget: DEVICE_COMFORT_TARGET,
			compact: true,
		});
		expect(layout.boxes).toHaveLength(4);
		for (const box of layout.boxes) {
			expect(box.width).toBe(layout.actionTarget);
			expect(box.height).toBe(layout.actionTarget);
		}
		for (let index = 1; index < layout.boxes.length; index += 1) {
			const previous = layout.boxes[index - 1];
			const current = layout.boxes[index];
			expect(current?.x).toBeGreaterThanOrEqual(
				(previous?.x ?? 0) + (previous?.width ?? 0),
			);
		}
	});

	it('names the attribute of an alternative and the attribute of an affordance', () => {
		expect(DEVICE_ALTERNATIVE_ATTRIBUTE).toBe('data-device-alternative');
		expect(DEVICE_AFFORDANCE_ATTRIBUTE).toBe('data-device-affordance');
	});
});
