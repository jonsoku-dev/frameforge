import assert from 'node:assert/strict';
import {spawn, spawnSync} from 'node:child_process';
import {createHash, randomBytes} from 'node:crypto';
import {existsSync, linkSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync} from 'node:fs';
import {request as httpRequest} from 'node:http';
import {createServer} from 'node:net';
import {tmpdir} from 'node:os';
import {basename, join, resolve} from 'node:path';
import test from 'node:test';
// @ts-expect-error the renderer is plain ESM without types
import {encodeArgs} from '../scripts/render.mjs';
import {externalProject, hasSymlinkEscape, isWithinEntity, projectPublicMedia, projectRoot, rejectSharedAudio, sameEntity, viteFsPath} from '../scripts/audio-guard.mjs';

const engine = resolve(import.meta.dirname, '..');
const pause = (ms: number) => new Promise(done => setTimeout(done, ms));
const hash = (path: string) => createHash('sha256').update(readFileSync(path)).digest('hex');
const rawReq = (port: number, path: string, options: {method?: string; headers?: Record<string, string>} = {}) => new Promise<{status: number; body: string}>((done, fail) => {
  const req = httpRequest({host: '127.0.0.1', port, path, method: options.method ?? 'GET', headers: options.headers}, res => {
    const chunks: Buffer[] = [];
    res.on('data', chunk => chunks.push(Buffer.from(chunk)));
    res.on('end', () => done({status: res.statusCode ?? 0, body: Buffer.concat(chunks).toString('utf8')}));
  });
  req.on('error', fail);
  req.end();
});
function detectFsTraits(dir: string) {
  const caseProbe = join(dir, 'case-probe-a');
  writeFileSync(caseProbe, 'x');
  const caseInsensitive = existsSync(join(dir, 'CASE-PROBE-A')) && sameEntity(caseProbe, join(dir, 'CASE-PROBE-A'));
  const nfcProbe = join(dir, 'caf\u00e9-probe');
  writeFileSync(nfcProbe, 'x');
  const nfdProbe = join(dir, 'cafe\u0301-probe');
  const nfdEquivalent = existsSync(nfdProbe) && sameEntity(nfcProbe, nfdProbe);
  rmSync(caseProbe, {force: true});
  rmSync(nfcProbe, {force: true});
  return {caseInsensitive, nfdEquivalent};
}

test('Vite absolute paths retain POSIX roots and Windows drive letters', () => {
  assert.equal(viteFsPath('/@fs/Users/example/audio.wav'), '/Users/example/audio.wav');
  assert.equal(viteFsPath('/@fs/C:/example/audio.wav'), 'C:/example/audio.wav');
  assert.equal(viteFsPath('/@fs//server/share/audio.wav'), '//server/share/audio.wav');
});

test('outside projects generate isolated project audio and cannot read or overwrite engine or sibling project audio', {timeout: 60000}, () => {
  const temp = mkdtempSync(join(tmpdir(), 'ff-external-audio-'));
  const generated = join(engine, 'public/audio/generated');
  mkdirSync(generated, {recursive: true});
  const slug = `guard-${randomBytes(4).toString('hex')}`;
  const shared = join(generated, slug);
  mkdirSync(shared, {recursive: true});
  const nested = mkdtempSync(join(engine, 'guard-nested-'));
  const existing = join(shared, 'voice.wav');
  const priorProject = process.env.FRAMEFORGE_PROJECT, priorEntry = process.env.VIDEO_ENTRY;
  writeFileSync(existing, 'previous project voice');
  const before = hash(existing);
  const scoreSpec = (seed: number) => JSON.stringify({
    slug, durationSeconds: 2, bpm: 120, key: 'C major', mood: 'warm', seed,
    loudness: {I: -16, TP: -1},
    sections: [{from: 0, to: 1, energy: 0.4}, {from: 1, to: 2, energy: 0.6}],
    hits: [1], sfx: [{name: 'pop', preset: 'pop', source: 'synth', length: 0.2}],
  });
  try {
    // Two separate external projects sharing the same slug generate into their own public/audio/generated/<slug>/.
    const projA = join(temp, 'a'), projB = join(temp, 'b');
    for (const [project, text, seed] of [[projA, 'first project line', 11], [projB, 'second project line', 22]] as const) {
      const film = join(project, 'films', slug);
      mkdirSync(film, {recursive: true});
      writeFileSync(join(project, 'frameforge.json'), JSON.stringify({engine, films: 'films'}));
      const voice = join(film, 'narration.json'), score = join(film, 'audio.json');
      writeFileSync(voice, JSON.stringify({slug, language: 'en', voice: {provider: 'silent'}, lines: [{id: 'one', text}]}));
      writeFileSync(score, scoreSpec(seed));

      // Before generating in this project, engine shared audio of the same slug is still rejected.
      process.env.FRAMEFORGE_PROJECT = project;
      assert.throws(() => encodeArgs([], [], 30, 1, [{clip: {src: `/audio/generated/${slug}/voice.wav`, trimBefore: 0, startFrame: 0, volume: 1}, first: 0, last: 0}], 'out.mp4'), /External project access to engine-generated audio is disabled/);

      const voiceRun = spawnSync('python3', [join(engine, 'scripts/assets/voice.py'), voice], {cwd: engine, env: {...process.env, FRAMEFORGE_PROJECT: project}, encoding: 'utf8'});
      assert.equal(voiceRun.status, 0, `${voiceRun.stdout}\n${voiceRun.stderr}`);
      const scoreRun = spawnSync('python3', [join(engine, 'scripts/assets/score.py'), score], {cwd: engine, env: {...process.env, FRAMEFORGE_PROJECT: project}, encoding: 'utf8'});
      assert.equal(scoreRun.status, 0, `${scoreRun.stdout}\n${scoreRun.stderr}`);

      const ownVoice = join(project, 'public/audio/generated', slug, 'voice.wav');
      const ownMusic = join(project, 'public/audio/generated', slug, 'music.wav');
      const ownSfx = join(project, 'public/audio/generated', slug, 'pop.wav');
      assert.ok(existsSync(ownVoice) && existsSync(ownMusic) && existsSync(ownSfx), 'generated audio lands under <project>/public/audio/generated/<slug>/');
      assert.ok(existsSync(join(film, 'narration.timing.json')));
      assert.equal(hash(existing), before, 'engine shared generated audio is untouched');

      const mixVoice = encodeArgs([], [], 30, 1, [{clip: {src: `/audio/generated/${slug}/voice.wav`, trimBefore: 0, startFrame: 0, volume: 1}, first: 0, last: 0}], 'out.mp4');
      assert.ok(mixVoice.includes(realpathSync(ownVoice)), 'encodeArgs mixes the project-local generated voice');
      const mixMusic = encodeArgs([], [], 30, 1, [{clip: {src: `/audio/generated/${slug}/music.wav`, trimBefore: 0, startFrame: 0, volume: 1}, first: 0, last: 0}], 'out.mp4');
      assert.ok(mixMusic.includes(realpathSync(ownMusic)), 'encodeArgs mixes the project-local generated music');
    }
    assert.notEqual(hash(join(projA, 'public/audio/generated', slug, 'music.wav')), hash(join(projB, 'public/audio/generated', slug, 'music.wav')), 'different seeds produce distinct project-local files');

    // Cross-project spec is rejected when FRAMEFORGE_PROJECT points to another project.
    const crossRun = spawnSync('python3', [join(engine, 'scripts/assets/score.py'), join(projB, 'films', slug, 'audio.json')], {cwd: engine, env: {...process.env, FRAMEFORGE_PROJECT: projA}, encoding: 'utf8'});
    assert.notEqual(crossRun.status, 0, 'project A cannot run score.py against project B spec');
    assert.match(crossRun.stderr, /must stay within FRAMEFORGE_PROJECT/);

    // Symlinked project public/audio/generated pointing at engine or sibling project is rejected.
    const symlinkProj = join(temp, 'symlink-proj');
    const symlinkFilm = join(symlinkProj, 'films', slug);
    mkdirSync(symlinkFilm, {recursive: true});
    mkdirSync(join(symlinkProj, 'public/audio'), {recursive: true});
    writeFileSync(join(symlinkProj, 'frameforge.json'), JSON.stringify({engine, films: 'films'}));
    symlinkSync(generated, join(symlinkProj, 'public/audio/generated'), 'dir');
    writeFileSync(join(symlinkFilm, 'narration.json'), JSON.stringify({slug, language: 'en', voice: {provider: 'silent'}, lines: [{id: 'one', text: 'escape'}]}));
    const symlinkRun = spawnSync('python3', [join(engine, 'scripts/assets/voice.py'), join(symlinkFilm, 'narration.json')], {cwd: engine, env: {...process.env, FRAMEFORGE_PROJECT: symlinkProj}, encoding: 'utf8'});
    assert.notEqual(symlinkRun.status, 0, 'symlinked public/audio/generated cannot escape into engine shared output');
    assert.match(symlinkRun.stderr, /no symlinks/);
    assert.equal(hash(existing), before);

    // Outside spec without frameforge.json cannot write to engine shared output (with or without FRAMEFORGE_PROJECT).
    const orphan = join(temp, 'orphan'), orphanFilm = join(orphan, 'films', slug);
    mkdirSync(orphanFilm, {recursive: true});
    const orphanVoice = join(orphanFilm, 'narration.json');
    writeFileSync(orphanVoice, JSON.stringify({slug, language: 'en', voice: {provider: 'silent'}, lines: [{id: 'one', text: 'orphan'}]}));
    const env = {...process.env}; delete env.FRAMEFORGE_PROJECT; delete env.VIDEO_ENTRY;
    const direct = spawnSync('python3', [join(engine, 'scripts/assets/voice.py'), orphanVoice], {cwd: engine, env, encoding: 'utf8'});
    assert.notEqual(direct.status, 0, 'an outside spec without frameforge.json cannot write to engine public');
    assert.equal(hash(existing), before);

    // Nested project with frameforge.json invoked directly isolates output inside the nested project, never engine public.
    const nestedFilm = join(nested, 'films', slug); mkdirSync(nestedFilm, {recursive: true});
    writeFileSync(join(nested, 'frameforge.json'), JSON.stringify({films: 'films'}));
    const nestedSpec = join(nestedFilm, 'narration.json');
    writeFileSync(nestedSpec, JSON.stringify({slug, language: 'en', voice: {provider: 'silent'}, lines: [{id: 'one', text: 'nested project'}]}));
    const nestedRun = spawnSync('python3', [join(engine, 'scripts/assets/voice.py'), nestedSpec], {cwd: engine, env, encoding: 'utf8'});
    assert.equal(nestedRun.status, 0, `${nestedRun.stdout}\n${nestedRun.stderr}`);
    assert.ok(existsSync(join(nested, 'public/audio/generated', slug, 'voice.wav')), 'nested project writes into its own public/audio/generated/<slug>/');
    assert.equal(hash(existing), before, 'nested project never overwrites engine shared generated audio');

    // narration-check verifies project-local voice.wav for measured timing and rejects missing/engine-only/symlinked/cross-project voice.wav.
    const measuredTiming = JSON.stringify({slug, provider: 'say', voice: 'Samantha', totalMs: 1200, lines: [{id: 'one', text: 'hello world', startMs: 0, endMs: 1200, estimated: false}]});
    const measuredFilm = join(projA, 'films', slug);
    writeFileSync(join(measuredFilm, 'narration.timing.json'), measuredTiming);
    writeFileSync(join(projB, 'films', slug, 'narration.timing.json'), measuredTiming);
    const passCheck = spawnSync(process.execPath, [join(engine, 'scripts/narration-check.mjs'), measuredFilm], {cwd: engine, env: {...env, FRAMEFORGE_PROJECT: projA}, encoding: 'utf8'});
    assert.equal(passCheck.status, 0, `${passCheck.stdout}\n${passCheck.stderr}`);
    rmSync(join(projA, 'public/audio/generated', slug, 'voice.wav'));
    const failCheck = spawnSync(process.execPath, [join(engine, 'scripts/narration-check.mjs'), measuredFilm], {cwd: engine, env: {...env, FRAMEFORGE_PROJECT: projA}, encoding: 'utf8'});
    assert.equal(failCheck.status, 1, 'missing project voice.wav must fail even when engine has the same slug');
    assert.match(failCheck.stdout, /voice_missing/);
    symlinkSync(existing, join(projA, 'public/audio/generated', slug, 'voice.wav'));
    const symlinkCheck = spawnSync(process.execPath, [join(engine, 'scripts/narration-check.mjs'), measuredFilm], {cwd: engine, env: {...env, FRAMEFORGE_PROJECT: projA}, encoding: 'utf8'});
    assert.equal(symlinkCheck.status, 1, 'symlinked project voice.wav pointing at engine shared audio must fail');
    assert.match(symlinkCheck.stdout, /voice_missing/);
    const crossCheck = spawnSync(process.execPath, [join(engine, 'scripts/narration-check.mjs'), join(projB, 'films', slug)], {cwd: engine, env: {...env, FRAMEFORGE_PROJECT: projA}, encoding: 'utf8'});
    assert.equal(crossCheck.status, 1, 'narration-check must not verify another project film under FRAMEFORGE_PROJECT');
    assert.match(crossCheck.stdout, /voice_missing/);
  } finally {
    if (priorProject === undefined) delete process.env.FRAMEFORGE_PROJECT; else process.env.FRAMEFORGE_PROJECT = priorProject;
    if (priorEntry === undefined) delete process.env.VIDEO_ENTRY; else process.env.VIDEO_ENTRY = priorEntry;
    rmSync(shared, {recursive: true, force: true}); rmSync(temp, {recursive: true, force: true}); rmSync(nested, {recursive: true, force: true});
  }
});

