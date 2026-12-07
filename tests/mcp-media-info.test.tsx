import assert from 'node:assert/strict';
import test from 'node:test';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {chmodSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, symlinkSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {ENGINE} from '../bin/frameforge.mjs';

type Result = {content: {type: string; text?: string}[]; isError?: boolean};
const body = (result: Result) => result.content.map(item => item.text ?? '').join('\n');

type MediaInfoReport = {
  source: {path: string; sha256: string; bytes: number; durationSeconds: number | null};
  video: {codec: string | null; width: number | null; height: number | null; frames: number | null; averageFrameRate: string | null; durationSeconds: number | null} | null;
  audio: {
    present: boolean;
    codec: string | null;
    channels: number | null;
    channelLayout: string | null;
    sampleRate: number | null;
    frames: number | null;
    durationSeconds: number | null;
    loudness: {integratedLufs: number | null; truePeakDbtp: number | null; meanVolumeDb: number | null; maxVolumeDb: number | null; samples: number | null} | null;
    silence: {thresholdDb: number; minDurationSeconds: number; segments: {startSeconds: number; endSeconds: number | null; durationSeconds: number | null}[]} | null;
  };
  observation: string;
};

test('MCP media_info reports stream metadata, loudness, silence, and rejects escapes/symlinks', {timeout: 90000, skip: process.platform === 'win32'}, async () => {
  const scratch = realpathSync(mkdtempSync(join(tmpdir(), 'ff-mcp-media-info-')));
  const project = join(scratch, 'project');
  const temporary = join(scratch, 'tmp');
  mkdirSync(temporary);
  const client = new Client({name: 'mcp-media-info-test', version: '0'});
  try {
    mkdirSync(project);
    writeFileSync(join(project, 'frameforge.json'), JSON.stringify({engine: ENGINE, films: 'films'}));

    const withAudio = join(project, 'with-audio.mp4');
    const mkWithAudio = spawnSync('ffmpeg', [
      '-v', 'error',
      '-f', 'lavfi', '-i', 'color=c=navy:s=160x90:r=10:d=2',
      '-f', 'lavfi', '-i', 'sine=f=440:r=48000:d=1',
      '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=mono:d=1',
      '-filter_complex', '[1:a][2:a]concat=n=2:v=0:a=1,aformat=channel_layouts=stereo[aout]',
      '-map', '0:v:0', '-map', '[aout]',
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p',
      '-c:a', 'aac', '-ar', '48000', '-ac', '2',
      '-shortest', withAudio,
    ], {encoding: 'utf8'});
    assert.equal(mkWithAudio.status, 0, mkWithAudio.stderr);

    const noAudio = join(project, 'no-audio.mp4');
    const mkNoAudio = spawnSync('ffmpeg', [
      '-v', 'error',
      '-f', 'lavfi', '-i', 'color=c=red:s=128x72:r=10:d=1',
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', noAudio,
    ], {encoding: 'utf8'});
    assert.equal(mkNoAudio.status, 0, mkNoAudio.stderr);

    // Direct ffprobe + ffmpeg volumedetect ground truth
    const directProbe = JSON.parse(spawnSync('ffprobe', ['-v', 'error', '-show_format', '-show_streams', '-of', 'json', withAudio], {encoding: 'utf8'}).stdout) as {
      streams: {codec_type: string; codec_name: string; width?: number; height?: number; nb_frames?: string; channels?: number; sample_rate?: string}[];
    };
    const directVol = spawnSync('ffmpeg', ['-hide_banner', '-nostdin', '-i', withAudio, '-map', '0:a:0', '-vn', '-af', 'volumedetect', '-f', 'null', '-'], {encoding: 'utf8'}).stderr;
    const directMean = Number(/mean_volume:\s*([-+\d.]+)\s*dB/.exec(directVol)![1]);
    const directMax = Number(/max_volume:\s*([-+\d.]+)\s*dB/.exec(directVol)![1]);

    const directEbu = spawnSync('ffmpeg', ['-hide_banner', '-nostdin', '-i', withAudio, '-map', '0:a:0', '-vn', '-af', 'ebur128=peak=true:framelog=verbose', '-f', 'null', '-'], {encoding: 'utf8'}).stderr;
    const directLufs = Number(/Integrated loudness:\s*I:\s*([+-]?[\d.]+) LUFS/.exec(directEbu)![1]);
    const directPeak = Number(/True peak:\s*Peak:\s*([+-]?[\d.]+) dBFS/.exec(directEbu)![1]);

    await client.connect(new StdioClientTransport({
      command: process.execPath, args: [join(ENGINE, 'bin/frameforge.mjs'), 'mcp', '--project', project], cwd: scratch,
      env: {...process.env, TMPDIR: temporary} as Record<string, string>, stderr: 'pipe',
    }));
    const call = (name: string, args: Record<string, unknown>) => client.callTool({name, arguments: args}) as Promise<Result>;

    const audioRes = await call('media_info', {video: withAudio});
    assert.ok(!audioRes.isError, body(audioRes));
    const audioInfo = JSON.parse(body(audioRes)) as MediaInfoReport;
    const expectedHash = createHash('sha256').update(readFileSync(withAudio)).digest('hex');
    const directV = directProbe.streams.find(s => s.codec_type === 'video')!;
    const directA = directProbe.streams.find(s => s.codec_type === 'audio')!;
    assert.equal(audioInfo.source.path, withAudio);
    assert.equal(audioInfo.source.sha256, expectedHash);
    assert.equal(audioInfo.video?.codec, directV.codec_name);
    assert.equal(audioInfo.video?.width, directV.width);
    assert.equal(audioInfo.video?.height, directV.height);
    assert.equal(audioInfo.video?.frames, Number(directV.nb_frames));
    assert.equal(audioInfo.audio.present, true);
    assert.equal(audioInfo.audio.codec, directA.codec_name);
    assert.equal(audioInfo.audio.channels, directA.channels);
    assert.equal(audioInfo.audio.sampleRate, Number(directA.sample_rate));
    assert.equal(audioInfo.audio.loudness?.integratedLufs, directLufs);
    assert.equal(audioInfo.audio.loudness?.truePeakDbtp, directPeak);
    assert.equal(audioInfo.audio.loudness?.meanVolumeDb, directMean);
    assert.equal(audioInfo.audio.loudness?.maxVolumeDb, directMax);
    assert.ok((audioInfo.audio.loudness?.samples ?? 0) > 0);
    assert.ok((audioInfo.audio.silence?.segments.length ?? 0) >= 1, 'trailing 1s silence segment detected');
    assert.match(audioInfo.observation, /does not establish musical mood, rhythm/i);

    const silentRes = await call('media_info', {video: 'no-audio.mp4'});
    assert.ok(!silentRes.isError, body(silentRes));
    const silentInfo = JSON.parse(body(silentRes)) as MediaInfoReport;
    assert.equal(silentInfo.source.sha256, createHash('sha256').update(readFileSync(noAudio)).digest('hex'));
    assert.equal(silentInfo.video?.width, 128);
    assert.equal(silentInfo.video?.height, 72);
    assert.equal(silentInfo.video?.frames, 10);
    assert.equal(silentInfo.audio.present, false);
    assert.equal(silentInfo.audio.codec, null);
    assert.equal(silentInfo.audio.loudness, null);
    assert.equal(silentInfo.audio.silence, null);

    // Path validation & symlink protections shared with video_frames
    const outside = join(scratch, 'outside.mp4');
    writeFileSync(outside, readFileSync(noAudio));
    symlinkSync(outside, join(project, 'linked.mp4'));
    symlinkSync(scratch, join(project, 'linked-dir'));
    symlinkSync(project, join(project, 'back-to-root'));
    const fifo = join(project, 'pipe.mp4');
    assert.equal(spawnSync('mkfifo', [fifo]).status, 0);
    writeFileSync(join(project, 'notes.txt'), 'not an mp4');

    for (const invalid of [outside, '../outside.mp4', 'linked.mp4', 'linked-dir/outside.mp4', 'back-to-root/no-audio.mp4', 'pipe.mp4', 'notes.txt']) {
      const refused = await call('media_info', {video: invalid});
      assert.equal(refused.isError, true, `rejects ${invalid}`);
    }
    for (const invalid of ['linked-dir/../no-audio.mp4', `${project}/linked-dir/../no-audio.mp4`]) {
      const refused = await call('media_info', {video: invalid});
      assert.equal(refused.isError, true, `rejects traversal ${invalid}`);
      assert.match(body(refused), /must not contain \.\./);
    }
    assert.deepEqual(readdirSync(temporary).filter(name => name.startsWith('frameforge-media-info-')), [], 'cleans temp directory');
  } finally {
    await client.close();
    rmSync(scratch, {recursive: true, force: true});
  }
});

test('MCP media_info rejects replacement of project root during inspection', {timeout: 30000, skip: process.platform === 'win32'}, async () => {
  const scratch = realpathSync(mkdtempSync(join(tmpdir(), 'ff-mcp-media-race-')));
  const project = join(scratch, 'project');
  const moved = join(scratch, 'project-moved');
  const replacement = join(scratch, 'replacement.mp4');
  const wrapper = join(scratch, 'swap-root-ffprobe');
  const client = new Client({name: 'mcp-media-race-test', version: '0'});
  try {
    mkdirSync(project);
    writeFileSync(join(project, 'frameforge.json'), JSON.stringify({engine: ENGINE, films: 'films'}));
    for (const [file, color] of [[join(project, 'saved.mp4'), 'red'], [replacement, 'blue']]) {
      const encoded = spawnSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', `color=c=${color}:s=64x64:r=4`, '-t', '1', '-pix_fmt', 'yuv420p', file!], {encoding: 'utf8'});
      assert.equal(encoded.status, 0, encoded.stderr);
    }
    writeFileSync(wrapper, `#!/usr/bin/env python3\nimport os, shutil, sys\nos.rename(${JSON.stringify(project)}, ${JSON.stringify(moved)})\nos.mkdir(${JSON.stringify(project)})\nshutil.copy2(${JSON.stringify(replacement)}, os.path.join(${JSON.stringify(project)}, 'saved.mp4'))\nos.execvp('ffprobe', ['ffprobe', *sys.argv[1:]])\n`);
    chmodSync(wrapper, 0o755);
    await client.connect(new StdioClientTransport({
      command: process.execPath, args: [join(ENGINE, 'bin/frameforge.mjs'), 'mcp', '--project', project], cwd: scratch,
      env: {...process.env, FFPROBE_PATH: wrapper} as Record<string, string>, stderr: 'pipe',
    }));
    const result = await client.callTool({name: 'media_info', arguments: {video: 'saved.mp4'}}) as Result;
    assert.equal(result.isError, true, body(result));
    assert.match(body(result), /project root changed during inspection/);
  } finally {
    await client.close();
    rmSync(scratch, {recursive: true, force: true});
  }
});
