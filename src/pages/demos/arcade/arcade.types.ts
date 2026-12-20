import type { IArcadeTextKey } from './arcade-copy.translation';

export type IArcadeGameId =
	'runner' | 'shooter' | 'lanes' | 'penalty' | 'rpg' | 'maze';

/**
 * The seventh game of the arcade: a real rendered 3D experience.
 *
 * It is not part of `IArcadeGameId` on purpose. That union is the contract
 * `e2e/game.helper.ts` builds its host table from
 * (`satisfies Record<IArcadeGameId, string>`), so widening it here would
 * break the typecheck of a file this slice does not own. The panel speaks
 * `IArcadeTabId`, and the harness picks the game up by widening its own
 * table and its `selectArcadeGame` argument to this union.
 */
export type IArcadeTabId = IArcadeGameId | 'lunar';
export type IArcadePhase = 'ready' | 'running' | 'won' | 'lost';

export interface IArcadeTab {
	readonly id: IArcadeTabId;
	readonly labelKey: IArcadeTextKey;
}