test('outside project Vite cannot fall through to shared generated audio', {timeout: 60000}, async () => {
  const temp = mkdtempSync(join(tmpdir(), 'ff-audio-http-'));
  const generated = join(engine, 'public/audio/generated'); mkdirSync(generated, {recursive: true});
  const shared = mkdtempSync(join(generated, 'guard-')), slug = basename(shared);
  const file = join(shared, 'voice.wav'); writeFileSync(file, 'sensitive sentinel');
  const alias = join(engine, 'public', `${slug}.wav`); symlinkSync(file, alias);
  const nfcAliasName = `caf\u00e9-${slug}.wav`, nfdAliasName = `cafe\u0301-${slug}.wav`;
  const nfcAlias = join(engine, 'public', nfcAliasName); symlinkSync(file, nfcAlias);
  const traits = detectFsTraits(temp);
  writeFileSync(join(temp, 'frameforge.json'), JSON.stringify({films: 'films'}));
  mkdirSync(join(temp, 'public/audio/generated/own-spot'), {recursive: true});
  writeFileSync(join(temp, 'public/audio/generated/own-spot/music.wav'), 'project-generated-music');
  mkdirSync(join(temp, 'public/audio/generated/link-spot'), {recursive: true});
  symlinkSync(file, join(temp, 'public/audio/generated/link-spot/voice.wav'));
  writeFileSync(join(temp, 'public', 'music.wav'), 'project-local-audio');
  const mediaName = `${slug}.flac`, engineMedia = join(engine, 'public', mediaName);
  writeFileSync(engineMedia, 'engine music'); writeFileSync(join(temp, 'public', mediaName), 'project music');
  const imageName = `${slug}.png`, engineImage = join(engine, 'public', imageName);
  const projectImage = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLttAAAAABJRU5ErkJggg==', 'base64');
  writeFileSync(engineImage, 'engine image'); writeFileSync(join(temp, 'public', imageName), projectImage);
  symlinkSync(engineImage, join(temp, 'public', 'image-alias.png'));
  writeFileSync(join(temp, 'public', 'unsupported.unknown'), 'project unsupported');
  writeFileSync(join(temp, 'public', 'read-error.wav'), 'present before opening');
  writeFileSync(join(temp, 'public', 'partial-error.wav'), 'present before opening');
  const preload = join(temp, 'read-failure.mjs');
  writeFileSync(preload, `import fs from 'node:fs'; import {Readable} from 'node:stream'; import {syncBuiltinESMExports} from 'node:module';
const original = fs.createReadStream;
fs.createReadStream = function(path, ...args) {
  if (String(path).endsWith('/read-error.wav')) return new Readable({read(){ this.destroy(Object.assign(new Error('injected read error'), {code:'ENOENT'})); }});
  if (String(path).endsWith('/partial-error.wav')) return new Readable({read(){ if (this.sent) return; this.sent = true; this.push(Buffer.from('part')); setTimeout(() => this.destroy(new Error('injected partial read error')), 25); }});
  return original.call(this, path, ...args);
};
syncBuiltinESMExports();`);
  const socket = createServer(); await new Promise<void>(done => socket.listen(0, '127.0.0.1', done));
  const address = socket.address(); assert.ok(address && typeof address !== 'string');
  const port = address.port; await new Promise<void>(done => socket.close(() => done()));
  const env: NodeJS.ProcessEnv = {...process.env, FRAMEFORGE_PROJECT: temp, NODE_OPTIONS: `--import ${preload}`}; delete env.VIDEO_ENTRY;
  const child = spawn(process.execPath, [join(engine, 'node_modules/vite/bin/vite.js'), '--host', '127.0.0.1', '--port', String(port), '--strictPort'], {cwd: engine, env, stdio: 'pipe'});
  let logs = ''; child.stderr.on('data', chunk => { logs += String(chunk); });
  try {
    const base = `http://127.0.0.1:${port}`;
    let ready = false;
    for (let i = 0; i < 200 && !ready; i++) { if (child.exitCode !== null) throw new Error(logs); try { await fetch(base); ready = true; } catch { await pause(50); } }
    assert.ok(ready, logs);
    // Path notation variants x HTTP methods (GET, HEAD, Range): every variant targeting engine shared audio must return 403 and never leak.
    const httpVariants: {label: string; path: string; mustForbid: boolean}[] = [
      {label: 'canonical', path: `/audio/generated/${slug}/voice.wav`, mustForbid: true},
      {label: 'percent-encoded', path: `/%61udio/generated/${slug}/voice.wav`, mustForbid: true},
      {label: 'symlink-alias', path: `/${slug}.wav`, mustForbid: true},
      {label: '@fs-direct', path: `/@fs${file}`, mustForbid: true},
      {label: '@fs-alias', path: `/@fs${alias}`, mustForbid: true},
      {label: 'double-slash', path: `//audio/generated/${slug}/voice.wav`, mustForbid: true},
      {label: 'triple-slash', path: `///audio/generated/${slug}/voice.wav`, mustForbid: true},
      {label: 'public-prefix', path: `/public/audio/generated/${slug}/voice.wav`, mustForbid: true},
      {label: 'public-prefix-raw', path: `/public/audio/generated/${slug}/voice.wav?raw`, mustForbid: true},
      {label: 'public-prefix-url', path: `/public/audio/generated/${slug}/voice.wav?url`, mustForbid: true},
      {label: 'public-prefix-alias', path: `/public/${slug}.wav`, mustForbid: true},
      {label: 'encoded-traversal', path: `/%2e%2e/public/audio/generated/${slug}/voice.wav`, mustForbid: true},
      {label: 'case-audio-upper', path: `/AUDIO/GENERATED/${slug}/voice.wav`, mustForbid: traits.caseInsensitive},
      {label: 'case-public-mixed', path: `/Public/Audio/Generated/${slug}/voice.wav`, mustForbid: traits.caseInsensitive},
      {label: 'case-public-upper', path: `/PUBLIC/AUDIO/GENERATED/${slug}/voice.wav`, mustForbid: traits.caseInsensitive},
      {label: 'case-public-audio-upper', path: `/public/AUDIO/generated/${slug}/voice.wav`, mustForbid: traits.caseInsensitive},
      {label: 'case-@fs-upper', path: `/@fs${engine}/PUBLIC/AUDIO/GENERATED/${slug}/voice.wav`, mustForbid: traits.caseInsensitive},
      {label: 'nfc-alias', path: `/${encodeURIComponent(nfcAliasName)}`, mustForbid: true},
      {label: 'nfd-alias', path: `/${encodeURIComponent(nfdAliasName)}`, mustForbid: traits.nfdEquivalent},
      {label: 'nfd-public-alias', path: `/public/${encodeURIComponent(nfdAliasName)}`, mustForbid: traits.nfdEquivalent},
    ];
    for (const variant of httpVariants) {
      for (const reqSpec of [
        {name: 'GET', method: 'GET', headers: {} as Record<string, string>},
        {name: 'HEAD', method: 'HEAD', headers: {} as Record<string, string>},
        {name: 'Range', method: 'GET', headers: {Range: 'bytes=0-15'}},
      ]) {
        const response = await rawReq(port, variant.path, {method: reqSpec.method, headers: reqSpec.headers});
        if (variant.mustForbid) assert.equal(response.status, 403, `${reqSpec.name} ${variant.label}: ${variant.path}`);
        else assert.notEqual(response.status, 200, `${reqSpec.name} ${variant.label}: ${variant.path}`);
        assert.doesNotMatch(response.body, /sensitive sentinel/, `${reqSpec.name} ${variant.label}: ${variant.path}`);
      }
    }
    // Metadata and video-meta endpoints must also refuse case/alias/canonical shared audio paths.
    for (const src of [
      `/audio/generated/${slug}/voice.wav`,
      `/${slug}.wav`,
      ...(traits.caseInsensitive ? [`/AUDIO/GENERATED/${slug}/voice.wav`] : []),
      ...(traits.nfdEquivalent ? [`/${nfdAliasName}`] : []),
    ]) {
      const meta = await fetch(`${base}/__frameforge/media-metadata?src=${encodeURIComponent(src)}`);
      assert.equal(meta.status, 403, `media-metadata ${src}`);
      const vmeta = await fetch(`${base}/__frameforge/video-meta?src=${encodeURIComponent(src)}`);
      assert.equal(vmeta.status, 400, `video-meta ${src}`);
      assert.match(await vmeta.text(), /External project access to engine-generated audio is disabled/, `video-meta ${src}`);
    }
    const listing = await (await fetch(`${base}/__frameforge/static-files`)).text();
    assert.ok(!listing.includes(`audio/generated/${slug}/`) && !listing.includes(`${slug}.wav`), 'the shared output and its symlink alias are excluded from the listing');
    assert.equal(readFileSync(file, 'utf8'), 'sensitive sentinel');
    const local = await fetch(`${base}/music.wav`); assert.equal(await local.text(), 'project-local-audio');
    const ownGen = await fetch(`${base}/audio/generated/own-spot/music.wav`);
    assert.equal(ownGen.status, 200); assert.equal(ownGen.headers.get('content-type'), 'audio/wav'); assert.equal(await ownGen.text(), 'project-generated-music');
    const ownGenRange = await fetch(`${base}/audio/generated/own-spot/music.wav`, {headers: {Range: 'bytes=0-6'}});
    assert.equal(ownGenRange.status, 206); assert.equal(await ownGenRange.text(), 'project');
    assert.equal((await fetch(`${base}/audio/generated/link-spot/voice.wav`)).status, 403, 'symlink inside project public/audio/generated is rejected');
    const range = await fetch(`${base}/music.wav`, {headers: {Range: 'bytes=1-4'}});
    assert.equal(range.status, 206); assert.equal(await range.text(), 'roje');
    assert.equal((await fetch(`${base}/music.wav`, {method: 'HEAD'})).headers.get('content-length'), '19');
    const flac = await fetch(`${base}/${mediaName}`);
    assert.equal(flac.headers.get('content-type'), 'audio/flac'); assert.equal(await flac.text(), 'project music');
    assert.equal(readFileSync(engineMedia, 'utf8'), 'engine music', 'the same-name engine file is unchanged');
    const image = await fetch(`${base}/${imageName}`);
    assert.equal(image.status, 200); assert.equal(image.headers.get('content-type'), 'image/png');
    assert.deepEqual(Buffer.from(await image.arrayBuffer()), projectImage);
    assert.equal(readFileSync(engineImage, 'utf8'), 'engine image', 'project image serving preserves the same-name engine asset');
    assert.equal((await fetch(`${base}/${imageName}`, {method: 'HEAD'})).headers.get('content-length'), String(projectImage.length));
    assert.equal((await fetch(`${base}/image-alias.png`)).status, 403, 'image aliases cannot escape the project public boundary');
    const unsupported = await fetch(`${base}/unsupported.unknown`, {headers: {'sec-fetch-dest': 'audio'}});
    assert.equal(unsupported.status, 403); assert.match(await unsupported.text(), /Unsupported project media format/);
    const bad = await fetch(`${base}/read-error.wav`); assert.equal(bad.status, 500); assert.match(await bad.text(), /Project media read failed/);
    assert.equal(await (await fetch(`${base}/music.wav`)).text(), 'project-local-audio', 'server survives a stream error');
    const partial = await fetch(`${base}/partial-error.wav`); assert.equal(partial.status, 200);
    await assert.rejects(partial.text(), /terminated|aborted|fetch/i, 'a partial response is closed when its stream fails');
    assert.equal(await (await fetch(`${base}/music.wav`)).text(), 'project-local-audio', 'server survives a partial stream error');
    const priorProject = process.env.FRAMEFORGE_PROJECT;
    try {
      process.env.FRAMEFORGE_PROJECT = temp;
      assert.throws(() => projectPublicMedia(engine, '/%2e%2e/outside.png'), /must stay within public/);
      assert.throws(() => projectPublicMedia(engine, '/sub%5c..%5coutside.png'), /must stay within public/);
      const clip = (src: string) => [{clip: {src, trimBefore: 0, startFrame: 0, volume: 1}, first: 0, last: 0}];
      assert.ok(encodeArgs([], [], 30, 1, clip(`/${mediaName}`), 'out.mp4').includes(realpathSync.native(join(temp, 'public', mediaName))));
      assert.throws(() => encodeArgs([], [], 30, 1, clip('/unsupported.unknown'), 'out.mp4'), /Unsupported project media format/);
      // Direct rejectSharedAudio, encodeArgs, and projectPublicMedia matrix for case, Unicode, alias, and canonical variants.
      const directSharedPaths = [
        {label: 'canonical', file, src: `/audio/generated/${slug}/voice.wav`, mustForbid: true},
        {label: 'alias', file: alias, src: `/${slug}.wav`, mustForbid: true},
        {label: 'case-upper', file: join(engine, 'PUBLIC/AUDIO/GENERATED', slug, 'voice.wav'), src: `/AUDIO/GENERATED/${slug}/voice.wav`, mustForbid: traits.caseInsensitive},
        {label: 'nfd-alias', file: join(engine, 'public', nfdAliasName), src: `/${nfdAliasName}`, mustForbid: traits.nfdEquivalent},
      ];
      for (const item of directSharedPaths) {
        assert.equal(projectPublicMedia(engine, item.src), null, `projectPublicMedia must not return engine file for ${item.label}`);
        if (item.mustForbid) {
          assert.throws(() => rejectSharedAudio(engine, item.file), /External project access to engine-generated audio is disabled/, `rejectSharedAudio ${item.label}`);
          assert.throws(() => encodeArgs([], [], 30, 1, clip(item.src), 'out.mp4'), /External project access to engine-generated audio is disabled/, `encodeArgs ${item.label}`);
        }
      }
    } finally { if (priorProject === undefined) delete process.env.FRAMEFORGE_PROJECT; else process.env.FRAMEFORGE_PROJECT = priorProject; }
  } finally {
    child.kill('SIGTERM'); await new Promise<void>(done => child.once('exit', () => done()));
    rmSync(alias, {force: true}); rmSync(nfcAlias, {force: true}); rmSync(engineMedia, {force: true}); rmSync(engineImage, {force: true}); rmSync(shared, {recursive: true, force: true}); rmSync(temp, {recursive: true, force: true});
  }
});

