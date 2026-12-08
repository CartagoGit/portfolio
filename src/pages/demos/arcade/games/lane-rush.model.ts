/**
 * The perspective of the lane-rush road.
 *
 * The road is a trapezoid: its far end is 18% of its width and its near
 * end is the full width, so the three lanes converge toward the centre as
 * they go up. Everything that lives on the road — the cars, the crystals,
 * the player and the lane furniture — has to use the same projection, or it
 * drifts off the road on the outer lanes and the visitor sees a car
 * vanish.
 *
 * The projection is a linear map in one dimension: at a given depth the
 * road spans `50% ± halfWidth(depth)`, and a point that sits at `f` across
 * the full width lands at `50% + (f - 50%) * halfWidth(depth) / 50%`. At
 * the near end the factor is 1 and the lanes keep their own spacing; at
 * the far end the factor is 0.18 and they gather around the centre.
 */

/** The half width of the road at its far end, in percent of the road width. */
export const LANE_HORIZON_HALF_WIDTH = 9;

/** The half width of the road at its near end, in percent of the road width. */
export const LANE_FLOOR_HALF_WIDTH = 50;

/** The width of the lane marker at the near end, in pixels. */
const MARKER_HALF_WIDTH_PX = 1.2;

/** The width of the lane marker at the far end, in pixels. */
const MARKER_FAR_HALF_WIDTH_PX = 0.45;

/**
 * The centre of a lane across the full road width, in percent.
 *
 * Lane 0 sits at 16.67%, lane 1 in the middle and lane 2 at 83.33%.
 */
export function laneCentre(lane: number): number {
	return 16.6667 + lane * 33.3333;
}

/** The scale of an object at a given depth, against its size at the near end. */
export function depthScale(depth: number): number {
	const clamped = Math.min(100, Math.max(0, depth));
	return (
		(LANE_HORIZON_HALF_WIDTH +
			(LANE_FLOOR_HALF_WIDTH - LANE_HORIZON_HALF_WIDTH) * (clamped / 100)) /
		LANE_FLOOR_HALF_WIDTH
	);
}

/** The horizontal centre of a lane at a given depth, in percent of the road width. */
export function lanePosition(lane: number, depth: number): number {
	const centre = laneCentre(lane);
	return 50 + (centre - 50) * depthScale(depth);
}

/**
 * The shape of a lane marker at a given lane.
 *
 * The marker is a sliver that converges with the road: it is a hairline
 * where the lane meets the horizon and it widens as it reaches the near
 * end, so it reads as a line in perspective rather than a flat stripe.
 */
export function laneMarkerClip(lane: number): string {
	const far = lanePosition(lane, 0);
	const near = lanePosition(lane, 100);
	return [
		`polygon(`,
		`calc(${far.toFixed(4)}% - ${MARKER_FAR_HALF_WIDTH_PX}px) 0,`,
		`calc(${far.toFixed(4)}% + ${MARKER_FAR_HALF_WIDTH_PX}px) 0,`,
		`calc(${near.toFixed(4)}% + ${MARKER_HALF_WIDTH_PX}px) 100%,`,
		`calc(${near.toFixed(4)}% - ${MARKER_HALF_WIDTH_PX}px) 100%`,
		`)`,
	].join('');
}
