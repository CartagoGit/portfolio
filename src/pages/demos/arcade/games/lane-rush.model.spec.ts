import { describe, expect, it } from 'vitest';
import {
	depthScale,
	LANE_FLOOR_HALF_WIDTH,
	LANE_HORIZON_HALF_WIDTH,
	laneCentre,
	laneMarkerClip,
	lanePosition,
} from './lane-rush.model';

describe('lane-rush perspective', () => {
	it('keeps the lanes spaced across the full width at the near end', () => {
		expect(laneCentre(0)).toBeCloseTo(16.6667, 3);
		expect(laneCentre(1)).toBeCloseTo(50, 3);
		expect(laneCentre(2)).toBeCloseTo(83.3333, 3);
		expect(lanePosition(0, 100)).toBeCloseTo(16.6667, 3);
		expect(lanePosition(1, 100)).toBeCloseTo(50, 3);
		expect(lanePosition(2, 100)).toBeCloseTo(83.3333, 3);
	});

	it('pulls the lanes toward the centre at the horizon', () => {
		expect(lanePosition(0, 0)).toBeCloseTo(44, 3);
		expect(lanePosition(1, 0)).toBeCloseTo(50, 3);
		expect(lanePosition(2, 0)).toBeCloseTo(56, 3);
	});

	it('never puts a lane outside the road it is drawn on', () => {
		// The road is a trapezoid: `50% ± halfWidth(depth)`.
		for (let depth = 0; depth <= 100; depth += 5) {
			const half =
				LANE_HORIZON_HALF_WIDTH +
				(LANE_FLOOR_HALF_WIDTH - LANE_HORIZON_HALF_WIDTH) * (depth / 100);
			for (const lane of [0, 1, 2]) {
				const position = lanePosition(lane, depth);
				expect(position).toBeGreaterThanOrEqual(50 - half);
				expect(position).toBeLessThanOrEqual(50 + half);
			}
		}
	});

	it('scales the objects with the distance', () => {
		expect(depthScale(100)).toBeCloseTo(1, 5);
		expect(depthScale(0)).toBeCloseTo(0.18, 5);
		expect(depthScale(50)).toBeCloseTo(0.59, 5);
	});

	it('clamps the depth so an object that spawns above the road stays sane', () => {
		expect(depthScale(-12)).toBe(depthScale(0));
		expect(depthScale(140)).toBe(depthScale(100));
	});

	it('draws the lane marker as a sliver that converges with the road', () => {
		const clip = laneMarkerClip(0);
		expect(clip).toContain('polygon(');
		expect(clip).toContain('44.0000%');
		expect(clip).toContain('16.6667%');
		expect(clip).toContain('100%');
	});
});