test('project-local PNG and authored WAV both appear in the saved render', {timeout: 120000}, async () => {
  const temp = mkdtempSync(join(tmpdir(), 'ff-project-wav-'));
  const project = join(temp, 'project'); mkdirSync(project); mkdirSync(join(project, 'public'));
  writeFileSync(join(project, 'frameforge.json'), JSON.stringify({films: 'films'}));
  symlinkSync(join(engine, 'node_modules'), join(project, 'node_modules'), 'dir');
  const wav = join(project, 'public', 'music.wav');
  const ffmpeg = process.env.FFMPEG_PATH || 'ffmpeg';
  const made = spawnSync(ffmpeg, ['-v', 'error', '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=48000:duration=1', '-c:a', 'pcm_s16le', wav], {encoding: 'utf8'});
  assert.equal(made.status, 0, made.stderr);
  const png = join(project, 'public', 'hero.png');
  const picture = spawnSync(ffmpeg, ['-v', 'error', '-f', 'lavfi', '-i', 'color=c=red:s=128x128', '-frames:v', '1', png], {encoding: 'utf8'});
  assert.equal(picture.status, 0, picture.stderr);
  const entry = join(project, 'entry.tsx');
  writeFileSync(entry, `import {AbsoluteFill, Audio, Img, Composition, registerRoot} from 'frameforge';
function Film(){return <AbsoluteFill style={{background:'#345'}}><Img src="/hero.png" style={{width:'100%',height:'100%'}}/><Audio src="/music.wav" /></AbsoluteFill>}
registerRoot(() => <Composition id="OwnMusic" component={Film} fps={30} durationInFrames={30} width={128} height={128}/>);`);
  const socket = createServer(); await new Promise<void>(done => socket.listen(0, '127.0.0.1', done));
  const address = socket.address(); assert.ok(address && typeof address !== 'string'); const port = address.port;
  await new Promise<void>(done => socket.close(() => done()));
  const env: NodeJS.ProcessEnv = {...process.env, FRAMEFORGE_PROJECT: project, FRAMEFORGE_PORT: String(port)}; delete env.VIDEO_ENTRY;
  const output = join(project, 'own.mp4');
  try {
    const render = spawnSync(process.execPath, [join(engine, 'scripts/render.mjs'), entry, 'OwnMusic', output], {cwd: engine, env, encoding: 'utf8', timeout: 100000});
    assert.equal(render.status, 0, `${render.stdout}\n${render.stderr}`);
    const pixel = spawnSync(ffmpeg, ['-v', 'error', '-i', output, '-frames:v', '1', '-vf', 'crop=2:2:64:64', '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-']);
    assert.equal(pixel.status, 0, pixel.stderr.toString());
    assert.ok(pixel.stdout[0]! > 240 && pixel.stdout[1]! < 15 && pixel.stdout[2]! < 15, 'the saved MP4 contains the red project image, not the blue fallback');
    const decoded = spawnSync(ffmpeg, ['-v', 'error', '-i', output, '-map', '0:a:0', '-f', 's16le', '-'], {maxBuffer: 4 << 20});
    assert.equal(decoded.status, 0, decoded.stderr.toString());
    assert.ok(decoded.stdout.some(byte => byte !== 0), 'the output contains the locally authored sound');
  } finally { rmSync(temp, {recursive: true, force: true}); }
});

test('external project audio.json generates under project public and mixes into the saved render without touching engine public', {timeout: 120000}, async () => {
  const temp = mkdtempSync(join(tmpdir(), 'ff-project-gen-audio-'));
  const slug = `gen-${randomBytes(4).toString('hex')}`;
  const project = join(temp, 'project');
  const film = join(project, 'films', slug);
  mkdirSync(film, {recursive: true});
  writeFileSync(join(project, 'frameforge.json'), JSON.stringify({engine, films: 'films'}));
  symlinkSync(join(engine, 'node_modules'), join(project, 'node_modules'), 'dir');
  writeFileSync(join(film, 'audio.json'), JSON.stringify({
    slug, durationSeconds: 2, bpm: 120, key: 'C major', mood: 'warm', seed: 17,
    loudness: {I: -16, TP: -1},
    sections: [{from: 0, to: 1, energy: 0.5}, {from: 1, to: 2, energy: 0.7}],
    hits: [1], sfx: [{name: 'pop', preset: 'pop', source: 'synth', length: 0.2}],
  }));
  const entry = join(film, 'entry.tsx');
  writeFileSync(entry, `import {AbsoluteFill, Audio, Composition, registerRoot} from 'frameforge';
function Film(){return <AbsoluteFill style={{background:'#234'}}><Audio src="/audio/generated/${slug}/music.wav" /></AbsoluteFill>}
registerRoot(() => <Composition id="GenAudio" component={Film} fps={30} durationInFrames={60} width={128} height={128}/>);`);
  const socket = createServer(); await new Promise<void>(done => socket.listen(0, '127.0.0.1', done));
  const address = socket.address(); assert.ok(address && typeof address !== 'string'); const port = address.port;
  await new Promise<void>(done => socket.close(() => done()));
  const env: NodeJS.ProcessEnv = {...process.env, FRAMEFORGE_PROJECT: project, FRAMEFORGE_PORT: String(port)}; delete env.VIDEO_ENTRY;
  const output = join(project, 'gen.mp4');
  const ffmpeg = process.env.FFMPEG_PATH || 'ffmpeg';
  try {
    const render = spawnSync(process.execPath, [join(engine, 'scripts/render.mjs'), entry, 'GenAudio', output, '--concurrency', '1'], {cwd: engine, env, encoding: 'utf8', timeout: 100000});
    assert.equal(render.status, 0, `${render.stdout}\n${render.stderr}`);
    assert.ok(existsSync(join(project, 'public/audio/generated', slug, 'music.wav')), 'music.wav is generated inside the external project');
    assert.ok(existsSync(join(project, 'public/audio/generated', slug, 'pop.wav')), 'sfx wav is generated inside the external project');
    assert.ok(!existsSync(join(engine, 'public/audio/generated', slug)), 'engine public/audio/generated has no files for the external slug');
    const decoded = spawnSync(ffmpeg, ['-v', 'error', '-i', output, '-map', '0:a:0', '-f', 's16le', '-'], {maxBuffer: 4 << 20});
    assert.equal(decoded.status, 0, decoded.stderr.toString());
    assert.ok(decoded.stdout.some(byte => byte !== 0), 'the rendered MP4 contains non-silent generated audio');
  } finally {
    rmSync(temp, {recursive: true, force: true});
    rmSync(join(engine, 'public/audio/generated', slug), {recursive: true, force: true});
  }
});

