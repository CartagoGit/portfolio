import { defineConfig } from 'vitest/config';

/**
 * Base Vitest configuration merged by the Angular unit-test builder.
 *
 * The default 5s per-test budget is too tight for the integration-style specs
 * that mount whole pages (demos, lab) with their lazy libraries, especially
 * when the runner executes several files in parallel on a loaded machine.
 * Individual heavy specs keep an explicit, larger budget; this global value
 * only acts as a floor for the whole suite.
 */
export default defineConfig({
	test: {
		testTimeout: 30_000,
		hookTimeout: 30_000,
	},
});
