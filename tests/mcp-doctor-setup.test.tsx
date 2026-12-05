import assert from 'node:assert/strict';
import {spawn, spawnSync} from 'node:child_process';
import {chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, symlinkSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, relative} from 'node:path';
import test from 'node:test';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {ENGINE} from '../bin/frameforge.mjs';
import {BLENDER_CANDIDATES, checkNodeModules, CHROME_CANDIDATES, runDoctor, VTRACER_VERSION, type DoctorReport} from '../mcp/doctor.mjs';
import {loadMcpServer, resolveMcpEntry} from '../mcp/entry.mjs';
import {buildMcpArtifacts, BUNDLE_PATH, NOTICES_PATH} from '../scripts/build-mcp.mjs';

/** Populates a fake node_modules tree whose non-optional packages and bin files match engine/package-lock.json. */
function populateLockfileNodeModules(engineDir: string) {
  const lock = JSON.parse(readFileSync(join(engineDir, 'package-lock.json'), 'utf8')) as {
    packages: Record<string, {version?: string; optional?: boolean; link?: boolean; bin?: string | Record<string, string>}>;
  };
  for (const [rel, meta] of Object.entries(lock.packages)) {
    if (!rel.startsWith('node_modules/') || meta.link || meta.optional || typeof meta.version !== 'string') continue;
    const pkgDir = join(engineDir, rel);
    mkdirSync(pkgDir, {recursive: true});
    writeFileSync(join(pkgDir, 'package.json'), JSON.stringify({name: rel.slice('node_modules/'.length), version: meta.version}));
    if (meta.bin) {
      const bins = typeof meta.bin === 'string' ? [meta.bin] : Object.values(meta.bin);
      for (const binRel of bins) {
        const full = join(pkgDir, binRel);
        mkdirSync(join(full, '..'), {recursive: true});
        writeFileSync(full, '');
      }
    }
  }
}

type Result = {content: {type: string; text?: string}[]; isError?: boolean};
const body = (result: Result) => result.content.map(item => item.text ?? '').join('\n');

/** Copies the minimal engine files (without node_modules) into a fresh temp folder to simulate a clean clone. */
function makeMinimalEngine(dest: string, {includeSource = false} = {}) {
  const files = [
    'package.json',
    'package-lock.json',
    'bin/frameforge.mjs',
    'styles',
    'mcp/entry.mjs',
    'mcp/server.bundle.mjs',
    'mcp/server.bundle.THIRD_PARTY_NOTICES.txt',
    'mcp/video-frames.py',
    'scripts/lint.mjs',
    'scripts/text-clip-audit.mjs',
    'mcpb/server/index.mjs',
    ...(includeSource ? ['mcp/server.mjs', 'mcp/doctor.mjs', 'mcp/video-frames.mjs', 'scripts/audio-guard.mjs'] : []),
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
  // N6: Copyright summary lines contain only real copyright headers, never license body prose.
  const copyrightSummaryLines = first.notices.split('\n').filter(line => line.startsWith('Copyright:'));
  assert.equal(copyrightSummaryLines.length, first.packages.length, 'each bundled package has a Copyright summary line');
  for (const line of copyrightSummaryLines) {
    assert.doesNotMatch(line, /copyright notice and this permission notice/i, `no license body prose in summary: ${line}`);
  }
  assert.match(readFileSync(join(ENGINE, 'THIRD_PARTY_NOTICES.md'), 'utf8'), /mcp\/server\.bundle\.THIRD_PARTY_NOTICES\.txt/);
  assert.match(readFileSync(join(ENGINE, 'docs/legal/open-source-audit.md'), 'utf8'), /mcp\/server\.bundle\.THIRD_PARTY_NOTICES\.txt/);
});

test('scripts/build-mcp.mjs --check executes and detects drift even when invoked via a symlinked path (N1)', {
  skip: process.platform === 'win32' ? 'POSIX symlinks are used' : false,
}, () => {
  const scratch = realpathSync(mkdtempSync(join(tmpdir(), 'ff-build-mcp-symlink-')));
  const realEngine = join(scratch, 'real-engine');
  const linkEngine = join(scratch, 'link-engine');
  try {
    makeMinimalEngine(realEngine, {includeSource: true});
    for (const file of ['scripts/build-mcp.mjs', 'scripts/style-kit-api.mjs', 'tsconfig.json']) {
      cpSync(join(ENGINE, file), join(realEngine, file));
    }
    symlinkSync(join(ENGINE, 'node_modules'), join(realEngine, 'node_modules'));
    symlinkSync(realEngine, linkEngine);

    const okRun = spawnSync(process.execPath, [join(linkEngine, 'scripts/build-mcp.mjs'), '--check'], {encoding: 'utf8'});
    assert.equal(okRun.status, 0, okRun.stderr || okRun.stdout);
    assert.match(okRun.stdout, /are up to date/);

    // Tamper with one character in the notices file and invoke via symlinked path.
    const noticesFile = join(realEngine, 'mcp/server.bundle.THIRD_PARTY_NOTICES.txt');
    writeFileSync(noticesFile, readFileSync(noticesFile, 'utf8').replace('MIT', 'MiT'));
    const failRun = spawnSync(process.execPath, [join(linkEngine, 'scripts/build-mcp.mjs'), '--check'], {encoding: 'utf8'});
    assert.equal(failRun.status, 1, 'tampered notices must exit 1 even through symlinked path');
    assert.match(failRun.stderr, /out of date/);
  } finally {
    rmSync(scratch, {recursive: true, force: true});
  }
});

