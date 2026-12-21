import {
	capabilitiesForPreset,
	classifyPointer,
	classifyViewportClass,
	DEVICE_AFFORDANCES,
	DEVICE_COMFORT_TARGET,
	DEVICE_TOUCH_TARGET,
	DEVICE_VIEWPORT_CLASSES,
	DEVICE_VIEWPORT_PRESETS,
	type IDeviceCapabilityInput,
	type IDeviceViewportClass,
	resolveDeviceCapabilities,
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

	it('keeps a large viewport precise even when the pointer is coarse', () => {
		const wide = resolveDeviceCapabilities(
			device({ pointerType: 'touch', hover: false, width: 1440, height: 900 }),
		);
		expect(wide.viewportClass).toBe('desktop');
		expect(wide.interactionMode).toBe('direct');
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
});
