// Single entrypoint selection rule for the Frameforge MCP server:
// - When the engine's runtime MCP dependencies (@modelcontextprotocol/sdk and zod) are installed,
//   load the source module (mcp/server.mjs) so developers and tests never silently run a stale bundle.
// - When they are absent or broken (missing JS modules inside node_modules), fall back to the
//   committed self-contained bundle (mcp/server.bundle.mjs) so doctor/setup can still recover.
// - Real errors in mcp/server.mjs itself (syntax errors, runtime throws, broken local imports) are
//   never swallowed.
import {existsSync, realpathSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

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

function isMissingNodeModulesDepError(error, root) {
  const code = error && typeof error === 'object' ? error.code : undefined;
  const message = error instanceof Error ? error.message : String(error ?? '');
  if (code === 'ERR_MODULE_NOT_FOUND' && /Cannot find package\b/.test(message)) {
    return true;
  }
  if (
    code !== 'ERR_MODULE_NOT_FOUND'
    && code !== 'ERR_PACKAGE_PATH_NOT_EXPORTED'
    && code !== 'ERR_INVALID_PACKAGE_CONFIG'
  ) {
    return false;
  }
  const roots = new Set([root]);
  try { roots.add(realpathSync(root)); } catch { /* ignore */ }
  const normalized = message.replaceAll('\\', '/');
  for (const candidateRoot of roots) {
    const nmPrefix = `${candidateRoot.replaceAll('\\', '/').replace(/\/$/, '')}/node_modules/`;
    if (normalized.includes(nmPrefix)) return true;
  }
  return false;
}

/** Loads the MCP server module, falling back from source to bundle when node_modules dependencies cannot be resolved. */
export async function loadMcpServer(engine) {
  const root = resolve(engine);
  const source = join(root, 'mcp/server.mjs');
  const bundle = join(root, 'mcp/server.bundle.mjs');
  const chosen = resolveMcpEntry(root);
  if (chosen.kind === 'bundle') {
    const server = await import(pathToFileURL(chosen.path).href);
    return {server, path: chosen.path, kind: 'bundle'};
  }
  if (!hasMcpSourceDeps(root)) {
    throw new Error(`Run npm ci in ${root} first.`);
  }
  try {
    const server = await import(pathToFileURL(source).href);
    return {server, path: source, kind: 'source'};
  } catch (error) {
    if (!isMissingNodeModulesDepError(error, root)) throw error;
    if (existsSync(bundle)) {
      const server = await import(pathToFileURL(bundle).href);
      return {server, path: bundle, kind: 'bundle'};
    }
    throw new Error(`Run npm ci in ${root} first.`);
  }
}