test('score.py and voice.py refuse file-level symlinks (valid or broken) inside generated folders and --out escapes', {timeout: 60000}, () => {
  const temp = mkdtempSync(join(tmpdir(), 'ff-file-symlink-'));
  const generated = join(engine, 'public/audio/generated');
  mkdirSync(generated, {recursive: true});
  const slug = `sym-${randomBytes(4).toString('hex')}`;
  const engineSlug = join(generated, slug);
  mkdirSync(join(engineSlug, 'voice'), {recursive: true});
  const engineSfxJson = join(engineSlug, 'sfx.json');
  const engineCredits = join(engineSlug, 'CREDITS.md');
  const engineMusic = join(engineSlug, 'music.wav');
  const enginePop = join(engineSlug, 'pop.wav');
  const engineSidecarTarget = join(engineSlug, 'sidecar-target.txt');
  const engineVoiceManifest = join(engineSlug, 'voice/manifest.json');
  const engineVoiceWav = join(engineSlug, 'voice.wav');
  writeFileSync(engineSfxJson, '{"sentinel":"engine-sfx-json"}');
  writeFileSync(engineCredits, 'engine-credits-sentinel');
  writeFileSync(engineMusic, 'engine-music-sentinel');
  writeFileSync(enginePop, 'engine-pop-sentinel');
  writeFileSync(engineVoiceManifest, '{"sentinel":"engine-voice-manifest"}');
  writeFileSync(engineVoiceWav, 'engine-voice-sentinel');
  const before = {
    sfxJson: hash(engineSfxJson),
    credits: hash(engineCredits),
    music: hash(engineMusic),
    pop: hash(enginePop),
    voiceManifest: hash(engineVoiceManifest),
    voiceWav: hash(engineVoiceWav),
  };
  const scoreJson = JSON.stringify({
    slug, durationSeconds: 2, bpm: 120, key: 'C major', mood: 'warm', seed: 19,
    loudness: {I: -16, TP: -1},
    sections: [{from: 0, to: 1, energy: 0.5}, {from: 1, to: 2, energy: 0.7}],
    hits: [1], sfx: [{name: 'pop', preset: 'pop', source: 'synth', length: 0.2}],
  });
  const voiceJson = JSON.stringify({slug, language: 'en', voice: {provider: 'silent'}, lines: [{id: 'one', text: 'isolated voice line'}]});
  const lineHash = spawnSync('python3', ['-c', `import sys; sys.path.insert(0, ${JSON.stringify(join(engine, 'scripts/assets'))}); import voice; print(voice.line_hash('silent', 'silent', 'en', None, 'isolated voice line'))`], {encoding: 'utf8'}).stdout.trim();
  const envNoProject = {...process.env}; delete envNoProject.FRAMEFORGE_PROJECT; delete envNoProject.VIDEO_ENTRY;

  const makeProj = (name: string) => {
    const proj = join(temp, name);
    const film = join(proj, 'films', slug);
    const genDir = join(proj, 'public/audio/generated', slug);
    mkdirSync(film, {recursive: true});
    mkdirSync(join(genDir, 'voice'), {recursive: true});
    writeFileSync(join(proj, 'frameforge.json'), JSON.stringify({engine, films: 'films'}));
    writeFileSync(join(film, 'audio.json'), scoreJson);
    writeFileSync(join(film, 'narration.json'), voiceJson);
    return {proj, film, genDir};
  };

  try {
    // Defect #2: score.py refuses valid and broken file-level symlinks inside <project>/public/audio/generated/<slug>/.
    for (const [label, linkName, target] of [
      ['sfx.json', 'sfx.json', engineSfxJson],
      ['broken .spec.sha256', '.spec.sha256', engineSidecarTarget],
      ['CREDITS.md', 'CREDITS.md', engineCredits],
      ['music.wav', 'music.wav', engineMusic],
      ['pop.wav', 'pop.wav', enginePop],
    ] as const) {
      const {proj, film, genDir} = makeProj(`score-${label.replace(/[^a-z0-9]+/gi, '-')}`);
      symlinkSync(target, join(genDir, linkName));
      const run = spawnSync('python3', [join(engine, 'scripts/assets/score.py'), join(film, 'audio.json')], {cwd: engine, env: {...envNoProject, FRAMEFORGE_PROJECT: proj}, encoding: 'utf8'});
      assert.notEqual(run.status, 0, `score.py must reject symlinked ${label}`);
      assert.match(run.stderr, /symlink/i, label);
    }
    assert.equal(hash(engineSfxJson), before.sfxJson, 'engine sfx.json untouched');
    assert.equal(hash(engineCredits), before.credits, 'engine CREDITS.md untouched');
    assert.equal(hash(engineMusic), before.music, 'engine music.wav untouched');
    assert.equal(hash(enginePop), before.pop, 'engine pop.wav untouched');
    assert.ok(!existsSync(engineSidecarTarget), 'broken .spec.sha256 symlink never created target in engine');

    // Defect #3: voice.py refuses symlinked voice/manifest.json, voice/<hash>.wav cache hijack, voice.wav, and narration.timing.json.
    const otherProjWav = join(temp, 'other-project-tone.wav');
    const ffmpeg = process.env.FFMPEG_PATH || 'ffmpeg';
    const tone = spawnSync(ffmpeg, ['-v', 'error', '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=48000:duration=1', '-ac', '2', '-c:a', 'pcm_s16le', otherProjWav], {encoding: 'utf8'});
    assert.equal(tone.status, 0, tone.stderr);

    const vManifest = makeProj('voice-manifest');
    symlinkSync(engineVoiceManifest, join(vManifest.genDir, 'voice/manifest.json'));
    const rManifest = spawnSync('python3', [join(engine, 'scripts/assets/voice.py'), join(vManifest.film, 'narration.json')], {cwd: engine, env: {...envNoProject, FRAMEFORGE_PROJECT: vManifest.proj}, encoding: 'utf8'});
    assert.notEqual(rManifest.status, 0, 'voice.py must reject symlinked voice/manifest.json');
    assert.equal(hash(engineVoiceManifest), before.voiceManifest);

    const vCache = makeProj('voice-cache');
    symlinkSync(otherProjWav, join(vCache.genDir, 'voice', `${lineHash}.wav`));
    const rCache = spawnSync('python3', [join(engine, 'scripts/assets/voice.py'), join(vCache.film, 'narration.json')], {cwd: engine, env: {...envNoProject, FRAMEFORGE_PROJECT: vCache.proj}, encoding: 'utf8'});
    assert.notEqual(rCache.status, 0, 'voice.py must reject symlinked voice/<hash>.wav cache file');
    assert.ok(!existsSync(join(vCache.genDir, 'voice.wav')), 'hijacked cache must not produce voice.wav');

    const vOut = makeProj('voice-wav');
    symlinkSync(engineVoiceWav, join(vOut.genDir, 'voice.wav'));
    const rOut = spawnSync('python3', [join(engine, 'scripts/assets/voice.py'), join(vOut.film, 'narration.json')], {cwd: engine, env: {...envNoProject, FRAMEFORGE_PROJECT: vOut.proj}, encoding: 'utf8'});
    assert.notEqual(rOut.status, 0, 'voice.py must reject symlinked voice.wav');
    assert.equal(hash(engineVoiceWav), before.voiceWav);

    // Defect #4: voice.py --out without FRAMEFORGE_PROJECT cannot traverse a symlink into engine shared audio.
    const evilOut = join(temp, 'evil-out');
    mkdirSync(evilOut, {recursive: true});
    symlinkSync(engineSlug, join(evilOut, slug), 'dir');
    const projSpec = makeProj('out-with-project').film;
    const rOutProj = spawnSync('python3', [join(engine, 'scripts/assets/voice.py'), join(projSpec, 'narration.json'), '--out', evilOut], {cwd: engine, env: envNoProject, encoding: 'utf8'});
    assert.notEqual(rOutProj.status, 0, 'voice.py --out with project spec must reject escape outside project / into engine');
    assert.equal(hash(engineVoiceWav), before.voiceWav);

    const orphanFilm = join(temp, 'orphan-out', 'films', slug);
    mkdirSync(orphanFilm, {recursive: true});
    writeFileSync(join(orphanFilm, 'narration.json'), voiceJson);
    const rOutOrphan = spawnSync('python3', [join(engine, 'scripts/assets/voice.py'), join(orphanFilm, 'narration.json'), '--out', evilOut], {cwd: engine, env: envNoProject, encoding: 'utf8'});
    assert.notEqual(rOutOrphan.status, 0, 'voice.py --out without frameforge.json must reject symlinked <out>/<slug> into engine');
    assert.equal(hash(engineVoiceWav), before.voiceWav);

    // Round-2 New Defect #2: orphan spec + --out targeting another external Frameforge project must fail and leave target untouched.
    const projB = makeProj('target-proj-b');
    const projBVoice = join(projB.genDir, 'voice.wav');
    writeFileSync(projBVoice, 'PROJB_SENTINEL_VOICE');
    const projBBefore = hash(projBVoice);
    const rOutOtherProj = spawnSync('python3', [join(engine, 'scripts/assets/voice.py'), join(orphanFilm, 'narration.json'), '--out', join(projB.proj, 'public/audio/generated')], {cwd: engine, env: envNoProject, encoding: 'utf8'});
    assert.notEqual(rOutOtherProj.status, 0, 'orphan spec --out cannot write inside another Frameforge project');
    assert.equal(hash(projBVoice), projBBefore, 'other project voice.wav must remain untouched');

    // Round-2 New Defect #1 (Python side): case-variant engine output path on case-insensitive FS must also be rejected.
    const traits = detectFsTraits(temp);
    if (traits.caseInsensitive) {
      const rUpperEngine = spawnSync('python3', [join(engine, 'scripts/assets/voice.py'), join(orphanFilm, 'narration.json'), '--out', join(engine, 'PUBLIC/AUDIO/GENERATED')], {cwd: engine, env: envNoProject, encoding: 'utf8'});
      assert.notEqual(rUpperEngine.status, 0, 'orphan spec --out with uppercase engine path must be rejected on case-insensitive FS');
      assert.equal(hash(engineVoiceWav), before.voiceWav);
    }

    // Round-2 New Defect #3: valid --out inside a nested-in-engine project must succeed (consistent with external --out).
    const nestedInEngine = mkdtempSync(join(engine, 'guard-nested-out-'));
    try {
      const nestedFilm = join(nestedInEngine, 'films', slug);
      const nestedCustomOut = join(nestedInEngine, 'custom-out');
      mkdirSync(nestedFilm, {recursive: true});
      writeFileSync(join(nestedInEngine, 'frameforge.json'), JSON.stringify({engine, films: 'films'}));
      writeFileSync(join(nestedFilm, 'narration.json'), voiceJson);
      const rNestedOut = spawnSync('python3', [join(engine, 'scripts/assets/voice.py'), join(nestedFilm, 'narration.json'), '--out', nestedCustomOut], {cwd: engine, env: envNoProject, encoding: 'utf8'});
      assert.equal(rNestedOut.status, 0, `nested project --out inside itself must succeed: ${rNestedOut.stderr}`);
      assert.ok(existsSync(join(nestedCustomOut, slug, 'voice.wav')));
      assert.equal(hash(engineVoiceWav), before.voiceWav);
    } finally { rmSync(nestedInEngine, {recursive: true, force: true}); }

    // Round-2 New Defect #4: hard-linked voice/<hash>.wav cache file (st_nlink > 1) must be rejected.
    const vHardlink = makeProj('voice-hardlink-cache');
    linkSync(otherProjWav, join(vHardlink.genDir, 'voice', `${lineHash}.wav`));
    const rHardlink = spawnSync('python3', [join(engine, 'scripts/assets/voice.py'), join(vHardlink.film, 'narration.json')], {cwd: engine, env: {...envNoProject, FRAMEFORGE_PROJECT: vHardlink.proj}, encoding: 'utf8'});
    assert.notEqual(rHardlink.status, 0, 'voice.py must reject hard-linked voice/<hash>.wav cache file');
    assert.match(rHardlink.stderr, /hard-linked/i);
    assert.ok(!existsSync(join(vHardlink.genDir, 'voice.wav')), 'hard-linked cache must not produce voice.wav');
  } finally {
    rmSync(temp, {recursive: true, force: true});
    rmSync(engineSlug, {recursive: true, force: true});
  }
});

test('audio-guard detects broken symlinks consistently in hasSymlinkEscape, projectRoot, and externalProject', () => {
  const temp = mkdtempSync(join(tmpdir(), 'ff-broken-symlink-'));
  const nestedInEngine = mkdtempSync(join(engine, 'guard-broken-nested-'));
  const priorProject = process.env.FRAMEFORGE_PROJECT, priorEntry = process.env.VIDEO_ENTRY;
  delete process.env.FRAMEFORGE_PROJECT;
  delete process.env.VIDEO_ENTRY;
  try {
    const outer = join(temp, 'outer');
    const inner = join(outer, 'inner');
    const innerFilm = join(inner, 'films/demo');
    mkdirSync(innerFilm, {recursive: true});
    writeFileSync(join(outer, 'frameforge.json'), JSON.stringify({engine, films: 'films'}));
    symlinkSync(join(temp, 'does-not-exist.json'), join(inner, 'frameforge.json'));

    // Broken frameforge.json in inner must stop the climb and return null (not silently inherit outer).
    assert.equal(projectRoot(engine, innerFilm), null);

    // hasSymlinkEscape must return true for a broken symlink and paths beneath a broken symlink.
    const brokenFile = join(outer, 'broken-audio.json');
    symlinkSync(join(temp, 'missing-target'), brokenFile);
    assert.equal(hasSymlinkEscape(outer, brokenFile), true);
    assert.equal(hasSymlinkEscape(outer, join(brokenFile, 'child.wav')), true);
    assert.equal(hasSymlinkEscape(outer, join(outer, 'frameforge.json')), false);

    // Broken frameforge.json nested inside engine is still treated as non-engine (matching Python os.path.lexists).
    const nestedFilm = join(nestedInEngine, 'films/demo');
    mkdirSync(nestedFilm, {recursive: true});
    symlinkSync(join(temp, 'missing-nested.json'), join(nestedInEngine, 'frameforge.json'));
    assert.equal(externalProject(engine, nestedFilm), true);
    assert.equal(projectRoot(engine, nestedFilm), null);
  } finally {
    if (priorProject === undefined) delete process.env.FRAMEFORGE_PROJECT; else process.env.FRAMEFORGE_PROJECT = priorProject;
    if (priorEntry === undefined) delete process.env.VIDEO_ENTRY; else process.env.VIDEO_ENTRY = priorEntry;
    rmSync(temp, {recursive: true, force: true});
    rmSync(nestedInEngine, {recursive: true, force: true});
  }
});

