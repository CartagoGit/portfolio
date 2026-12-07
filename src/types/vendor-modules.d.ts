/**
 * Vendor asset modules that ship without their own TypeScript declarations.
 *
 * Monaco exposes per-language ESM subpaths through its `exports` map and
 * Excalidraw ships a plain stylesheet; both are loaded dynamically by the
 * technology lab and only need a typed module shape.
 */
declare module '*.css';