test('score and doctor identify the Python without NumPy and explain how to select another', {
  skip: process.platform === 'win32' ? 'POSIX PATH and shell stub are used' : false,
}, t => {
  const folder = mkdtempSync(join(tmpdir(), 'ff-score-python-'));
  t.after(() => rmSync(folder, {recursive: true, force: true}));
  const probe = spawnSync('python3', ['-c', 'import sys; print(sys.executable)'], {encoding: 'utf8'});
  assert.equal(probe.status, 0, probe.stderr);
  const python = probe.stdout.trim();
  writeFileSync(join(folder, 'python3'), '#!/bin/sh\nexec "$FF_TEST_PYTHON" -I -S "$@"\n', {mode: 0o755});
  const env = {...process.env, PATH: folder + ':' + process.env.PATH, FF_TEST_PYTHON: python};
  const result = spawnSync(process.execPath, [join(ENGINE, 'bin/frameforge.mjs'), 'score', 'cafe-morning'], {cwd: ENGINE, env, encoding: 'utf8'});
  assert.equal(result.status, 1);
  assert.ok(result.stderr.includes(`Cannot import NumPy with Python ${python}`), result.stderr);
  const report = runDoctor({engine: ENGINE, project: {root: ENGINE, films: join(ENGINE, 'examples/samples')}, env});
  assert.equal(report.required.numpy.ok, false);
  assert.ok(report.required.numpy.detail.includes(python), report.required.numpy.detail);
  for (const message of [result.stderr, report.required.numpy.fix]) {
    assert.match(message ?? '', /PATH="\/path\/to\/python-env\/bin:\$PATH" frameforge score/);
  }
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

    // D3 positive check: once executable, CHROME_PATH passes with explicit executionChecked: false.
    chmodSync(nonExecChrome, 0o755);
    const execChromeReport = runDoctor({
      engine: fakeEngine,
      project: {root: userProject, films: join(userProject, 'films')},
      env: {...process.env, CHROME_PATH: nonExecChrome, PYTHONPATH: pyDir},
    });
    assert.equal(execChromeReport.required.chrome.ok, true);
    assert.equal(execChromeReport.required.chrome.executionChecked, false);
    assert.equal(execChromeReport.required.chrome.verification, 'executable_file_only');
    assert.match(execChromeReport.required.chrome.detail, /not launched/i);
    assert.equal(execChromeReport.required.ffmpeg.executionChecked, true);
    assert.equal(execChromeReport.required.ffprobe.executionChecked, true);
    assert.equal(execChromeReport.required.python3.executionChecked, true);
    assert.equal(execChromeReport.project.kind, 'user_project');
    assert.equal(execChromeReport.project.isUserProject, true);
    assert.equal(execChromeReport.project.usesEngineSamples, false);
    // D7: python3 -B prevents __pycache__ creation in PYTHONPATH directory.
    assert.equal(existsSync(join(pyDir, '__pycache__')), false, 'doctor must not write __pycache__');

    // N3: Bare command names on PATH for CHROME_PATH and BLENDER_PATH match engine spawn/subprocess resolution.
    const pathChrome = join(fakeBin, 'my-chrome');
    writeFileSync(pathChrome, '#!/bin/sh\necho "fake chrome"\n');
    chmodSync(pathChrome, 0o755);
    const pathBlender = join(fakeBin, 'my-blender');
    writeFileSync(pathBlender, '#!/bin/sh\necho "Blender 4.3.0-path"\n');
    chmodSync(pathBlender, 0o755);

    const pathCmdReport = runDoctor({
      engine: fakeEngine,
      project: {root: userProject, films: join(userProject, 'films')},
      env: {
        ...process.env,
        PATH: `${fakeBin}:${process.env.PATH ?? ''}`,
        CHROME_PATH: 'my-chrome',
        BLENDER_PATH: 'my-blender',
      },
    });
    assert.equal(pathCmdReport.required.chrome.ok, true);
    assert.equal(pathCmdReport.required.chrome.command, 'my-chrome');
    assert.equal(pathCmdReport.required.chrome.path, pathChrome);
    assert.equal(pathCmdReport.required.chrome.source, 'CHROME_PATH');
    assert.equal(pathCmdReport.required.chrome.executionChecked, false);
    assert.equal(pathCmdReport.required.chrome.verification, 'executable_file_only');
    assert.equal(pathCmdReport.optional.blender.ok, true);
    assert.equal(pathCmdReport.optional.blender.command, 'my-blender');
    assert.equal(pathCmdReport.optional.blender.path, pathBlender);
    assert.equal(pathCmdReport.optional.blender.source, 'BLENDER_PATH');
    assert.equal(pathCmdReport.optional.blender.executionChecked, true);
    assert.equal(pathCmdReport.optional.blender.verification, 'version_command');
    assert.match(pathCmdReport.optional.blender.version ?? '', /Blender 4\.3\.0-path/);

    // Verify blender.py parity for BLENDER_PATH=my-blender on PATH.
    const blenderPathCmdParity = spawnSync('python3', [
      '-B',
      '-c',
      `import os, subprocess, sys; sys.path.insert(0, ${JSON.stringify(join(ENGINE, 'scripts/assets'))}); import blender; b = blender.find_blender(); r = subprocess.run([b, '--version'], capture_output=True, text=True); print(b + '|' + str(r.returncode) + '|' + r.stdout.strip())`,
    ], {encoding: 'utf8', env: {...process.env, PATH: `${fakeBin}:${process.env.PATH ?? ''}`, BLENDER_PATH: 'my-blender'}});
    assert.equal(blenderPathCmdParity.status, 0, blenderPathCmdParity.stderr);
    assert.equal(blenderPathCmdParity.stdout.trim(), 'my-blender|0|Blender 4.3.0-path');
  } finally {
    rmSync(scratch, {recursive: true, force: true});
  }
});