test('studio /api/media, /api/file, and /api/project reject engine shared audio for orphan and broken-project runs while serving engine studio', {timeout: 90000}, async () => {
  const temp = mkdtempSync(join(tmpdir(), 'ff-studio-api-guard-'));
  const generated = join(engine, 'public/audio/generated');
  mkdirSync(generated, {recursive: true});
  const slug = `api-guard-${randomBytes(4).toString('hex')}`;
  const engDir = join(generated, slug);
  mkdirSync(engDir, {recursive: true});
  const engVoice = join(engDir, 'voice.wav');
  const engSfx = join(engDir, 'sfx.json');
  writeFileSync(engVoice, 'API_GUARD_ENGINE_VOICE');
  writeFileSync(engSfx, '{"sentinel":"api-guard-engine-sfx"}');

  const nestedInEngine = mkdtempSync(join(engine, 'guard-api-nested-'));
  const brokenNested = mkdtempSync(join(engine, 'guard-api-broken-'));
  const traits = detectFsTraits(temp);

  const startStudio = async (envExtra: Record<string, string | undefined>) => {
    const socket = createServer(); await new Promise<void>(done => socket.listen(0, '127.0.0.1', done));
    const address = socket.address(); assert.ok(address && typeof address !== 'string');
    const port = address.port; await new Promise<void>(done => socket.close(() => done()));
    const env: NodeJS.ProcessEnv = {...process.env};
    delete env.FRAMEFORGE_PROJECT;
    delete env.VIDEO_ENTRY;
    for (const [k, v] of Object.entries(envExtra)) {
      if (v === undefined) delete env[k]; else env[k] = v;
    }
    const child = spawn(process.execPath, [join(engine, 'node_modules/vite/bin/vite.js'), '--host', '127.0.0.1', '--port', String(port), '--strictPort'], {cwd: engine, env, stdio: 'pipe'});
    let logs = ''; child.stderr.on('data', chunk => { logs += String(chunk); });
    let ready = false;
    for (let i = 0; i < 200 && !ready; i++) {
      if (child.exitCode !== null) throw new Error(logs);
      try { await fetch(`http://127.0.0.1:${port}/`); ready = true; } catch { await pause(50); }
    }
    assert.ok(ready, logs);
    return {port, stop: async () => { child.kill('SIGTERM'); await new Promise<void>(done => child.once('exit', () => done())); }};
  };

  try {
    // Prepare nested-in-engine project with its own generated audio.
    mkdirSync(join(nestedInEngine, 'public/audio/generated', slug), {recursive: true});
    writeFileSync(join(nestedInEngine, 'frameforge.json'), JSON.stringify({engine, films: 'films'}));
    writeFileSync(join(nestedInEngine, 'public/audio/generated', slug, 'voice.wav'), 'NESTED_PROJECT_VOICE');

    // 1. Orphan external VIDEO_ENTRY (externalProject=true, projectRoot=null).
    const orphanDir = join(temp, 'orphan-studio');
    mkdirSync(orphanDir, {recursive: true});
    const orphanEntry = join(orphanDir, 'entry.tsx');
    writeFileSync(orphanEntry, 'import React from "react";\nexport const Root = () => null;\n');
    const orphanVite = await startStudio({VIDEO_ENTRY: orphanEntry});
    try {
      const host = {Host: `127.0.0.1:${orphanVite.port}`};
      const media = await rawReq(orphanVite.port, `/api/media?path=public/audio/generated/${slug}/voice.wav`, {headers: host});
      assert.equal(media.status, 403, 'orphan /api/media must reject engine generated audio');
      assert.doesNotMatch(media.body, /API_GUARD_ENGINE_VOICE/);
      const file = await rawReq(orphanVite.port, `/api/file?path=public/audio/generated/${slug}/sfx.json`, {headers: host});
      assert.equal(file.status, 403, 'orphan /api/file must reject engine generated sfx.json');
      assert.doesNotMatch(file.body, /api-guard-engine-sfx/);
      if (traits.caseInsensitive) {
        const upper = await rawReq(orphanVite.port, `/api/media?path=PUBLIC/AUDIO/GENERATED/${slug}/voice.wav`, {headers: host});
        assert.equal(upper.status, 403, 'orphan /api/media uppercase must reject engine generated audio');
      }
      const nestedRel = `${basename(nestedInEngine)}/public/audio/generated/${slug}/voice.wav`;
      const nestedRes = await rawReq(orphanVite.port, `/api/media?path=${encodeURIComponent(nestedRel)}`, {headers: host});
      assert.equal(nestedRes.status, 403, 'orphan /api/media must not leak nested project generated audio');
      assert.doesNotMatch(nestedRes.body, /NESTED_PROJECT_VOICE/);
    } finally { await orphanVite.stop(); }

    // 2. Broken symlink frameforge.json nested inside engine (externalProject=true, projectRoot=null).
    mkdirSync(join(brokenNested, 'films'), {recursive: true});
    symlinkSync(join(temp, 'missing-frameforge.json'), join(brokenNested, 'frameforge.json'));
    const brokenEntry = join(brokenNested, 'films/entry.tsx');
    writeFileSync(brokenEntry, 'import React from "react";\nexport const Root = () => null;\n');
    const brokenVite = await startStudio({VIDEO_ENTRY: brokenEntry});
    try {
      const host = {Host: `127.0.0.1:${brokenVite.port}`};
      const media = await rawReq(brokenVite.port, `/api/media?path=public/audio/generated/${slug}/voice.wav`, {headers: host});
      assert.equal(media.status, 403, 'broken nested project /api/media must reject engine generated audio');
      assert.doesNotMatch(media.body, /API_GUARD_ENGINE_VOICE/);
      const file = await rawReq(brokenVite.port, `/api/file?path=public/audio/generated/${slug}/sfx.json`, {headers: host});
      assert.equal(file.status, 403, 'broken nested project /api/file must reject engine generated sfx.json');
      assert.doesNotMatch(file.body, /api-guard-engine-sfx/);
    } finally { await brokenVite.stop(); }

    // 3. Valid external project: own generated audio allowed, child project generated audio and symlinked /api/project audio.json rejected.
    const extProj = join(temp, 'ext-proj');
    const childProj = join(extProj, 'child-proj');
    mkdirSync(join(extProj, 'films', slug), {recursive: true});
    mkdirSync(join(extProj, 'public/audio/generated', slug), {recursive: true});
    mkdirSync(join(childProj, 'public/audio/generated', slug), {recursive: true});
    writeFileSync(join(extProj, 'frameforge.json'), JSON.stringify({engine, films: 'films'}));
    writeFileSync(join(childProj, 'frameforge.json'), JSON.stringify({engine, films: 'films'}));
    writeFileSync(join(extProj, 'public/audio/generated', slug, 'voice.wav'), 'EXT_OWN_VOICE');
    writeFileSync(join(childProj, 'public/audio/generated', slug, 'voice.wav'), 'CHILD_PROJ_VOICE');
    writeFileSync(join(extProj, 'films', slug, 'entry.tsx'), '<Composition id="Demo" fps={30} durationInFrames={30} />\n');
    symlinkSync(engSfx, join(extProj, 'films', slug, 'audio.json'));
    const extVite = await startStudio({FRAMEFORGE_PROJECT: extProj, VIDEO_ENTRY: join(extProj, 'films', slug, 'entry.tsx')});
    try {
      const host = {Host: `127.0.0.1:${extVite.port}`};
      const ownMedia = await rawReq(extVite.port, `/api/media?path=public/audio/generated/${slug}/voice.wav`, {headers: host});
      assert.equal(ownMedia.status, 200);
      assert.equal(ownMedia.body, 'EXT_OWN_VOICE');
      const childMedia = await rawReq(extVite.port, `/api/media?path=child-proj/public/audio/generated/${slug}/voice.wav`, {headers: host});
      assert.equal(childMedia.status, 403, 'external project /api/media must reject nested child project generated audio');
      assert.doesNotMatch(childMedia.body, /CHILD_PROJ_VOICE/);
      const projRes = await rawReq(extVite.port, '/api/project', {headers: host});
      assert.equal(projRes.status, 403, '/api/project must reject film metadata symlinked to engine shared audio');
      assert.doesNotMatch(projRes.body, /api-guard-engine-sfx/);
    } finally { await extVite.stop(); }

    // 4. Engine project studio: /api/media and /api/file serve engine's own generated audio (normal path preserved).
    const engineVite = await startStudio({});
    try {
      const host = {Host: `127.0.0.1:${engineVite.port}`};
      const media = await rawReq(engineVite.port, `/api/media?path=public/audio/generated/${slug}/voice.wav`, {headers: host});
      assert.equal(media.status, 200, 'engine studio /api/media must serve engine generated audio');
      assert.equal(media.body, 'API_GUARD_ENGINE_VOICE');
      const file = await rawReq(engineVite.port, `/api/file?path=public/audio/generated/${slug}/sfx.json`, {headers: host});
      assert.equal(file.status, 200, 'engine studio /api/file must serve engine generated sfx.json');
      assert.match(file.body, /api-guard-engine-sfx/);
    } finally { await engineVite.stop(); }
  } finally {
    rmSync(engDir, {recursive: true, force: true});
    rmSync(nestedInEngine, {recursive: true, force: true});
    rmSync(brokenNested, {recursive: true, force: true});
    rmSync(temp, {recursive: true, force: true});
  }
});

test('voice.py safe_subdir enforces authorize_destination when project_root is None (orphan --out subdir project)', {timeout: 30000}, () => {
  const temp = mkdtempSync(join(tmpdir(), 'ff-subdir-guard-'));
  const slug = `sub-${randomBytes(4).toString('hex')}`;
  const envNoProject = {...process.env};
  delete envNoProject.FRAMEFORGE_PROJECT;
  delete envNoProject.VIDEO_ENTRY;
  try {
    const orphanFilm = join(temp, 'orphan/films', slug);
    mkdirSync(orphanFilm, {recursive: true});
    const orphanSpec = join(orphanFilm, 'narration.json');
    writeFileSync(orphanSpec, JSON.stringify({slug, language: 'en', voice: {provider: 'silent'}, lines: [{id: 'a', text: 'orphan line'}]}));

    const attackOut = join(temp, 'attack-out');
    const victimVoiceProj = join(attackOut, slug, 'voice');
    mkdirSync(victimVoiceProj, {recursive: true});
    writeFileSync(join(victimVoiceProj, 'frameforge.json'), JSON.stringify({engine, films: 'films'}));

    const run = spawnSync('python3', [join(engine, 'scripts/assets/voice.py'), orphanSpec, '--out', attackOut], {cwd: engine, env: envNoProject, encoding: 'utf8'});
    assert.notEqual(run.status, 0, 'orphan --out must reject <out>/<slug>/voice that is a Frameforge project');
    assert.ok(!existsSync(join(victimVoiceProj, 'manifest.json')), 'manifest.json must not be written into victim project');
  } finally {
    rmSync(temp, {recursive: true, force: true});
  }
});

