import {defineConfig, type Plugin} from 'vite';
import tailwindcss from '@tailwindcss/vite';
import {spawnSync} from 'node:child_process';
import {createReadStream, existsSync, readFileSync, readdirSync, statSync} from 'node:fs';
import {dirname, extname, posix, relative, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {studioApi} from './src/studio/server/studioApi.ts';
import {createHash} from 'node:crypto';
import {downloadRemote, extractVideoFrames} from './scripts/video-frames.mjs';
import {mediaMetadata, optionalPeers} from './src/packages/dev-server.ts';
import {externalProject, hasSymlinkEscape, isWithinEntity, parseGeneratedAssetPath, PROJECT_MEDIA_TYPES, projectGeneratedAsset, projectGeneratedAssetPath, projectGeneratedAudioPath, projectPublicMedia, projectRoot, rejectSharedAudio, sharedGeneratedAsset, viteFsPath} from './scripts/audio-guard.mjs';

const directory = fileURLToPath(new URL('.', import.meta.url));
/** A project outside this checkout (`frameforge init`), realpath'd because Vite compares real paths; its films folder comes from frameforge.json. */
const project = projectRoot(directory);
const films = project ? resolve(project, (JSON.parse(readFileSync(resolve(project, 'frameforge.json'), 'utf8')) as {films?: string}).films ?? 'films') : resolve(directory, 'examples/samples');

function serveMediaFile(req: {method?: string; headers: Record<string, string | string[] | undefined>}, res: {statusCode: number; headersSent: boolean; setHeader: (k: string, v: string) => void; removeHeader: (k: string) => void; end: (body?: string) => void; destroy: () => void; once: (ev: string, fn: () => void) => void}, file: string, mime: string) {
  const size = statSync(file).size;
  const range = typeof req.headers.range === 'string' ? req.headers.range : undefined;
  let start = 0, end = size - 1;
  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range);
    if (!match || (!match[1] && !match[2])) { res.statusCode = 416; res.setHeader('content-range', `bytes */${size}`); res.end(); return; }
    if (!match[1]) start = Math.max(0, size - Number(match[2]));
    else { start = Number(match[1]); if (match[2]) end = Math.min(end, Number(match[2])); }
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start > end || start >= size) { res.statusCode = 416; res.setHeader('content-range', `bytes */${size}`); res.end(); return; }
    res.statusCode = 206; res.setHeader('content-range', `bytes ${start}-${end}/${size}`);
  }
  res.setHeader('accept-ranges', 'bytes'); res.setHeader('content-type', mime); res.setHeader('content-length', String(size ? end - start + 1 : 0));
  if (req.method === 'HEAD' || !size) { res.end(); return; }
  const stream = createReadStream(file, {start, end});
  stream.on('error', () => {
    if (res.headersSent) { res.destroy(); return; }
    res.removeHeader('content-length'); res.removeHeader('content-range');
    res.statusCode = 500; res.setHeader('content-type', 'text/plain'); res.end('Project media read failed.');
  });
  res.once('close', () => stream.destroy());
  stream.pipe(res as unknown as NodeJS.WritableStream);
}