test('doctor matches audio-guard project marker validation and reports symlinked or non-file frameforge.json with fix guidance', {
  skip: process.platform === 'win32' ? 'POSIX symlinks are used' : false,
}, async () => {
  const scratch = realpathSync(mkdtempSync(join(tmpdir(), 'ff-doctor-marker-')));
  const realProject = join(scratch, 'real-project');
  const symlinkProject = join(scratch, 'symlink-project');
  const dirMarkerProject = join(scratch, 'dir-marker-project');
  try {
    const initRun = spawnSync(process.execPath, [join(ENGINE, 'bin/frameforge.mjs'), 'init', realProject], {encoding: 'utf8'});
    assert.equal(initRun.status, 0, initRun.stderr || initRun.stdout);
    const filmSlug = `sym-marker-${process.pid}`;
    const newRun = spawnSync(process.execPath, [join(ENGINE, 'bin/frameforge.mjs'), 'new', filmSlug], {cwd: realProject, encoding: 'utf8'});
    assert.equal(newRun.status, 0, newRun.stderr || newRun.stdout);

    mkdirSync(join(symlinkProject, 'films'), {recursive: true});
    cpSync(join(realProject, 'films', filmSlug), join(symlinkProject, 'films', filmSlug), {recursive: true});
    writeFileSync(join(symlinkProject, 'films', filmSlug, 'audio.json'), JSON.stringify({
      slug: filmSlug,
      durationSeconds: 2,
      bpm: 120,
      key: 'C major',
      mood: 'warm',
      seed: 7,
      loudness: {I: -16, TP: -1},
      sections: [{from: 0, to: 1, energy: 0.4}, {from: 1, to: 2, energy: 0.6}],
      hits: [1],
      sfx: [{name: 'pop', preset: 'pop', source: 'synth', length: 0.2}],
    }));
    symlinkSync(join(realProject, 'frameforge.json'), join(symlinkProject, 'frameforge.json'));

    mkdirSync(join(dirMarkerProject, 'frameforge.json'), {recursive: true});

    const symlinkUnit = runDoctor({
      engine: ENGINE,
      project: {root: symlinkProject, films: join(symlinkProject, 'films')},
    });
    assert.equal(symlinkUnit.ready, false);
    assert.equal(symlinkUnit.project.kind, 'invalid_project');
    assert.equal(symlinkUnit.project.isUserProject, false);
    assert.equal(symlinkUnit.project.usesEngineSamples, false);
    assert.match(symlinkUnit.project.detail ?? '', /symbolic link/i);
    assert.match(symlinkUnit.project.fix ?? '', /regular frameforge\.json/i);
    assert.ok(symlinkUnit.next.some(item => item.includes('frameforge.json')));

    const dirMarkerUnit = runDoctor({
      engine: ENGINE,
      project: {root: dirMarkerProject, films: join(dirMarkerProject, 'films')},
    });
    assert.equal(dirMarkerUnit.ready, false);
    assert.equal(dirMarkerUnit.project.kind, 'invalid_project');
    assert.equal(dirMarkerUnit.project.isUserProject, false);
    assert.equal(dirMarkerUnit.project.usesEngineSamples, false);
    assert.match(dirMarkerUnit.project.detail ?? '', /not a regular file/i);
    assert.match(dirMarkerUnit.project.fix ?? '', /frameforge\.json/i);

    const client = new Client({name: 'doctor-marker-test', version: '0'});
    await client.connect(new StdioClientTransport({
      command: process.execPath,
      args: [join(ENGINE, 'bin/frameforge.mjs'), 'mcp', '--project', symlinkProject],
      cwd: scratch,
      stderr: 'pipe',
    }));
    try {
      const docRes = await client.callTool({name: 'doctor', arguments: {}}) as Result;
      assert.ok(!docRes.isError, body(docRes));
      const report = JSON.parse(body(docRes)) as DoctorReport;
      assert.equal(report.ready, false);
      assert.equal(report.project.kind, 'invalid_project');
      assert.equal(report.project.isUserProject, false);
      assert.equal(report.project.usesEngineSamples, false);
      assert.match(report.project.detail ?? '', /symbolic link/i);
      assert.match(report.project.fix ?? '', /regular frameforge\.json/i);

      const scoreRes = await client.callTool({name: 'score', arguments: {slug: filmSlug}}) as Result;
      assert.equal(scoreRes.isError, true, 'score rejects symlinked frameforge.json just like doctor');
      assert.match(body(scoreRes), /non-symlink frameforge\.json/);
      assert.equal(existsSync(join(ENGINE, 'public/audio/generated', filmSlug)), false, 'score writes nothing to engine');
      assert.equal(existsSync(join(symlinkProject, 'public/audio/generated', filmSlug)), false, 'score writes nothing to invalid project');
    } finally {
      await client.close();
    }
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
        assert.equal((await client.listTools()).tools.length, 24, item.label);
      } finally {
        await client.close();
      }
    }

    // N2: Broken node_modules (package.json exists for SDK and zod, JS files missing) falls back to bundle.
    const brokenPkgs = join(scratch, 'broken-pkgs');
    makeMinimalEngine(brokenPkgs, {includeSource: true});
    mkdirSync(join(brokenPkgs, 'node_modules/@modelcontextprotocol/sdk'), {recursive: true});
    mkdirSync(join(brokenPkgs, 'node_modules/zod'), {recursive: true});
    cpSync(join(ENGINE, 'node_modules/@modelcontextprotocol/sdk/package.json'), join(brokenPkgs, 'node_modules/@modelcontextprotocol/sdk/package.json'));
    cpSync(join(ENGINE, 'node_modules/zod/package.json'), join(brokenPkgs, 'node_modules/zod/package.json'));

    const loadedBroken = await loadMcpServer(brokenPkgs);
    assert.equal(loadedBroken.kind, 'bundle', 'broken packages fall back to bundle');
    assert.equal(loadedBroken.path, join(brokenPkgs, 'mcp/server.bundle.mjs'));

    for (const item of [
      {label: 'cli with broken pkg.json-only deps falls back to bundle', args: [join(brokenPkgs, 'bin/frameforge.mjs'), 'mcp'], env: {...process.env} as Record<string, string>},
      {label: 'mcpb with broken pkg.json-only deps falls back to bundle', args: [join(brokenPkgs, 'mcpb/server/index.mjs')], env: {...process.env, FRAMEFORGE_ENGINE: brokenPkgs} as Record<string, string>},
    ]) {
      const client = new Client({name: 'broken-entry-test', version: '0'});
      await client.connect(new StdioClientTransport({command: process.execPath, args: item.args, cwd: scratch, env: item.env, stderr: 'pipe'}));
      try {
        assert.equal((await client.listTools()).tools.length, 24, item.label);
        const doc = JSON.parse(body(await client.callTool({name: 'doctor', arguments: {}}) as Result)) as DoctorReport;
        assert.equal(doc.required.node_modules.ok, false);
        assert.equal(doc.required.node_modules.status, 'incomplete');
      } finally {
        await client.close();
      }
    }

    // N2: Broken packages AND no bundle gives the npm ci guidance error.
    const brokenNoBundle = join(scratch, 'broken-no-bundle');
    makeMinimalEngine(brokenNoBundle, {includeSource: true});
    rmSync(join(brokenNoBundle, 'mcp/server.bundle.mjs'));
    mkdirSync(join(brokenNoBundle, 'node_modules/@modelcontextprotocol/sdk'), {recursive: true});
    mkdirSync(join(brokenNoBundle, 'node_modules/zod'), {recursive: true});
    cpSync(join(ENGINE, 'node_modules/@modelcontextprotocol/sdk/package.json'), join(brokenNoBundle, 'node_modules/@modelcontextprotocol/sdk/package.json'));
    cpSync(join(ENGINE, 'node_modules/zod/package.json'), join(brokenNoBundle, 'node_modules/zod/package.json'));
    await assert.rejects(() => loadMcpServer(brokenNoBundle), /Run npm ci in .* first\./);

    // N2: Real bug in mcp/server.mjs must NOT be hidden by falling back to bundle.
    const buggySource = join(scratch, 'buggy-source');
    makeMinimalEngine(buggySource, {includeSource: true});
    symlinkSync(join(ENGINE, 'node_modules'), join(buggySource, 'node_modules'));
    writeFileSync(join(buggySource, 'mcp/server.mjs'), 'throw new Error("REAL_SOURCE_BUG_MUST_SURFACE");\n');
    await assert.rejects(() => loadMcpServer(buggySource), /REAL_SOURCE_BUG_MUST_SURFACE/);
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
const {appendFileSync, mkdirSync, readFileSync, rmSync, writeFileSync} = require('node:fs');
const {join} = require('node:path');
appendFileSync(${JSON.stringify(npmCalls)}, process.argv.slice(2).join(' ') + '\\n');
if (process.argv[2] !== 'ci') { console.error('unexpected npm args:', process.argv.slice(2)); process.exit(2); }
const cwd = process.cwd();
rmSync(join(cwd, 'node_modules'), {recursive: true, force: true});
const lock = JSON.parse(readFileSync(join(cwd, 'package-lock.json'), 'utf8'));
for (const [rel, meta] of Object.entries(lock.packages || {})) {
  if (!rel.startsWith('node_modules/') || meta.link || meta.optional || typeof meta.version !== 'string') continue;
  const pkgDir = join(cwd, rel);
  mkdirSync(pkgDir, {recursive: true});
  writeFileSync(join(pkgDir, 'package.json'), JSON.stringify({name: rel.slice('node_modules/'.length), version: meta.version}));
  if (meta.bin) {
    const bins = typeof meta.bin === 'string' ? [meta.bin] : Object.values(meta.bin);
    for (const binRel of bins) {
      const full = join(pkgDir, binRel);
      mkdirSync(join(full, '..'), {recursive: true});
      writeFileSync(full, '');
    }
  }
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
    assert.equal(tools.length, 24);
    const setupTool = tools.find(t => t.name === 'setup');
    assert.deepEqual(setupTool?.inputSchema?.properties ?? {}, {}, 'setup keeps empty input schema {}');
    assert.match(setupTool?.description ?? '', /npm ci/);
    assert.match(setupTool?.description ?? '', /delete and reinstall/i);
    assert.match(setupTool?.description ?? '', /node_modules/);
    assert.match(setupTool?.description ?? '', /network/i);
    assert.deepEqual(setupTool?.annotations, {readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: true});
    const doctorTool = tools.find(t => t.name === 'doctor');
    assert.match(doctorTool?.description ?? '', /executionChecked/);
    assert.match(doctorTool?.description ?? '', /without launching/i);

    const docBefore = JSON.parse(body(await call('doctor'))) as DoctorReport;
    assert.equal(docBefore.required.node_modules.ok, false);
    assert.equal(docBefore.required.node_modules.status, 'missing');
    assert.equal(docBefore.project.kind, 'engine_samples');
    assert.equal(existsSync(join(freshEngine, 'node_modules')), false, 'doctor did not install node_modules');

    // Dependency-free tools work before setup.
    const skillList = JSON.parse(body(await call('read_skill'))) as string[];
    assert.ok(skillList.includes('frameforge-motion'));
    const styleList = await call('style_list');
    assert.ok(!styleList.isError, body(styleList));
    for (const {id} of JSON.parse(body(styleList))) {
      const style = await call('style_get', {id});
      assert.ok(!style.isError, body(style));
      assert.equal(JSON.parse(body(style)).style.id, id);
    }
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

    // N4: Removing a non-optional package (even when vite/react/react-dom/tsx remain) triggers incomplete + setup repair.
    rmSync(join(freshEngine, 'node_modules/clsx'), {recursive: true, force: true});
    const docMissingPkg = JSON.parse(body(await call('doctor'))) as DoctorReport;
    assert.equal(docMissingPkg.required.node_modules.ok, false);
    assert.equal(docMissingPkg.required.node_modules.status, 'incomplete');
    assert.match(docMissingPkg.required.node_modules.detail, /clsx/);
    const repairMissing = await call('setup');
    assert.ok(!repairMissing.isError, body(repairMissing));
    assert.equal(JSON.parse(body(repairMissing)).skipped ?? false, false);
    assert.equal(readFileSync(npmCalls, 'utf8').trim().split('\n').length, 2, 'npm ci repaired missing package');

    // N4: Version mismatch against package-lock.json triggers incomplete + setup repair.
    writeFileSync(join(freshEngine, 'node_modules/react/package.json'), JSON.stringify({name: 'react', version: '0.0.1-stale'}));
    const docStaleVer = JSON.parse(body(await call('doctor'))) as DoctorReport;
    assert.equal(docStaleVer.required.node_modules.ok, false);
    assert.equal(docStaleVer.required.node_modules.status, 'incomplete');
    assert.match(docStaleVer.required.node_modules.detail, /react.*0\.0\.1-stale/);
    const repairStale = await call('setup');
    assert.ok(!repairStale.isError, body(repairStale));
    assert.equal(JSON.parse(body(repairStale)).skipped ?? false, false);
    assert.equal(readFileSync(npmCalls, 'utf8').trim().split('\n').length, 3, 'npm ci repaired stale version');
    const docRepaired = JSON.parse(body(await call('doctor'))) as DoctorReport;
    assert.equal(docRepaired.required.node_modules.ok, true);
    assert.equal(docRepaired.required.node_modules.status, 'ok');
  } finally {
    await client.close();
    rmSync(scratch, {recursive: true, force: true});
  }
});