test('Node audio-guard.mjs and Python audio_guard.py agree on shared parity table including missing paths, symlinked FRAMEFORGE_PROJECT, loops, and deep chains', {timeout: 60000}, () => {
  const temp = mkdtempSync(join(tmpdir(), 'ff-parity-'));
  const realTemp = realpathSync.native(temp);
  const nestedInEngine = mkdtempSync(join(engine, 'guard-parity-nested-'));
  const engLinkDir = mkdtempSync(join(engine, 'guard-parity-link-'));
  const priorProject = process.env.FRAMEFORGE_PROJECT, priorEntry = process.env.VIDEO_ENTRY;
  delete process.env.FRAMEFORGE_PROJECT;
  delete process.env.VIDEO_ENTRY;

  const pyEval = (code: string, envExtra: Record<string, string> = {}) => {
    const env = {...process.env, ...envExtra};
    if (!('FRAMEFORGE_PROJECT' in envExtra)) delete env.FRAMEFORGE_PROJECT;
    delete env.VIDEO_ENTRY;
    const r = spawnSync('python3', ['-c', `import sys, json, os\nsys.path.insert(0, ${JSON.stringify(join(engine, 'scripts/assets'))})\nimport audio_guard\n${code}`], {
      cwd: engine, env, encoding: 'utf8',
    });
    assert.equal(r.status, 0, `python failed: ${r.stderr}`);
    return JSON.parse(r.stdout.trim());
  };

  try {
    const proj = join(temp, 'proj');
    const projReal = join(realTemp, 'proj');
    const otherProj = join(temp, 'other-proj');
    const otherProjReal = join(realTemp, 'other-proj');
    const projLink = join(temp, 'proj-link');
    const wsReal = join(realTemp, 'ws-real');
    const wsLink = join(realTemp, 'ws-link');
    const wsProj = join(wsReal, 'ws-proj');
    const engLink = join(realTemp, 'eng-link');
    const engParentLink = join(realTemp, 'eng-parent-link');
    const childProj = join(proj, 'child-proj');
    const orphanDir = join(temp, 'orphan');
    const orphanDir2 = join(temp, 'orphan2');
    const mockEng = join(realTemp, 'mock-engine');
    mkdirSync(join(proj, 'films/spot'), {recursive: true});
    mkdirSync(join(otherProj, 'films/spot'), {recursive: true});
    mkdirSync(join(wsProj, 'films/spot'), {recursive: true});
    mkdirSync(join(childProj, 'films/spot'), {recursive: true});
    mkdirSync(join(nestedInEngine, 'films/spot'), {recursive: true});
    mkdirSync(join(orphanDir, 'films/spot'), {recursive: true});
    mkdirSync(join(orphanDir2, 'films/spot'), {recursive: true});
    mkdirSync(join(mockEng, 'public/audio'), {recursive: true}); // generated does NOT exist yet
    writeFileSync(join(proj, 'frameforge.json'), JSON.stringify({engine, films: 'films'}));
    writeFileSync(join(otherProj, 'frameforge.json'), JSON.stringify({engine, films: 'films'}));
    writeFileSync(join(wsProj, 'frameforge.json'), JSON.stringify({engine, films: 'films'}));
    writeFileSync(join(childProj, 'frameforge.json'), JSON.stringify({engine, films: 'films'}));
    writeFileSync(join(nestedInEngine, 'frameforge.json'), JSON.stringify({engine, films: 'films'}));
    symlinkSync(projReal, projLink, 'dir');
    symlinkSync(wsReal, wsLink, 'dir');
    symlinkSync(engine, engLink, 'dir');
    symlinkSync(resolve(engine, '..'), engParentLink, 'dir');

    const projSpec = join(proj, 'films/spot/audio.json');
    const projSpecReal = join(projReal, 'films/spot/audio.json');
    const projLinkSpec = join(projLink, 'films/spot/audio.json');
    const wsProjSpec = join(wsLink, 'ws-proj/films/spot/audio.json');
    const otherProjSpec = join(otherProj, 'films/spot/audio.json');
    const childSpec = join(childProj, 'films/spot/audio.json');
    const nestedSpec = join(nestedInEngine, 'films/spot/audio.json');
    const orphanSpec = join(orphanDir, 'films/spot/audio.json');
    const orphanSpec2 = join(orphanDir2, 'films/spot/audio.json');
    const engSpec = join(engine, 'examples/samples/cafe-morning/audio.json');
    const engLinkSpec = join(engLink, 'examples/samples/cafe-morning/audio.json');
    const engParentSpec = join(engParentLink, basename(engine), 'examples/samples/cafe-morning/audio.json');
    for (const p of [projSpec, wsProjSpec, otherProjSpec, childSpec, nestedSpec, orphanSpec, orphanSpec2]) writeFileSync(p, '{}');

    // Cross-owner directory symlinks: project -> engine, project -> other project, engine -> project, nested -> engine shared generated.
    const projToEngSub = join(proj, 'link-eng-samples');
    symlinkSync(join(engine, 'examples/samples'), projToEngSub, 'dir');
    const projToEngRoot = join(proj, 'link-eng-root');
    symlinkSync(engine, projToEngRoot, 'dir');
    const projToOtherRoot = join(proj, 'link-other-root');
    symlinkSync(otherProjReal, projToOtherRoot, 'dir');
    const projToOtherSub = join(proj, 'link-other-films');
    symlinkSync(join(otherProjReal, 'films'), projToOtherSub, 'dir');
    const engToOtherProj = join(engLinkDir, 'link-other-proj');
    symlinkSync(otherProjReal, engToOtherProj, 'dir');
    const engToNestedProj = join(engLinkDir, 'link-nested-proj');
    symlinkSync(nestedInEngine, engToNestedProj, 'dir');
    const nestedToEngGen = join(nestedInEngine, 'link-eng-gen');
    mkdirSync(join(engine, 'public/audio/generated'), {recursive: true});
    symlinkSync(join(engine, 'public/audio/generated'), nestedToEngGen, 'dir');

    // Spec file itself is a symlink (engine, project, orphan).
    const engFileLink = join(engLinkDir, 'spec-link.json');
    symlinkSync(engSpec, engFileLink);
    const projSelfFileLink = join(proj, 'films/spot/self-link.json');
    symlinkSync(projSpecReal, projSelfFileLink);
    const projEngFileLink = join(proj, 'films/spot/eng-link.json');
    symlinkSync(engSpec, projEngFileLink);
    const orphanFileLink = join(orphanDir, 'films/spot/orphan2-link.json');
    symlinkSync(orphanSpec2, orphanFileLink);

    const brokenSpec = join(proj, 'broken-spec.json');
    symlinkSync(join(proj, 'does-not-exist.json'), brokenSpec);
    const brokenSub = join(projReal, 'broken-sub');
    symlinkSync(join(projReal, 'no-such-subdir'), brokenSub);
    const loopToRoot = join(proj, 'loop-to-root');
    symlinkSync(projReal, loopToRoot, 'dir');

    // Symlink loop and deep chains (17 hops within limit, 45 hops exceeding limit).
    const loopA = join(realTemp, 'loopA'), loopB = join(realTemp, 'loopB');
    symlinkSync(loopB, loopA);
    symlinkSync(loopA, loopB);
    const projLoopA = join(projReal, 'ploopA'), projLoopB = join(projReal, 'ploopB');
    symlinkSync(projLoopB, projLoopA);
    symlinkSync(projLoopA, projLoopB);

    const missingGen = join(mockEng, 'public/audio/generated');
    let prev17 = join(missingGen, 'slug17');
    for (let i = 1; i <= 17; i++) { const h = join(realTemp, `hop17-${i}`); symlinkSync(prev17, h); prev17 = h; }
    const hop17 = prev17;
    let prev45 = join(missingGen, 'slug45');
    for (let i = 1; i <= 45; i++) { const h = join(realTemp, `hop45-${i}`); symlinkSync(prev45, h); prev45 = h; }
    const hop45 = prev45;

    // 1. sameEntity parity
    const sameCases: [string, string, string, boolean][] = [
      ['temp vs realTemp', proj, projReal, true],
      ['symlink vs real', projLink, projReal, true],
      ['broken symlink vs target', brokenSpec, join(projReal, 'does-not-exist.json'), true],
      ['symlink loop vs temp (no crash)', loopA, realTemp, false],
      ['symlink loop vs self (rejected)', loopA, loopA, false],
    ];
    for (const [label, a, b, expected] of sameCases) {
      const n = sameEntity(a, b);
      const p = pyEval(`print(json.dumps(audio_guard._same_entity(${JSON.stringify(a)}, ${JSON.stringify(b)})))`);
      assert.equal(n, expected, `Node sameEntity ${label}`);
      assert.equal(p, expected, `Python _same_entity ${label}`);
    }

    // 2. isWithinEntity parity (including missing root, 17-hop chain, loop, 45-hop chain)
    const withinCases: [string, string, string, boolean][] = [
      ['missing root + 17-hop broken symlink', missingGen, join(hop17, 'voice.wav'), true],
      ['missing root + symlink loop (no crash)', missingGen, loopA, false],
      ['missing root + path under symlink loop (no crash)', missingGen, join(loopA, 'sub/voice.wav'), false],
      ['missing root + 45-hop deep chain (no crash)', missingGen, join(hop45, 'voice.wav'), false],
      ['existing root + symlink loop outside (no crash)', projReal, loopA, false],
    ];
    for (const [label, rootP, candP, expected] of withinCases) {
      const n = isWithinEntity(rootP, candP);
      const p = pyEval(`print(json.dumps(audio_guard._is_within_entity(${JSON.stringify(rootP)}, ${JSON.stringify(candP)})))`);
      assert.equal(n, expected, `Node isWithinEntity ${label}`);
      assert.equal(p, expected, `Python _is_within_entity ${label}`);
    }

    // 3. hasSymlinkEscape parity
    const symCases: [string, string, string, boolean][] = [
      ['symlink root + spec under symlink root', projLink, join(projLink, 'films/spot/audio.json'), false],
      ['symlink root + spec under real root', projLink, join(projReal, 'films/spot/audio.json'), false],
      ['real root + spec under symlink root (root alias)', projReal, join(projLink, 'films/spot/audio.json'), false],
      ['engine root + spec under direct engine symlink', engine, engLinkSpec, false],
      ['symlink root + interior loop-to-root symlink', projLink, join(projLink, 'loop-to-root/films/spot/audio.json'), true],
      ['real root + interior loop-to-root symlink', projReal, join(projReal, 'loop-to-root/films/spot/audio.json'), true],
      ['real root + interior loop-to-root via symlink root', projReal, join(projLink, 'loop-to-root/films/spot/audio.json'), true],
      ['other project folder symlink -> proj root', otherProjReal, join(projToOtherRoot, 'films/spot/audio.json'), true],
      ['broken symlink inside root', projReal, brokenSpec, true],
      ['symlink loop inside root', projReal, projLoopA, true],
      ['path under symlink loop inside root', projReal, join(projLoopA, 'audio.json'), true],
    ];
    for (const [label, r, t, expected] of symCases) {
      const n = hasSymlinkEscape(r, t);
      const p = pyEval(`print(json.dumps(audio_guard._has_symlink_between(${JSON.stringify(r)}, ${JSON.stringify(t)})))`);
      assert.equal(n, expected, `Node hasSymlinkEscape ${label}`);
      assert.equal(p, expected, `Python _has_symlink_between ${label}`);
    }

    // 4. Owner classification parity: Node (externalProject + projectRoot) vs Python (_owner_of_spec)
    const ownerCases: [string, string, string | null, 'engine' | 'project' | 'reject_or_orphan', string | null][] = [
      ['existing spec in proj', projSpec, null, 'project', projReal],
      ['existing spec in child proj', childSpec, null, 'project', realpathSync.native(childProj)],
      ['existing spec in nested-in-engine', nestedSpec, null, 'project', realpathSync.native(nestedInEngine)],
      ['missing direct file in proj', join(proj, 'missing.json'), null, 'project', projReal],
      ['missing subdir file in proj', join(proj, 'missing-dir/audio.json'), null, 'project', projReal],
      ['missing direct file in nested-in-engine', join(nestedInEngine, 'missing.json'), null, 'project', realpathSync.native(nestedInEngine)],
      ['missing subdir file in nested-in-engine', join(nestedInEngine, 'no-such-dir/audio.json'), null, 'project', realpathSync.native(nestedInEngine)],
      ['broken symlink spec in proj', brokenSpec, null, 'reject_or_orphan', null],
      ['symlink loop spec in proj', projLoopA, null, 'reject_or_orphan', null],
      ['45-hop deep symlink spec', hop45, null, 'reject_or_orphan', null],
      ['symlinked FRAMEFORGE_PROJECT + spec under link', projLinkSpec, projLink, 'project', projReal],
      ['symlinked FRAMEFORGE_PROJECT + real spec', projSpecReal, projLink, 'project', projReal],
      ['real FRAMEFORGE_PROJECT + spec under link', projLinkSpec, projReal, 'project', projReal],
      ['unset FRAMEFORGE_PROJECT + spec under link', projLinkSpec, null, 'project', projReal],
      ['real FRAMEFORGE_PROJECT + real spec', projSpecReal, projReal, 'project', projReal],
      ['unset FRAMEFORGE_PROJECT + real spec', projSpecReal, null, 'project', projReal],
      ['real FRAMEFORGE_PROJECT + spec via /tmp alias', projSpec, projReal, 'project', projReal],
      ['project under symlinked parent dir (unset)', wsProjSpec, null, 'project', realpathSync.native(wsProj)],
      ['project under symlinked parent dir (env=real)', wsProjSpec, realpathSync.native(wsProj), 'project', realpathSync.native(wsProj)],
      ['project under symlinked parent dir (env=link)', wsProjSpec, join(wsLink, 'ws-proj'), 'project', realpathSync.native(wsProj)],
      ['direct engine symlink sample (unset)', engLinkSpec, null, 'engine', null],
      ['direct engine symlink sample (env=ENGINE)', engLinkSpec, engine, 'engine', null],
      ['direct engine symlink sample (env=engLink)', engLinkSpec, engLink, 'engine', null],
      ['engine under symlinked parent dir (unset)', engParentSpec, null, 'engine', null],
      ['engine under symlinked parent dir (env=ENGINE)', engParentSpec, engine, 'engine', null],
      ['FRAMEFORGE_PROJECT=proj + nested child spec', childSpec, projReal, 'reject_or_orphan', null],
      ['FRAMEFORGE_PROJECT=proj + engine sample', engSpec, projReal, 'reject_or_orphan', null],
      ['FRAMEFORGE_PROJECT=ENGINE + engine sample', engSpec, engine, 'engine', null],
      ['engine sample without FRAMEFORGE_PROJECT', engSpec, null, 'engine', null],
      ['orphan spec', orphanSpec, null, 'reject_or_orphan', null],
      // Invalid FRAMEFORGE_PROJECT paths (missing subdir, broken symlink, cross-owner symlink)
      ['FRAMEFORGE_PROJECT=<proj>/missing + proj spec', projSpecReal, join(projReal, 'missing'), 'reject_or_orphan', null],
      ['FRAMEFORGE_PROJECT=<proj>/broken-sub + proj spec', projSpecReal, brokenSub, 'reject_or_orphan', null],
      ['FRAMEFORGE_PROJECT=proj/link-eng-root + eng spec', engSpec, projToEngRoot, 'reject_or_orphan', null],
      ['FRAMEFORGE_PROJECT=proj/link-other-root + other spec', otherProjSpec, projToOtherRoot, 'reject_or_orphan', null],
      // Cross-owner symlinks: project folder -> engine (with and without FRAMEFORGE_PROJECT)
      ['proj folder -> engine/examples/samples (unset)', join(projToEngSub, 'cafe-morning/audio.json'), null, 'reject_or_orphan', null],
      ['proj folder -> engine/examples/samples (env=proj)', join(projToEngSub, 'cafe-morning/audio.json'), projReal, 'reject_or_orphan', null],
      ['proj folder -> engine/examples/samples (env=ENGINE)', join(projToEngSub, 'cafe-morning/audio.json'), engine, 'reject_or_orphan', null],
      ['proj folder -> engine root (unset)', join(projToEngRoot, 'examples/samples/cafe-morning/audio.json'), null, 'reject_or_orphan', null],
      ['proj folder -> engine root (env=proj)', join(projToEngRoot, 'examples/samples/cafe-morning/audio.json'), projReal, 'reject_or_orphan', null],
      ['proj folder -> engine root (env=ENGINE)', join(projToEngRoot, 'examples/samples/cafe-morning/audio.json'), engine, 'reject_or_orphan', null],
      ['nested-in-engine folder -> engine shared generated (unset)', join(nestedToEngGen, 'cafe-morning/audio.json'), null, 'reject_or_orphan', null],
      ['nested-in-engine folder -> engine shared generated (env=nested)', join(nestedToEngGen, 'cafe-morning/audio.json'), realpathSync.native(nestedInEngine), 'reject_or_orphan', null],
      // Cross-owner symlinks: project folder -> other project (with and without FRAMEFORGE_PROJECT)
      ['proj folder -> otherProj root (unset)', join(projToOtherRoot, 'films/spot/audio.json'), null, 'reject_or_orphan', null],
      ['proj folder -> otherProj root (env=proj)', join(projToOtherRoot, 'films/spot/audio.json'), projReal, 'reject_or_orphan', null],
      ['proj folder -> otherProj root (env=otherProj)', join(projToOtherRoot, 'films/spot/audio.json'), otherProjReal, 'reject_or_orphan', null],
      ['proj folder -> otherProj/films (unset)', join(projToOtherSub, 'spot/audio.json'), null, 'reject_or_orphan', null],
      ['proj folder -> otherProj/films (env=proj)', join(projToOtherSub, 'spot/audio.json'), projReal, 'reject_or_orphan', null],
      ['proj folder -> otherProj/films (env=otherProj)', join(projToOtherSub, 'spot/audio.json'), otherProjReal, 'reject_or_orphan', null],
      // Cross-owner symlinks: engine folder -> project (with and without FRAMEFORGE_PROJECT)
      ['engine folder -> otherProj (unset)', join(engToOtherProj, 'films/spot/audio.json'), null, 'reject_or_orphan', null],
      ['engine folder -> otherProj (env=ENGINE)', join(engToOtherProj, 'films/spot/audio.json'), engine, 'reject_or_orphan', null],
      ['engine folder -> otherProj (env=otherProj)', join(engToOtherProj, 'films/spot/audio.json'), otherProjReal, 'reject_or_orphan', null],
      ['engine folder -> nestedInEngine (unset)', join(engToNestedProj, 'films/spot/audio.json'), null, 'reject_or_orphan', null],
      ['engine folder -> nestedInEngine (env=ENGINE)', join(engToNestedProj, 'films/spot/audio.json'), engine, 'reject_or_orphan', null],
      ['engine folder -> nestedInEngine (env=nestedInEngine)', join(engToNestedProj, 'films/spot/audio.json'), realpathSync.native(nestedInEngine), 'reject_or_orphan', null],
      // Spec file itself is a symlink
      ['engine spec file itself is symlink', engFileLink, null, 'reject_or_orphan', null],
      ['proj spec file itself is symlink -> self (unset)', projSelfFileLink, null, 'reject_or_orphan', null],
      ['proj spec file itself is symlink -> self (env=proj)', projSelfFileLink, projReal, 'reject_or_orphan', null],
      ['proj spec file itself is symlink -> engine (unset)', projEngFileLink, null, 'reject_or_orphan', null],
      ['orphan spec file itself is symlink -> orphan2', orphanFileLink, null, 'reject_or_orphan', null],
    ];
    for (const [label, specP, envP, expectKind, expectRoot] of ownerCases) {
      if (envP) process.env.FRAMEFORGE_PROJECT = envP; else delete process.env.FRAMEFORGE_PROJECT;
      const nExt = externalProject(engine, specP);
      const nPr = projectRoot(engine, specP);
      const nodeKind = !nExt ? 'engine' : (nPr ? 'project' : 'reject_or_orphan');
      const pOwner = pyEval(`
out = {}
try:
  kind, root = audio_guard._owner_of_spec(${JSON.stringify(engine)}, ${JSON.stringify(specP)})
  out = {"ok": True, "kind": kind, "root": root}
  try:
    pr, out_root = audio_guard.resolve_audio_output(${JSON.stringify(engine)}, ${JSON.stringify(specP)})
    out["dest"] = audio_guard.safe_generated_folder(${JSON.stringify(engine)}, pr, out_root, "spot")
  except SystemExit as e:
    out["dest"] = None
    out["destErr"] = str(e)
except SystemExit as e:
  out = {"ok": False, "err": str(e), "dest": None}
print(json.dumps(out))
`, envP ? {FRAMEFORGE_PROJECT: envP} : {});
      const pyKind = !pOwner.ok || pOwner.kind === 'orphan' ? 'reject_or_orphan' : pOwner.kind;
      assert.equal(nodeKind, expectKind, `Node owner ${label}`);
      assert.equal(pyKind, expectKind, `Python owner ${label}`);
      if (expectKind === 'project' && expectRoot) {
        assert.ok(nPr && sameEntity(nPr, expectRoot), `Node root ${label}`);
        assert.ok(pOwner.root && sameEntity(pOwner.root, expectRoot), `Python root ${label}`);
        assert.ok(pOwner.dest && sameEntity(pOwner.dest, join(expectRoot, 'public/audio/generated/spot')), `Python write dest ${label}`);
      } else if (expectKind === 'engine') {
        assert.ok(pOwner.dest && sameEntity(pOwner.dest, join(engine, 'public/audio/generated/spot')), `Python engine write dest ${label}`);
      } else {
        assert.equal(pOwner.dest, null, `Python rejected/orphan must have no default write dest: ${label}`);
      }
    }

    // 4b. FRAMEFORGE_PROJECT pointing to missing subdir / broken symlink without VIDEO_ENTRY returns null (Node/Python parity).
    delete process.env.VIDEO_ENTRY;
    for (const [label, badEnv] of [
      ['missing subdir', join(projReal, 'missing')],
      ['broken symlink subdir', brokenSub],
      ['symlink inside proj -> engine', projToEngRoot],
      ['symlink inside proj -> otherProj', projToOtherRoot],
    ] as const) {
      process.env.FRAMEFORGE_PROJECT = badEnv;
      assert.equal(projectRoot(engine), null, `Node projectRoot without candidate must be null for ${label}`);
      assert.equal(externalProject(engine), true, `Node externalProject without candidate must be true for ${label}`);
    }

    // 4c. --out through direct project symlink is authorized inside own project and rejected across owners.
    const pyOutOk = pyEval(`
pr, out_root = audio_guard.resolve_audio_output(${JSON.stringify(engine)}, ${JSON.stringify(projLinkSpec)}, ${JSON.stringify(join(projLink, 'custom-out'))})
dest = audio_guard.safe_generated_folder(${JSON.stringify(engine)}, pr, out_root, "spot")
print(json.dumps({"pr": pr, "dest": dest}))
`, {FRAMEFORGE_PROJECT: projLink});
    assert.ok(sameEntity(pyOutOk.pr, projReal));
    assert.ok(sameEntity(pyOutOk.dest, join(projReal, 'custom-out/spot')));

    const pyOutCross = pyEval(`
try:
  audio_guard.authorize_destination(${JSON.stringify(engine)}, ${JSON.stringify(otherProjReal)}, ${JSON.stringify(join(engToOtherProj, 'custom-out'))})
  print(json.dumps({"allowed": True}))
except SystemExit as e:
  print(json.dumps({"allowed": False, "err": str(e)}))
`);
    assert.equal(pyOutCross.allowed, false, 'authorize_destination must reject destination via engine symlink to otherProj');

    // 5. Symlink loops and deep chains end in clean rejection (not uncaught crash) in both Node and Python guards.
    process.env.FRAMEFORGE_PROJECT = projReal;
    assert.throws(() => rejectSharedAudio(mockEng, join(hop17, 'voice.wav')), /External project access to engine-generated audio is disabled/);
    assert.throws(() => rejectSharedAudio(mockEng, hop45), /External project access to engine-generated audio is disabled/);
    assert.throws(() => rejectSharedAudio(mockEng, loopA), /External project access to engine-generated audio is disabled/);
    assert.throws(() => rejectSharedAudio(mockEng, join(loopA, 'sub/voice.wav')), /External project access to engine-generated audio is disabled/);
    for (const badDest of [hop17, hop45, loopA, join(loopA, 'sub')]) {
      const pyAuth = pyEval(`
try:
  audio_guard.authorize_destination(${JSON.stringify(mockEng)}, None, ${JSON.stringify(badDest)})
  print(json.dumps({"allowed": True}))
except SystemExit as e:
  print(json.dumps({"allowed": False, "err": str(e)}))
`);
      assert.equal(pyAuth.allowed, false, `Python authorize_destination must reject ${badDest}`);
    }
  } finally {
    if (priorProject === undefined) delete process.env.FRAMEFORGE_PROJECT; else process.env.FRAMEFORGE_PROJECT = priorProject;
    if (priorEntry === undefined) delete process.env.VIDEO_ENTRY; else process.env.VIDEO_ENTRY = priorEntry;
    rmSync(temp, {recursive: true, force: true});
    rmSync(nestedInEngine, {recursive: true, force: true});
    rmSync(engLinkDir, {recursive: true, force: true});
  }
});

