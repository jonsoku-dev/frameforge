import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {ENGINE} from '../bin/frameforge.mjs';
import {rejectEngineGeneratedMedia} from '../scripts/audio-guard.mjs';

const CLI = join(ENGINE, 'bin/frameforge.mjs');

test('raster-sheet cuts alpha, compares poses, and preserves project boundaries', t => {
  const root = mkdtempSync(join(tmpdir(), 'ff-raster-sheet-'));
  t.after(() => rmSync(root, {recursive: true, force: true}));
  const cwd = join(root, 'project');
  const init = (...args: string[]) => spawnSync(process.execPath, [CLI, ...args], {cwd: root, encoding: 'utf8'});
  assert.equal(init('init', 'project').status, 0);
  const ffmpeg = process.env.FFMPEG_PATH || 'ffmpeg';
  const width = 24, height = 12;
  const input = Buffer.alloc(width * height * 4);
  for (const left of [2, 14]) {
    for (let y = 3; y < 9; y++) {
      for (let x = left; x < left + 6; x++) input.set([255, 180, 50, 255], (y * width + x) * 4);
    }
  }
  const png = spawnSync(ffmpeg, ['-v', 'error', '-f', 'rawvideo', '-pixel_format', 'rgba', '-s', '24x12',
    '-i', 'pipe:0', '-frames:v', '1', '-f', 'image2pipe', '-c:v', 'png', 'pipe:1'], {input});
  assert.equal(png.status, 0, png.stderr.toString());
  writeFileSync(join(cwd, 'sheet.png'), png.stdout);
  writeFileSync(join(root, 'outside.png'), png.stdout);
  symlinkSync(join(root, 'outside.png'), join(cwd, 'linked.png'));
  const sheet = (...args: string[]) => spawnSync(process.execPath, [CLI, 'raster-sheet', ...args], {cwd, encoding: 'utf8'});
  const folder = join(cwd, 'public/assets/host/review');
  const output = sheet('sheet.png', 'review', '--grid', '2x1', '--background', 'sheet.png', '--padding', '0');
  assert.equal(output.status, 0, output.stderr);
  const {pieces, similar, sha256} = JSON.parse(readFileSync(join(folder, 'sheet.json'), 'utf8'));
  assert.match(sha256, /^[0-9a-f]{64}$/);
  assert.deepEqual(pieces, [
    {file: 'piece-01.png', x: 2, y: 3, width: 6, height: 6, pivot: {x: 3, y: 3}},
    {file: 'piece-02.png', x: 14, y: 3, width: 6, height: 6, pivot: {x: 3, y: 3}},
  ]);
  assert.deepEqual(similar, [{pieces: [1, 2], difference: 0}]);
  assert.ok(existsSync(join(folder, 'preview.png')));
  const islands = sheet('sheet.png', 'automatic', '--padding', '0');
  assert.equal(islands.status, 0, islands.stderr);
  assert.deepEqual(JSON.parse(islands.stdout).pieces, pieces);

  assert.match(sheet('sheet.png', 'review').stderr, /already exists/);
  assert.match(sheet('../outside.png', 'escape').stderr, /project-relative PNG/);
  assert.match(sheet('linked.png', 'escape').stderr, /inside the project/);
  assert.match(sheet('sheet.png', '../escape').stderr, /relative host folder/);
  symlinkSync(root, join(cwd, 'public/assets/host/redirect'), 'dir');
  assert.match(sheet('sheet.png', 'redirect/out').stderr, /symlink|stay within/);
  assert.ok(!existsSync(join(root, 'out')));
  assert.throws(() => rejectEngineGeneratedMedia(ENGINE, join(ENGINE, 'public/assets/host/raster.png'), cwd),
    /External project access to engine public\/assets\/host\//);
});

test('parented sprites and a lazy large raster decode before repeated capture', {timeout: 60000}, t => {
  const root = mkdtempSync(join(tmpdir(), 'ff-raster-render-'));
  t.after(() => rmSync(root, {recursive: true, force: true}));
  const run = (...args: string[]) => spawnSync(process.execPath, [CLI, ...args], {
    cwd: root, encoding: 'utf8', timeout: 50000,
    env: {...process.env, FRAMEFORGE_PORT: process.env.FRAMEFORGE_PORT ?? '4457'},
  });
  assert.equal(run('init', '.').status, 0);
  const raster = (name: string, src: string) => {
    const result = spawnSync(process.env.FFMPEG_PATH || 'ffmpeg', ['-v', 'error', '-f', 'lavfi',
      '-i', src, '-frames:v', '1', join(root, 'public', name)], {encoding: 'utf8'});
    assert.equal(result.status, 0, result.stderr);
  };
  mkdirSync(join(root, 'public'));
  raster('large.png', 'testsrc2=size=1536x1024,format=rgb24');
  raster('dot.png', 'color=c=red:size=32x32,format=rgb24');
  writeFileSync(join(root, 'public/lazy.png'), readFileSync(join(root, 'public/large.png')));
  writeFileSync(join(root, 'entry.tsx'), `
    import {Composition, Img, Sprite, SpritePoses, useCurrentFrame, registerRoot, staticFile} from 'frameforge';
    const large = staticFile('large.png');
    const dot = {src:staticFile('dot.png'),width:32,height:32};
    const Picture = () => {
      const frame = useCurrentFrame();
      return <>
        <Img src={staticFile('lazy.png')} loading="lazy" style={{position:'absolute',left:-60000}}/>
        <Sprite x={960} y={540} rotation={-6 + frame} image={{src:large,width:1911,height:1080}}>
          <SpritePoses x={180} y={120} poses={[{...dot,frames:1,baseline:30},{...dot,height:68,centerX:11,frames:2}]}/>
        </Sprite>
      </>;
    };
    registerRoot(()=><Composition id="SpriteDecode" component={Picture} fps={30} durationInFrames={3} width={1920} height={1080}/>);
  `);
  const rendered = run('render', 'entry.tsx', 'SpriteDecode', 'renders/', '--check-idempotent');
  assert.equal(rendered.status, 0, rendered.stderr);
  assert.match(rendered.stdout, /"idempotent": true,\s*"idempotentFrames": \[\s*0,\s*1,\s*2\s*\]/);
  assert.notDeepEqual(readFileSync(join(root, 'renders/00000.png')), readFileSync(join(root, 'renders/00002.png')));
});