test('checkNodeModules validates real checkout against package-lock.json quickly and allows absent optional deps (N4)', () => {
  const start = performance.now();
  const realCheck = checkNodeModules(ENGINE);
  const elapsedMs = performance.now() - start;
  assert.equal(realCheck.ok, true, realCheck.detail);
  assert.equal(realCheck.status, 'ok');
  assert.ok((realCheck.checked ?? 0) >= 150, `expected >=150 installed packages checked, got ${realCheck.checked}`);
  assert.ok(elapsedMs < 2000, `checkNodeModules should finish quickly, took ${elapsedMs.toFixed(1)} ms`);
});

test('checkNodeModules treats empty, array, or zero-package lockfiles as incomplete and setup does not skip them (L1)', {
  skip: process.platform === 'win32' ? 'POSIX script stubs are used' : false,
}, async () => {
  const scratch = realpathSync(mkdtempSync(join(tmpdir(), 'ff-lockfile-empty-')));
  const fakeBin = join(scratch, 'bin');
  const npmCalls = join(scratch, 'npm-calls');
  mkdirSync(fakeBin, {recursive: true});
  const fakeNpm = join(fakeBin, 'npm');
  writeFileSync(fakeNpm, `#!${process.execPath}
const fs = require('node:fs');
fs.appendFileSync(${JSON.stringify(npmCalls)}, process.argv.slice(2).join(' ') + '\\n');
process.stderr.write('fake npm ci invoked\\n');
process.exit(1);
`);
  chmodSync(fakeNpm, 0o755);

  const cases: {label: string; lock: unknown}[] = [
    {label: 'empty-object', lock: {lockfileVersion: 3, packages: {}}},
    {label: 'empty-array', lock: {lockfileVersion: 3, packages: []}},
    {label: 'root-only', lock: {lockfileVersion: 3, packages: {'': {name: 'frameforge-local', version: '0.1.0'}}}},
    {label: 'absent-optional-only', lock: {lockfileVersion: 3, packages: {'node_modules/opt-only': {version: '1.0.0', optional: true}}}},
  ];

  try {
    for (const item of cases) {
      const fakeEngine = join(scratch, item.label);
      makeMinimalEngine(fakeEngine);
      mkdirSync(join(fakeEngine, 'node_modules'), {recursive: true});
      writeFileSync(join(fakeEngine, 'package-lock.json'), JSON.stringify(item.lock));

      const check = checkNodeModules(fakeEngine);
      assert.equal(check.ok, false, `${item.label}: ok must be false`);
      assert.equal(check.status, 'incomplete', `${item.label}: status must be incomplete`);
      assert.match(check.fix ?? '', /npm ci/, `${item.label}: fix must recommend npm ci`);
    }

    // Verify MCP setup does not treat empty-object or empty-array lockfiles as already intact (skipped: true).
    let expectedCalls = 0;
    for (const label of ['empty-object', 'empty-array']) {
      const fakeEngine = join(scratch, label);
      const client = new Client({name: `l1-setup-${label}`, version: '0'});
      await client.connect(new StdioClientTransport({
        command: process.execPath,
        args: [join(fakeEngine, 'bin/frameforge.mjs'), 'mcp'],
        cwd: scratch,
        env: {...process.env, PATH: `${fakeBin}:${process.env.PATH}`} as Record<string, string>,
        stderr: 'pipe',
      }));
      try {
        const res = await client.callTool({name: 'setup', arguments: {}}) as Result;
        expectedCalls++;
        assert.equal(res.isError, true, `${label}: setup must attempt npm ci instead of skipping`);
        assert.doesNotMatch(body(res), /"skipped":\s*true/, `${label}: setup must not return skipped: true`);
        assert.match(body(res), /fake npm ci invoked/, `${label}: setup must invoke npm ci`);
      } finally {
        await client.close();
      }
    }
    const recorded = readFileSync(npmCalls, 'utf8').trim().split('\n');
    assert.deepEqual(recorded, Array(expectedCalls).fill('ci'));
  } finally {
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

  // Populate lockfile-matching node_modules + fake vite and render.mjs stubs so studio_start and render stay active while we test setup guards.
  populateLockfileNodeModules(fakeEngine);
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
  const engineGeneratedDir = join(ENGINE, 'public/assets/generated', slug);
  const projectDir = join(scratch, 'project');
  const projectGeneratedDir = join(projectDir, 'public/assets/generated', slug);
  mkdirSync(pipDir, {recursive: true});
  mkdirSync(join(projectDir, 'films', slug), {recursive: true});
  writeFileSync(join(projectDir, 'frameforge.json'), JSON.stringify({engine: ENGINE, films: 'films'}));
  writeFileSync(join(trapDir, 'vtracer.py'), 'raise ModuleNotFoundError("No module named \'vtracer\'")\n');
  writeFileSync(join(pipDir, '__init__.py'), '');
  writeFileSync(join(pipDir, '__main__.py'), `open(${JSON.stringify(pipCalled)}, 'w').write('called')\nraise SystemExit(99)\n`);
  const specPath = join(projectDir, 'films', slug, 'assets.json');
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
    assert.equal(existsSync(join(projectGeneratedDir, 'tile.png')), true, 'generated raster lands in project public/assets/generated');
    assert.equal(existsSync(engineGeneratedDir), false, 'engine public/assets/generated stays clean');
    const summary = JSON.parse(run.stdout.trim());
    assert.equal(summary.providers.tile, 'image-command');
    assert.match(summary.assets.tile, /tile\.png$/);
    assert.match(summary.fallbacks?.tile ?? '', new RegExp(`python3 -m pip install --user vtracer==${VTRACER_VERSION.replaceAll('.', '\\.')}`));
    assert.match(run.stderr, /vtracer unavailable/);
    assert.match(run.stderr, /python3 -m pip install --user vtracer==0\.6\.15/);
  } finally {
    rmSync(engineGeneratedDir, {recursive: true, force: true});
    rmSync(scratch, {recursive: true, force: true});
  }
});