test('external project with symlinked films folder into engine cannot write engine shared audio or bypass Studio R(b) guard', {timeout: 60000}, async () => {
  const temp = mkdtempSync(join(tmpdir(), 'ff-gp-symlink-'));
  const realTemp = realpathSync.native(temp);
  const slug = `gp-guard-${randomBytes(4).toString('hex')}`;
  const engDummyDir = mkdtempSync(join(engine, 'guard-gp-dummy-'));
  const engGenDir = join(engine, 'public/audio/generated', slug);
  mkdirSync(engGenDir, {recursive: true});
  const engVoice = join(engGenDir, 'voice.wav');
  const engSfx = join(engGenDir, 'sfx.json');
  writeFileSync(engVoice, 'GP_ENGINE_SENTINEL_VOICE');
  writeFileSync(engSfx, '{"sentinel":"gp-engine-sfx"}');
  const engVoiceBefore = hash(engVoice);
  const engSfxBefore = hash(engSfx);

  const envClean: NodeJS.ProcessEnv = {...process.env};
  delete envClean.FRAMEFORGE_PROJECT;
  delete envClean.VIDEO_ENTRY;

  try {
    // 1. W: voice.py via <ext-gp>/films(symlink->engine)/<slug>/narration.json without FRAMEFORGE_PROJECT must fail and leave engine untouched.
    mkdirSync(join(engDummyDir, slug), {recursive: true});
    writeFileSync(join(engDummyDir, slug, 'narration.json'), JSON.stringify({
      slug, language: 'en', voice: {provider: 'silent'}, lines: [{id: 'a', text: 'grandparent symlink write test'}],
    }));
    const extGp = join(realTemp, 'ext-gp');
    mkdirSync(extGp, {recursive: true});
    writeFileSync(join(extGp, 'frameforge.json'), JSON.stringify({engine, films: 'films'}));
    symlinkSync(engDummyDir, join(extGp, 'films'), 'dir');

    const voiceRun = spawnSync('python3', [join(engine, 'scripts/assets/voice.py'), join(extGp, 'films', slug, 'narration.json')], {
      cwd: engine, env: envClean, encoding: 'utf8',
    });
    assert.notEqual(voiceRun.status, 0, 'voice.py must refuse symlinked ancestor crossing from external project into engine');
    assert.equal(hash(engVoice), engVoiceBefore, 'engine voice.wav must remain untouched');

    // 2. R(c)/R(b): Studio with VIDEO_ENTRY=<ext-gp-samples>/films(symlink->engine/examples/samples)/cafe-morning/entry.tsx must reject engine shared audio.
    const extSamples = join(realTemp, 'ext-gp-samples');
    mkdirSync(extSamples, {recursive: true});
    writeFileSync(join(extSamples, 'frameforge.json'), JSON.stringify({engine, films: 'films'}));
    symlinkSync(join(engine, 'examples/samples'), join(extSamples, 'films'), 'dir');

    const startStudio = async (envExtra: Record<string, string>) => {
      const socket = createServer(); await new Promise<void>(done => socket.listen(0, '127.0.0.1', done));
      const address = socket.address(); assert.ok(address && typeof address !== 'string');
      const port = address.port; await new Promise<void>(done => socket.close(() => done()));
      const child = spawn(process.execPath, [join(engine, 'node_modules/vite/bin/vite.js'), '--host', '127.0.0.1', '--port', String(port), '--strictPort'], {
        cwd: engine, env: {...envClean, ...envExtra}, stdio: 'pipe',
      });
      let logs = ''; child.stderr.on('data', c => { logs += String(c); });
      let ready = false;
      for (let i = 0; i < 200 && !ready; i++) {
        if (child.exitCode !== null) throw new Error(logs);
        try { await fetch(`http://127.0.0.1:${port}/`); ready = true; } catch { await pause(50); }
      }
      assert.ok(ready, logs);
      return {port, stop: async () => { child.kill('SIGTERM'); await new Promise<void>(done => child.once('exit', () => done())); }};
    };

    const gpStudio = await startStudio({VIDEO_ENTRY: join(extSamples, 'films/cafe-morning/entry.tsx')});
    try {
      const res = await rawReq(gpStudio.port, `/audio/generated/${slug}/voice.wav`);
      assert.equal(res.status, 403, 'Studio must classify symlink-into-engine VIDEO_ENTRY as external and block engine shared audio');
      assert.doesNotMatch(res.body, /GP_ENGINE_SENTINEL_VOICE/);
    } finally { await gpStudio.stop(); }

    // 3. R(b): POST /api/request with process.json symlinked to engine shared sfx.json must return 403 without reading or modifying it.
    const reqProj = join(realTemp, 'req-proj');
    mkdirSync(join(reqProj, 'films/spot-req'), {recursive: true});
    writeFileSync(join(reqProj, 'frameforge.json'), JSON.stringify({engine, films: 'films'}));
    writeFileSync(join(reqProj, 'films/spot-req/entry.tsx'), '<Composition id="ReqSpot" fps={30} durationInFrames={60} />\n');
    symlinkSync(engSfx, join(reqProj, 'films/spot-req/process.json'));

    const reqStudio = await startStudio({FRAMEFORGE_PROJECT: reqProj, VIDEO_ENTRY: join(reqProj, 'films/spot-req/entry.tsx')});
    try {
      const res = await fetch(`http://127.0.0.1:${reqStudio.port}/api/request`, {
        method: 'POST',
        headers: {Origin: `http://127.0.0.1:${reqStudio.port}`, 'Content-Type': 'application/json'},
        body: JSON.stringify({compositionId: 'ReqSpot', text: 'test request'}),
      });
      const text = await res.text();
      assert.equal(res.status, 403, `POST /api/request must reject process.json symlinked to engine shared audio: ${text}`);
      assert.doesNotMatch(text, /process\.json needs a brief path|gp-engine-sfx/);
      assert.equal(hash(engSfx), engSfxBefore, 'engine sfx.json must remain untouched');
    } finally { await reqStudio.stop(); }
  } finally {
    rmSync(engDummyDir, {recursive: true, force: true});
    rmSync(engGenDir, {recursive: true, force: true});
    rmSync(temp, {recursive: true, force: true});
  }
});

