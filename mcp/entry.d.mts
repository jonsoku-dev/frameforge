export function hasMcpSourceDeps(engine: string): boolean;
export function resolveMcpEntry(engine: string): {path: string; kind: 'source' | 'bundle'};
