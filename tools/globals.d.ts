/**
 * The Bun runtime the tools run on.
 *
 * The project runs its tooling with Bun, but the tools are type-checked with
 * the Node type definitions only, so the one Bun call they make is declared
 * here. The declaration says what the code uses and no more.
 */
declare const Bun: {
	spawn(
		command: readonly string[],
		options?: { cwd?: string; stdin?: 'pipe'; stdout?: 'pipe'; stderr?: 'pipe' },
	): {
		readonly stdin: {
			write(chunk: string): void;
			flush(): void;
			end(): void;
		};
		readonly stdout: ReadableStream<Uint8Array>;
		readonly stderr: ReadableStream<Uint8Array>;
		readonly exited: Promise<number>;
		kill(): void;
	};
};
