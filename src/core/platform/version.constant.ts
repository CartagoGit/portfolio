/**
 * The version every artefact agrees on.
 *
 * `package.json` carries the same string for the tools that read it from there;
 * this constant is what the application imports, so the browser bundle does not
 * have to read a JSON file it would otherwise ship. `tools/release-version.script.ts`
 * fails the build when the two disagree, and writes both when it bumps.
 */
export const PORTFOLIO_VERSION = '0.2.1';