/** Normalize a raw request URL pathname without WHATWG scheme-relative host parsing (e.g. //audio/...). */
function rawRequestPathname(url: string): string {
  const raw = url.split(/[?#]/, 1)[0] ?? '/';
  let path = raw;
  for (let i = 0; i < 4; i++) {
    let decoded: string;
    try { decoded = decodeURIComponent(path); } catch { throw new Error('Malformed request URL.'); }
    if (decoded === path) break;
    path = decoded;
  }
  if (path.includes('\0')) throw new Error('Malformed request URL.');
  path = path.replaceAll('\\', '/');
  return posix.normalize('/' + path.replace(/^\/+/, ''));
}

/** Never serve or load any file whose real path resolves into the engine's shared generated audio for an outside project. */
function sharedAudioGuard(): Plugin {
  const guardTarget = (candidate: string) => rejectSharedAudio(directory, candidate);
  const guardUrl = (rawUrl: string) => {
    const path = rawRequestPathname(rawUrl);
    if (/^\/@fs\//i.test(path)) {
      guardTarget(resolve(viteFsPath(path)));
      return;
    }
    // Vite can serve either <engine>/public/<path> or <engine>/<path> (including /public/... and ?raw/?url).
    guardTarget(resolve(directory, 'public', '.' + path));
    guardTarget(resolve(directory, '.' + path));
  };
  return {
    name: 'shared-audio-guard',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!externalProject(directory)) return next();
        try {
          guardUrl(req.url ?? '/');
          return next();
        } catch (error) { res.statusCode = 403; res.end(String(error instanceof Error ? error.message : error)); }
      });
    },
    resolveId(source, importer) {
      if (!externalProject(directory)) return null;
      const clean = source.split(/[?#]/, 1)[0] ?? '';
      if (!clean || clean.startsWith('\0')) return null;
      if (clean.startsWith('/')) guardUrl(clean);
      else if (importer && !importer.startsWith('\0')) guardTarget(resolve(dirname(importer.split(/[?#]/, 1)[0] ?? ''), clean));
      return null;
    },
    load(id) {
      if (!externalProject(directory)) return null;
      const clean = id.split(/[?#]/, 1)[0] ?? '';
      if (clean && !clean.startsWith('\0')) guardTarget(clean);
      return null;
    },
  };
}

/** Serve explicitly named project-local media before falling back to engine public. */
function projectMedia(): Plugin {
  return {name: 'project-public-media', configureServer(server) {
    server.middlewares.use((req, res, next) => {
      if (!externalProject(directory) || !['GET', 'HEAD'].includes(req.method ?? '')) return next();
      try {
        const path = (req.url ?? '/').split(/[?#]/, 1)[0] ?? '/';
        if (path.startsWith('//') || /^\/@fs\//i.test(path)) return next();
        const mime = PROJECT_MEDIA_TYPES[extname(decodeURIComponent(path)).toLowerCase()];
        if (!mime && !['audio', 'video'].includes(String(req.headers['sec-fetch-dest'] ?? ''))) return next();
        const file = projectPublicMedia(directory, path);
        if (!file) return next();
        if (!mime) { res.statusCode = 415; res.end('Unsupported project media format.'); return; }
        serveMediaFile(req, res, file, mime);
      } catch (error) { res.statusCode = 403; res.end(String(error instanceof Error ? error.message : error)); }
    });
  }};
}

/** Serves `/assets/generated/...` from the project's `public/assets/generated/` (or `<engine>/.cache/<shared>/` for shared caches) and resolves missing SVGs on demand. */
function generatedAssets(): Plugin {
  const noGenerate = process.env.FRAMEFORGE_SNAPSHOT_NO_GENERATE === '1';
  const SLUG_RE = /^[a-z0-9][a-z0-9-]*$/;
  const SVG_RE = /^[a-z0-9][a-z0-9-]*\.svg$/;
  return {
    name: 'generated-assets',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!['GET', 'HEAD'].includes(req.method ?? '')) return next();
        let path: string;
        try { path = rawRequestPathname(req.url ?? '/'); } catch { return next(); }
        let parsed: ReturnType<typeof parseGeneratedAssetPath>;
        try { parsed = parseGeneratedAssetPath(directory, path); }
        catch (error) { res.statusCode = 403; res.end(String(error instanceof Error ? error.message : error)); return; }
        if (!parsed) return next();
        if (parsed.isShared) {
          try {
            const shared = sharedGeneratedAsset(directory, path);
            if (shared) { serveMediaFile(req, res, shared.file, shared.mime); return; }
          } catch (error) { res.statusCode = 403; res.end(String(error instanceof Error ? error.message : error)); return; }
          res.statusCode = 404; res.end('Shared generated asset not found.'); return;
        }
        const isExternal = externalProject(directory);
        if (isExternal) {
          if (!project) { res.statusCode = 404; res.end('Generated asset not found.'); return; }
          try {
            const existing = projectGeneratedAsset(directory, path);
            if (existing) { serveMediaFile(req, res, existing.file, existing.mime); return; }
          } catch (error) { res.statusCode = 403; res.end(String(error instanceof Error ? error.message : error)); return; }
          const singleSvg = parsed.parts.length === 1 && SLUG_RE.test(parsed.slug) && SVG_RE.test(parsed.parts[0]!);
          if (singleSvg) {
            const file = parsed.parts[0]!;
            try {
              const target = projectGeneratedAssetPath(directory, parsed.slug, file);
              if (!target) { res.statusCode = 404; res.end('Generated asset not found.'); return; }
            } catch (error) { res.statusCode = 403; res.end(String(error instanceof Error ? error.message : error)); return; }
            if (noGenerate) { res.statusCode = 404; res.end(`Snapshot render requires existing asset: ${parsed.slug}/${file}`); return; }
            const spec = resolve(films, parsed.slug, 'assets.json');
            if (existsSync(spec)) {
              if (hasSymlinkEscape(project, spec)) { res.statusCode = 403; res.end('Project asset spec must stay within the project and contain no symlinks.'); return; }
              const result = spawnSync('python3', [resolve(directory, 'scripts/assets/art.py'), spec], {cwd: directory, env: {...process.env, FRAMEFORGE_PROJECT: project}, encoding: 'utf8'});
              console.log(`[art] ${parsed.slug}: ${result.status === 0 ? result.stdout.trim().split('\n').pop() : `failed: ${(result.stderr || String(result.error)).trim().split('\n').pop()}`}`);
              try {
                const generated = projectGeneratedAsset(directory, path);
                if (generated) { serveMediaFile(req, res, generated.file, generated.mime); return; }
              } catch (error) { res.statusCode = 403; res.end(String(error instanceof Error ? error.message : error)); return; }
            }
          }
          res.statusCode = 404; res.end('Generated asset not found.'); return;
        }
        // Engine project: preserve existing on-demand SVG resolution and Vite public fallback.
        if (parsed.parts.length === 1 && SLUG_RE.test(parsed.slug) && SVG_RE.test(parsed.parts[0]!)) {
          const file = parsed.parts[0]!;
          const target = resolve(directory, 'public/assets/generated', parsed.slug, file);
          if (existsSync(target)) return next();
          if (noGenerate) { res.statusCode = 404; res.end(`Snapshot render requires existing asset: ${parsed.slug}/${file}`); return; }
          const spec = resolve(films, parsed.slug, 'assets.json');
          if (!existsSync(spec)) return next();
          const result = spawnSync('python3', [resolve(directory, 'scripts/assets/art.py'), spec], {cwd: directory, encoding: 'utf8'});
          console.log(`[art] ${parsed.slug}: ${result.status === 0 ? result.stdout.trim().split('\n').pop() : `failed: ${(result.stderr || String(result.error)).trim().split('\n').pop()}`}`);
          if (!existsSync(target)) return next();
          serveMediaFile(req, res, target, 'image/svg+xml');
          return;
        }
        return next();
      });
    },
  };
}

/** Generates a composition's score from its audio spec the first time one of its files is requested. */
function scoreOnDemand(): Plugin {
  const noGenerate = process.env.FRAMEFORGE_SNAPSHOT_NO_GENERATE === '1';
  return {
    name: 'score-on-demand',
    configureServer(server) {
      server.middlewares.use('/audio/generated', (req, res, next) => {
        if (!['GET', 'HEAD'].includes(req.method ?? '')) return next();
        const match = /^\/([a-z0-9][a-z0-9-]*)\/([a-z0-9][a-z0-9-]*\.wav)$/.exec((req.url ?? '').split('?')[0] ?? '');
        if (!match) return next();
        const [, slug = '', file = ''] = match;
        const isExternal = externalProject(directory);
        let target: string;
        if (isExternal) {
          if (!project) return next();
          try {
            const resolved = projectGeneratedAudioPath(directory, slug, file);
            if (!resolved) return next();
            target = resolved;
          } catch (error) { res.statusCode = 403; res.end(String(error instanceof Error ? error.message : error)); return; }
        } else {
          target = resolve(directory, 'public/audio/generated', slug, file);
        }
        if (existsSync(target)) return next();
        if (noGenerate) { res.statusCode = 404; res.end(`Snapshot render requires existing audio: ${slug}/${file}`); return; }
        // voice.wav comes from narration.json through voice.py; every other wav from audio.json through score.py.
        const generator = file === 'voice.wav' ? ['voice.py', 'narration.json'] : ['score.py', 'audio.json'];
        const spec = [resolve(films, slug, generator[1])].find(existsSync);
        if (!spec) return next();
        if (project && hasSymlinkEscape(project, spec)) { res.statusCode = 403; res.end('Project audio spec must stay within the project and contain no symlinks.'); return; }
        const result = spawnSync('python3', [resolve(directory, 'scripts/assets', generator[0]), spec], {cwd: directory, env: {...process.env, ...(project ? {FRAMEFORGE_PROJECT: project} : {})}, encoding: 'utf8'});
        console.log(`[score] ${slug}: ${result.status === 0 ? result.stdout.trim() : `failed: ${(result.stderr || String(result.error)).trim().split('\n').pop()}`}`);
        let served: string | null = null;
        if (isExternal) {
          try { served = projectPublicMedia(directory, `/audio/generated/${slug}/${file}`); } catch (error) { res.statusCode = 403; res.end(String(error instanceof Error ? error.message : error)); return; }
        } else if (existsSync(target)) {
          served = target;
        }
        if (!served) return next();
        // Vite's public-file index predates this file, so serve it here instead of handing it on.
        serveMediaFile(req, res, served, 'audio/wav');
      });
    },
  };
}

/** Serves the public/ listing that getStaticFiles() and watchStaticFile() read, in the studio and during render. */
function staticFiles(): Plugin {
  return {
    name: 'static-files',
    configureServer(server) {
      server.middlewares.use('/__frameforge/static-files', (_req, res) => {
        const publicDirectory = resolve(directory, 'public');
        const files = existsSync(publicDirectory) ? readdirSync(publicDirectory, {recursive: true, encoding: 'utf8'}).map(entry => resolve(publicDirectory, entry)).filter(file => { try { rejectSharedAudio(directory, file); return statSync(file).isFile(); } catch { return false; } }).slice(0, 10000).map(file => {
          const name = relative(publicDirectory, file).split(sep).join('/');
          const stats = statSync(file); // follows symlinks, so a link reports its target's size
          return {name, src: '/' + name.split('/').map(encodeURIComponent).join('/'), sizeInBytes: stats.size, lastModified: Math.round(stats.mtimeMs)};
        }) : [];
        res.setHeader('content-type', 'application/json');
        res.setHeader('cache-control', 'no-store');
        res.end(JSON.stringify(files));
      });
    },
  };
}

const REMOTE_TYPES: Record<string, string> = {'.gif': 'image/gif', '.png': 'image/png', '.apng': 'image/apng', '.webp': 'image/webp', '.avif': 'image/avif', '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime'};

/** Serves `<Video>` frames as PNGs extracted with ffmpeg, cached under .cache/video-frames/, whether a video has sound, and
 * https sources downloaded once into .cache/remote/. */
function videoFrames(): Plugin {
  const publicDirectory = resolve(directory, 'public');
  const sourceFile = async (src: string | null) => {
    if (/^https:\/\//i.test(src ?? '')) return downloadRemote(directory, src!);
    const parsedGen = src?.startsWith('/') ? parseGeneratedAssetPath(directory, src) : null;
    if (parsedGen?.isShared) {
      const shared = sharedGeneratedAsset(directory, src!);
      if (shared) return shared.file;
      throw new Error(`Video src must name a file under public/ or an https:// URL: ${src}`);
    }
    const projectFile = src && projectPublicMedia(directory, src);
    if (projectFile) return projectFile;
    if (parsedGen && externalProject(directory)) throw new Error(`Video src must name a file under public/ or an https:// URL: ${src}`);
    const engineFile = src?.startsWith('/') ? resolve(publicDirectory, '.' + decodeURIComponent(src.split(/[?#]/)[0] ?? '')) : '';
    rejectSharedAudio(directory, engineFile);
    if (!engineFile || !isWithinEntity(publicDirectory, engineFile) || !existsSync(engineFile) || !statSync(engineFile).isFile()) throw new Error(`Video src must name a file under public/ or an https:// URL: ${src}`);
    return engineFile;
  };
  return {
    name: 'video-frames',
    configureServer(server) {
      server.middlewares.use('/__frameforge/remote', async (req, res) => {
        try {
          const src = new URL(req.url ?? '', 'http://x').searchParams.get('src') ?? '';
          if (!/^https:\/\//i.test(src)) throw new Error(`remote src must be an https:// URL: ${src}`);
          const file = await downloadRemote(directory, src);
          res.setHeader('content-type', REMOTE_TYPES[extname(file)] ?? 'application/octet-stream');
          res.setHeader('content-length', String(statSync(file).size));
          createReadStream(file).pipe(res);
        } catch (error) { res.statusCode = 400; res.end(String(error instanceof Error ? error.message : error)); }
      });
      server.middlewares.use('/__frameforge/video-meta', async (req, res) => {
        try {
          const file = await sourceFile(new URL(req.url ?? '', 'http://x').searchParams.get('src'));
          const probe = spawnSync(process.env.FFPROBE_PATH || 'ffprobe', ['-v', 'error', '-select_streams', 'a', '-show_entries', 'stream=index', '-of', 'csv=p=0', file], {encoding: 'utf8'});
          if (probe.status !== 0) throw new Error(`ffprobe failed: ${probe.stderr || probe.error}`);
          res.setHeader('content-type', 'application/json');
          res.end(JSON.stringify({hasAudio: probe.stdout.trim().length > 0}));
        } catch (error) { res.statusCode = 400; res.end(String(error instanceof Error ? error.message : error)); }
      });
      server.middlewares.use('/__frameforge/video-frame', async (req, res) => {
        try {
          const query = new URL(req.url ?? '', 'http://x').searchParams;
          const file = await sourceFile(query.get('src'));
          const frame = Number(query.get('frame')), fps = Number(query.get('fps'));
          if (!Number.isInteger(frame) || frame < 0) throw new Error('frame must be a nonnegative integer');
          if (!(fps > 0 && fps <= 1000)) throw new Error('fps must be a positive number');
          const stats = statSync(file);
          const outDir = resolve(directory, '.cache/video-frames', createHash('sha256').update(`${file}:${stats.size}:${stats.mtimeMs}:${fps}`).digest('hex').slice(0, 24));
          const target = resolve(outDir, `${frame}.png`);
          // shortcut: each miss extracts the next two seconds in one ffmpeg run; pre-extract from window.__FRAMEFORGE__.video() if seeks get slow
          if (!existsSync(target)) await extractVideoFrames({file, fps, outDir, frames: Array.from({length: Math.ceil(fps * 2)}, (_, index) => frame + index)});
          res.setHeader('content-type', 'image/png');
          res.setHeader('cache-control', 'no-store');
          createReadStream(target).pipe(res);
        } catch (error) { res.statusCode = 400; res.end(String(error instanceof Error ? error.message : error)); }
      });
    },
  };
}

export default defineConfig({
  plugins: [tailwindcss(), generatedAssets(), projectMedia(), scoreOnDemand(), sharedAudioGuard(), studioApi(project ?? directory.replace(/\/$/, ''), process.env.VIDEO_ENTRY || 'examples/samples/index.tsx', directory.replace(/\/$/, '')), staticFiles(), videoFrames(), mediaMetadata(directory), optionalPeers(['three', '@react-three/fiber'], directory)],
  define: {__VIDEO_ENTRY__: JSON.stringify(process.env.VIDEO_ENTRY || 'examples/samples/index.tsx')},
  // dedupe: films in an outside project have no node_modules, so React resolves from the engine.
  resolve: {alias: {frameforge: resolve(directory, 'src/core/index.tsx'), '@video-entry': resolve(directory, process.env.VIDEO_ENTRY || 'examples/samples/index.tsx'), '@': resolve(directory, 'src')}, dedupe: ['react', 'react-dom']},
  server: {host: '127.0.0.1', port: 4317, strictPort: true, ...(project ? {fs: {allow: [directory, project]}} : {})},
  build: {outDir: 'dist'},
});
