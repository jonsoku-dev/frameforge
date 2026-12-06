import assert from 'node:assert/strict';
import test from 'node:test';
import {spawnSync} from 'node:child_process';
import {copyFileSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {ENGINE} from '../bin/frameforge.mjs';

type Result = {content: {type: string; text?: string}[]; isError?: boolean};
const body = (result: Result) => result.content.map(item => item.text ?? '').join('\n');

test('MCP check separates all-pass, advisories, intentional skips and failures', {timeout: 90000}, async t => {
  const scratch = realpathSync(mkdtempSync(join(tmpdir(), 'ff-mcp-check-status-')));
  const project = join(scratch, 'project');
  const folder = join(project, 'films', 'check');
  const video = join(project, 'video.mp4');
  const sidecar = `${video}.motion.json`;
  const prompt = join(folder, 'prompt.md');
  const fixture = (name: string) => JSON.parse(readFileSync(join(ENGINE, 'tests/fixtures/seams', `${name}.motion.json`), 'utf8'));
  const client = new Client({name: 'mcp-check-status-test', version: '0'});
  try {
    mkdirSync(folder, {recursive: true});
    writeFileSync(join(project, 'frameforge.json'), JSON.stringify({engine: ENGINE, films: 'films'}));
    writeFileSync(join(folder, 'entry.tsx'), readFileSync(join(ENGINE, 'tests/fixtures/brief/entry.tsx')));
    const encoded = spawnSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'testsrc2=size=320x180:rate=30', '-t', '2', '-pix_fmt', 'yuv420p', '-y', video], {encoding: 'utf8'});
    assert.equal(encoded.status, 0, encoded.stderr);
    await client.connect(new StdioClientTransport({command: process.execPath, args: [join(ENGINE, 'bin/frameforge.mjs'), 'mcp', '--project', project], stderr: 'pipe'}));
    const legacy = fixture('clean');
    const clean = {...legacy, audit: []};
    const check = async (motion: unknown, cuts: string) => {
      writeFileSync(sidecar, JSON.stringify(motion));
      writeFileSync(prompt, cuts);
      const result = await client.callTool({name: 'check', arguments: {video, slug: 'check'}}) as Result;
      return {result, value: JSON.parse(body(result)) as {pass: boolean; noFailures: boolean; rows: {check: string; status: string; detail: string}[]}};
    };
    const allPass = await check(clean, 'Cuts: 30\n');
    assert.equal(allPass.result.isError, false);
    assert.equal(allPass.value.pass, true);
    assert.equal(allPass.value.noFailures, true);
    assert.ok(allPass.value.rows.every(row => row.status === 'PASS'));

    const unaudited = await check(legacy, 'Cuts: 30\n');
    assert.equal(unaudited.value.pass, false);
    assert.equal(unaudited.value.noFailures, true);
    assert.deepEqual(unaudited.value.rows.find(row => row.check === 'text-clip'), {
      check: 'text-clip', status: 'SKIP', detail: 'Motion sidecar has no text-clip audit; text clipping was not measured.',
    });

    const warn = await check({...clean, samples: [], audit: [{
      code: 'allowed_text_clipped', frameRanges: [[0, 0], [2, 2], [4, 4], [6, 6], [8, 8], [59, 59]],
      message: '"LABEL" left: allowed clipping at frames 0, 2, 4, 6, 8, 59; final frame 59: clipped',
    }]}, 'Cuts: 30\n');
    assert.equal(warn.result.isError, false);
    assert.equal(warn.value.pass, false);
    assert.equal(warn.value.noFailures, true);
    assert.equal(warn.value.rows.find(row => row.check === 'seam-check')?.status, 'INFO');
    assert.deepEqual(warn.value.rows.find(row => row.check === 'text-clip'), {
      check: 'text-clip', status: 'INFO', detail: '"LABEL" left: allowed clipping at frames 0, 2, 4, 6, 8 (6 ranges total); final frame 59: clipped',
    });

    const unmarked = await check({...clean, audit: [{
      code: 'text_clipped', message: '"LABEL" left: unmarked clipping at frames 59; final frame 59: clipped',
    }]}, 'Cuts: 30\n');
    assert.equal(unmarked.result.isError, true);
    assert.equal(unmarked.value.noFailures, false);
    assert.deepEqual(unmarked.value.rows.find(row => row.check === 'text-clip'), {
      check: 'text-clip', status: 'FAIL', detail: '"LABEL" left: unmarked clipping at frames 59; final frame 59: clipped',
    });

    const noCuts = await check({...clean, samples: []}, 'Cuts: none\n');
    assert.equal(noCuts.result.isError, false);
    assert.equal(noCuts.value.pass, false, 'an intentional no-cuts skip is not a measured pass');
    assert.equal(noCuts.value.noFailures, true);
    assert.deepEqual(noCuts.value.rows.find(row => row.check === 'seam-check'), {check: 'seam-check', status: 'SKIP', detail: 'Cuts: none'});

    const mirrored = await check(fixture('mirrored'), 'Cuts: 30\n');
    assert.equal(mirrored.value.rows.find(row => row.check === 'seam-check')?.status, 'INFO');
    assert.equal(mirrored.value.noFailures, true);

    const failed = await check({...clean, audioExpected: true}, 'Cuts: 30\n');
    assert.equal(failed.result.isError, true);
    assert.equal(failed.value.pass, false);
    assert.equal(failed.value.noFailures, false);
    assert.equal(failed.value.rows.find(row => row.check === 'audio')?.status, 'FAIL');

    rmSync(sidecar);
    const missing = await client.callTool({name: 'check', arguments: {video, slug: 'check'}}) as Result;
    const skipped = JSON.parse(body(missing));
    assert.equal(skipped.noFailures, true);
    assert.equal(skipped.pass, false);
    for (const name of ['seam-check', 'audio']) {
      const row = skipped.rows.find((row: {check: string}) => row.check === name);
      assert.equal(row?.status, 'SKIP');
      assert.match(row?.detail ?? '', /video\.mp4\.motion\.json 없음/);
    }
    assert.deepEqual(skipped.rows.find((row: {check: string}) => row.check === 'text-clip'), {
      check: 'text-clip', status: 'SKIP', detail: 'No video.mp4.motion.json sidecar; text clipping was not measured.',
    });

    await t.test('MCP check keeps legacy path resolution on win32', async () => {
      const windows = new Client({name: 'mcp-check-win32-test', version: '0'});
      const preload = `data:text/javascript,${encodeURIComponent("Object.defineProperty(process, 'platform', {value: 'win32'});")}`;
      try {
        await windows.connect(new StdioClientTransport({command: process.execPath, args: ['--import', preload, join(ENGINE, 'bin/frameforge.mjs'), 'mcp', '--project', project], stderr: 'pipe'}));
        const result = await windows.callTool({name: 'check', arguments: {video: 'films/../video.mp4', slug: 'check'}});
        assert.deepEqual(result, missing);
      } finally {
        await windows.close();
      }
    });

    if (process.platform === 'win32') return;

    const alias = join(scratch, 'alias');
    const outside = join(scratch, 'outside.mp4');
    symlinkSync(project, alias);
    copyFileSync(video, outside);
    symlinkSync(outside, join(project, 'linked.mp4'));
    symlinkSync(scratch, join(project, 'linked-dir'));
    const checkVideo = (path: string) => client.callTool({name: 'check', arguments: {video: path, slug: 'check'}}) as Promise<Result>;
    const aliased = await checkVideo(join(alias, 'video.mp4'));
    assert.equal(aliased.isError, false, body(aliased));
    assert.equal(body(aliased), body(missing));
    for (const [invalid, diagnostic] of [
      [outside, /inside the project/],
      [`${alias}/films/../video.mp4`, /must not contain \.\./],
      ['linked.mp4', /without following symlinks/],
      ['linked-dir/outside.mp4', /without following symlinks/],
    ] as const) {
      const refused = await checkVideo(invalid);
      assert.equal(refused.isError, true, invalid);
      assert.match(body(refused), diagnostic);
    }
  } finally {
    await client.close();
    rmSync(scratch, {recursive: true, force: true});
  }
});
