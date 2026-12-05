import assert from 'node:assert/strict';
import {spawn, spawnSync} from 'node:child_process';
import {createHash, randomBytes} from 'node:crypto';
import {copyFileSync, existsSync, linkSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync} from 'node:fs';
import {createServer as createHttpServer, request as httpRequest} from 'node:http';
import {createServer as createNetServer} from 'node:net';
import {tmpdir} from 'node:os';
import {basename, join, relative, resolve} from 'node:path';
import test from 'node:test';
import {pathToFileURL} from 'node:url';
import {
  externalProject, GENERATED_ASSET_TYPES, isSharedGeneratedAssetSlug, parseGeneratedAssetPath,
  PROJECT_MEDIA_TYPES, projectGeneratedAsset, projectPublicMedia, projectRoot, rejectEngineGeneratedMedia, resolveGeneratedAsset, sameEntity, sharedGeneratedAsset,
} from '../scripts/audio-guard.mjs';
// @ts-expect-error render.mjs has no declaration file (tests/tooling.test.tsx imports it the same way)
import {encodeArgs} from '../scripts/render.mjs';
import {readMediaMetadata} from '../src/packages/dev-server.ts';

const engine = resolve(import.meta.dirname, '..');
const pause = (ms: number) => new Promise(done => setTimeout(done, ms));
const hash = (path: string) => createHash('sha256').update(readFileSync(path)).digest('hex');

const rawReq = (port: number, path: string, options: {method?: string; headers?: Record<string, string>} = {}) =>
  new Promise<{status: number; headers: Record<string, string | string[] | undefined>; body: string}>((done, fail) => {
    const req = httpRequest({host: '127.0.0.1', port, path, method: options.method ?? 'GET', headers: options.headers}, res => {
      const chunks: Buffer[] = [];
      res.on('data', chunk => chunks.push(Buffer.from(chunk)));
      res.on('end', () => done({status: res.statusCode ?? 0, headers: res.headers, body: Buffer.concat(chunks).toString('utf8')}));
    });
    req.on('error', fail);
    req.end();
  });

async function freePort(): Promise<number> {
  const socket = createNetServer();
  await new Promise<void>(done => socket.listen(0, '127.0.0.1', done));
  const address = socket.address();
  assert.ok(address && typeof address !== 'string');
  const port = address.port;
  await new Promise<void>(done => socket.close(() => done()));
  return port;
}

function detectCaseInsensitive(dir: string): boolean {
  const probe = join(dir, 'case-asset-probe');
  writeFileSync(probe, 'x');
  const ci = existsSync(join(dir, 'CASE-ASSET-PROBE')) && sameEntity(probe, join(dir, 'CASE-ASSET-PROBE'));
  rmSync(probe, {force: true});
  return ci;
}

function cleanEnv(extra: Record<string, string | undefined> = {}): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = {...process.env};
  delete env.FRAMEFORGE_PROJECT;
  delete env.VIDEO_ENTRY;
  for (const [k, v] of Object.entries(extra)) {
    if (v === undefined) delete env[k]; else env[k] = v;
  }
  return env;
}

function spawnAsync(command: string, args: string[], options: {cwd: string; env: NodeJS.ProcessEnv}): Promise<{status: number | null; stdout: string; stderr: string}> {
  return new Promise((done, fail) => {
    const child = spawn(command, args, {...options, stdio: ['ignore', 'pipe', 'pipe']});
    let stdout = '', stderr = '';
    child.stdout.on('data', chunk => { stdout += String(chunk); });
    child.stderr.on('data', chunk => { stderr += String(chunk); });
    child.on('error', fail);
    child.on('close', status => done({status, stdout, stderr}));
  });
}

async function startMockPolyHaven(): Promise<{url: string; close: () => Promise<void>}> {
  const gltf = Buffer.from('{"asset":{"version":"2.0"}}');
  const bin = Buffer.alloc(32, 7);
  const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xd9]);
  const hdr = Buffer.from('#?RADIANCE\n');
  const md5 = (buf: Buffer) => createHash('md5').update(buf).digest('hex');
  const server = createHttpServer((req, res) => {
    const u = new URL(req.url ?? '/', 'http://127.0.0.1');
    const base = `http://127.0.0.1:${(server.address() as {port: number}).port}`;
    if (u.pathname === '/assets') {
      const kind = u.searchParams.get('t');
      const body = kind === 'models'
        ? {ceramic_vase_01: {name: 'Ceramic Vase 01', tags: ['pot'], authors: {Tester: 'All'}}}
        : {studio_small_09: {name: 'Studio Small 09', tags: ['studio'], authors: {Tester: 'All'}}};
      res.writeHead(200, {'content-type': 'application/json'});
      res.end(JSON.stringify(body));
      return;
    }
    if (u.pathname === '/files/ceramic_vase_01') {
      res.writeHead(200, {'content-type': 'application/json'});
      res.end(JSON.stringify({
        gltf: {
          '1k': {
            gltf: {
              url: `${base}/dl/vase.gltf`, md5: md5(gltf),
              include: {
                'ceramic_vase_01.bin': {url: `${base}/dl/vase.bin`, md5: md5(bin)},
                'textures/diff.jpg': {url: `${base}/dl/diff.jpg`, md5: md5(jpg)},
              },
            },
          },
        },
      }));
      return;
    }
    if (u.pathname === '/files/studio_small_09') {
      res.writeHead(200, {'content-type': 'application/json'});
      res.end(JSON.stringify({hdri: {'1k': {hdr: {url: `${base}/dl/sky.hdr`, md5: md5(hdr)}}}}));
      return;
    }
    const files: Record<string, Buffer> = {'/dl/vase.gltf': gltf, '/dl/vase.bin': bin, '/dl/diff.jpg': jpg, '/dl/sky.hdr': hdr};
    if (files[u.pathname]) {
      res.writeHead(200, {'content-type': 'application/octet-stream'});
      res.end(files[u.pathname]);
      return;
    }
    res.writeHead(404);
    res.end();
  });
  await new Promise<void>(done => server.listen(0, '127.0.0.1', done));
  const port = (server.address() as {port: number}).port;
  return {url: `http://127.0.0.1:${port}`, close: () => new Promise<void>(done => server.close(() => done()))};
}

async function startMockNaturalEarth(): Promise<{url: string; close: () => Promise<void>}> {
  const geo = {
    type: 'FeatureCollection',
    features: [
      {type: 'Feature', properties: {NAME: 'Alpha', ISO_A3: 'AAA', ADM0_A3: 'AAA'}, geometry: {type: 'Polygon', coordinates: [[[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]]]}},
      {type: 'Feature', properties: {NAME: 'Beta', ISO_A3: 'BBB', ADM0_A3: 'BBB'}, geometry: {type: 'Polygon', coordinates: [[[20, 0], [30, 0], [30, 10], [20, 10], [20, 0]]]}},
    ],
  };
  const server = createHttpServer((req, res) => {
    if (req.url === '/ne_110m_admin_0_countries.geojson') {
      res.writeHead(200, {'content-type': 'application/json'});
      res.end(JSON.stringify(geo));
      return;
    }
    res.writeHead(404);
    res.end();
  });
  await new Promise<void>(done => server.listen(0, '127.0.0.1', done));
  const port = (server.address() as {port: number}).port;
  return {url: `http://127.0.0.1:${port}`, close: () => new Promise<void>(done => server.close(() => done()))};
}

