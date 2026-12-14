import { ElementRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { releaseCanvas, releaseCanvases } from './canvas-release.helper';
import { TechTileBase } from './tech-tile.directive';
import { TechTileCollector } from './tech-tile-collector.registry';

/** A tile that records the order in which its two teardown levels run. */
class RecordingTile extends TechTileBase {
	readonly order: string[] = [];

	registerDispose(name: string): void {
		this.track(() => this.order.push(name));
	}

	registerRelease(name: string): void {
		this.collect(() => this.order.push(name));
	}

	registerFailingDispose(): void {
		this.track(() => {
			throw new Error('a failed teardown');
		});
	}

	registerRawRelease(release: () => void): void {
		this.collect(release);
	}

	retry(): void {
		/* The base only needs the method to exist. */
	}
}

/**
 * The base reads its own element, which only a node injector provides; a tile
 * built by hand needs the element handed to it.
 */
function createTile(): RecordingTile {
	TestBed.configureTestingModule({
		providers: [
			{
				provide: ElementRef,
				useValue: new ElementRef(document.createElement('div')),
			},
		],
	});
	return TestBed.runInInjectionContext(() => new RecordingTile());
}

describe('TechTileCollector', () => {
	it('runs every release, newest first', () => {
		const collector = new TechTileCollector();
		const order: string[] = [];
		collector.register(() => order.push('first'));
		collector.register(() => order.push('second'));
		collector.register(() => order.push('third'));

		const result = collector.collect();

		expect(order).toEqual(['third', 'second', 'first']);
		expect(result).toEqual({ ran: 3, failed: 0 });
	});

	it('keeps running after a release throws', () => {
		const collector = new TechTileCollector();
		const survivor = vi.fn();
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		collector.register(survivor);
		collector.register(() => {
			throw new Error('the library refused to let go');
		});

		const result = collector.collect();

		expect(survivor).toHaveBeenCalledOnce();
		expect(result).toEqual({ ran: 2, failed: 1 });
		expect(warn).toHaveBeenCalled();
		warn.mockRestore();
	});

	it('runs a release registered after the collection immediately', () => {
		const collector = new TechTileCollector();
		collector.collect();
		const late = vi.fn();

		collector.register(late);

		expect(late).toHaveBeenCalledOnce();
		expect(collector.collected).toBe(true);
	});

	it('collects once, so a second call releases nothing again', () => {
		const collector = new TechTileCollector();
		const release = vi.fn();
		collector.register(release);

		collector.collect();
		const second = collector.collect();

		expect(release).toHaveBeenCalledOnce();
		expect(second).toEqual({ ran: 0, failed: 0 });
	});
});

describe('TechTileBase teardown', () => {
	it('runs the library releases after the instance disposers', () => {
		const tile = createTile();
		tile.registerDispose('disposer-a');
		tile.registerRelease('release-a');
		tile.registerDispose('disposer-b');
		tile.registerRelease('release-b');

		tile.ngOnDestroy();

		/*
		 * Disposers first, newest first, and only then the library releases:
		 * a library's own teardown expects its instance to still exist, so
		 * sweeping a registry before the instance is gone would leave the
		 * instance pointing at what was swept.
		 */
		expect(tile.order).toEqual([
			'disposer-b',
			'disposer-a',
			'release-b',
			'release-a',
		]);
	});

	it('still collects when a disposer throws', () => {
		const tile = createTile();
		tile.registerFailingDispose();
		tile.registerRelease('release');

		tile.ngOnDestroy();

		expect(tile.order).toEqual(['release']);
	});

	it('runs a release registered after the tile is destroyed', () => {
		const tile = createTile();
		tile.ngOnDestroy();
		const late = vi.fn();

		tile.registerRawRelease(late);

		expect(late).toHaveBeenCalledOnce();
	});
});

describe('releaseCanvas', () => {
	it('loses the WebGL context and zeroes the backing store', () => {
		const canvas = document.createElement('canvas');
		canvas.width = 640;
		canvas.height = 360;
		const loseContext = vi.fn();
		canvas.getContext = vi.fn(
			() =>
				({
					getExtension: (name: string) =>
						name === 'WEBGL_lose_context' ? { loseContext } : null,
				}) as unknown as RenderingContext
		) as typeof canvas.getContext;

		releaseCanvas(canvas);

		expect(loseContext).toHaveBeenCalledOnce();
		expect(canvas.width).toBe(0);
		expect(canvas.height).toBe(0);
	});

	it('survives a canvas that refuses its context', () => {
		const canvas = document.createElement('canvas');
		canvas.getContext = vi.fn(() => {
			throw new Error('no context here');
		}) as typeof canvas.getContext;

		expect(() => releaseCanvas(canvas)).not.toThrow();
		expect(canvas.width).toBe(0);
	});

	it('ignores a missing canvas', () => {
		expect(() => releaseCanvas(null)).not.toThrow();
	});
});

describe('releaseCanvases', () => {
	it('releases every canvas under the root', () => {
		const root = document.createElement('div');
		const first = document.createElement('canvas');
		const second = document.createElement('canvas');
		first.width = 100;
		second.width = 200;
		root.append(first, second);

		releaseCanvases(root);

		expect(first.width).toBe(0);
		expect(second.width).toBe(0);
	});

	it('ignores a missing root', () => {
		expect(() => releaseCanvases(null)).not.toThrow();
	});

	it('releases every canvas the library left inside the host', () => {
		const host = document.createElement('div');
		const canvas = document.createElement('canvas');
		canvas.width = 320;
		canvas.height = 180;
		host.append(canvas);

		releaseCanvases(host);

		expect(canvas.width).toBe(0);
		expect(canvas.height).toBe(0);
	});
});
