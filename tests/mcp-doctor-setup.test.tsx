import assert from 'node:assert/strict';
import {spawn, spawnSync} from 'node:child_process';
import {chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {ENGINE} from '../bin/frameforge.mjs';
import {BLENDER_CANDIDATES, CHROME_CANDIDATES, runDoctor, VTRACER_VERSION, type DoctorReport} from '../mcp/doctor.mjs';
import {resolveMcpEntry} from '../mcp/entry.mjs';
import {buildMcpArtifacts, BUNDLE_PATH, NOTICES_PATH} from '../scripts/build-mcp.mjs';

type Result = {content: {type: string; text?: string}[]; isError?: boolean};
const body = (result: Result) => result.content.map(item => item.text ?? '').join('\n');

/** Copies the minimal engine files (without node_modules) into a fresh temp folder to simulate a clean clone. */
function makeMinimalEngine(dest: string, {includeSource = false} = {}) {
  const files = [
    'package.json',
    'package-lock.json',
    'bin/frameforge.mjs',
    'mcp/entry.mjs',
    'mcp/server.bundle.mjs',
    'mcp/server.bundle.THIRD_PARTY_NOTICES.txt',
    'mcp/video-frames.py',
    'scripts/lint.mjs',
    'scripts/brief-check.mjs',
    'mcpb/server/index.mjs',
    ...(includeSource ? ['mcp/server.mjs', 'mcp/doctor.mjs', 'mcp/video-frames.mjs'] : []),
  ];
  for (const rel of files) {
    cpSync(join(ENGINE, rel), join(dest, rel), {recursive: true});
  }
  cpSync(join(ENGINE, 'examples/samples/_template'), join(dest, 'examples/samples/_template'), {recursive: true});
  cpSync(join(ENGINE, 'skills/frameforge-motion/SKILL.md'), join(dest, 'skills/frameforge-motion/SKILL.md'), {recursive: true});
}

test('committed mcp/server.bundle.mjs and THIRD_PARTY_NOTICES match freshly built artifacts deterministically', async () => {
  assert.ok(existsSync(BUNDLE_PATH), 'mcp/server.bundle.mjs exists');
  assert.ok(existsSync(NOTICES_PATH), 'mcp/server.bundle.THIRD_PARTY_NOTICES.txt exists');
  const first = await buildMcpArtifacts();
  const second = await buildMcpArtifacts();
  assert.equal(first.code, second.code, 'bundle output is deterministic across runs');
  assert.equal(first.notices, second.notices, 'notices output is deterministic across runs');
  assert.equal(readFileSync(BUNDLE_PATH, 'utf8'), first.code, 'mcp/server.bundle.mjs is out of sync; run `npm run build:mcp`');
  assert.equal(readFileSync(NOTICES_PATH, 'utf8'), first.notices, 'mcp/server.bundle.THIRD_PARTY_NOTICES.txt is out of sync; run `npm run build:mcp`');

  assert.ok(first.packages.length >= 2, 'at least @modelcontextprotocol/sdk and zod are bundled');
  const header = first.code.split('\n').slice(0, 4).join('\n');
  assert.match(header, /mcp\/server\.bundle\.THIRD_PARTY_NOTICES\.txt/);
  for (const pkg of first.packages) {
    assert.ok(header.includes(`${pkg.name}@${pkg.version} (${pkg.license})`), `bundle header lists ${pkg.name}@${pkg.version}`);
    assert.ok(first.notices.includes(`${pkg.name}@${pkg.version}\nLicense: ${pkg.license}`), `notices include ${pkg.name}@${pkg.version}`);
  }
  assert.match(readFileSync(join(ENGINE, 'THIRD_PARTY_NOTICES.md'), 'utf8'), /mcp\/server\.bundle\.THIRD_PARTY_NOTICES\.txt/);
  assert.match(readFileSync(join(ENGINE, 'docs/legal/open-source-audit.md'), 'utf8'), /mcp\/server\.bundle\.THIRD_PARTY_NOTICES\.txt/);
});

test('runDoctor matches engine lookup rules for Chrome, ffprobe, Blender, never writes __pycache__, and never mutates workspace', {
  skip: process.platform === 'win32' ? 'POSIX execute bits and shell stubs are used' : false,
}, () => {
  const scratch = realpathSync(mkdtempSync(join(tmpdir(), 'ff-doctor-unit-')));
  const fakeEngine = join(scratch, 'engine');
  const userProject = join(scratch, 'user-proj');
  const fakeBin = join(scratch, 'bin');
  const pyDir = join(scratch, 'pymod');
  mkdirSync(fakeEngine, {recursive: true});
  mkdirSync(userProject, {recursive: true});
  mkdirSync(fakeBin, {recursive: true});
  mkdirSync(pyDir, {recursive: true});
  writeFileSync(join(userProject, 'frameforge.json'), JSON.stringify({engine: fakeEngine, films: 'films'}));

  // D2: custom FFMPEG_PATH not ending in `ffmpeg` (e.g. ffmpeg-7) with no ffprobe on PATH.
  const customFfmpeg = join(fakeBin, 'ffmpeg-7');
  writeFileSync(customFfmpeg, '#!/bin/sh\necho "ffmpeg version 7.1.1-custom"\n');
  chmodSync(customFfmpeg, 0o755);

  // D3: CHROME_PATH pointing to a non-executable text file.
  const nonExecChrome = join(scratch, 'not-chrome.txt');
  writeFileSync(nonExecChrome, 'plain text');
  chmodSync(nonExecChrome, 0o644);

  // D7: Python module on PYTHONPATH to verify doctor passes -B / PYTHONDONTWRITEBYTECODE=1.
  writeFileSync(join(pyDir, 'vtracer.py'), 'def convert_image_to_svg_py(*a): pass\n');

  // D8: Broken first Blender candidate followed by a working second candidate.
  const brokenBlender = join(scratch, 'broken-blender');
  writeFileSync(brokenBlender, '#!/bin/sh\nexit 1\n');
  chmodSync(brokenBlender, 0o755);
  const workingBlender = join(scratch, 'working-blender');
  writeFileSync(workingBlender, '#!/bin/sh\necho "Blender 4.2.0"\n');
  chmodSync(workingBlender, 0o755);

  try {
    // Verify CHROME_CANDIDATES and BLENDER_CANDIDATES stay in sync with engine scripts.
    const renderSrc = readFileSync(join(ENGINE, 'scripts/render.mjs'), 'utf8');
    for (const candidate of CHROME_CANDIDATES) {
      assert.ok(renderSrc.includes(candidate), `scripts/render.mjs includes Chrome candidate ${candidate}`);
    }
    const blenderSrc = readFileSync(join(ENGINE, 'scripts/assets/blender.py'), 'utf8');
    for (const candidate of BLENDER_CANDIDATES) {
      assert.ok(blenderSrc.includes(candidate), `scripts/assets/blender.py includes Blender candidate ${candidate}`);
    }

    const sampleReport = runDoctor({
      engine: fakeEngine,
      project: {root: fakeEngine, films: join(fakeEngine, 'examples/samples')},
      env: {
        ...process.env,
        PATH: '',
        FFMPEG_PATH: customFfmpeg,
        FFPROBE_PATH: '',
        CHROME_PATH: nonExecChrome,
        BLENDER_PATH: '',
      },
      nodeVersion: '22.1.0',
      blenderCandidates: [brokenBlender, workingBlender],
    });
    assert.equal(sampleReport.ready, false);
    assert.equal(sampleReport.required.node_modules.ok, false);
    assert.equal(sampleReport.required.node_modules.status, 'missing');
    assert.match(sampleReport.required.node_modules.fix ?? '', /npm ci/);
    assert.equal(sampleReport.required.node.ok, false);
    assert.equal(sampleReport.required.node.status, 'outdated');
    // D3: non-executable file rejected.
    assert.equal(sampleReport.required.chrome.ok, false);
    assert.equal(sampleReport.required.chrome.status, 'invalid');
    assert.equal(sampleReport.required.chrome.source, 'CHROME_PATH');
    // D2: custom FFMPEG_PATH works, while ffprobe is missing (NOT falsely inferred as ffmpeg-7).
    assert.equal(sampleReport.required.ffmpeg.ok, true);
    assert.equal(sampleReport.required.ffprobe.ok, false);
    assert.equal(sampleReport.required.ffprobe.status, 'missing');
    // D8: skips broken first candidate and finds working second candidate.
    assert.equal(sampleReport.optional.blender.ok, true);
    assert.equal(sampleReport.optional.blender.path, workingBlender);
    assert.equal(sampleReport.project.kind, 'engine_samples');
    assert.equal(sampleReport.project.isUserProject, false);
    assert.equal(sampleReport.project.usesEngineSamples, true);
    assert.equal(existsSync(join(fakeEngine, 'node_modules')), false, 'doctor never creates node_modules');

    // D8 engine parity: scripts/assets/blender.py find_blender() chooses the exact same candidate.
    const blenderParity = spawnSync('python3', [
      '-B',
      '-c',
      `import os, sys; os.environ['PATH'] = ''; os.environ.pop('BLENDER_PATH', None); sys.path.insert(0, ${JSON.stringify(join(ENGINE, 'scripts/assets'))}); import blender; blender.CANDIDATES = (${JSON.stringify(brokenBlender)}, ${JSON.stringify(workingBlender)}); print(blender.find_blender() or '')`,
    ], {encoding: 'utf8'});
    assert.equal(blenderParity.status, 0, blenderParity.stderr || String(blenderParity.error));
    assert.equal(blenderParity.stdout.trim(), workingBlender, 'blender.py find_blender matches doctor candidate fallback');

    // D3 positive check: once executable, CHROME_PATH passes.
    chmodSync(nonExecChrome, 0o755);
    const execChromeReport = runDoctor({
      engine: fakeEngine,
      project: {root: userProject, films: join(userProject, 'films')},
      env: {...process.env, CHROME_PATH: nonExecChrome, PYTHONPATH: pyDir},
    });
    assert.equal(execChromeReport.required.chrome.ok, true);
    assert.equal(execChromeReport.project.kind, 'user_project');
    assert.equal(execChromeReport.project.isUserProject, true);
    assert.equal(execChromeReport.project.usesEngineSamples, false);
    // D7: python3 -B prevents __pycache__ creation in PYTHONPATH directory.
    assert.equal(existsSync(join(pyDir, '__pycache__')), false, 'doctor must not write __pycache__');
  } finally {
    rmSync(scratch, {recursive: true, force: true});
  }
});

test('resolveMcpEntry prefers source when dependencies exist and bundle only when absent across CLI and mcpb entrypoints', async () => {
  assert.deepEqual(resolveMcpEntry(ENGINE), {path: join(ENGINE, 'mcp/server.mjs'), kind: 'source'});

  const scratch = realpathSync(mkdtempSync(join(tmpdir(), 'ff-entry-rule-')));
  const withDeps = join(scratch, 'with-deps');
  const withoutDeps = join(scratch, 'without-deps');
  makeMinimalEngine(withDeps, {includeSource: true});
  makeMinimalEngine(withoutDeps, {includeSource: true});
  symlinkSync(join(ENGINE, 'node_modules'), join(withDeps, 'node_modules'));

  // Poison the branch that MUST NOT be selected in each checkout.
  writeFileSync(join(withDeps, 'mcp/server.bundle.mjs'), 'throw new Error("STALE_BUNDLE_SHOULD_NOT_LOAD");\n');
  writeFileSync(join(withoutDeps, 'mcp/server.mjs'), 'throw new Error("SOURCE_SHOULD_NOT_LOAD_WITHOUT_DEPS");\n');

  assert.deepEqual(resolveMcpEntry(withDeps), {path: join(withDeps, 'mcp/server.mjs'), kind: 'source'});
  assert.deepEqual(resolveMcpEntry(withoutDeps), {path: join(withoutDeps, 'mcp/server.bundle.mjs'), kind: 'bundle'});

  const cases: {label: string; args: string[]; env: Record<string, string>}[] = [
    {label: 'cli with deps loads source', args: [join(withDeps, 'bin/frameforge.mjs'), 'mcp'], env: {...process.env} as Record<string, string>},
    {label: 'mcpb with deps loads source', args: [join(withDeps, 'mcpb/server/index.mjs')], env: {...process.env, FRAMEFORGE_ENGINE: withDeps} as Record<string, string>},
    {label: 'cli without deps loads bundle', args: [join(withoutDeps, 'bin/frameforge.mjs'), 'mcp'], env: {...process.env} as Record<string, string>},
    {label: 'mcpb without deps loads bundle', args: [join(withoutDeps, 'mcpb/server/index.mjs')], env: {...process.env, FRAMEFORGE_ENGINE: withoutDeps} as Record<string, string>},
  ];
  try {
    for (const item of cases) {
      const client = new Client({name: 'entry-test', version: '0'});
      await client.connect(new StdioClientTransport({command: process.execPath, args: item.args, cwd: scratch, env: item.env, stderr: 'pipe'}));
      try {
        assert.equal((await client.listTools()).tools.length, 22, item.label);
      } finally {
        await client.close();
      }
    }
  } finally {
    rmSync(scratch, {recursive: true, force: true});
  }
});

test('fresh engine checkout without node_modules boots MCP over stdio, runs doctor/read_skill/project_init/film_new/lint, gives one-line errors for dep-requiring tools, and runs setup', async () => {
  const scratch = realpathSync(mkdtempSync(join(tmpdir(), 'ff-fresh-mcp-')));
  const freshEngine = join(scratch, 'engine');
  const project = join(scratch, 'my-project');
  const fakeBin = join(scratch, 'bin');
  mkdirSync(fakeBin, {recursive: true});
  makeMinimalEngine(freshEngine);
  assert.equal(existsSync(join(freshEngine, 'node_modules')), false, 'precondition: no node_modules');

  // Fake npm that simulates `npm ci` inside the temp engine without touching the network.
  const npmCalls = join(scratch, 'npm-calls.log');
  const fakeNpm = join(fakeBin, 'npm');
  writeFileSync(fakeNpm, `#!${process.execPath}
const {appendFileSync, mkdirSync, writeFileSync} = require('node:fs');
const {join} = require('node:path');
appendFileSync(${JSON.stringify(npmCalls)}, process.argv.slice(2).join(' ') + '\\n');
if (process.argv[2] !== 'ci') { console.error('unexpected npm args:', process.argv.slice(2)); process.exit(2); }
const cwd = process.cwd();
for (const file of ['node_modules/vite/bin/vite.js', 'node_modules/react/package.json', 'node_modules/react-dom/package.json', 'node_modules/tsx/package.json']) {
  mkdirSync(join(cwd, file, '..'), {recursive: true});
  writeFileSync(join(cwd, file), '{}');
}
console.log('simulated npm ci ok in ' + cwd);
`);
  chmodSync(fakeNpm, 0o755);

  const client = new Client({name: 'fresh-test', version: '0'});
  await client.connect(new StdioClientTransport({
    command: process.execPath,
    args: [join(freshEngine, 'bin/frameforge.mjs'), 'mcp'],
    cwd: scratch,
    env: {...process.env, PATH: `${fakeBin}:${process.env.PATH}`} as Record<string, string>,
    stderr: 'pipe',
  }));
  try {
    const call = (name: string, args: Record<string, unknown> = {}) => client.callTool({name, arguments: args}) as Promise<Result>;
    const tools = (await client.listTools()).tools;
    assert.equal(tools.length, 22);
    const setupTool = tools.find(t => t.name === 'setup');
    assert.deepEqual(setupTool?.inputSchema?.properties ?? {}, {}, 'setup keeps empty input schema {}');
    assert.match(setupTool?.description ?? '', /npm ci/);
    assert.match(setupTool?.description ?? '', /delete and reinstall/i);
    assert.match(setupTool?.description ?? '', /node_modules/);
    assert.match(setupTool?.description ?? '', /network/i);
    assert.deepEqual(setupTool?.annotations, {readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: true});

    const docBefore = JSON.parse(body(await call('doctor'))) as DoctorReport;
    assert.equal(docBefore.required.node_modules.ok, false);
    assert.equal(docBefore.required.node_modules.status, 'missing');
    assert.equal(docBefore.project.kind, 'engine_samples');
    assert.equal(existsSync(join(freshEngine, 'node_modules')), false, 'doctor did not install node_modules');

    // Dependency-free tools work before setup.
    const skillList = JSON.parse(body(await call('read_skill'))) as string[];
    assert.ok(skillList.includes('frameforge-motion'));
    assert.ok(!(await call('project_init', {dir: project})).isError);
    assert.ok(!(await call('film_new', {slug: 'hello-spot'})).isError);
    const listed = JSON.parse(body(await call('film_list')));
    assert.equal(listed.films.length, 1);
    assert.equal(listed.films[0].slug, 'hello-spot');
    const linted = await call('lint', {slug: 'hello-spot'});
    assert.ok(!linted.isError, body(linted));

    const docProject = JSON.parse(body(await call('doctor'))) as DoctorReport;
    assert.equal(docProject.project.kind, 'user_project');
    assert.equal(docProject.project.root, project);

    // Dependency-requiring tools return a single-line guidance error instead of a stack trace.
    for (const [name, args] of [
      ['render', {slug: 'hello-spot', frame_range: [0, 5]}],
      ['still', {slug: 'hello-spot', frame: 0}],
      ['contact_sheet', {slug: 'hello-spot', frames: [0]}],
      ['studio_start', {port: 4399}],
      ['art', {slug: 'hello-spot'}],
    ] as const) {
      const res = await call(name, args);
      assert.equal(res.isError, true, `${name} fails when node_modules is missing`);
      const msg = body(res);
      assert.equal(msg.includes('\n'), false, `${name} error is a single line: ${msg}`);
      assert.match(msg, /node_modules/, `${name} names what is missing`);
      assert.match(msg, /doctor/, `${name} mentions doctor`);
      assert.match(msg, /setup/, `${name} mentions setup`);
      assert.doesNotMatch(msg, /ERR_MODULE_NOT_FOUND|at ModuleLoader/, `${name} does not leak module stack trace`);
    }

    // Explicit setup runs npm ci in the engine folder, then doctor reports node_modules ok.
    const setupRes = await call('setup');
    assert.ok(!setupRes.isError, body(setupRes));
    const setupPayload = JSON.parse(body(setupRes));
    assert.equal(setupPayload.ok, true);
    assert.equal(setupPayload.node_modules.ok, true);
    const docAfter = JSON.parse(body(await call('doctor'))) as DoctorReport;
    assert.equal(docAfter.required.node_modules.ok, true);
    assert.equal(docAfter.required.node_modules.status, 'ok');

    // D4: Calling setup again when node_modules is intact is a safe no-op and never invokes npm again.
    const secondSetup = await call('setup');
    assert.ok(!secondSetup.isError, body(secondSetup));
    const secondPayload = JSON.parse(body(secondSetup));
    assert.equal(secondPayload.ok, true);
    assert.equal(secondPayload.skipped, true);
    assert.equal(readFileSync(npmCalls, 'utf8').trim().split('\n').length, 1, 'npm ci ran only once');
  } finally {
    await client.close();
    rmSync(scratch, {recursive: true, force: true});
  }
});

test('setup refuses while studio is starting/running or while a render is active, and skips intact node_modules even offline', {
  timeout: 20_000,
  skip: process.platform === 'win32' ? 'POSIX script stubs are used' : false,
}, async () => {
  const scratch = realpathSync(mkdtempSync(join(tmpdir(), 'ff-setup-guards-')));
  const fakeEngine = join(scratch, 'engine');
  const project = join(scratch, 'project');
  const fakeBin = join(scratch, 'bin');
  const npmRan = join(scratch, 'npm-ran');
  const renderStarted = join(scratch, 'render-started');
  mkdirSync(fakeBin, {recursive: true});
  makeMinimalEngine(fakeEngine, {includeSource: true});

  // Populate minimal node_modules + fake vite and render.mjs stubs so studio_start and render stay active while we test setup guards.
  for (const file of ['node_modules/react/package.json', 'node_modules/react-dom/package.json', 'node_modules/tsx/package.json']) {
    mkdirSync(join(fakeEngine, file, '..'), {recursive: true});
    writeFileSync(join(fakeEngine, file), '{}');
  }
  mkdirSync(join(fakeEngine, 'node_modules/vite/bin'), {recursive: true});
  writeFileSync(join(fakeEngine, 'node_modules/vite/bin/vite.js'), `
const http = require('node:http');
const port = Number(process.argv[process.argv.indexOf('--port') + 1] || 4397);
const srv = http.createServer((_req, res) => res.end('ok'));
srv.listen(port, '127.0.0.1', () => console.log('  ➜  Local:   http://127.0.0.1:' + port + '/'));
`);
  mkdirSync(join(fakeEngine, 'scripts'), {recursive: true});
  writeFileSync(join(fakeEngine, 'scripts/render.mjs'), `
import {writeFileSync} from 'node:fs';
writeFileSync(${JSON.stringify(renderStarted)}, 'running');
setTimeout(() => {}, 30000);
`);
  const trapNpm = join(fakeBin, 'npm');
  writeFileSync(trapNpm, `#!${process.execPath}
require('node:fs').writeFileSync(${JSON.stringify(npmRan)}, 'called');
process.exit(99);
`);
  chmodSync(trapNpm, 0o755);

  const client = new Client({name: 'setup-guards', version: '0'});
  const pause = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
  await client.connect(new StdioClientTransport({
    command: process.execPath,
    args: [join(fakeEngine, 'bin/frameforge.mjs'), 'mcp'],
    cwd: scratch,
    env: {...process.env, PATH: `${fakeBin}:${process.env.PATH}`, npm_config_offline: 'true'} as Record<string, string>,
    stderr: 'pipe',
  }));
  try {
    const call = (name: string, args: Record<string, unknown> = {}) => client.callTool({name, arguments: args}) as Promise<Result>;
    assert.ok(!(await call('project_init', {dir: project})).isError);
    assert.ok(!(await call('film_new', {slug: 'guard-spot'})).isError);

    // Intact node_modules -> skipped even offline, npm never called.
    const skipped = await call('setup');
    assert.ok(!skipped.isError, body(skipped));
    assert.equal(JSON.parse(body(skipped)).skipped, true);
    assert.equal(existsSync(npmRan), false);

    // While studio is running -> setup refused.
    const started = await call('studio_start', {port: 4397});
    assert.ok(!started.isError, body(started));
    const duringStudio = await call('setup');
    assert.equal(duringStudio.isError, true);
    assert.match(body(duringStudio), /studio_stop/i);
    assert.equal(existsSync(npmRan), false);
    assert.ok(!(await call('studio_stop')).isError);

    // While a render is active -> setup refused.
    const controller = new AbortController();
    const pendingRender = client.callTool({name: 'render', arguments: {slug: 'guard-spot', frame_range: [0, 5]}}, undefined, {signal: controller.signal});
    for (let i = 0; i < 100 && !existsSync(renderStarted); i++) await pause(50);
    assert.ok(existsSync(renderStarted), 'stub render started');
    const duringRender = await call('setup');
    assert.equal(duringRender.isError, true);
    assert.match(body(duringRender), /render is in progress/i);
    assert.equal(existsSync(npmRan), false);
    controller.abort();
    await assert.rejects(pendingRender, /abort|cancel/i);
  } finally {
    await client.close();
    rmSync(scratch, {recursive: true, force: true});
  }
});

test('cancelling MCP setup terminates npm and its ordinary descendants without signalling unrelated groups', {
  timeout: 20_000,
  skip: process.platform === 'win32' ? 'POSIX process groups are not available' : false,
}, async () => {
  const scratch = realpathSync(mkdtempSync(join(tmpdir(), 'ff-setup-cancel-')));
  const freshEngine = join(scratch, 'engine');
  const fakeBin = join(scratch, 'bin');
  const marker = join(scratch, 'started');
  const late = join(scratch, 'late-write');
  mkdirSync(fakeBin, {recursive: true});
  makeMinimalEngine(freshEngine);

  const fakeNpm = join(fakeBin, 'npm');
  writeFileSync(fakeNpm, `#!${process.execPath}
const {spawn} = require('node:child_process');
const {writeFileSync} = require('node:fs');
spawn(process.execPath, ['-e', ${JSON.stringify(`setTimeout(() => require('node:fs').writeFileSync(${JSON.stringify(late)}, 'survived'), 2000)`)}], {stdio: 'ignore'});
writeFileSync(${JSON.stringify(marker)}, String(process.pid));
setTimeout(() => {}, 30000);
`);
  chmodSync(fakeNpm, 0o755);

  const sentinel = spawn('/bin/sleep', ['30'], {detached: true, stdio: 'ignore'});
  const client = new Client({name: 'setup-cancel', version: '0'});
  const pause = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
  try {
    await client.connect(new StdioClientTransport({
      command: process.execPath,
      args: [join(freshEngine, 'bin/frameforge.mjs'), 'mcp'],
      cwd: scratch,
      env: {...process.env, PATH: `${fakeBin}:${process.env.PATH}`} as Record<string, string>,
      stderr: 'pipe',
    }));
    const controller = new AbortController();
    const pending = client.callTool({name: 'setup', arguments: {}}, undefined, {signal: controller.signal});
    for (let i = 0; i < 100 && !existsSync(marker); i++) await pause(50);
    assert.ok(existsSync(marker), 'fake npm and grandchild started');
    const npmPid = Number(readFileSync(marker, 'utf8'));
    controller.abort();
    await assert.rejects(pending, /abort|cancel/i);
    await pause(2500);
    assert.equal(existsSync(late), false, 'grandchild did not survive cancellation');
    let alive = true;
    try { process.kill(npmPid, 0); } catch { alive = false; }
    assert.equal(alive, false, 'fake npm process exited');
    assert.equal(sentinel.exitCode, null, 'unrelated process group was not signalled');
  } finally {
    sentinel.kill('SIGKILL');
    await client.close();
    rmSync(scratch, {recursive: true, force: true});
  }
});

test('art.py never invokes pip when vtracer cannot be imported and returns the install hint while keeping PNG raster', () => {
  const scratch = realpathSync(mkdtempSync(join(tmpdir(), 'ff-art-novtracer-')));
  const trapDir = join(scratch, 'trap');
  const pipDir = join(trapDir, 'pip');
  const pipCalled = join(scratch, 'pip-called');
  const slug = `test-no-vtracer-${process.pid}-${Date.now()}`;
  const generatedDir = join(ENGINE, 'public/assets/generated', slug);
  mkdirSync(pipDir, {recursive: true});
  writeFileSync(join(trapDir, 'vtracer.py'), 'raise ModuleNotFoundError("No module named \'vtracer\'")\n');
  writeFileSync(join(pipDir, '__init__.py'), '');
  writeFileSync(join(pipDir, '__main__.py'), `open(${JSON.stringify(pipCalled)}, 'w').write('called')\nraise SystemExit(99)\n`);
  const specPath = join(scratch, 'assets.json');
  writeFileSync(specPath, JSON.stringify({
    slug,
    palette: {ink: '#101820', accent: '#ff5a36', soft: '#a7c4bc', paper: '#fbf7f0'},
    assets: [{name: 'tile', intent: 'a red tile', source: 'image-command'}],
  }));
  const ffmpeg = process.env.FFMPEG_PATH || 'ffmpeg';
  try {
    const run = spawnSync('python3', [join(ENGINE, 'scripts/assets/art.py'), specPath], {
      cwd: ENGINE,
      encoding: 'utf8',
      env: {
        ...process.env,
        PYTHONPATH: `${trapDir}${process.env.PYTHONPATH ? `:${process.env.PYTHONPATH}` : ''}`,
        FRAMEFORGE_IMAGE_COMMAND: `${ffmpeg} -v error -y -f lavfi -i color=c=red:s=32x32 -frames:v 1 {out}`,
      },
    });
    assert.equal(run.status, 0, `art.py failed: ${run.stderr}`);
    assert.equal(existsSync(pipCalled), false, 'pip was never invoked');
    const summary = JSON.parse(run.stdout.trim());
    assert.equal(summary.providers.tile, 'image-command');
    assert.match(summary.assets.tile, /tile\.png$/);
    assert.match(summary.fallbacks?.tile ?? '', new RegExp(`python3 -m pip install --user vtracer==${VTRACER_VERSION.replaceAll('.', '\\.')}`));
    assert.match(run.stderr, /vtracer unavailable/);
    assert.match(run.stderr, /python3 -m pip install --user vtracer==0\.6\.15/);
  } finally {
    rmSync(generatedDir, {recursive: true, force: true});
    rmSync(scratch, {recursive: true, force: true});
  }
});

test('docs align on 22 MCP tools and no automatic pip install of vtracer', () => {
  const readme = readFileSync(join(ENGINE, 'README.md'), 'utf8');
  assert.match(readme, /22개 도구/);
  assert.doesNotMatch(readme, /20개 도구/);
  assert.doesNotMatch(readme, /art\.py가 `pip install/);
  const notices = readFileSync(join(ENGINE, 'THIRD_PARTY_NOTICES.md'), 'utf8');
  assert.doesNotMatch(notices, /art\.py가 vtracer .* 설치할 수/);
  const uninstall = readFileSync(join(ENGINE, 'docs/uninstall.md'), 'utf8');
  assert.doesNotMatch(uninstall, /art\.py가 설치했을 수 있는/);
});
