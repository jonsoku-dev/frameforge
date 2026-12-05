#!/usr/bin/env node
// Bundles mcp/server.mjs (with @modelcontextprotocol/sdk and zod) into mcp/server.bundle.mjs
// so fresh clones can start `node bin/frameforge.mjs mcp` over stdio before `npm ci`.
import {existsSync, readFileSync, writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'vite';

const ENGINE = fileURLToPath(new URL('..', import.meta.url)).replace(/\/$/, '');
export const BUNDLE_PATH = join(ENGINE, 'mcp/server.bundle.mjs');
const HEADER = '// Generated from mcp/server.mjs by scripts/build-mcp.mjs (npm run build:mcp). Do not edit directly.\n';

/** Builds the deterministic standalone MCP server bundle in memory and returns its UTF-8 source. */
export async function buildMcpBundle() {
  const result = await build({
    configFile: false,
    logLevel: 'error',
    ssr: {noExternal: true},
    build: {
      ssr: join(ENGINE, 'mcp/server.mjs'),
      target: 'node24',
      minify: true,
      write: false,
      rolldownOptions: {
        external: id => id.startsWith('node:'),
        output: {format: 'es', codeSplitting: false},
      },
    },
  });
  const chunks = Array.isArray(result) ? result : [result];
  const entry = chunks.flatMap(item => item.output ?? []).find(item => item.type === 'chunk');
  if (!entry) throw new Error('Failed to build mcp/server.bundle.mjs: no output chunk produced.');
  return HEADER + entry.code;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check');
  const built = await buildMcpBundle();
  if (check) {
    const current = existsSync(BUNDLE_PATH) ? readFileSync(BUNDLE_PATH, 'utf8') : null;
    if (current !== built) {
      console.error('mcp/server.bundle.mjs is out of date with mcp/server.mjs. Run `npm run build:mcp`.');
      process.exit(1);
    }
    console.log(`mcp/server.bundle.mjs is up to date (${Buffer.byteLength(built)} bytes)`);
  } else {
    writeFileSync(BUNDLE_PATH, built);
    console.log(`wrote ${BUNDLE_PATH} (${Buffer.byteLength(built)} bytes)`);
  }
}
