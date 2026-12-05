import assert from 'node:assert/strict';
import test from 'node:test';
import {randomBytes} from 'node:crypto';
import {spawn} from 'node:child_process';
import {mkdirSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {createServer} from 'node:net';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';

const engine = resolve(import.meta.dirname, '..');
const pause = (ms: number) => new Promise(resolvePause => setTimeout(resolvePause, ms));

async function availablePort(): Promise<number> {
  const server = createServer();
  await new Promise<void>((resolveListen, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolveListen); });
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('No loopback port');
  await new Promise<void>((resolveClose, reject) => server.close(error => error ? reject(error) : resolveClose()));
  return address.port;
}

test('snapshot Vite mode serves existing generated assets but never runs their generators', {timeout: 60000}, async () => {
  const root = mkdtempSync(join(tmpdir(), 'frameforge-snapshot-vite-'));
  const slug = `snapshot${randomBytes(8).toString('hex')}`;
  const film = join(root, 'films', slug);
  const sharedImages = join(engine, 'public/assets/generated', slug);
  const projectImages = join(root, 'public/assets/generated', slug);
  const sharedAudio = join(engine, 'public/audio/generated', slug);
  const projectAudio = join(root, 'public/audio/generated', slug);
  mkdirSync(film, {recursive: true});
  mkdirSync(sharedImages, {recursive: true});
  mkdirSync(projectImages, {recursive: true});
  mkdirSync(sharedAudio, {recursive: true});
  mkdirSync(projectAudio, {recursive: true});
  writeFileSync(join(root, 'frameforge.json'), JSON.stringify({engine, films: 'films'}));
  // Invalid JSON fails before any provider lookup; default-mode logs prove each generator was attempted.
  writeFileSync(join(film, 'assets.json'), '{');
  writeFileSync(join(film, 'narration.json'), '{');
  writeFileSync(join(sharedImages, 'existing.svg'), '<svg xmlns="http://www.w3.org/2000/svg"><title>engine</title></svg>');
  writeFileSync(join(sharedImages, 'shared-only.svg'), '<svg xmlns="http://www.w3.org/2000/svg"><title>engine-only</title></svg>');
  writeFileSync(join(projectImages, 'existing.svg'), '<svg xmlns="http://www.w3.org/2000/svg"/>');
  writeFileSync(join(sharedAudio, 'existing.wav'), 'engine shared audio');
  writeFileSync(join(sharedAudio, 'shared-only.wav'), 'engine shared audio');
  writeFileSync(join(projectAudio, 'existing.wav'), 'project audio');

  try {
    for (const snapshot of [true, false]) {
      const port = await availablePort();
      const child = spawn(process.execPath, [join(engine, 'node_modules/vite/bin/vite.js'), '--host', '127.0.0.1', '--port', String(port), '--strictPort'], {
        cwd: engine, env: {...process.env, FRAMEFORGE_PROJECT: root, FRAMEFORGE_SNAPSHOT_NO_GENERATE: snapshot ? '1' : '0'}, stdio: ['ignore', 'pipe', 'pipe'],
      });
      let logs = '';
      child.stdout.on('data', chunk => { logs += String(chunk); });
      child.stderr.on('data', chunk => { logs += String(chunk); });
      const base = `http://127.0.0.1:${port}`;
      const get = (path: string) => fetch(`${base}${path}`);
      try {
        let ready = false;
        for (let tries = 0; tries < 200 && !ready; tries++) {
          if (child.exitCode !== null) throw new Error(`Vite exited: ${logs}`);
          try { await get('/'); ready = true; } catch { await pause(50); }
        }
        assert.ok(ready, `Vite did not start: ${logs}`);
        assert.equal(await (await get(`/assets/generated/${slug}/existing.svg`)).text(), '<svg xmlns="http://www.w3.org/2000/svg"/>');
        const sharedOnlySvg = await get(`/assets/generated/${slug}/shared-only.svg`);
        assert.equal(sharedOnlySvg.status, 404, 'engine-only generated asset is never served to outside projects');
        assert.doesNotMatch(await sharedOnlySvg.text(), /engine-only/);
        assert.equal(await (await get(`/audio/generated/${slug}/existing.wav`)).text(), 'project audio', 'project-local generated audio wins over engine shared audio');
        const sharedOnly = await get(`/audio/generated/${slug}/shared-only.wav`);
        assert.doesNotMatch(await sharedOnly.text(), /engine shared audio/, 'engine shared audio is never served to outside projects');
        const missingArt = await get(`/assets/generated/${slug}/missing.svg`);
        const missingAudio = await get(`/audio/generated/${slug}/voice.wav`);
        if (snapshot) {
          assert.equal(missingArt.status, 404);
          assert.match(await missingArt.text(), /Snapshot render requires existing asset/);
          assert.equal(missingAudio.status, 404);
          assert.match(await missingAudio.text(), /Snapshot render requires existing audio/);
          assert.equal(sharedOnly.status, 404);
          assert.doesNotMatch(logs, /\[(art|voice)\]/);
        } else {
          for (let tries = 0; tries < 40 && (!logs.includes(`[art] ${slug}`) || !logs.includes(`[voice] ${slug}`)); tries++) await pause(50);
          assert.match(logs, new RegExp(`\\[art\\] ${slug}`));
          assert.match(logs, new RegExp(`\\[voice\\] ${slug}`));
          assert.equal(sharedOnly.status, 403);
          assert.equal(missingAudio.status, 403);
        }
      } finally {
        child.kill('SIGTERM');
        await new Promise<void>(resolveExit => { if (child.exitCode !== null || child.signalCode !== null) resolveExit(); else child.once('exit', () => resolveExit()); });
      }
    }
  } finally {
    rmSync(root, {recursive: true, force: true});
    rmSync(sharedImages, {recursive: true, force: true});
    rmSync(sharedAudio, {recursive: true, force: true});
  }
});