test('direct root symlinks (engine & project), /var/tmp alias, --out via project symlink, and brief-check shared audio guard', {timeout: 90000}, () => {
  const temp = mkdtempSync(join(tmpdir(), 'ff-root-alias-'));
  const realTemp = realpathSync.native(temp);
  const varTmpDir = existsSync('/var/tmp') ? mkdtempSync('/var/tmp/ff-vartmp-') : null;
  const slug = `alias-${randomBytes(4).toString('hex')}`;
  const engGenDir = join(engine, 'public/audio/generated', slug);
  mkdirSync(engGenDir, {recursive: true});
  const engSecret = join(engGenDir, 'SECRET.md');
  writeFileSync(engSecret, '# Brief\n## Request\nTOP_SECRET_ENGINE_BRIEF_TOKEN\n');

  const priorProject = process.env.FRAMEFORGE_PROJECT, priorEntry = process.env.VIDEO_ENTRY;
  const envClean: NodeJS.ProcessEnv = {...process.env};
  delete envClean.FRAMEFORGE_PROJECT;
  delete envClean.VIDEO_ENTRY;

  try {
    // 1. Project accessed via direct symlink (proj-link -> projReal) with unset / real / alias FRAMEFORGE_PROJECT and --out via alias.
    const projReal = join(realTemp, 'proj-real');
    const projLink = join(realTemp, 'proj-link');
    const filmDir = join(projReal, 'films', slug);
    mkdirSync(filmDir, {recursive: true});
    writeFileSync(join(projReal, 'frameforge.json'), JSON.stringify({engine, films: 'films'}));
    writeFileSync(join(filmDir, 'audio.json'), JSON.stringify({
      slug, durationSeconds: 2, bpm: 120, key: 'C major', mood: 'warm', seed: 31,
      loudness: {I: -16, TP: -1},
      sections: [{from: 0, to: 1, energy: 0.4}, {from: 1, to: 2, energy: 0.6}],
      hits: [1], sfx: [{name: 'pop', preset: 'pop', source: 'synth', length: 0.2}],
    }));
    writeFileSync(join(filmDir, 'narration.json'), JSON.stringify({
      slug, language: 'en', voice: {provider: 'silent'}, lines: [{id: 'a', text: 'alias voice check'}],
    }));
    symlinkSync(projReal, projLink, 'dir');

    for (const [label, envVal] of [['unset', undefined], ['real', projReal], ['alias', projLink]] as const) {
      const env = {...envClean};
      if (envVal) env.FRAMEFORGE_PROJECT = envVal;
      rmSync(join(projReal, 'public/audio/generated', slug), {recursive: true, force: true});
      const sc = spawnSync('python3', [join(engine, 'scripts/assets/score.py'), join(projLink, 'films', slug, 'audio.json')], {cwd: engine, env, encoding: 'utf8'});
      assert.equal(sc.status, 0, `score.py via projLink (${label}): ${sc.stderr}`);
      assert.ok(existsSync(join(projReal, 'public/audio/generated', slug, 'music.wav')), `music.wav written inside projReal (${label})`);

      const vc = spawnSync('python3', [join(engine, 'scripts/assets/voice.py'), join(projLink, 'films', slug, 'narration.json')], {cwd: engine, env, encoding: 'utf8'});
      assert.equal(vc.status, 0, `voice.py via projLink (${label}): ${vc.stderr}`);
      assert.ok(existsSync(join(projReal, 'public/audio/generated', slug, 'voice.wav')), `voice.wav written inside projReal (${label})`);

      const customOut = join(projLink, `custom-out-${label}`);
      const vcOut = spawnSync('python3', [join(engine, 'scripts/assets/voice.py'), join(projLink, 'films', slug, 'narration.json'), '--out', customOut], {cwd: engine, env, encoding: 'utf8'});
      assert.equal(vcOut.status, 0, `voice.py --out via projLink (${label}): ${vcOut.stderr}`);
      assert.ok(existsSync(join(projReal, `custom-out-${label}`, slug, 'voice.wav')), `voice.wav written inside custom-out-${label}`);

      if (envVal) process.env.FRAMEFORGE_PROJECT = envVal; else delete process.env.FRAMEFORGE_PROJECT;
      process.env.VIDEO_ENTRY = join(projLink, 'films', slug, 'entry.tsx');
      const args = encodeArgs([], [], 30, 1, [{clip: {src: `/audio/generated/${slug}/music.wav`, trimBefore: 0, startFrame: 0, volume: 1}, first: 0, last: 0}], 'out.mp4');
      assert.ok(args.includes(realpathSync.native(join(projReal, 'public/audio/generated', slug, 'music.wav'))), `encodeArgs mixes project music (${label})`);
    }
    assert.ok(!existsSync(join(engGenDir, 'music.wav')) && !existsSync(join(engGenDir, 'voice.wav')), 'engine shared generated folder untouched');

    // 2. /var/tmp alias parity if available.
    if (varTmpDir) {
      const vtReal = realpathSync.native(varTmpDir);
      const vtFilm = join(varTmpDir, 'films', slug);
      mkdirSync(vtFilm, {recursive: true});
      writeFileSync(join(varTmpDir, 'frameforge.json'), JSON.stringify({engine, films: 'films'}));
      writeFileSync(join(vtFilm, 'narration.json'), JSON.stringify({
        slug, language: 'en', voice: {provider: 'silent'}, lines: [{id: 'a', text: 'var tmp alias'}],
      }));
      delete process.env.FRAMEFORGE_PROJECT;
      delete process.env.VIDEO_ENTRY;
      assert.ok(sameEntity(projectRoot(engine, join(vtFilm, 'narration.json')) ?? '', vtReal));
      const vtRun = spawnSync('python3', [join(engine, 'scripts/assets/voice.py'), join(vtFilm, 'narration.json')], {cwd: engine, env: envClean, encoding: 'utf8'});
      assert.equal(vtRun.status, 0, `voice.py under /var/tmp alias: ${vtRun.stderr}`);
      assert.ok(existsSync(join(vtReal, 'public/audio/generated', slug, 'voice.wav')));
    }

    // 3. Direct engine symlink (eng-link -> engine): voice.py with --out and externalProject/projectRoot succeed.
    const engLink = join(realTemp, 'eng-link');
    symlinkSync(engine, engLink, 'dir');
    delete process.env.FRAMEFORGE_PROJECT;
    delete process.env.VIDEO_ENTRY;
    assert.equal(externalProject(engLink, join(engLink, 'examples/samples/cafe-morning/entry.tsx')), false);
    const engVoiceOut = join(realTemp, 'eng-voice-out');
    const engVoiceRun = spawnSync('python3', [join(engLink, 'scripts/assets/voice.py'), join(engLink, 'examples/samples/narrated-explainer/narration.json'), '--out', engVoiceOut], {cwd: engLink, env: envClean, encoding: 'utf8'});
    assert.equal(engVoiceRun.status, 0, `voice.py via engLink: ${engVoiceRun.stderr}`);
    assert.ok(existsSync(join(engVoiceOut, 'narrated-explainer/voice.wav')));

    // 4. brief-check.mjs rejects brief.md (and entry.tsx) symlinked to engine shared generated audio without leaking content.
    const bcFilm = join(projReal, 'films/bc-symlink');
    mkdirSync(bcFilm, {recursive: true});
    symlinkSync(engSecret, join(bcFilm, 'brief.md'));
    const bcRun = spawnSync(process.execPath, [join(engine, 'scripts/brief-check.mjs'), bcFilm, '--json'], {cwd: engine, env: envClean, encoding: 'utf8'});
    assert.notEqual(bcRun.status, 0, 'brief-check must reject brief.md symlinked to engine shared generated folder');
    assert.doesNotMatch(bcRun.stdout + bcRun.stderr, /TOP_SECRET_ENGINE_BRIEF_TOKEN/, 'brief-check must not leak symlinked engine file contents');

    const bcEntryFilm = join(projReal, 'films/bc-entry-symlink');
    mkdirSync(bcEntryFilm, {recursive: true});
    writeFileSync(join(bcEntryFilm, 'brief.md'), '# Brief\n## Request\nMake a 5s spot.\n## Intent ledger\n| clause | kind | means | verify |\n| --- | --- | --- | --- |\n| Make a 5s spot. | must | 5s | entry |\n## Engine translation\n5s spot.\n## Gaps\nNone.\n');
    symlinkSync(engSecret, join(bcEntryFilm, 'entry.tsx'));
    const bcEntryRun = spawnSync(process.execPath, [join(engine, 'scripts/brief-check.mjs'), bcEntryFilm, '--json'], {cwd: engine, env: envClean, encoding: 'utf8'});
    assert.notEqual(bcEntryRun.status, 0, 'brief-check must reject entry.tsx symlinked to engine shared generated folder');

    // Normal project brief.md via symlinked project root still passes brief-check.
    const bcOkFilm = join(projReal, 'films/bc-ok');
    mkdirSync(bcOkFilm, {recursive: true});
    writeFileSync(join(bcOkFilm, 'brief.md'), '# Brief\n## Request\nMake a 5s spot.\n## Intent ledger\n| clause | kind | means | verify |\n| --- | --- | --- | --- |\n| Make a 5s spot. | must | 5s | entry |\n## Engine translation\n5s spot.\n## Gaps\nNone.\n');
    writeFileSync(join(bcOkFilm, 'entry.tsx'), '<Composition id="Ok" durationInFrames={150} fps={30} width={1920} height={1080} />\n');
    const bcOkRun = spawnSync(process.execPath, [join(engine, 'scripts/brief-check.mjs'), join(projLink, 'films/bc-ok'), '--json'], {cwd: engine, env: envClean, encoding: 'utf8'});
    assert.equal(bcOkRun.status, 0, `normal brief-check via projLink should pass: ${bcOkRun.stdout}\n${bcOkRun.stderr}`);
  } finally {
    if (priorProject === undefined) delete process.env.FRAMEFORGE_PROJECT; else process.env.FRAMEFORGE_PROJECT = priorProject;
    if (priorEntry === undefined) delete process.env.VIDEO_ENTRY; else process.env.VIDEO_ENTRY = priorEntry;
    rmSync(engGenDir, {recursive: true, force: true});
    rmSync(temp, {recursive: true, force: true});
    if (varTmpDir) rmSync(varTmpDir, {recursive: true, force: true});
  }
});