test('docs align on 24 MCP tools, Chrome executionChecked note, and no automatic pip install of vtracer (N3, N5)', () => {
  const readme = readFileSync(join(ENGINE, 'README.md'), 'utf8');
  assert.match(readme, /24개 도구/);
  assert.doesNotMatch(readme, /23개 도구/);
  assert.doesNotMatch(readme, /22개 도구|25개 도구/);
  assert.doesNotMatch(readme, /20개 도구/);
  assert.doesNotMatch(readme, /art\.py가 `pip install/);
  const notices = readFileSync(join(ENGINE, 'THIRD_PARTY_NOTICES.md'), 'utf8');
  assert.doesNotMatch(notices, /art\.py가 vtracer .* 설치할 수/);
  const uninstall = readFileSync(join(ENGINE, 'docs/uninstall.md'), 'utf8');
  assert.doesNotMatch(uninstall, /art\.py가 설치했을 수 있는/);
  const security = readFileSync(join(ENGINE, 'SECURITY.md'), 'utf8');
  assert.doesNotMatch(security, /art\.py`는 vtracer가 없으면 `pip install/);
  assert.match(security, /pip install`을 자동 실행하지 않으며/);
  const install = readFileSync(join(ENGINE, 'docs/install.md'), 'utf8');
  assert.match(install, /executionChecked/);
  assert.match(install, /chrome\.ok/);
});

