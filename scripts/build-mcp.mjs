#!/usr/bin/env node
// Bundles mcp/server.mjs (with @modelcontextprotocol/sdk and zod) into mcp/server.bundle.mjs
// and generates mcp/server.bundle.THIRD_PARTY_NOTICES.txt from the exact bundled npm modules
// so fresh clones can start `node bin/frameforge.mjs mcp` over stdio before `npm ci` with full notices.
import {existsSync, readdirSync, readFileSync, realpathSync, writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'vite';
import {buildStyleKitApi} from './style-kit-api.mjs';

const ENGINE = fileURLToPath(new URL('..', import.meta.url)).replace(/\/$/, '');
export const BUNDLE_PATH = join(ENGINE, 'mcp/server.bundle.mjs');
export const NOTICES_PATH = join(ENGINE, 'mcp/server.bundle.THIRD_PARTY_NOTICES.txt');
const KIT_API_PATH = join(ENGINE, 'styles/kit-api.json');

const asciiCompare = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const normalizeNewlines = text => text.replace(/\r\n/g, '\n').trimEnd();
// Match actual copyright header lines (e.g. "Copyright (c) 2020 ...", "Copyright © 2020 ...", "Copyright 2020 ..."),
// not license body prose such as "copyright notice and this permission notice appear in all copies.".
const COPYRIGHT_LINE = /^copyright\s+(?:\(c\)|©|\d{4}\b)/i;
const sameFile = (a, b) => {
  try { return realpathSync(a) === realpathSync(b); } catch { return resolve(a) === resolve(b); }
};

/** Extracts every third-party npm package bundled into the Rollup/Rolldown chunk, with its license text. */
function collectBundledPackages(moduleIds) {
  const byDir = new Map();
  for (const rawId of moduleIds) {
    const clean = rawId.replace(/^\0/, '').split('?')[0].replaceAll('\\', '/');
    const marker = '/node_modules/';
    const at = clean.lastIndexOf(marker);
    if (at < 0) continue;
    const rest = clean.slice(at + marker.length);
    const segments = rest.split('/');
    const pkgName = segments[0].startsWith('@') ? `${segments[0]}/${segments[1]}` : segments[0];
    if (!pkgName || pkgName.startsWith('.')) continue;
    const pkgDir = clean.slice(0, at + marker.length) + pkgName;
    if (byDir.has(pkgDir)) continue;
    const pkgJsonPath = join(pkgDir, 'package.json');
    if (!existsSync(pkgJsonPath)) continue;
    const meta = JSON.parse(readFileSync(pkgJsonPath, 'utf8'));
    const license = typeof meta.license === 'string'
      ? meta.license
      : (meta.license && typeof meta.license.type === 'string' ? meta.license.type : 'UNKNOWN');
    const noticeFiles = readdirSync(pkgDir)
      .filter(file => /^(?:licen[cs]e|notice|copying)(?:\..+)?$/i.test(file))
      .sort(asciiCompare);
    if (!noticeFiles.length) {
      throw new Error(`Bundled package ${meta.name}@${meta.version} has no LICENSE/NOTICE file in ${pkgDir}`);
    }
    const texts = noticeFiles.map(file => ({
      file,
      text: normalizeNewlines(readFileSync(join(pkgDir, file), 'utf8')),
    }));
    const copyrightLines = texts
      .flatMap(entry => entry.text.split('\n'))
      .map(line => line.trim())
      .filter(line => COPYRIGHT_LINE.test(line));
    const homepage = typeof meta.homepage === 'string'
      ? meta.homepage
      : (typeof meta.repository === 'string' ? meta.repository : meta.repository?.url || '');
    byDir.set(pkgDir, {
      name: String(meta.name),
      version: String(meta.version),
      license,
      homepage,
      copyright: [...new Set(copyrightLines)],
      texts,
    });
  }
  return [...byDir.values()].sort((a, b) => asciiCompare(a.name, b.name) || asciiCompare(a.version, b.version));
}

function renderNotices(packages) {
  const lines = [
    'Third-Party Software Notices for mcp/server.bundle.mjs',
    'Generated automatically from bundled modules by scripts/build-mcp.mjs (npm run build:mcp). Do not edit directly.',
    '',
    `Bundled packages (${packages.length}):`,
    ...packages.map(pkg => `- ${pkg.name}@${pkg.version} (${pkg.license})`),
    '',
  ];
  for (const pkg of packages) {
    lines.push('================================================================================');
    lines.push(`${pkg.name}@${pkg.version}`);
    lines.push(`License: ${pkg.license}`);
    if (pkg.homepage) lines.push(`Source: ${pkg.homepage}`);
    if (pkg.copyright.length) lines.push(`Copyright: ${pkg.copyright.join(' | ')}`);
    for (const entry of pkg.texts) {
      lines.push('');
      lines.push(`--- ${entry.file} ---`);
      lines.push(entry.text);
    }
    lines.push('');
  }
  return `${lines.join('\n')}`;
}

function renderBanner(packages) {
  const summary = packages.map(pkg => `${pkg.name}@${pkg.version} (${pkg.license})`).join(', ');
  return [
    '// Generated from mcp/server.mjs by scripts/build-mcp.mjs (npm run build:mcp). Do not edit directly.',
    `// Third-party packages bundled (${packages.length}): ${summary}`,
    '// Full copyright notices and license texts: mcp/server.bundle.THIRD_PARTY_NOTICES.txt',
    '',
  ].join('\n');
}

/** Builds the deterministic standalone MCP server bundle and its third-party notices in memory. */
export async function buildMcpArtifacts() {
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
  const packages = collectBundledPackages(entry.moduleIds ?? []);
  if (!packages.length) throw new Error('Failed to collect third-party package notices from bundled modules.');
  return {
    code: renderBanner(packages) + entry.code,
    notices: renderNotices(packages),
    packages: packages.map(({name, version, license, copyright}) => ({name, version, license, copyright})),
  };
}

export async function buildMcpBundle() {
  return (await buildMcpArtifacts()).code;
}

if (process.argv[1] && sameFile(process.argv[1], fileURLToPath(import.meta.url))) {
  const check = process.argv.includes('--check');
  const {code, notices, packages} = await buildMcpArtifacts();
  const kitApi = buildStyleKitApi(ENGINE);
  if (check) {
    const stale = [];
    if (!existsSync(BUNDLE_PATH) || readFileSync(BUNDLE_PATH, 'utf8') !== code) stale.push('mcp/server.bundle.mjs');
    if (!existsSync(NOTICES_PATH) || readFileSync(NOTICES_PATH, 'utf8') !== notices) stale.push('mcp/server.bundle.THIRD_PARTY_NOTICES.txt');
    if (!existsSync(KIT_API_PATH) || readFileSync(KIT_API_PATH, 'utf8') !== kitApi) stale.push('styles/kit-api.json');
    if (stale.length) {
      console.error(`${stale.join(' and ')} out of date with mcp/server.mjs. Run \`npm run build:mcp\`.`);
      process.exit(1);
    }
    console.log(`mcp/server.bundle.mjs (${Buffer.byteLength(code)} bytes), mcp/server.bundle.THIRD_PARTY_NOTICES.txt (${packages.length} packages) and styles/kit-api.json are up to date`);
  } else {
    writeFileSync(BUNDLE_PATH, code);
    writeFileSync(NOTICES_PATH, notices);
    writeFileSync(KIT_API_PATH, kitApi);
    console.log(`wrote ${BUNDLE_PATH} (${Buffer.byteLength(code)} bytes)`);
    console.log(`wrote ${NOTICES_PATH} (${Buffer.byteLength(notices)} bytes, ${packages.length} packages)`);
    console.log(`wrote ${KIT_API_PATH}`);
  }
}
