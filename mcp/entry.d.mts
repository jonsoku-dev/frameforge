export function hasMcpSourceDeps(engine: string): boolean;
export function resolveMcpEntry(engine: string): {path: string; kind: 'source' | 'bundle'};
export function loadMcpServer(engine: string): Promise<{server: {serve: (flags?: string[]) => Promise<unknown>}; path: string; kind: 'source' | 'bundle'}>;