test('doc counts and inventories match live skills, MCP tools, prompts, agents and commands', async () => {
  const actualSkills = readdirSync(join(ENGINE, 'skills'), {withFileTypes: true})
    .filter(entry => entry.isDirectory() && existsSync(join(ENGINE, 'skills', entry.name, 'SKILL.md')))
    .map(entry => entry.name)
    .sort();
  const actualAgents = readdirSync(join(ENGINE, 'agents'), {withFileTypes: true})
    .filter(entry => entry.isFile() && entry.name.endsWith('.md'))
    .map(entry => entry.name.slice(0, -3))
    .sort();
  const actualCommands = readdirSync(join(ENGINE, 'commands'), {withFileTypes: true})
    .filter(entry => entry.isFile() && entry.name.endsWith('.md'))
    .map(entry => entry.name.slice(0, -3))
    .sort();

  const scratch = realpathSync(mkdtempSync(join(tmpdir(), 'ff-doc-inventory-')));
  const client = new Client({name: 'doc-inventory-test', version: '0'});
  let actualTools: string[] = [];
  let actualPrompts: string[] = [];
  try {
    await client.connect(new StdioClientTransport({
      command: process.execPath,
      args: [join(ENGINE, 'bin/frameforge.mjs'), 'mcp'],
      cwd: scratch,
      stderr: 'pipe',
    }));
    actualTools = (await client.listTools()).tools.map(tool => tool.name).sort();
    actualPrompts = (await client.listPrompts()).prompts.map(prompt => prompt.name).sort();
  } finally {
    await client.close();
    rmSync(scratch, {recursive: true, force: true});
  }

  const enWords = new Map<string, number>([
    ['one', 1], ['two', 2], ['three', 3], ['four', 4], ['five', 5],
    ['six', 6], ['seven', 7], ['eight', 8], ['nine', 9], ['ten', 10],
    ['eleven', 11], ['twelve', 12], ['thirteen', 13], ['fourteen', 14], ['fifteen', 15],
    ['sixteen', 16], ['seventeen', 17], ['eighteen', 18], ['nineteen', 19], ['twenty', 20],
    ['twenty-one', 21], ['twenty-two', 22], ['twenty-three', 23], ['twenty-four', 24], ['twenty-five', 25],
    ['twenty-six', 26], ['twenty-seven', 27], ['twenty-eight', 28], ['twenty-nine', 29], ['thirty', 30],
  ]);
  const koWords = new Map<string, number>([
    ['한', 1], ['하나', 1], ['두', 2], ['둘', 2], ['세', 3], ['셋', 3], ['네', 4], ['넷', 4],
    ['다섯', 5], ['여섯', 6], ['일곱', 7], ['여덟', 8], ['아홉', 9], ['열', 10],
    ['열한', 11], ['열하나', 11], ['열두', 12], ['열둘', 12], ['열세', 13], ['열셋', 13],
    ['열네', 14], ['열넷', 14], ['열다섯', 15], ['열여섯', 16], ['열일곱', 17], ['열여덟', 18], ['열아홉', 19],
    ['스무', 20], ['스물', 20], ['스물한', 21], ['스물두', 22], ['스물세', 23], ['스물네', 24],
    ['스물다섯', 25], ['스물여섯', 26], ['스물일곱', 27], ['스물여덟', 28], ['스물아홉', 29], ['서른', 30],
  ]);
  const parseCount = (raw: string): number | null => {
    const en = raw.trim().toLowerCase().replace(/\s+/g, '-');
    if (/^\d+$/.test(en)) return Number(en);
    if (enWords.has(en)) return enWords.get(en)!;
    const ko = raw.trim().replace(/\s+/g, '');
    return koWords.get(ko) ?? null;
  };

  const enNum = [...enWords.keys()].sort((a, b) => b.length - a.length).map(w => w.replace('-', '[- ]')).join('|');
  const koNum = [...koWords.keys()].sort((a, b) => b.length - a.length).map(w => w.replace(/^(열|스물|서른)(.+)$/, '$1\\s*$2')).join('|');
  const numKo = `(?:\\d+|${koNum})`;
  const numEn = `(?:\\d+|${enNum})`;

  const rules: {kind: string; expected: number; patterns: RegExp[]}[] = [
    {
      kind: 'skills',
      expected: actualSkills.length,
      patterns: [
        new RegExp(`(?:스킬|skills\\/frameforge-\\*\\x60?|frameforge-\\*\\s*폴더)\\s*(?:총\\s*)?(${numKo})\\s*개`, 'gi'),
        new RegExp(`(?<![\\d가-힣])(${numKo})\\s*개의?\\s*스킬`, 'gi'),
        new RegExp(`(?<![A-Za-z0-9_])(${numEn})\\s+(?:\\x60?skills\\/frameforge-\\*\\/?\\x60?|(?:frameforge\\s+)?skills\\b)`, 'gi'),
      ],
    },
    {
      kind: 'tools',
      expected: actualTools.length,
      patterns: [
        new RegExp(`(?:MCP\\s*)?도구\\s*(?:총\\s*)?(${numKo})\\s*개`, 'gi'),
        new RegExp(`(?<![\\d가-힣])(${numKo})\\s*개의?\\s*(?:MCP\\s*)?도구`, 'gi'),
        new RegExp(`(?<![A-Za-z0-9_])(${numEn})\\s+(?:MCP\\s+)?tools\\b`, 'gi'),
      ],
    },
    {
      kind: 'agents',
      expected: actualAgents.length,
      patterns: [
        new RegExp(`(?:서브에이전트|에이전트)\\s*(?:총\\s*)?(${numKo})\\s*(?:개|명)`, 'gi'),
        new RegExp(`(?<![\\d가-힣])(${numKo})\\s*(?:개|명)의?\\s*(?:서브에이전트|에이전트)`, 'gi'),
        new RegExp(`(?<![A-Za-z0-9_])(${numEn})\\s+(?:Frameforge\\s+)?sub-?agents\\b`, 'gi'),
      ],
    },
    {
      kind: 'commands',
      expected: actualCommands.length,
      patterns: [
        new RegExp(`(?:(?:슬래시\\s*)?명령어?|커맨드)\\s*(?:총\\s*)?(${numKo})\\s*개`, 'gi'),
        new RegExp(`(?<![\\d가-힣])(${numKo})\\s*개의?\\s*(?:(?:슬래시\\s*)?명령어?|커맨드)`, 'gi'),
        new RegExp(`(?<![A-Za-z0-9_])(${numEn})\\s+(?:slash\\s+)?commands\\b`, 'gi'),
      ],
    },
    {
      kind: 'prompts',
      expected: actualPrompts.length,
      patterns: [
        new RegExp(`프롬프트\\s*(?:총\\s*)?(${numKo})\\s*개`, 'gi'),
        new RegExp(`(?<![\\d가-힣])(${numKo})\\s*개의?\\s*프롬프트`, 'gi'),
        new RegExp(`(?<![A-Za-z0-9_])(${numEn})\\s+(?:MCP\\s+)?prompts\\b`, 'gi'),
      ],
    },
  ];

  const walk = (dir: string, exts: string[]): string[] => {
    if (!existsSync(dir)) return [];
    const out: string[] = [];
    for (const entry of readdirSync(dir, {withFileTypes: true})) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) out.push(...walk(full, exts));
      else if (exts.some(ext => entry.name.endsWith(ext))) out.push(full);
    }
    return out.sort();
  };

  const docFiles = [
    ...['README.md', 'AGENTS.md', 'CLAUDE.md', 'plugin.json', 'mcp.json', 'mcpb/manifest.json']
      .map(rel => join(ENGINE, rel))
      .filter(existsSync),
    ...readdirSync(join(ENGINE, 'docs')).filter(name => name.endsWith('.md')).sort().map(name => join(ENGINE, 'docs', name)),
    ...walk(join(ENGINE, 'skills'), ['.md']),
    ...walk(join(ENGINE, 'commands'), ['.md']),
    ...walk(join(ENGINE, 'agents'), ['.md']),
    ...walk(join(ENGINE, '.claude-plugin'), ['.json']),
    ...walk(join(ENGINE, '.codex-plugin'), ['.json']),
    ...walk(join(ENGINE, '.agents/plugins'), ['.json']),
  ];

  const mismatches: string[] = [];
  const hitCounts = new Map<string, number>();
  for (const file of docFiles) {
    const rel = relative(ENGINE, file);
    const lines = readFileSync(file, 'utf8').split('\n');
    for (let i = 0; i < lines.length; i++) {
      for (const rule of rules) {
        for (const pattern of rule.patterns) {
          pattern.lastIndex = 0;
          let match: RegExpExecArray | null;
          while ((match = pattern.exec(lines[i])) !== null) {
            hitCounts.set(rule.kind, (hitCounts.get(rule.kind) ?? 0) + 1);
            const found = parseCount(match[1]);
            if (found !== rule.expected) {
              mismatches.push(`${rel}:${i + 1} [${rule.kind}] "${match[0]}" says ${found}, actual is ${rule.expected}`);
            }
          }
        }
      }
    }
  }
  assert.ok((hitCounts.get('skills') ?? 0) >= 5, 'expected skill count statements across docs');
  assert.ok((hitCounts.get('tools') ?? 0) >= 2, 'expected MCP tool count statements across docs');
  assert.deepEqual(mismatches, [], `doc count mismatches:\n${mismatches.join('\n')}`);

  // Inventory lists match live skills, MCP tools, prompts, agents and commands
  const readme = readFileSync(join(ENGINE, 'README.md'), 'utf8');
  const readmeSkillListMatch = readme.match(/스킬\s+\d+개\(([^)]+)\)/);
  assert.ok(readmeSkillListMatch, 'README.md must list skills in parentheses after the count');
  const readmeSkills = [...readmeSkillListMatch[1].matchAll(/`([^`]+)`/g)]
    .map(m => (m[1].startsWith('-') ? `frameforge${m[1]}` : m[1]))
    .sort();
  assert.deepEqual(readmeSkills, actualSkills, 'README.md skill list must match skills/*/SKILL.md');

  const pluginMd = readFileSync(join(ENGINE, 'docs/plugin.md'), 'utf8');
  const pluginSkills = [...pluginMd.matchAll(/^\|\s*`(frameforge-[a-z0-9-]+)`\s*\|/gm)].map(m => m[1]).sort();
  assert.deepEqual(pluginSkills, actualSkills, 'docs/plugin.md skill table must match skills/*/SKILL.md');

  const pluginAgents = [...new Set([...pluginMd.matchAll(/`agents\/([a-z0-9-]+)\.md`/g)].map(m => m[1]))].sort();
  assert.deepEqual(pluginAgents, actualAgents, 'docs/plugin.md agent rows must match agents/*.md');

  const pluginCommandRow = pluginMd.split('\n').find(line => line.includes('`commands/'));
  assert.ok(pluginCommandRow, 'docs/plugin.md must list commands/*.md');
  const pluginCommands = [...pluginCommandRow.matchAll(/`\/frameforge:([a-z0-9-]+)`/g)].map(m => m[1]).sort();
  assert.deepEqual(pluginCommands, actualCommands, 'docs/plugin.md command row must match commands/*.md');

  const installMd = readFileSync(join(ENGINE, 'docs/install.md'), 'utf8');
  const installLines = installMd.split('\n');
  const toolTableStart = installLines.findIndex(line => line.startsWith('| 도구 | 하는 일 |'));
  assert.ok(toolTableStart >= 0, 'docs/install.md must have an MCP tools table');
  const installTools: string[] = [];
  for (let i = toolTableStart + 2; i < installLines.length && installLines[i].startsWith('|'); i++) {
    const firstCell = installLines[i].split('|')[1] ?? '';
    for (const m of firstCell.matchAll(/`([a-z0-9_]+)`/g)) installTools.push(m[1]);
  }
  assert.deepEqual(installTools.sort(), actualTools, 'docs/install.md MCP tools table must match tools/list');

  const readmeCommands = [...new Set([...readme.matchAll(/`\/frameforge:(?!frameforge-)([a-z0-9-]+)`/g)].map(m => m[1]))].sort();
  assert.deepEqual(readmeCommands, actualCommands, 'README.md slash commands must match commands/*.md');
  for (const agent of actualAgents) {
    assert.ok(readme.includes(`\`${agent}\``), `README.md must name agent ${agent}`);
    assert.ok(installMd.includes(`\`${agent}\``), `docs/install.md must name agent ${agent}`);
  }
  const installCommands = [...new Set([...installMd.matchAll(/^- `\/frameforge:(?!frameforge-)([a-z0-9-]+)\b/gm)].map(m => m[1]))].sort();
  assert.deepEqual(installCommands, actualCommands, 'docs/install.md Claude Code commands must match commands/*.md');

  const mcpb = JSON.parse(readFileSync(join(ENGINE, 'mcpb/manifest.json'), 'utf8')) as {
    tools: {name: string}[];
    prompts: {name: string}[];
  };
  assert.deepEqual(mcpb.tools.map(tool => tool.name).sort(), actualTools, 'mcpb/manifest.json tools must match tools/list');
  assert.deepEqual(mcpb.prompts.map(prompt => prompt.name).sort(), actualPrompts, 'mcpb/manifest.json prompts must match prompts/list');

  const makerRaw = readFileSync(join(ENGINE, 'agents/frameforge-maker.md'), 'utf8');
  const makerToolsLine = makerRaw.match(/^tools:\s*(.+)$/m);
  assert.ok(makerToolsLine, 'agents/frameforge-maker.md must declare tools frontmatter');
  const makerMcpTools = makerToolsLine[1]
    .split(',')
    .map(item => item.trim())
    .filter(item => item.startsWith('mcp__plugin_frameforge_frameforge__'))
    .map(item => item.slice('mcp__plugin_frameforge_frameforge__'.length))
    .sort();
  assert.deepEqual(makerMcpTools, actualTools, 'agents/frameforge-maker.md MCP tools must match tools/list');
});
