import type { Signal } from '@angular/core';

/** One value the player watches while a compact game runs. */
export interface ICompactGameStat {
	/** The translation key of the value's label. */
	readonly labelKey: string;
	/** The value, already formatted for the player. */
	readonly value?: string;
	/** The translation key of the value, when the value is a word. */
	readonly valueKey?: string;
}

/**
 * What every compact game publishes to the panel header.
 *
 * The player watches the score, the lives, the time and the state, so those
 * values belong next to the game's title instead of in a row under it. Every
 * game publishes them the same way, and the header reads the active one.
 */
export interface ICompactGame {
	/** The values the player watches, in the order they should appear. */
	readonly status: Signal<readonly ICompactGameStat[]>;
	/** Starts the game over. */
	restart(): void;
	/**
	 * Starts the game.
	 *
	 * The action of the header is one control, and it does the thing the
	 * player expects: it starts the game when it has not begun and it
	 * starts it over when it has.
	 */
	start(): void;
}
