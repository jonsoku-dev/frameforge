import assert from 'node:assert/strict';
import {spawn, spawnSync} from 'node:child_process';
import {chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {ENGINE} from '../bin/frameforge.mjs';
import {runDoctor, VTRACER_VERSION, type DoctorReport} from '../mcp/doctor.mjs';
import {buildMcpBundle, BUNDLE_PATH} from '../scripts/build-mcp.mjs';

type Result = {content: {type: string; text?: string}[]; isError?: boolean};
const body = (result: Result) => result.content.map(item => item.text ?? '').join('\n');

/** Copies the minimal engine files (without node_modules) into a fresh temp folder to simulate a clean clone. */
function makeMinimalEngine(dest: string) {
  for (const rel of ['package.json', 'package-lock.json', 'bin/frameforge.mjs', 'mcp/server.bundle.mjs', 'mcp/video-frames.py', 'scripts/lint.mjs', 'scripts/brief-check.mjs', 'mcpb/server/index.mjs']) {
    cpSync(join(ENGINE, rel), join(dest, rel), {recursive: true});
  }
  cpSync(join(ENGINE, 'examples/samples/_template'), join(dest, 'examples/samples/_template'), {recursive: true});
  cpSync(join(ENGINE, 'skills/frameforge-motion/SKILL.md'), join(dest, 'skills/frameforge-motion/SKILL.md'), {recursive: true});
}

test('committed mcp/server.bundle.mjs matches freshly built mcp/server.mjs', async () => {
  assert.ok(existsSync(BUNDLE_PATH), 'mcp/server.bundle.mjs exists');
  const expected = await buildMcpBundle();
  const actual = readFileSync(BUNDLE_PATH, 'utf8');
  assert.equal(actual, expected, 'mcp/server.bundle.mjs is out of sync; run `npm run build:mcp`');
});

test('runDoctor reports missing node_modules, old Node, invalid CHROME_PATH and project kind without mutating anything', () => {
  const scratch = realpathSync(mkdtempSync(join(tmpdir(), 'ff-doctor-unit-')));
  const fakeEngine = join(scratch, 'engine');
  const userProject = join(scratch, 'user-proj');
  mkdirSync(fakeEngine, {recursive: true});
  mkdirSync(userProject, {recursive: true});
  writeFileSync(join(userProject, 'frameforge.json'), JSON.stringify({engine: fakeEngine, films: 'films'}));
  try {
    const sampleReport = runDoctor({
      engine: fakeEngine,
      project: {root: fakeEngine, films: join(fakeEngine, 'examples/samples')},
      env: {...process.env, CHROME_PATH: join(scratch, 'no-such-chrome')},
      nodeVersion: '22.1.0',
    });
    assert.equal(sampleReport.ready, false);
    assert.equal(sampleReport.required.node_modules.ok, false);
    assert.equal(sampleReport.required.node_modules.status, 'missing');
    assert.match(sampleReport.required.node_modules.fix ?? '', /npm ci/);
    assert.equal(sampleReport.required.node.ok, false);
    assert.equal(sampleReport.required.node.status, 'outdated');
    assert.equal(sampleReport.required.chrome.ok, false);
    assert.equal(sampleReport.required.chrome.source, 'CHROME_PATH');
    assert.equal(sampleReport.project.kind, 'engine_samples');
    assert.equal(sampleReport.project.isUserProject, false);
    assert.equal(sampleReport.project.usesEngineSamples, true);
    assert.ok('blender' in sampleReport.optional && 'vtracer' in sampleReport.optional && 'kokoro' in sampleReport.optional);
    assert.equal(existsSync(join(fakeEngine, 'node_modules')), false, 'doctor never creates node_modules');

    const userReport = runDoctor({
      engine: fakeEngine,
      project: {root: userProject, films: join(userProject, 'films')},
      env: process.env,
    });
    assert.equal(userReport.project.kind, 'user_project');
    assert.equal(userReport.project.isUserProject, true);
    assert.equal(userReport.project.usesEngineSamples, false);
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
  const fakeNpm = join(fakeBin, 'npm');
  writeFileSync(fakeNpm, `#!${process.execPath}
const {mkdirSync, writeFileSync} = require('node:fs');
const {join} = require('node:path');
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
    assert.match(setupTool?.description ?? '', /npm ci/);
    assert.match(setupTool?.description ?? '', /node_modules/);
    assert.match(setupTool?.description ?? '', /network/i);
    assert.deepEqual(setupTool?.annotations, {readOnlyHint: false, destructiveHint: false, openWorldHint: true});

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
  } finally {
    await client.close();
    rmSync(scratch, {recursive: true, force: true});
  }
});

test('mcpb Desktop entry boots a fresh engine checkout without node_modules', async () => {
  const scratch = realpathSync(mkdtempSync(join(tmpdir(), 'ff-fresh-mcpb-')));
  const freshEngine = join(scratch, 'engine');
  makeMinimalEngine(freshEngine);
  const client = new Client({name: 'fresh-mcpb', version: '0'});
  await client.connect(new StdioClientTransport({
    command: process.execPath,
    args: [join(freshEngine, 'mcpb/server/index.mjs')],
    cwd: scratch,
    env: {...process.env, FRAMEFORGE_ENGINE: freshEngine} as Record<string, string>,
    stderr: 'pipe',
  }));
  try {
    const tools = (await client.listTools()).tools;
    assert.equal(tools.length, 22);
    const report = JSON.parse(body(await client.callTool({name: 'doctor', arguments: {}}) as Result)) as DoctorReport;
    assert.equal(report.required.node_modules.ok, false);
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