test('two external projects with the same slug isolate art, models, and geo outputs without touching engine public', {timeout: 60000}, async () => {
  const temp = mkdtempSync(join(tmpdir(), 'ff-ext-assets-iso-'));
  const slug = `asset-iso-${randomBytes(4).toString('hex')}`;
  const engineSlugDir = join(engine, 'public/assets/generated', slug);
  const nestedInEngine = mkdtempSync(join(engine, 'guard-asset-nested-'));
  const poly = await startMockPolyHaven();
  const ne = await startMockNaturalEarth();
  try {
    const projA = join(temp, 'proj-a');
    const projB = join(temp, 'proj-b');
    for (const [proj, color, iso] of [[projA, '#ff0000', 'AAA'], [projB, '#0000ff', 'BBB']] as const) {
      const film = join(proj, 'films', slug);
      mkdirSync(film, {recursive: true});
      writeFileSync(join(proj, 'frameforge.json'), JSON.stringify({engine, films: 'films'}));
      writeFileSync(join(film, 'hero.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="${color}"/></svg>`);
      writeFileSync(join(film, 'assets.json'), JSON.stringify({
        slug,
        palette: {ink: '#101820', accent: color, soft: '#a7c4bc', paper: '#fbf7f0'},
        assets: [
          {name: 'hero', intent: 'square', source: 'host', file: `films/${slug}/hero.svg`, recolor: false},
          {name: 'cup', intent: 'steaming coffee mug', source: 'kit'},
        ],
      }));
      writeFileSync(join(film, 'models.json'), JSON.stringify({
        slug,
        items: [{name: 'vase', kind: 'model', query: 'ceramic vase'}, {name: 'sky', kind: 'hdri', id: 'studio_small_09'}],
      }));
      writeFileSync(join(film, 'geo.json'), JSON.stringify({
        slug,
        items: [{name: 'region', layer: 'countries', filter: {iso_a3: [iso]}}],
      }));

      const env = cleanEnv({FRAMEFORGE_PROJECT: proj, POLYHAVEN_API: poly.url, NATURAL_EARTH_BASE: ne.url});
      const artRun = await spawnAsync('python3', [join(engine, 'scripts/assets/art.py'), join(film, 'assets.json')], {cwd: engine, env});
      assert.equal(artRun.status, 0, `${artRun.stdout}\n${artRun.stderr}`);
      const modelsRun = await spawnAsync('python3', [join(engine, 'scripts/assets/models.py'), join(film, 'models.json')], {cwd: engine, env});
      assert.equal(modelsRun.status, 0, `${modelsRun.stdout}\n${modelsRun.stderr}`);
      const geoRun = await spawnAsync('python3', [join(engine, 'scripts/assets/geo.py'), join(film, 'geo.json')], {cwd: engine, env});
      assert.equal(geoRun.status, 0, `${geoRun.stdout}\n${geoRun.stderr}`);

      const genDir = join(proj, 'public/assets/generated', slug);
      assert.ok(existsSync(join(genDir, 'hero.svg')), 'art wrote hero.svg inside project');
      assert.ok(existsSync(join(genDir, 'assets.json')), 'art wrote manifest inside project');
      assert.ok(existsSync(join(genDir, 'models/vase/vase.gltf')), 'models wrote gltf inside project');
      assert.ok(existsSync(join(genDir, 'models/vase/textures/diff.jpg')), 'models wrote include texture inside project');
      assert.ok(existsSync(join(genDir, 'models/sky.hdr')), 'models wrote hdri inside project');
      assert.ok(existsSync(join(film, 'models.lock.json')), 'models.lock.json stays next to spec');
      assert.ok(existsSync(join(genDir, 'geo/region.geojson')), 'geo wrote geojson inside project');
      assert.ok(existsSync(join(film, 'geo.lock.json')), 'geo.lock.json stays next to spec');
      assert.equal(existsSync(engineSlugDir), false, 'engine public/assets/generated stays clean');
    }

    assert.match(readFileSync(join(projA, 'public/assets/generated', slug, 'hero.svg'), 'utf8'), /#ff0000/);
    assert.match(readFileSync(join(projB, 'public/assets/generated', slug, 'hero.svg'), 'utf8'), /#0000ff/);
    assert.match(readFileSync(join(projA, 'public/assets/generated', slug, 'geo/region.geojson'), 'utf8'), /"AAA"/);
    assert.match(readFileSync(join(projB, 'public/assets/generated', slug, 'geo/region.geojson'), 'utf8'), /"BBB"/);

    // Cross-project spec rejected when FRAMEFORGE_PROJECT points to another project.
    for (const [script, specFile] of [['art.py', 'assets.json'], ['models.py', 'models.json'], ['geo.py', 'geo.json']] as const) {
      const cross = await spawnAsync('python3', [join(engine, 'scripts/assets', script), join(projB, 'films', slug, specFile)], {
        cwd: engine, env: cleanEnv({FRAMEFORGE_PROJECT: projA, POLYHAVEN_API: poly.url, NATURAL_EARTH_BASE: ne.url}),
      });
      assert.notEqual(cross.status, 0, `${script} must reject cross-project spec`);
      assert.match(cross.stderr, /must stay within FRAMEFORGE_PROJECT/);
    }

    // Orphan spec without frameforge.json refused from writing into engine public/assets/generated.
    const orphanFilm = join(temp, 'orphan/films', slug);
    mkdirSync(orphanFilm, {recursive: true});
    writeFileSync(join(orphanFilm, 'assets.json'), JSON.stringify({slug, palette: {ink: '#111111', accent: '#ff0000', soft: '#888888', paper: '#ffffff'}, assets: [{name: 'cup', intent: 'cup', source: 'kit'}]}));
    writeFileSync(join(orphanFilm, 'models.json'), JSON.stringify({slug, items: [{name: 'sky', kind: 'hdri', id: 'studio_small_09'}]}));
    writeFileSync(join(orphanFilm, 'geo.json'), JSON.stringify({slug, items: [{name: 'world', layer: 'countries'}]}));
    writeFileSync(join(orphanFilm, '3d.json'), JSON.stringify({slug, shots: [{name: 'hero', frames: 1, fps: 30, width: 64, height: 64}]}));
    for (const [script, specFile] of [['art.py', 'assets.json'], ['models.py', 'models.json'], ['geo.py', 'geo.json'], ['blender.py', '3d.json']] as const) {
      const res = await spawnAsync('python3', [join(engine, 'scripts/assets', script), join(orphanFilm, specFile)], {
        cwd: engine, env: cleanEnv({POLYHAVEN_API: poly.url, NATURAL_EARTH_BASE: ne.url}),
      });
      assert.notEqual(res.status, 0, `${script} must refuse orphan spec`);
      assert.match(res.stderr, /requires a Frameforge project/);
      assert.equal(existsSync(engineSlugDir), false, `${script} orphan spec did not touch engine`);
    }

    // Reserved shared cache slug rejected for external project specs.
    const reservedFilm = join(projA, 'films/frameforge-scans');
    mkdirSync(reservedFilm, {recursive: true});
    writeFileSync(join(reservedFilm, 'models.json'), JSON.stringify({slug: 'frameforge-scans', items: [{name: 'sky', kind: 'hdri', id: 'studio_small_09'}]}));
    const reservedRun = await spawnAsync('python3', [join(engine, 'scripts/assets/models.py'), join(reservedFilm, 'models.json')], {
      cwd: engine, env: cleanEnv({FRAMEFORGE_PROJECT: projA, POLYHAVEN_API: poly.url}),
    });
    assert.notEqual(reservedRun.status, 0, 'external project cannot claim reserved shared cache slug');
    assert.match(reservedRun.stderr, /reserved for the shared asset cache/);

    // Nested project inside engine isolates to its own public/assets/generated/<slug>/.
    const nestedFilm = join(nestedInEngine, 'films', slug);
    mkdirSync(nestedFilm, {recursive: true});
    writeFileSync(join(nestedInEngine, 'frameforge.json'), JSON.stringify({engine, films: 'films'}));
    writeFileSync(join(nestedFilm, 'geo.json'), JSON.stringify({slug, items: [{name: 'world', layer: 'countries'}]}));
    const nestedRun = await spawnAsync('python3', [join(engine, 'scripts/assets/geo.py'), join(nestedFilm, 'geo.json')], {
      cwd: engine, env: cleanEnv({NATURAL_EARTH_BASE: ne.url}),
    });
    assert.equal(nestedRun.status, 0, nestedRun.stderr);
    assert.ok(existsSync(join(nestedInEngine, 'public/assets/generated', slug, 'geo/world.geojson')));
    assert.equal(existsSync(engineSlugDir), false, 'nested project did not write into engine public/assets/generated');
  } finally {
    await poly.close();
    await ne.close();
    rmSync(engineSlugDir, {recursive: true, force: true});
    rmSync(nestedInEngine, {recursive: true, force: true});
    rmSync(temp, {recursive: true, force: true});
  }
});

test('Node audio-guard.mjs and Python audio_guard.py agree on asset owner classification parity table', {timeout: 60000}, () => {
  const temp = mkdtempSync(join(tmpdir(), 'ff-asset-parity-'));
  const realTemp = realpathSync.native(temp);
  const nestedInEngine = mkdtempSync(join(engine, 'guard-asset-parity-nested-'));
  const engLinkDir = mkdtempSync(join(engine, 'guard-asset-parity-link-'));
  const slug = `read-parity-${randomBytes(4).toString('hex')}`;
  const engineAssets = join(engine, 'public/assets/generated', slug);
  const cacheAsset = join(engine, '.cache/frameforge-scans', `${slug}.svg`);
  const priorProject = process.env.FRAMEFORGE_PROJECT, priorEntry = process.env.VIDEO_ENTRY;
  delete process.env.FRAMEFORGE_PROJECT;
  delete process.env.VIDEO_ENTRY;

  const pyEval = (code: string, envExtra: Record<string, string> = {}) => {
    const r = spawnSync('python3', ['-c', `import sys, json\nsys.path.insert(0, ${JSON.stringify(join(engine, 'scripts/assets'))})\nimport audio_guard\n${code}`], {
      cwd: engine, env: cleanEnv(envExtra), encoding: 'utf8',
    });
    assert.equal(r.status, 0, `python failed: ${r.stderr}`);
    return JSON.parse(r.stdout.trim());
  };

  try {
    const proj = join(temp, 'proj'), projReal = join(realTemp, 'proj');
    const otherProj = join(temp, 'other'), otherReal = join(realTemp, 'other');
    const projLink = join(temp, 'proj-link');
    const wsReal = join(realTemp, 'ws-real'), wsLink = join(realTemp, 'ws-link');
    const wsProj = join(wsReal, 'ws-proj');
    const engLink = join(realTemp, 'eng-link');
    const childProj = join(proj, 'child-proj');
    const orphanDir = join(temp, 'orphan');
    for (const d of [proj, otherProj, wsProj, childProj, nestedInEngine, orphanDir]) mkdirSync(join(d, 'films/spot'), {recursive: true});
    for (const d of [proj, otherProj, wsProj, childProj, nestedInEngine]) writeFileSync(join(d, 'frameforge.json'), JSON.stringify({engine, films: 'films'}));
    symlinkSync(projReal, projLink, 'dir');
    symlinkSync(wsReal, wsLink, 'dir');
    symlinkSync(engine, engLink, 'dir');

    const projSpec = join(proj, 'films/spot/assets.json');
    const projSpecReal = join(projReal, 'films/spot/assets.json');
    const projLinkSpec = join(projLink, 'films/spot/assets.json');
    const wsSpec = join(wsLink, 'ws-proj/films/spot/assets.json');
    const childSpec = join(childProj, 'films/spot/assets.json');
    const nestedSpec = join(nestedInEngine, 'films/spot/assets.json');
    const orphanSpec = join(orphanDir, 'films/spot/assets.json');
    const engSpec = join(engine, 'examples/samples/cafe-morning/assets.json');
    const engLinkSpec = join(engLink, 'examples/samples/cafe-morning/assets.json');
    for (const p of [projSpec, wsSpec, childSpec, nestedSpec, orphanSpec]) writeFileSync(p, '{}');

    const projToEng = join(proj, 'link-eng');
    symlinkSync(join(engine, 'examples/samples'), projToEng, 'dir');
    const projToOther = join(proj, 'link-other');
    symlinkSync(otherReal, projToOther, 'dir');
    const engToProj = join(engLinkDir, 'link-proj');
    symlinkSync(otherReal, engToProj, 'dir');
    const loopToRoot = join(proj, 'loop-root');
    symlinkSync(projReal, loopToRoot, 'dir');
    const specLink = join(proj, 'films/spot/link.json');
    symlinkSync(projSpecReal, specLink);
    const brokenSpec = join(proj, 'films/spot/broken.json');
    symlinkSync(join(proj, 'does-not-exist.json'), brokenSpec);

    const cases: [string, string, string | null, 'engine' | 'project' | 'reject_or_orphan', string | null][] = [
      ['project real spec (unset)', projSpecReal, null, 'project', projReal],
      ['project via root symlink (unset)', projLinkSpec, null, 'project', projReal],
      ['project via root symlink (env=projLink)', projLinkSpec, projLink, 'project', projReal],
      ['project via root symlink (env=projReal)', projLinkSpec, projReal, 'project', projReal],
      ['project under symlinked workspace (unset)', wsSpec, null, 'project', realpathSync.native(wsProj)],
      ['project under symlinked workspace (env=link)', wsSpec, join(wsLink, 'ws-proj'), 'project', realpathSync.native(wsProj)],
      ['nested-in-engine project spec', nestedSpec, null, 'project', realpathSync.native(nestedInEngine)],
      ['engine sample spec (unset)', engSpec, null, 'engine', null],
      ['engine sample via root symlink (unset)', engLinkSpec, null, 'engine', null],
      ['engine sample via root symlink (env=engLink)', engLinkSpec, engLink, 'engine', null],
      ['child project spec under parent FRAMEFORGE_PROJECT', childSpec, projReal, 'reject_or_orphan', null],
      ['orphan spec', orphanSpec, null, 'reject_or_orphan', null],
      ['project symlink -> engine samples', join(projToEng, 'cafe-morning/assets.json'), null, 'reject_or_orphan', null],
      ['project symlink -> other project', join(projToOther, 'films/spot/assets.json'), null, 'reject_or_orphan', null],
      ['engine symlink -> external project', join(engToProj, 'films/spot/assets.json'), null, 'reject_or_orphan', null],
      ['interior loop-to-root symlink', join(loopToRoot, 'films/spot/assets.json'), null, 'reject_or_orphan', null],
      ['symlinked spec file inside project', specLink, null, 'reject_or_orphan', null],
      ['broken symlink spec inside project', brokenSpec, null, 'reject_or_orphan', null],
    ];

    for (const [label, specP, envP, expectKind, expectRoot] of cases) {
      if (envP) process.env.FRAMEFORGE_PROJECT = envP; else delete process.env.FRAMEFORGE_PROJECT;
      const nodeKind = !externalProject(engine, specP) ? 'engine' : (projectRoot(engine, specP) ? 'project' : 'reject_or_orphan');
      const nodeRoot = projectRoot(engine, specP);
      const py = pyEval(`
out = {}
try:
  kind, root = audio_guard._owner_of_spec(${JSON.stringify(engine)}, ${JSON.stringify(specP)})
  out = {"ok": True, "kind": kind, "root": root}
  try:
    pr, out_root = audio_guard.resolve_assets_output(${JSON.stringify(engine)}, ${JSON.stringify(specP)})
    out["dest"] = audio_guard.safe_generated_folder(${JSON.stringify(engine)}, pr, out_root, "spot", category="assets")
  except SystemExit as e:
    out["dest"] = None
    out["destErr"] = str(e)
except SystemExit as e:
  out = {"ok": False, "err": str(e), "dest": None}
print(json.dumps(out))
`, envP ? {FRAMEFORGE_PROJECT: envP} : {});
      const pyKind = !py.ok || py.kind === 'orphan' ? 'reject_or_orphan' : py.kind;
      assert.equal(nodeKind, expectKind, `Node owner ${label}`);
      assert.equal(pyKind, expectKind, `Python owner ${label}`);
      if (expectKind === 'project' && expectRoot) {
        assert.ok(nodeRoot && sameEntity(nodeRoot, expectRoot), `Node root ${label}`);
        assert.ok(py.root && sameEntity(py.root, expectRoot), `Python root ${label}`);
        assert.ok(py.dest && sameEntity(py.dest, join(expectRoot, 'public/assets/generated/spot')), `Python assets dest ${label}`);
      } else if (expectKind === 'engine') {
        assert.ok(py.dest && sameEntity(py.dest, join(engine, 'public/assets/generated/spot')), `Python engine assets dest ${label}`);
      } else {
        assert.equal(py.dest, null, `Python rejected/orphan must have no default assets dest: ${label}`);
      }
    }

    mkdirSync(engineAssets, {recursive: true});
    mkdirSync(join(engine, '.cache/frameforge-scans'), {recursive: true});
    const engineAsset = join(engineAssets, 'fixture.svg');
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><title>read parity fixture</title><rect width="10" height="10" fill="#ff0000"/></svg>';
    writeFileSync(engineAsset, svg);
    writeFileSync(cacheAsset, svg);
    symlinkSync(engineAsset, join(projReal, 'asset-link.svg'));
    const reading = [
      ['absolute', engineAsset],
      ['relative', relative(projReal, engineAsset)],
      ['project symlink', 'asset-link.svg'],
      ['long s', join(engine, 'public/a\u017f\u017fets/generated', slug, 'fixture.svg')],
      ['uppercase', join(engine, 'public/ASSETS/generated', slug, 'fixture.svg')],
      ['shared cache', cacheAsset],
    ] as const;
    delete process.env.FRAMEFORGE_PROJECT;
    for (const [label, authored] of reading) {
      const candidate = resolve(projReal, authored);
      const blocked = sameEntity(candidate, engineAsset);
      if (blocked) assert.throws(() => rejectEngineGeneratedMedia(engine, candidate, projSpecReal), /engine public\/assets\/generated/, label);
      else assert.doesNotThrow(() => rejectEngineGeneratedMedia(engine, candidate, projSpecReal), label);
      assert.equal(pyEval(`
try:
    audio_guard.reject_engine_generated_asset_read(${JSON.stringify(engine)}, ${JSON.stringify(candidate)}, False)
except SystemExit as e:
    print(json.dumps("engine public/assets/generated" in str(e)))
else:
    print("false")
`), blocked, `Python read guard: ${label}`);
      const spec = JSON.stringify({slug, palette: {ink: '#111111', accent: '#ff0000', soft: '#888888', paper: '#ffffff'},
        assets: [{name: 'hero', intent: 'fixture', source: 'host', file: authored, recolor: false}]});
      writeFileSync(projSpecReal, spec);
      const output = join(projReal, 'public/assets/generated', slug, 'hero.svg');
      const result = spawnSync('python3', [join(engine, 'scripts/assets/art.py'), projSpecReal], {cwd: engine, env: cleanEnv(), encoding: 'utf8'});
      assert.equal(result.status, blocked || !existsSync(candidate) ? 1 : 0, `${label}: ${result.stderr}`);
      if (blocked) assert.match(result.stderr, /engine public\/assets\/generated/, label);
      assert.equal(existsSync(output), !blocked && existsSync(candidate), label);
    }
    writeFileSync(projSpecReal, JSON.stringify({slug, palette: {ink: '#111111', accent: '#ff0000', soft: '#888888', paper: '#ffffff'},
      assets: [{name: 'command', intent: 'fixture', source: 'image-command'}]}));
    const commandResult = spawnSync('python3', [join(engine, 'scripts/assets/art.py'), projSpecReal], {
      cwd: engine, encoding: 'utf8', env: cleanEnv({
        FRAMEFORGE_IMAGE_COMMAND: "node -e 'console.log(process.env.FF_TEST_HOST_RESULT)'",
        FF_TEST_HOST_RESULT: JSON.stringify({paths: [engineAsset]}),
      }),
    });
    assert.equal(commandResult.status, 1);
    assert.match(commandResult.stderr, /engine public\/assets\/generated/);
    const engineSpec = join(engLinkDir, 'assets.json');
    writeFileSync(engineSpec, JSON.stringify({slug, palette: {ink: '#111111', accent: '#ff0000', soft: '#888888', paper: '#ffffff'},
      assets: [{name: 'hero', intent: 'fixture', source: 'host', file: engineAsset, recolor: false}]}));
    assert.doesNotThrow(() => rejectEngineGeneratedMedia(engine, engineAsset, engineSpec));
    const engineRun = spawnSync('python3', [join(engine, 'scripts/assets/art.py'), engineSpec], {cwd: engine, env: cleanEnv(), encoding: 'utf8'});
    assert.equal(engineRun.status, 0, engineRun.stderr);
    assert.match(readFileSync(join(engineAssets, 'hero.svg'), 'utf8'), /read parity fixture/);

    const gltf = join(projReal, 'linked.gltf');
    writeFileSync(gltf, JSON.stringify({images: [{uri: 'asset-link.svg'}]}));
    const detected = pyEval(`
import blender_scene, struct, geo, models
path = ${JSON.stringify(gltf)}
glb = path + ".glb"
with open(path, "rb") as f:
    model = f.read()
with open(glb, "wb") as f:
    f.write(struct.pack("<4sIII4s", b"glTF", 2, 20 + len(model), len(model), b"JSON") + model)
checks = [
    lambda: blender_scene.check_gltf_inputs(path, False),
    lambda: blender_scene.check_gltf_inputs(glb, False),
    lambda: models.get_json(${JSON.stringify(pathToFileURL(engineAsset).href)}, allow_engine=False),
    lambda: geo.fetch(${JSON.stringify(pathToFileURL(engineAsset).href)}, allow_engine=False),
]
blocked = []
for check in checks:
    try:
        check()
    except SystemExit as e:
        blocked.append("engine public/assets/generated" in str(e))
    else:
        blocked.append(False)
print(json.dumps(blocked))
`);
    assert.deepEqual(detected, [true, true, true, true], 'Blender sidecars and local download inputs use the same rule');
  } finally {
    if (priorProject === undefined) delete process.env.FRAMEFORGE_PROJECT; else process.env.FRAMEFORGE_PROJECT = priorProject;
    if (priorEntry === undefined) delete process.env.VIDEO_ENTRY; else process.env.VIDEO_ENTRY = priorEntry;
    rmSync(temp, {recursive: true, force: true});
    rmSync(nestedInEngine, {recursive: true, force: true});
    rmSync(engLinkDir, {recursive: true, force: true});
    rmSync(engineAssets, {recursive: true, force: true});
    rmSync(cacheAsset, {force: true});
  }
});

test('art.py, models.py, geo.py, and blender.py refuse symlinked and hard-linked output entries', {timeout: 60000}, async () => {
  const temp = mkdtempSync(join(tmpdir(), 'ff-asset-links-'));
  const slug = `link-${randomBytes(4).toString('hex')}`;
  const sentinelDir = join(engine, 'public/assets/generated', slug);
  mkdirSync(sentinelDir, {recursive: true});
  const sentinelSvg = join(sentinelDir, 'hero.svg');
  const sentinelJson = join(sentinelDir, 'assets.json');
  const sentinelCredits = join(sentinelDir, 'CREDITS.md');
  const sentinelGltf = join(sentinelDir, 'vase.gltf');
  const sentinelGeo = join(sentinelDir, 'world.geojson');
  const sentinelPng = join(sentinelDir, '0000.png');
  const sentinelMissing = join(sentinelDir, 'must-not-exist');
  writeFileSync(sentinelSvg, 'ENGINE_SVG_SENTINEL');
  writeFileSync(sentinelJson, '{"sentinel":true}');
  writeFileSync(sentinelCredits, 'ENGINE_CREDITS_SENTINEL');
  writeFileSync(sentinelGltf, 'ENGINE_GLTF_SENTINEL');
  writeFileSync(sentinelGeo, 'ENGINE_GEO_SENTINEL');
  writeFileSync(sentinelPng, 'ENGINE_PNG_SENTINEL');
  const before = {
    svg: hash(sentinelSvg), json: hash(sentinelJson), credits: hash(sentinelCredits),
    gltf: hash(sentinelGltf), geo: hash(sentinelGeo), png: hash(sentinelPng),
  };

  const poly = await startMockPolyHaven();
  const ne = await startMockNaturalEarth();

  const makeProj = (name: string) => {
    const proj = join(temp, name);
    const film = join(proj, 'films', slug);
    const genDir = join(proj, 'public/assets/generated', slug);
    mkdirSync(film, {recursive: true});
    mkdirSync(genDir, {recursive: true});
    writeFileSync(join(proj, 'frameforge.json'), JSON.stringify({engine, films: 'films'}));
    writeFileSync(join(film, 'src.svg'), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="#ff0000"/></svg>');
    writeFileSync(join(film, 'assets.json'), JSON.stringify({
      slug, palette: {ink: '#111111', accent: '#ff0000', soft: '#888888', paper: '#ffffff'},
      assets: [{name: 'hero', intent: 'box', source: 'host', file: `films/${slug}/src.svg`, recolor: false}],
    }));
    writeFileSync(join(film, 'models.json'), JSON.stringify({slug, items: [{name: 'vase', kind: 'model', query: 'ceramic vase'}]}));
    writeFileSync(join(film, 'geo.json'), JSON.stringify({slug, items: [{name: 'world', layer: 'countries'}]}));
    writeFileSync(join(film, '3d.json'), JSON.stringify({slug, shots: [{name: 'hero', frames: 2, fps: 30, width: 64, height: 64}]}));
    return {proj, film, genDir};
  };

  try {
    // 1. art.py symlink & hardlink rejections
    for (const [label, linkRel, target] of [
      ['hero.svg symlink', 'hero.svg', sentinelSvg],
      ['hero.svg broken symlink', 'hero.svg', sentinelMissing],
      ['assets.json symlink', 'assets.json', sentinelJson],
      ['CREDITS.md symlink', 'CREDITS.md', sentinelCredits],
      ['CREDITS.md broken symlink', 'CREDITS.md', sentinelMissing],
    ] as const) {
      const {proj, film, genDir} = makeProj(`art-${label.replace(/[^a-z0-9]+/gi, '-')}`);
      symlinkSync(target, join(genDir, linkRel));
      const run = spawnSync('python3', [join(engine, 'scripts/assets/art.py'), join(film, 'assets.json')], {
        cwd: engine, env: cleanEnv({FRAMEFORGE_PROJECT: proj}), encoding: 'utf8',
      });
      assert.notEqual(run.status, 0, `art.py must reject ${label}`);
      assert.match(run.stderr, /symlink/i, label);
    }
    {
      const {proj, film, genDir} = makeProj('art-hardlink');
      const other = join(temp, 'art-hardlink-src.svg');
      writeFileSync(other, 'HARDLINK_SENTINEL');
      linkSync(other, join(genDir, 'hero.svg'));
      const run = spawnSync('python3', [join(engine, 'scripts/assets/art.py'), join(film, 'assets.json')], {
        cwd: engine, env: cleanEnv({FRAMEFORGE_PROJECT: proj}), encoding: 'utf8',
      });
      assert.notEqual(run.status, 0, 'art.py must reject hard-linked output file');
      assert.match(run.stderr, /hard-linked/i);
      assert.equal(readFileSync(other, 'utf8'), 'HARDLINK_SENTINEL');
    }

    // 2. models.py symlink & hardlink rejections
    for (const [label, setup] of [
      ['models dir symlink', (genDir: string) => symlinkSync(sentinelDir, join(genDir, 'models'), 'dir')],
      ['gltf file symlink', (genDir: string) => { mkdirSync(join(genDir, 'models/vase'), {recursive: true}); symlinkSync(sentinelGltf, join(genDir, 'models/vase/vase.gltf')); }],
      ['broken gltf symlink', (genDir: string) => { mkdirSync(join(genDir, 'models/vase'), {recursive: true}); symlinkSync(sentinelMissing, join(genDir, 'models/vase/vase.gltf')); }],
      ['CREDITS.md symlink', (genDir: string) => symlinkSync(sentinelCredits, join(genDir, 'CREDITS.md'))],
    ] as const) {
      const {proj, film, genDir} = makeProj(`models-${label.replace(/[^a-z0-9]+/gi, '-')}`);
      setup(genDir);
      const run = await spawnAsync('python3', [join(engine, 'scripts/assets/models.py'), join(film, 'models.json')], {
        cwd: engine, env: cleanEnv({FRAMEFORGE_PROJECT: proj, POLYHAVEN_API: poly.url}),
      });
      assert.notEqual(run.status, 0, `models.py must reject ${label}`);
      assert.match(run.stderr, /symlink/i, label);
    }
    {
      const {proj, film, genDir} = makeProj('models-hardlink');
      mkdirSync(join(genDir, 'models/vase'), {recursive: true});
      const other = join(temp, 'models-hardlink-src.gltf');
      writeFileSync(other, 'HARDLINK_GLTF');
      linkSync(other, join(genDir, 'models/vase/vase.gltf'));
      const run = await spawnAsync('python3', [join(engine, 'scripts/assets/models.py'), join(film, 'models.json')], {
        cwd: engine, env: cleanEnv({FRAMEFORGE_PROJECT: proj, POLYHAVEN_API: poly.url}),
      });
      assert.notEqual(run.status, 0, 'models.py must reject hard-linked gltf');
      assert.match(run.stderr, /hard-linked/i);
      assert.equal(readFileSync(other, 'utf8'), 'HARDLINK_GLTF');
    }

    // 3. geo.py symlink & hardlink rejections
    for (const [label, setup] of [
      ['geo dir symlink', (genDir: string) => symlinkSync(sentinelDir, join(genDir, 'geo'), 'dir')],
      ['geojson symlink', (genDir: string) => { mkdirSync(join(genDir, 'geo'), {recursive: true}); symlinkSync(sentinelGeo, join(genDir, 'geo/world.geojson')); }],
      ['broken geojson symlink', (genDir: string) => { mkdirSync(join(genDir, 'geo'), {recursive: true}); symlinkSync(sentinelMissing, join(genDir, 'geo/world.geojson')); }],
    ] as const) {
      const {proj, film, genDir} = makeProj(`geo-${label.replace(/[^a-z0-9]+/gi, '-')}`);
      setup(genDir);
      const run = await spawnAsync('python3', [join(engine, 'scripts/assets/geo.py'), join(film, 'geo.json')], {
        cwd: engine, env: cleanEnv({FRAMEFORGE_PROJECT: proj, NATURAL_EARTH_BASE: ne.url}),
      });
      assert.notEqual(run.status, 0, `geo.py must reject ${label}`);
      assert.match(run.stderr, /symlink/i, label);
    }
    {
      const {proj, film, genDir} = makeProj('geo-hardlink');
      mkdirSync(join(genDir, 'geo'), {recursive: true});
      const other = join(temp, 'geo-hardlink-src.geojson');
      writeFileSync(other, 'HARDLINK_GEO');
      linkSync(other, join(genDir, 'geo/world.geojson'));
      const run = await spawnAsync('python3', [join(engine, 'scripts/assets/geo.py'), join(film, 'geo.json')], {
        cwd: engine, env: cleanEnv({FRAMEFORGE_PROJECT: proj, NATURAL_EARTH_BASE: ne.url}),
      });
      assert.notEqual(run.status, 0, 'geo.py must reject hard-linked geojson');
      assert.match(run.stderr, /hard-linked/i);
      assert.equal(readFileSync(other, 'utf8'), 'HARDLINK_GEO');
    }

    // 4. blender.py symlink & hardlink rejections (pre-render directory & frame checks)
    for (const [label, setup] of [
      ['3d dir symlink', (genDir: string) => symlinkSync(sentinelDir, join(genDir, '3d'), 'dir')],
      ['shot dir symlink', (genDir: string) => { mkdirSync(join(genDir, '3d'), {recursive: true}); symlinkSync(sentinelDir, join(genDir, '3d/hero'), 'dir'); }],
      ['manifest.json symlink', (genDir: string) => { mkdirSync(join(genDir, '3d/hero'), {recursive: true}); symlinkSync(sentinelJson, join(genDir, '3d/hero/manifest.json')); }],
      ['0000.png symlink', (genDir: string) => { mkdirSync(join(genDir, '3d/hero'), {recursive: true}); symlinkSync(sentinelPng, join(genDir, '3d/hero/0000.png')); }],
      ['0000.png broken symlink', (genDir: string) => { mkdirSync(join(genDir, '3d/hero'), {recursive: true}); symlinkSync(sentinelMissing, join(genDir, '3d/hero/0000.png')); }],
    ] as const) {
      const {proj, film, genDir} = makeProj(`blender-${label.replace(/[^a-z0-9]+/gi, '-')}`);
      setup(genDir);
      // Supply a dummy executable BLENDER_PATH so pre-render guard checks run even on machines without Blender.
      const fakeBlender = join(temp, 'fake-blender.sh');
      writeFileSync(fakeBlender, '#!/bin/sh\nexit 0\n', {mode: 0o755});
      const run = spawnSync('python3', [join(engine, 'scripts/assets/blender.py'), join(film, '3d.json'), '--frames', '0-0'], {
        cwd: engine, env: cleanEnv({FRAMEFORGE_PROJECT: proj, BLENDER_PATH: fakeBlender}), encoding: 'utf8',
      });
      assert.notEqual(run.status, 0, `blender.py must reject ${label}`);
      assert.match(run.stderr, /symlink/i, label);
    }
    {
      const {proj, film, genDir} = makeProj('blender-hardlink');
      mkdirSync(join(genDir, '3d/hero'), {recursive: true});
      const other = join(temp, 'blender-hardlink-src.png');
      writeFileSync(other, 'HARDLINK_PNG');
      linkSync(other, join(genDir, '3d/hero/0000.png'));
      const fakeBlender = join(temp, 'fake-blender.sh');
      writeFileSync(fakeBlender, '#!/bin/sh\nexit 0\n', {mode: 0o755});
      const run = spawnSync('python3', [join(engine, 'scripts/assets/blender.py'), join(film, '3d.json'), '--frames', '0-0'], {
        cwd: engine, env: cleanEnv({FRAMEFORGE_PROJECT: proj, BLENDER_PATH: fakeBlender}), encoding: 'utf8',
      });
      assert.notEqual(run.status, 0, 'blender.py must reject hard-linked 0000.png');
      assert.match(run.stderr, /hard-linked/i);
      assert.equal(readFileSync(other, 'utf8'), 'HARDLINK_PNG');
    }

    // Verify all engine sentinels remained untouched.
    assert.equal(hash(sentinelSvg), before.svg);
    assert.equal(hash(sentinelJson), before.json);
    assert.equal(hash(sentinelCredits), before.credits);
    assert.equal(hash(sentinelGltf), before.gltf);
    assert.equal(hash(sentinelGeo), before.geo);
    assert.equal(hash(sentinelPng), before.png);
    assert.equal(existsSync(sentinelMissing), false);
  } finally {
    await poly.close();
    await ne.close();
    rmSync(sentinelDir, {recursive: true, force: true});
    rmSync(temp, {recursive: true, force: true});
  }
});

test('outside project Vite enforces R(a) for /assets/generated/, allows generated formats only there, and serves shared scan cache', {timeout: 60000}, async () => {
  const temp = mkdtempSync(join(tmpdir(), 'ff-assets-http-'));
  const slug = `http-${randomBytes(4).toString('hex')}`;
  const engineSlugDir = join(engine, 'public/assets/generated', slug);
  const scanCacheDir = join(engine, '.cache/frameforge-scans/models/head');
  const hadScanBefore = existsSync(join(scanCacheDir, 'head.gltf'));
  const ci = detectCaseInsensitive(temp);

  mkdirSync(engineSlugDir, {recursive: true});
  writeFileSync(join(engineSlugDir, 'only-engine.svg'), '<svg xmlns="http://www.w3.org/2000/svg"><title>engine</title></svg>');
  writeFileSync(join(engineSlugDir, 'only-engine.png'), 'ENGINE_PNG_ONLY');
  writeFileSync(join(engineSlugDir, 'own.svg'), '<svg xmlns="http://www.w3.org/2000/svg"><title>engine-shadowed</title></svg>');

  const proj = join(temp, 'project');
  const projGen = join(proj, 'public/assets/generated', slug);
  mkdirSync(join(projGen, '3d/hero'), {recursive: true});
  mkdirSync(join(projGen, 'models/vase/textures'), {recursive: true});
  mkdirSync(join(projGen, 'geo'), {recursive: true});
  mkdirSync(join(proj, 'films', slug), {recursive: true});
  writeFileSync(join(proj, 'frameforge.json'), JSON.stringify({engine, films: 'films'}));
  writeFileSync(join(projGen, 'own.svg'), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="#123456"/></svg>');
  writeFileSync(join(projGen, '3d/hero/manifest.json'), '{"frames":2,"fps":30}');
  writeFileSync(join(projGen, '3d/hero/0000.png'), 'PROJECT_3D_PNG');
  writeFileSync(join(projGen, 'models/vase/vase.gltf'), '{"asset":{"version":"2.0"}}');
  writeFileSync(join(projGen, 'models/vase/vase.bin'), 'BINBYTES');
  writeFileSync(join(projGen, 'models/sky.hdr'), '#?RADIANCE\n');
  writeFileSync(join(projGen, 'geo/world.geojson'), '{"type":"FeatureCollection","features":[]}');
  writeFileSync(join(projGen, 'evil.html'), '<html><body>nope</body></html>');
  writeFileSync(join(projGen, 'evil.js'), 'alert(1)');
  symlinkSync(join(engineSlugDir, 'only-engine.svg'), join(projGen, 'linked.svg'));
  // General project public/ must still refuse SVG/HTML/JS/JSON!
  writeFileSync(join(proj, 'public/top.svg'), '<svg xmlns="http://www.w3.org/2000/svg"><title>TOP_SVG_SENTINEL</title></svg>');
  writeFileSync(join(proj, 'public/top.html'), '<html><body>TOP_HTML_SENTINEL</body></html>');

  // Shared scan cache fixture (only write a temp file if not already cached).
  const scanProbeName = `probe-${randomBytes(4).toString('hex')}.gltf`;
  mkdirSync(scanCacheDir, {recursive: true});
  writeFileSync(join(scanCacheDir, scanProbeName), '{"asset":{"version":"2.0","shared":true}}');

  // Assert format table invariants.
  assert.equal(PROJECT_MEDIA_TYPES['.svg'], undefined);
  assert.equal(PROJECT_MEDIA_TYPES['.html'], undefined);
  assert.equal(GENERATED_ASSET_TYPES['.svg'], 'image/svg+xml');
  assert.equal(GENERATED_ASSET_TYPES['.gltf'], 'model/gltf+json');
  assert.equal(GENERATED_ASSET_TYPES['.geojson'], 'application/geo+json');
  assert.equal(GENERATED_ASSET_TYPES['.html'], undefined);
  assert.equal(GENERATED_ASSET_TYPES['.js'], undefined);
  assert.equal(isSharedGeneratedAssetSlug('frameforge-scans'), true);
  assert.equal(isSharedGeneratedAssetSlug(slug), false);

  const port = await freePort();
  const child = spawn(process.execPath, [join(engine, 'node_modules/vite/bin/vite.js'), '--host', '127.0.0.1', '--port', String(port), '--strictPort'], {
    cwd: engine, env: cleanEnv({FRAMEFORGE_PROJECT: proj}), stdio: 'pipe',
  });
  let logs = '';
  child.stderr.on('data', chunk => { logs += String(chunk); });
  try {
    const base = `http://127.0.0.1:${port}`;
    let ready = false;
    for (let i = 0; i < 200 && !ready; i++) {
      if (child.exitCode !== null) throw new Error(logs);
      try { await fetch(base); ready = true; } catch { await pause(50); }
    }
    assert.ok(ready, logs);

    // Project-local generated assets served with correct MIME types.
    for (const [urlPath, expectedMime, expectedText] of [
      [`/assets/generated/${slug}/own.svg`, 'image/svg+xml', '#123456'],
      [`/assets/generated/${slug}/3d/hero/manifest.json`, 'application/json', '"frames":2'],
      [`/assets/generated/${slug}/3d/hero/0000.png`, 'image/png', 'PROJECT_3D_PNG'],
      [`/assets/generated/${slug}/models/vase/vase.gltf`, 'model/gltf+json', '"version":"2.0"'],
      [`/assets/generated/${slug}/models/vase/vase.bin`, 'application/octet-stream', 'BINBYTES'],
      [`/assets/generated/${slug}/models/sky.hdr`, 'image/vnd.radiance', '#?RADIANCE'],
      [`/assets/generated/${slug}/geo/world.geojson`, 'application/geo+json', 'FeatureCollection'],
    ] as const) {
      const res = await rawReq(port, urlPath);
      assert.equal(res.status, 200, `${urlPath}: ${res.body}`);
      assert.equal(res.headers['content-type'], expectedMime, urlPath);
      assert.ok(res.body.includes(expectedText), `${urlPath} content`);
    }

    // R(a): missing files in project MUST NOT fall through to engine public/assets/generated!
    for (const urlPath of [
      `/assets/generated/${slug}/only-engine.svg`,
      `/assets/generated/${slug}/only-engine.png`,
      `//assets/generated/${slug}/only-engine.svg`,
      `/%61ssets/generated/${slug}/only-engine.svg`,
      ...(ci ? [`/ASSETS/GENERATED/${slug}/only-engine.svg`, `/Assets/Generated/${slug}/only-engine.png`] : []),
    ]) {
      const res = await rawReq(port, urlPath);
      assert.equal(res.status, 404, `must not fall through to engine: ${urlPath}`);
      assert.doesNotMatch(res.body, /engine|ENGINE_PNG_ONLY/, urlPath);
    }

    // Symlink inside project generated assets rejected (403).
    const symRes = await rawReq(port, `/assets/generated/${slug}/linked.svg`);
    assert.equal(symRes.status, 403, 'symlink inside project public/assets/generated rejected');

    // Disallowed formats under /assets/generated/ rejected (403).
    assert.equal((await rawReq(port, `/assets/generated/${slug}/evil.html`)).status, 403);
    assert.equal((await rawReq(port, `/assets/generated/${slug}/evil.js`)).status, 403);

    // General project public/ still does not serve arbitrary SVG or HTML (falls through to Vite SPA shell, never serving project file).
    const topSvg = await rawReq(port, '/top.svg');
    assert.doesNotMatch(topSvg.body, /TOP_SVG_SENTINEL/, 'general project public/ does not serve SVG');
    const topHtml = await rawReq(port, '/top.html');
    assert.doesNotMatch(topHtml.body, /TOP_HTML_SENTINEL/, 'general project public/ does not serve HTML');

    // Shared cache exception serves from <engine>/.cache/frameforge-scans/.
    const sharedRes = await rawReq(port, `/assets/generated/frameforge-scans/models/head/${scanProbeName}`);
    assert.equal(sharedRes.status, 200, `shared scan cache served: ${sharedRes.body}`);
    assert.equal(sharedRes.headers['content-type'], 'model/gltf+json');
    assert.match(sharedRes.body, /"shared":true/);

    // Direct helper checks.
    const priorProj = process.env.FRAMEFORGE_PROJECT;
    try {
      process.env.FRAMEFORGE_PROJECT = proj;
      assert.throws(() => projectPublicMedia(engine, '/top.svg'), /Unsupported project media format/);
      assert.throws(() => projectPublicMedia(engine, '/top.html'), /Unsupported project media format/);
      assert.ok(parseGeneratedAssetPath(engine, `/assets/generated/${slug}/own.svg`));
      assert.equal(projectGeneratedAsset(engine, `/assets/generated/${slug}/only-engine.svg`), null);
      assert.ok(sharedGeneratedAsset(engine, `/assets/generated/frameforge-scans/models/head/${scanProbeName}`));
    } finally {
      if (priorProj === undefined) delete process.env.FRAMEFORGE_PROJECT; else process.env.FRAMEFORGE_PROJECT = priorProj;
    }
  } finally {
    child.kill('SIGTERM');
    await new Promise<void>(done => child.once('exit', () => done()));
    rmSync(join(scanCacheDir, scanProbeName), {force: true});
    if (!hadScanBefore && existsSync(join(engine, '.cache/frameforge-scans'))) {
      // leave any pre-existing scan cache intact; remove only our probe file
    }
    rmSync(engineSlugDir, {recursive: true, force: true});
    rmSync(temp, {recursive: true, force: true});
  }
});

test('external project render displays generated art SVG and Blender ImageSequence from project folder without touching engine public', {timeout: 180000}, async () => {
  const temp = mkdtempSync(join(tmpdir(), 'ff-ext-assets-render-'));
  const slug = `render-art-${randomBytes(4).toString('hex')}`;
  const engineSlugDir = join(engine, 'public/assets/generated', slug);
  const project = join(temp, 'project');
  const film = join(project, 'films', slug);
  mkdirSync(film, {recursive: true});
  writeFileSync(join(project, 'frameforge.json'), JSON.stringify({engine, films: 'films'}));
  symlinkSync(join(engine, 'node_modules'), join(project, 'node_modules'), 'dir');

  // Put a green decoy in engine public/assets/generated/<slug> to prove the render reads the project's RED SVG, not the engine's.
  mkdirSync(engineSlugDir, {recursive: true});
  writeFileSync(join(engineSlugDir, 'hero.svg'), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><rect width="128" height="128" fill="#00ff00"/></svg>');

  writeFileSync(join(film, 'red.svg'), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><rect width="128" height="128" fill="#ff0000"/></svg>');
  writeFileSync(join(film, 'assets.json'), JSON.stringify({
    slug,
    palette: {ink: '#101820', accent: '#ff0000', soft: '#a7c4bc', paper: '#fbf7f0'},
    assets: [{name: 'hero', intent: 'red square', source: 'host', file: `films/${slug}/red.svg`, recolor: false}],
  }));
  const entry = join(film, 'entry.tsx');
  writeFileSync(entry, `import {AbsoluteFill, Art, Composition, registerRoot} from 'frameforge';
function Film() {
  return <AbsoluteFill style={{background: '#0000ff'}}><Art src="/assets/generated/${slug}/hero.svg" size={128} /></AbsoluteFill>;
}
registerRoot(() => <Composition id="ExtArt" component={Film} fps={30} durationInFrames={15} width={128} height={128} />);
`);

  const ffmpeg = process.env.FFMPEG_PATH || 'ffmpeg';
  const port = await freePort();
  const output = join(project, 'art.mp4');
  try {
    const render = spawnSync(process.execPath, [join(engine, 'scripts/render.mjs'), entry, 'ExtArt', output, '--muted', '--concurrency', '1'], {
      cwd: engine, env: cleanEnv({FRAMEFORGE_PROJECT: project, FRAMEFORGE_PORT: String(port)}), encoding: 'utf8', timeout: 120000,
    });
    assert.equal(render.status, 0, `${render.stdout}\n${render.stderr}`);
    assert.ok(existsSync(join(project, 'public/assets/generated', slug, 'hero.svg')), 'render preflight wrote hero.svg inside project');
    assert.match(readFileSync(join(engineSlugDir, 'hero.svg'), 'utf8'), /#00ff00/, 'engine decoy hero.svg remained untouched');
    const pixel = spawnSync(ffmpeg, ['-v', 'error', '-i', output, '-frames:v', '1', '-vf', 'crop=2:2:64:64', '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-']);
    assert.equal(pixel.status, 0, pixel.stderr.toString());
    assert.ok(pixel.stdout[0]! > 230 && pixel.stdout[1]! < 25 && pixel.stdout[2]! < 25, `expected red project SVG pixel, got [${pixel.stdout[0]}, ${pixel.stdout[1]}, ${pixel.stdout[2]}]`);

    // Blender ImageSequence render (only when Blender is installed).
    const slug3d = `render-3d-${randomBytes(4).toString('hex')}`;
    const engine3dDir = join(engine, 'public/assets/generated', slug3d);
    const film3d = join(project, 'films', slug3d);
    mkdirSync(film3d, {recursive: true});
    writeFileSync(join(film3d, '3d.json'), JSON.stringify({
      slug: slug3d,
      shots: [{
        name: 'hero', frames: 2, fps: 30, width: 128, height: 128, samples: 4,
        background: '#FF00AA',
        subject: {kind: 'primitive', primitive: 'cube', scale: 0.4},
        camera: {preset: 'turntable', radius: 6, height: 1.5, fov: 35},
      }],
    }));
    try {
      const bRun = spawnSync('python3', [join(engine, 'scripts/assets/blender.py'), join(film3d, '3d.json')], {
        cwd: engine, env: cleanEnv({FRAMEFORGE_PROJECT: project}), encoding: 'utf8', timeout: 120000,
      });
      if (bRun.status !== 0 && /Blender not found/.test(bRun.stderr)) {
        return; // Blender unavailable on this machine; skip 3D render portion cleanly.
      }
      assert.equal(bRun.status, 0, `${bRun.stdout}\n${bRun.stderr}`);
      assert.ok(existsSync(join(project, 'public/assets/generated', slug3d, '3d/hero/0000.png')));
      assert.ok(existsSync(join(project, 'public/assets/generated', slug3d, '3d/hero/0001.png')));
      assert.equal(existsSync(engine3dDir), false, 'blender did not write to engine public/assets/generated');

      const entry3d = join(film3d, 'entry.tsx');
      writeFileSync(entry3d, `import {AbsoluteFill, Composition, ImageSequence, registerRoot} from 'frameforge';
function Film3d() {
  return <AbsoluteFill style={{background: '#00ff00'}}><ImageSequence src="/assets/generated/${slug3d}/3d/hero" frames={2} fps={30} /></AbsoluteFill>;
}
registerRoot(() => <Composition id="ExtThreeD" component={Film3d} fps={30} durationInFrames={6} width={128} height={128} />);
`);
      const port3d = await freePort();
      const out3d = join(project, '3d.mp4');
      const r3d = spawnSync(process.execPath, [join(engine, 'scripts/render.mjs'), entry3d, 'ExtThreeD', out3d, '--muted', '--concurrency', '1'], {
        cwd: engine, env: cleanEnv({FRAMEFORGE_PROJECT: project, FRAMEFORGE_PORT: String(port3d)}), encoding: 'utf8', timeout: 120000,
      });
      assert.equal(r3d.status, 0, `${r3d.stdout}\n${r3d.stderr}`);
      const corner = spawnSync(ffmpeg, ['-v', 'error', '-i', out3d, '-frames:v', '1', '-vf', 'crop=2:2:2:2', '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-']);
      assert.equal(corner.status, 0, corner.stderr.toString());
      // Corner shows Blender's #FF00AA background (R high, G low, B high), not the green fallback #00FF00.
      assert.ok(corner.stdout[0]! > 200 && corner.stdout[1]! < 40 && corner.stdout[2]! > 130, `expected magenta Blender frame corner, got [${corner.stdout[0]}, ${corner.stdout[1]}, ${corner.stdout[2]}]`);
    } finally {
      rmSync(engine3dDir, {recursive: true, force: true});
    }
  } finally {
    rmSync(engineSlugDir, {recursive: true, force: true});
    rmSync(temp, {recursive: true, force: true});
  }
});

test('shared scan cache and external Vite artOnDemand leave tracked files and engine public untouched', {timeout: 60000}, async () => {
  const temp = mkdtempSync(join(tmpdir(), 'ff-scan-ondemand-'));
  const slug = `ondemand-${randomBytes(4).toString('hex')}`;
  const engineSlugDir = join(engine, 'public/assets/generated', slug);
  const trackedLock = join(engine, 'scripts/assets/scans/models.lock.json');
  const lockBefore = hash(trackedLock);

  const proj = join(temp, 'proj');
  const film = join(proj, 'films', slug);
  mkdirSync(film, {recursive: true});
  writeFileSync(join(proj, 'frameforge.json'), JSON.stringify({engine, films: 'films'}));
  writeFileSync(join(film, 'src.svg'), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><circle cx="10" cy="10" r="8" fill="#aa2233"/></svg>');
  writeFileSync(join(film, 'assets.json'), JSON.stringify({
    slug,
    palette: {ink: '#101820', accent: '#aa2233', soft: '#a7c4bc', paper: '#fbf7f0'},
    assets: [{name: 'badge', intent: 'circle badge', source: 'host', file: `films/${slug}/src.svg`, recolor: false}],
  }));

  const port = await freePort();
  const child = spawn(process.execPath, [join(engine, 'node_modules/vite/bin/vite.js'), '--host', '127.0.0.1', '--port', String(port), '--strictPort'], {
    cwd: engine, env: cleanEnv({FRAMEFORGE_PROJECT: proj}), stdio: 'pipe',
  });
  let logs = '';
  child.stderr.on('data', chunk => { logs += String(chunk); });
  try {
    let ready = false;
    for (let i = 0; i < 200 && !ready; i++) {
      if (child.exitCode !== null) throw new Error(logs);
      try { await fetch(`http://127.0.0.1:${port}/`); ready = true; } catch { await pause(50); }
    }
    assert.ok(ready, logs);
    assert.equal(existsSync(join(proj, 'public/assets/generated', slug, 'badge.svg')), false);
    const res = await rawReq(port, `/assets/generated/${slug}/badge.svg`);
    assert.equal(res.status, 200, `on-demand art failed: ${res.body}`);
    assert.equal(res.headers['content-type'], 'image/svg+xml');
    assert.match(res.body, /#aa2233/);
    assert.ok(existsSync(join(proj, 'public/assets/generated', slug, 'badge.svg')), 'artOnDemand wrote into project public/assets/generated');
    assert.equal(existsSync(engineSlugDir), false, 'artOnDemand did not touch engine public/assets/generated');
    assert.equal(hash(trackedLock), lockBefore, 'tracked scans/models.lock.json untouched');
  } finally {
    child.kill('SIGTERM');
    await new Promise<void>(done => child.once('exit', () => done()));
    rmSync(engineSlugDir, {recursive: true, force: true});
    rmSync(temp, {recursive: true, force: true});
  }
});

test('resolveGeneratedAsset, readMediaMetadata, encodeArgs, and Vite endpoints enforce the same R(a) matrix across valid external, orphan, and engine runs', {timeout: 90000}, async () => {
  const temp = mkdtempSync(join(tmpdir(), 'ff-ra-matrix-'));
  const tag = randomBytes(4).toString('hex');
  const slug = `ramat-${tag}`;
  const engineSlugDir = join(engine, 'public/assets/generated', slug);
  const scanCacheDir = join(engine, '.cache/frameforge-scans/models/head');
  const ffmpeg = process.env.FFMPEG_PATH || 'ffmpeg';
  const ci = detectCaseInsensitive(temp);
  const priorProject = process.env.FRAMEFORGE_PROJECT;
  const priorEntry = process.env.VIDEO_ENTRY;

  const makeClip = (outMp4: string, size: string, freq: number) => {
    const r = spawnSync(ffmpeg, ['-v', 'error', '-y', '-f', 'lavfi', '-i', `color=c=red:s=${size}:d=0.5`, '-f', 'lavfi', '-i', `sine=frequency=${freq}:duration=0.5`, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', outMp4], {encoding: 'utf8'});
    assert.equal(r.status, 0, r.stderr);
  };
  const makeWav = (outWav: string, freq: number) => {
    const r = spawnSync(ffmpeg, ['-v', 'error', '-y', '-f', 'lavfi', '-i', `sine=frequency=${freq}:duration=0.3`, '-ar', '48000', '-ac', '2', outWav], {encoding: 'utf8'});
    assert.equal(r.status, 0, r.stderr);
  };

  mkdirSync(engineSlugDir, {recursive: true});
  const engMp4 = join(engineSlugDir, 'only-eng.mp4');
  const engWav = join(engineSlugDir, 'only-eng.wav');
  makeClip(engMp4, '32x32', 440);
  makeWav(engWav, 440);
  const unicodeClip = join(engineSlugDir, 'caf\u00e9.mp4');
  copyFileSync(engMp4, unicodeClip);

  const proj = join(temp, 'proj');
  const projFilm = join(proj, 'films', slug);
  const projGen = join(proj, 'public/assets/generated', slug);
  mkdirSync(projFilm, {recursive: true});
  mkdirSync(projGen, {recursive: true});
  writeFileSync(join(proj, 'frameforge.json'), JSON.stringify({engine, films: 'films'}));
  const projEntry = join(projFilm, 'entry.tsx');
  writeFileSync(projEntry, '<Composition id="MatSpot" fps={30} durationInFrames={30} />\n');
  const projMp4 = join(projGen, 'own.mp4');
  const projWav = join(projGen, 'own.wav');
  makeClip(projMp4, '48x48', 660);
  makeWav(projWav, 660);
  symlinkSync(join(engine, 'public'), join(proj, 'engine-public'), 'junction');

  const orphan = join(temp, 'orphan');
  const orphanFilm = join(orphan, 'films', slug);
  mkdirSync(orphanFilm, {recursive: true});
  const orphanEntry = join(orphanFilm, 'entry.tsx');
  writeFileSync(orphanEntry, '<Composition id="OrphSpot" fps={30} durationInFrames={30} />\n');

  mkdirSync(scanCacheDir, {recursive: true});
  const sharedMp4Name = `probe-${tag}.mp4`;
  const sharedWavName = `probe-${tag}.wav`;
  const sharedMp4 = join(scanCacheDir, sharedMp4Name);
  const sharedWav = join(scanCacheDir, sharedWavName);
  makeClip(sharedMp4, '64x64', 880);
  makeWav(sharedWav, 880);

  const ownMp4Url = `/assets/generated/${slug}/own.mp4`;
  const ownWavUrl = `/assets/generated/${slug}/own.wav`;
  const engMp4Url = `/assets/generated/${slug}/only-eng.mp4`;
  const engWavUrl = `/assets/generated/${slug}/only-eng.wav`;
  const sharedMp4Url = `/assets/generated/frameforge-scans/models/head/${sharedMp4Name}`;
  const sharedWavUrl = `/assets/generated/frameforge-scans/models/head/${sharedWavName}`;
  const aliases = [
    ['case', `/ASSETS/GENERATED/${slug}/only-eng.mp4`, engMp4],
    ['long s', `/a\u017f\u017fets/generated/${slug}/only-eng.mp4`, engMp4],
    ['NFD', `/assets/generated/${slug}/cafe\u0301.mp4`, unicodeClip],
    ['trailing dot', `/assets./generated/${slug}/only-eng.mp4`, engMp4],
  ].map(([label, src, original]) => ({label: label!, src: src!, equivalent: sameEntity(join(engine, 'public', src!), original!)}));

  const dotVariants = [
    `/foo/../assets/generated/${slug}/only-eng.mp4`,
    `/./assets/generated/${slug}/only-eng.mp4`,
    `/assets/./generated/${slug}/only-eng.mp4`,
    `/../public/assets/generated/${slug}/only-eng.mp4`,
    `/foo/%2e%2e/assets/generated/${slug}/only-eng.mp4`,
    `/foo/%252e%252e/assets/generated/${slug}/only-eng.mp4`,
    `/assets/generated/${slug}/sub/../only-eng.mp4`,
    `/foo/../assets/generated/${slug}/own.mp4`,
    `/assets\\generated\\${slug}\\only-eng.mp4`,
  ];
  const encodedMissingVariants = [
    `//assets///generated//${slug}//only-eng.mp4`,
    `/%61ssets/%67enerated/${slug}/only-eng.mp4`,
    `/%2561ssets/%2567enerated/${slug}/only-eng.mp4`,
    ...(ci ? [`/ASSETS/GENERATED/${slug}/only-eng.mp4`] : []),
  ];

  const runEncode = (src: string): string[] =>
    encodeArgs(['-i', 'v.mp4'], ['-c:v', 'copy'], 30, 15, [{clip: {key: 'c', src, volume: 1, trimBefore: 0, startFrame: 0}, first: 0, last: 14}], 'out.mp4');

  const startVite = async (envExtra: Record<string, string | undefined>) => {
    const port = await freePort();
    const child = spawn(process.execPath, [join(engine, 'node_modules/vite/bin/vite.js'), '--host', '127.0.0.1', '--port', String(port), '--strictPort'], {
      cwd: engine, env: cleanEnv(envExtra), stdio: 'pipe',
    });
    let logs = '';
    child.stderr.on('data', chunk => { logs += String(chunk); });
    let ready = false;
    for (let i = 0; i < 200 && !ready; i++) {
      if (child.exitCode !== null) throw new Error(logs);
      try { await fetch(`http://127.0.0.1:${port}/`); ready = true; } catch { await pause(50); }
    }
    assert.ok(ready, logs);
    return {
      port,
      stop: async () => {
        child.kill('SIGTERM');
        await new Promise<void>(done => child.once('exit', () => done()));
      },
    };
  };

  try {
    // 1. Valid external project & 2. Orphan external run (no frameforge.json)
    for (const [mode, envExtra] of [
      ['valid-external', {FRAMEFORGE_PROJECT: proj, VIDEO_ENTRY: projEntry}],
      ['orphan-external', {VIDEO_ENTRY: orphanEntry}],
    ] as const) {
      delete process.env.FRAMEFORGE_PROJECT;
      delete process.env.VIDEO_ENTRY;
      if (envExtra.FRAMEFORGE_PROJECT) process.env.FRAMEFORGE_PROJECT = envExtra.FRAMEFORGE_PROJECT;
      if (envExtra.VIDEO_ENTRY) process.env.VIDEO_ENTRY = envExtra.VIDEO_ENTRY;

      const isValid = mode === 'valid-external';
      const srv = await startVite(envExtra);
      try {
        // Row 1: present in project
        const ownRes = resolveGeneratedAsset(engine, ownMp4Url, {allowedTypes: PROJECT_MEDIA_TYPES});
        const ownMeta = await readMediaMetadata(join(engine, 'public'), ownMp4Url);
        const ownHttp = await rawReq(srv.port, ownMp4Url);
        const ownMetaHttp = await rawReq(srv.port, `/__frameforge/media-metadata?src=${encodeURIComponent(ownMp4Url)}`);
        const ownVMetaHttp = await rawReq(srv.port, `/__frameforge/video-meta?src=${encodeURIComponent(ownMp4Url)}`);
        const ownVFrameHttp = await rawReq(srv.port, `/__frameforge/video-frame?src=${encodeURIComponent(ownMp4Url)}&frame=0&fps=30`);
        if (isValid) {
          assert.equal(ownRes?.kind, 'project', `${mode}: resolveGeneratedAsset own`);
          assert.ok(ownRes?.file && sameEntity(ownRes.file, projMp4));
          assert.ok(!('error' in ownMeta) && ownMeta.width === 48, `${mode}: readMediaMetadata own`);
          assert.ok(runEncode(ownMp4Url).some(a => sameEntity(a, projMp4)), `${mode}: encodeArgs own mp4`);
          assert.ok(runEncode(ownWavUrl).some(a => sameEntity(a, projWav)), `${mode}: encodeArgs own wav`);
          assert.equal(ownHttp.status, 200, `${mode}: HTTP own`);
          assert.equal((await rawReq(srv.port, ownMp4Url, {method: 'HEAD'})).status, 200);
          assert.equal((await rawReq(srv.port, ownMp4Url, {headers: {range: 'bytes=0-31'}})).status, 206);
          assert.equal(ownMetaHttp.status, 200, `${mode}: HTTP media-metadata own`);
          assert.equal(JSON.parse(ownMetaHttp.body).width, 48);
          assert.equal(ownVMetaHttp.status, 200, `${mode}: HTTP video-meta own`);
          assert.equal(ownVFrameHttp.status, 200, `${mode}: HTTP video-frame own`);
        } else {
          assert.equal(ownRes?.kind, 'missing', `${mode}: resolveGeneratedAsset own`);
          assert.ok('error' in ownMeta && ownMeta.status === 404, `${mode}: readMediaMetadata own`);
          assert.throws(() => runEncode(ownMp4Url), `${mode}: encodeArgs own mp4`);
          assert.throws(() => runEncode(ownWavUrl), `${mode}: encodeArgs own wav`);
          assert.equal(ownHttp.status, 404, `${mode}: HTTP own`);
          assert.equal(ownMetaHttp.status, 404, `${mode}: HTTP media-metadata own`);
          assert.equal(ownVMetaHttp.status, 400, `${mode}: HTTP video-meta own`);
          assert.equal(ownVFrameHttp.status, 400, `${mode}: HTTP video-frame own`);
        }

        // Row 2: missing in project, present only in engine (Defect 1 + R(a))
        for (const src of [engMp4Url, engWavUrl, ...encodedMissingVariants]) {
          const r = resolveGeneratedAsset(engine, src, {allowedTypes: PROJECT_MEDIA_TYPES});
          assert.equal(r?.kind, 'missing', `${mode}: resolveGeneratedAsset engine-only ${src}`);
          assert.equal(r?.file, null);
          const meta = await readMediaMetadata(join(engine, 'public'), src);
          assert.ok('error' in meta && meta.status === 404, `${mode}: readMediaMetadata engine-only ${src}`);
          assert.throws(() => runEncode(src), `${mode}: encodeArgs must reject engine-only ${src}`);
          assert.equal((await rawReq(srv.port, src)).status, 404, `${mode}: HTTP GET engine-only ${src}`);
          assert.equal((await rawReq(srv.port, `/__frameforge/media-metadata?src=${encodeURIComponent(src)}`)).status, 404, `${mode}: HTTP media-metadata engine-only ${src}`);
          assert.equal((await rawReq(srv.port, `/__frameforge/video-meta?src=${encodeURIComponent(src)}`)).status, 400, `${mode}: HTTP video-meta engine-only ${src}`);
          assert.equal((await rawReq(srv.port, `/__frameforge/video-frame?src=${encodeURIComponent(src)}&frame=0&fps=30`)).status, 400, `${mode}: HTTP video-frame engine-only ${src}`);
        }

        for (const {label, src, equivalent} of aliases) {
          const description = `${mode}: ${label} (same entity: ${equivalent})`;
          const meta = await readMediaMetadata(join(engine, 'public'), src);
          assert.ok('error' in meta && (equivalent ? [403, 404].includes(meta.status) : meta.status === 404), description);
          assert.throws(() => runEncode(src), description);
          const path = src.split('/').map(encodeURIComponent).join('/');
          const response = await rawReq(srv.port, path);
          assert.ok([403, 404].includes(response.status) || (!equivalent && response.headers['content-type']?.includes('text/html')), description);
          const metadata = await rawReq(srv.port, `/__frameforge/media-metadata?src=${encodeURIComponent(src)}`);
          assert.equal(metadata.status, meta.status, description);
          assert.equal((await rawReq(srv.port, `/__frameforge/video-meta?src=${encodeURIComponent(src)}`)).status, 400, description);
          assert.equal((await rawReq(srv.port, `/__frameforge/video-frame?src=${encodeURIComponent(src)}&frame=0&fps=30`)).status, 400, description);
          if (equivalent) {
            const direct = join(engine, 'public', src).split('/').map(encodeURIComponent).join('/');
            assert.equal((await rawReq(srv.port, `/@fs/${direct}`)).status, 403, description);
          }
          if (isValid) {
            const studio = await rawReq(srv.port, `/api/media?path=${encodeURIComponent(`engine-public${src}`)}`);
            assert.equal(studio.status, equivalent ? 403 : 404, description);
          }
        }
        for (const suffix of ['?', '#']) {
          assert.throws(() => runEncode(`/missing${suffix}/..${engWavUrl}`), /Audio src must name a file under public/);
          if (isValid) assert.ok(runEncode(`${ownWavUrl}${suffix}v=1`).includes(realpathSync.native(projWav)));
        }

        // Row 3: shared cache exception (`frameforge-scans`)
        const shRes = resolveGeneratedAsset(engine, sharedMp4Url, {allowedTypes: PROJECT_MEDIA_TYPES});
        assert.equal(shRes?.kind, 'shared', `${mode}: resolveGeneratedAsset shared`);
        assert.ok(shRes?.file && sameEntity(shRes.file, sharedMp4));
        const shMeta = await readMediaMetadata(join(engine, 'public'), sharedMp4Url);
        assert.ok(!('error' in shMeta) && shMeta.width === 64, `${mode}: readMediaMetadata shared`);
        assert.ok(runEncode(sharedMp4Url).some(a => sameEntity(a, sharedMp4)), `${mode}: encodeArgs shared mp4`);
        assert.ok(runEncode(sharedWavUrl).some(a => sameEntity(a, sharedWav)), `${mode}: encodeArgs shared wav`);
        assert.equal((await rawReq(srv.port, sharedMp4Url)).status, 200, `${mode}: HTTP GET shared`);
        assert.equal((await rawReq(srv.port, `/__frameforge/media-metadata?src=${encodeURIComponent(sharedMp4Url)}`)).status, 200, `${mode}: HTTP media-metadata shared`);
        assert.equal((await rawReq(srv.port, `/__frameforge/video-meta?src=${encodeURIComponent(sharedMp4Url)}`)).status, 200, `${mode}: HTTP video-meta shared`);
        assert.equal((await rawReq(srv.port, `/__frameforge/video-frame?src=${encodeURIComponent(sharedMp4Url)}&frame=0&fps=30`)).status, 200, `${mode}: HTTP video-frame shared`);

        // Row 4: dot-segment & backslash variants (Defect 2 + encodeArgs + HTTP)
        for (const bad of dotVariants) {
          assert.throws(() => resolveGeneratedAsset(engine, bad, {allowedTypes: PROJECT_MEDIA_TYPES}), /public\/assets\/generated/, `${mode}: resolveGeneratedAsset dot ${bad}`);
          const meta = await readMediaMetadata(join(engine, 'public'), bad);
          assert.ok('error' in meta && meta.status === 403, `${mode}: readMediaMetadata dot ${bad} got ${JSON.stringify(meta)}`);
          assert.throws(() => runEncode(bad), /public\/assets\/generated/, `${mode}: encodeArgs dot ${bad}`);
          const rHttp = await rawReq(srv.port, bad.replace(/\\/g, '%5C'));
          assert.ok(rHttp.status === 403 || rHttp.status === 400 || rHttp.status === 404, `${mode}: HTTP GET dot ${bad} got ${rHttp.status}`);
          const rMeta = await rawReq(srv.port, `/__frameforge/media-metadata?src=${encodeURIComponent(bad)}`);
          assert.equal(rMeta.status, 403, `${mode}: HTTP media-metadata dot ${bad}`);
          const rVMeta = await rawReq(srv.port, `/__frameforge/video-meta?src=${encodeURIComponent(bad)}`);
          assert.equal(rVMeta.status, 400, `${mode}: HTTP video-meta dot ${bad}`);
          const rVFrame = await rawReq(srv.port, `/__frameforge/video-frame?src=${encodeURIComponent(bad)}&frame=0&fps=30`);
          assert.equal(rVFrame.status, 400, `${mode}: HTTP video-frame dot ${bad}`);
        }
      } finally {
        await srv.stop();
      }
    }

    // 3. Engine run still reads from engine public/assets/generated/ and shared cache
    delete process.env.FRAMEFORGE_PROJECT;
    delete process.env.VIDEO_ENTRY;
    const engRes = resolveGeneratedAsset(engine, engMp4Url, {allowedTypes: PROJECT_MEDIA_TYPES});
    assert.equal(engRes?.kind, 'engine');
    assert.ok(engRes?.file && sameEntity(engRes.file, engMp4));
    const engMeta = await readMediaMetadata(join(engine, 'public'), engMp4Url);
    assert.ok(!('error' in engMeta) && engMeta.width === 32);
    assert.ok(runEncode(engMp4Url).some(a => sameEntity(a, engMp4)));
    assert.ok(runEncode(engWavUrl).some(a => sameEntity(a, engWav)));
    for (const src of [`/foo/..${engWavUrl}`, engWavUrl.replace('/assets/', '/assets/./')]) {
      assert.ok(runEncode(src).includes(engWav), src);
    }
    const engShared = resolveGeneratedAsset(engine, sharedMp4Url, {allowedTypes: PROJECT_MEDIA_TYPES});
    assert.equal(engShared?.kind, 'shared');
    assert.ok(engShared?.file && sameEntity(engShared.file, sharedMp4));
  } finally {
    if (priorProject === undefined) delete process.env.FRAMEFORGE_PROJECT; else process.env.FRAMEFORGE_PROJECT = priorProject;
    if (priorEntry === undefined) delete process.env.VIDEO_ENTRY; else process.env.VIDEO_ENTRY = priorEntry;
    rmSync(sharedMp4, {force: true});
    rmSync(sharedWav, {force: true});
    rmSync(engineSlugDir, {recursive: true, force: true});
    rmSync(temp, {recursive: true, force: true});
  }
});

test('external MotionSound rejects engine-only generated assets and dot-segment paths while playing project-local assets', {timeout: 180000}, async () => {
  const temp = mkdtempSync(join(tmpdir(), 'ff-motionsound-ra-'));
  const slug = `msra-${randomBytes(4).toString('hex')}`;
  const engineSlugDir = join(engine, 'public/assets/generated', slug);
  const ffmpeg = process.env.FFMPEG_PATH || 'ffmpeg';

  mkdirSync(engineSlugDir, {recursive: true});
  const engWav = join(engineSlugDir, 'only-eng.wav');
  assert.equal(spawnSync(ffmpeg, ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=0.3', '-ar', '48000', '-ac', '2', engWav], {encoding: 'utf8'}).status, 0);

  const proj = join(temp, 'proj');
  const projFilm = join(proj, 'films', slug);
  const projGen = join(proj, 'public/assets/generated', slug);
  mkdirSync(projFilm, {recursive: true});
  mkdirSync(projGen, {recursive: true});
  writeFileSync(join(proj, 'frameforge.json'), JSON.stringify({engine, films: 'films'}));
  symlinkSync(join(engine, 'node_modules'), join(proj, 'node_modules'), 'dir');
  const projWav = join(projGen, 'own.wav');
  assert.equal(spawnSync(ffmpeg, ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'sine=frequency=660:duration=0.3', '-ar', '48000', '-ac', '2', projWav], {encoding: 'utf8'}).status, 0);

  const orphan = join(temp, 'orphan');
  const orphanFilm = join(orphan, 'films', slug);
  mkdirSync(orphanFilm, {recursive: true});
  symlinkSync(join(engine, 'node_modules'), join(orphan, 'node_modules'), 'dir');

  const writeMotionEntry = (file: string, src: string) => {
    writeFileSync(file, `import {AbsoluteFill, Composition, MotionProbe, MotionSound, registerRoot, useCurrentFrame} from 'frameforge';
function Film() {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: '#111'}}>
      <MotionProbe id="box" value={frame < 4 ? 0 : (frame - 3) * 180} />
      <MotionSound src=${JSON.stringify(src)} role="move" volume={0.8} />
    </AbsoluteFill>
  );
}
registerRoot(() => <Composition id="MsSpot" component={Film} fps={30} durationInFrames={12} width={128} height={128} />);
`);
  };

  try {
    // 1. Valid external project: engine-only /assets/generated/<slug>/only-eng.wav must fail (Defect 1 MotionSound)
    const entryEngOnly = join(projFilm, 'entry-eng.tsx');
    writeMotionEntry(entryEngOnly, `/assets/generated/${slug}/only-eng.wav`);
    const p1 = await freePort();
    const out1 = join(proj, 'eng-only.mp4');
    const r1 = spawnSync(process.execPath, [join(engine, 'scripts/render.mjs'), entryEngOnly, 'MsSpot', out1, '--concurrency', '1'], {
      cwd: engine, env: cleanEnv({FRAMEFORGE_PROJECT: proj, FRAMEFORGE_PORT: String(p1)}), encoding: 'utf8', timeout: 120000,
    });
    assert.notEqual(r1.status, 0, 'MotionSound must reject engine-only generated asset');
    assert.match(r1.stderr, /MotionSound src must name a file under public\//);
    assert.equal(existsSync(out1), false);

    // 2. Valid external project: dot-segment /foo/../assets/generated/<slug>/only-eng.wav must fail
    const entryDot = join(projFilm, 'entry-dot.tsx');
    writeMotionEntry(entryDot, `/foo/../assets/generated/${slug}/only-eng.wav`);
    const p2 = await freePort();
    const out2 = join(proj, 'dot.mp4');
    const r2 = spawnSync(process.execPath, [join(engine, 'scripts/render.mjs'), entryDot, 'MsSpot', out2, '--concurrency', '1'], {
      cwd: engine, env: cleanEnv({FRAMEFORGE_PROJECT: proj, FRAMEFORGE_PORT: String(p2)}), encoding: 'utf8', timeout: 120000,
    });
    assert.notEqual(r2.status, 0, 'MotionSound must reject dot-segment generated asset');
    assert.match(r2.stderr, /public\/assets\/generated/);
    assert.equal(existsSync(out2), false);

    // 3. Orphan external run: engine-only /assets/generated/<slug>/only-eng.wav must fail
    const entryOrph = join(orphanFilm, 'entry.tsx');
    writeMotionEntry(entryOrph, `/assets/generated/${slug}/only-eng.wav`);
    const p3 = await freePort();
    const out3 = join(orphan, 'orph.mp4');
    const r3 = spawnSync(process.execPath, [join(engine, 'scripts/render.mjs'), entryOrph, 'MsSpot', out3, '--concurrency', '1'], {
      cwd: engine, env: cleanEnv({FRAMEFORGE_PORT: String(p3)}), encoding: 'utf8', timeout: 120000,
    });
    assert.notEqual(r3.status, 0, 'Orphan MotionSound must reject engine-only generated asset');
    assert.match(r3.stderr, /MotionSound src must name a file under public\//);
    assert.equal(existsSync(out3), false);

    // 4. Valid external project: project-local /assets/generated/<slug>/own.wav succeeds
    const entryOwn = join(projFilm, 'entry-own.tsx');
    writeMotionEntry(entryOwn, `/assets/generated/${slug}/own.wav`);
    const p4 = await freePort();
    const out4 = join(proj, 'own.mp4');
    const r4 = spawnSync(process.execPath, [join(engine, 'scripts/render.mjs'), entryOwn, 'MsSpot', out4, '--concurrency', '1'], {
      cwd: engine, env: cleanEnv({FRAMEFORGE_PROJECT: proj, FRAMEFORGE_PORT: String(p4)}), encoding: 'utf8', timeout: 120000,
    });
    assert.equal(r4.status, 0, `${r4.stdout}\n${r4.stderr}`);
    assert.ok(existsSync(out4), 'MotionSound succeeded with project-local generated wav');
  } finally {
    rmSync(engineSlugDir, {recursive: true, force: true});
    rmSync(temp, {recursive: true, force: true});
  }
});
