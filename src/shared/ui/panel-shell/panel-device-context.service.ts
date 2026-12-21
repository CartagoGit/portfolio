import { DOCUMENT } from '@angular/common';
import {
	afterNextRender,
	computed,
	DestroyRef,
	inject,
	Injectable,
	signal,
} from '@angular/core';
import {
	type IDeviceCapabilities,
	type IDevicePointerType,
	resolveDeviceCapabilities,
} from '../../../core/platform/device-capabilities.helper';

/** The classification the server renders with, before a browser answers. */
const SERVER_CAPABILITIES: IDeviceCapabilities = resolveDeviceCapabilities({
	pointerType: 'mouse',
	hover: true,
	width: 1440,
	height: 900,
	orientation: 'landscape',
	reducedMotion: false,
});

/**
 * The device the browser is really running on.
 *
 * The helper is pure; this service is the caller that reads the browser and
 * hands the values over. It reads in `afterNextRender`, so the server that
 * renders the application never sees a `window`, and it re-reads when the
 * viewport is resized or the device is turned.
 */
@Injectable({ providedIn: 'root' })
export class PanelDeviceContextService {
	private readonly _document = inject(DOCUMENT);
	private readonly _destroyRef = inject(DestroyRef);
	private readonly _capabilities = signal<IDeviceCapabilities>(SERVER_CAPABILITIES);

	/** The whole classification of the device. */
	readonly capabilities = this._capabilities.asReadonly();
	/** The viewport class, named as the audit names it. */
	readonly viewportClass = computed(() => this._capabilities().viewportClass);
	/** The width of the viewport, in CSS pixels. */
	readonly viewportWidth = computed(() => this._capabilities().viewportWidth);
	/** The height of the viewport, in CSS pixels. */
	readonly viewportHeight = computed(() => this._capabilities().viewportHeight);
	/** What the pointer can do. */
	readonly pointer = computed(() => this._capabilities().pointer);
	/** How the portfolio talks to this device. */
	readonly interactionMode = computed(() => this._capabilities().interactionMode);
	/** True when the primary pointer is a finger. */
	readonly coarsePointer = computed(() => this._capabilities().coarsePointer);
	/** True when the pointer can hover over what is under it. */
	readonly canHover = computed(() => this._capabilities().canHover);
	/** True when the visitor asked for reduced motion. */
	readonly reducedMotion = computed(() => this._capabilities().reducedMotion);
	/** The touch floor every control honours. */
	readonly touchTarget = computed(() => this._capabilities().touchTarget);
	/** The target a comfortable control reaches on this device. */
	readonly comfortTarget = computed(() => this._capabilities().comfortTarget);
	/** The interactions that need a functional alternative here. */
	readonly alternativesRequired = computed(
		() => this._capabilities().alternativesRequired,
	);

	/**
	 * Reads the device again, now.
	 *
	 * The browser tells the service that the viewport changed; a caller that
	 * knows the device changed — a rotation, a fold, a test that applies a
	 * viewport — asks for the same answer through this method.
	 */
	refresh(): void {
		this._read();
	}

	constructor() {
		afterNextRender(() => this._listen());
	}

	private _listen(): void {
		const view = this._document.defaultView;
		if (!view) return;
		const onChange = (): void => this._read();
		view.addEventListener('resize', onChange);
		view.addEventListener('orientationchange', onChange);
		this._destroyRef.onDestroy(() => {
			view.removeEventListener('resize', onChange);
			view.removeEventListener('orientationchange', onChange);
		});
		this._read();
	}

	/** Reads the browser and hands the values to the pure helper. */
	private _read(): void {
		const view = this._document.defaultView;
		if (!view) return;
		/*
		 * A host without a media query — a server, a test bench — answers
		 * nothing about the device, so the service keeps the capabilities it
		 * already has instead of failing where the browser cannot be asked.
		 */
		if (typeof view.matchMedia !== 'function') return;
		const coarse = view.matchMedia('(any-pointer: coarse)').matches;
		const fine = view.matchMedia('(any-pointer: fine)').matches;
		const pointerType: IDevicePointerType = coarse && !fine
			? 'touch'
			: fine
				? 'mouse'
				: 'none';
		const hover = view.matchMedia('(hover: hover)').matches;
		const reducedMotion = view.matchMedia('(prefers-reduced-motion: reduce)').matches;
		const width = view.innerWidth;
		const height = view.innerHeight;
		this._capabilities.set(
			resolveDeviceCapabilities({
				pointerType,
				hover,
				width,
				height,
				orientation: width >= height ? 'landscape' : 'portrait',
				reducedMotion,
			}),
		);
	}
}
