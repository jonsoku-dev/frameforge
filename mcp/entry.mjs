// Single entrypoint selection rule for the Frameforge MCP server:
// - When the engine's runtime MCP dependencies (@modelcontextprotocol/sdk and zod) are installed,
//   load the source module (mcp/server.mjs) so developers and tests never silently run a stale bundle.
// - When they are absent (fresh clone / freshly installed plugin before `npm ci`),
//   load the committed self-contained bundle (mcp/server.bundle.mjs).
import {existsSync} from 'node:fs';
import {join, resolve} from 'node:path';

export function hasMcpSourceDeps(engine) {
  const root = resolve(engine);
  return existsSync(join(root, 'node_modules/@modelcontextprotocol/sdk/package.json'))
    && existsSync(join(root, 'node_modules/zod/package.json'));
}

export function resolveMcpEntry(engine) {
  const root = resolve(engine);
  const source = join(root, 'mcp/server.mjs');
  const bundle = join(root, 'mcp/server.bundle.mjs');
  if (hasMcpSourceDeps(root) && existsSync(source)) {
    return {path: source, kind: 'source'};
  }
  if (existsSync(bundle)) {
    return {path: bundle, kind: 'bundle'};
  }
  if (existsSync(source)) {
    return {path: source, kind: 'source'};
  }
  throw new Error(`MCP server entry not found in ${root} (expected mcp/server.mjs or mcp/server.bundle.mjs).`);
}
