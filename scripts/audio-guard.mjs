import {lstatSync, readlinkSync, realpathSync, statSync} from 'node:fs';
import {basename, dirname, extname, posix, resolve, sep} from 'node:path';

const MAX_SYMLINK_HOPS = 40;

function lstatOrNull(path) {
  try { return lstatSync(path, {bigint: true}); } catch (error) { if (error.code === 'ENOENT' || error.code === 'ENOTDIR' || error.code === 'ELOOP') return null; throw error; }
}

function statOrNull(path) {
  try { return statSync(path, {bigint: true}); } catch (error) { if (error.code === 'ENOENT' || error.code === 'ENOTDIR' || error.code === 'ELOOP') return null; throw error; }
}

/** Filesystem entity identity (device, inode) following symlinks, or null when missing / unsupported. */
export function entityKey(path) {
  const st = statOrNull(path);
  return st && st.ino !== 0n ? [st.dev, st.ino] : null;
}

const ciCache = new Map();
function isCaseInsensitiveFs(dir) {
  const key = entityKey(dir);
  const cacheKey = key ? String(key[0]) : dir;
  if (ciCache.has(cacheKey)) return ciCache.get(cacheKey);
  let ci = process.platform === 'darwin' || process.platform === 'win32';
  try {
    const abs = realpathSync.native(dir);
    const flipped = abs.replace(/[a-zA-Z]/g, ch => ch === ch.toLowerCase() ? ch.toUpperCase() : ch.toLowerCase());
    if (flipped !== abs) {
      const k1 = entityKey(abs), k2 = entityKey(flipped);
      ci = !!(k1 && k2 && k1[0] === k2[0] && k1[1] === k2[1]);
    }
  } catch { /* fall back to platform default */ }
  ciCache.set(cacheKey, ci);
  return ci;
}

/** Resolve the deepest existing ancestor (following valid and broken symlinks) plus any non-existent tail segments. */
function deepestExisting(path) {
  let cur = resolve(path);
  const tail = [];
  const seen = new Set();
  let hops = 0;
  let symlinkError = false;
  while (true) {
    if (statOrNull(cur)) {
      return {existing: realpathSync.native(cur), tail, symlinkError};
    }
    const linfo = lstatOrNull(cur);
    if (linfo?.isSymbolicLink()) {
      if (seen.has(cur) || hops >= MAX_SYMLINK_HOPS) {
        symlinkError = true;
      } else {
        seen.add(cur);
        cur = resolve(dirname(cur), readlinkSync(cur));
        hops++;
        continue;
      }
    }
    const parent = dirname(cur);
    if (parent === cur) return {existing: cur, tail, symlinkError};
    tail.unshift(basename(cur));
    cur = parent;
  }
}

function canonicalNative(path) {
  const {existing, tail} = deepestExisting(path);
  return tail.length ? resolve(existing, ...tail) : existing;
}

/** True iff two paths resolve to the same filesystem entity (device + inode when available). */
export function sameEntity(a, b) {
  const ka = entityKey(a), kb = entityKey(b);
  if (ka && kb) return ka[0] === kb[0] && ka[1] === kb[1];
  const da = deepestExisting(a), db = deepestExisting(b);
  if (da.symlinkError || db.symlinkError) return false;
  const ba = entityKey(da.existing), bb = entityKey(db.existing);
  const sameBase = ba && bb ? (ba[0] === bb[0] && ba[1] === bb[1]) : da.existing === db.existing;
  if (!sameBase || da.tail.length !== db.tail.length) return false;
  const ci = isCaseInsensitiveFs(da.existing);
  const norm = segment => ci ? segment.normalize('NFC').toLowerCase() : segment.normalize('NFC');
  return da.tail.every((segment, index) => norm(segment) === norm(db.tail[index]));
}

/**
 * True iff `candidate` resolves to `rootDir` or inside `rootDir` on the real filesystem.
 * Uses (dev, ino) ancestor walking so casing, NFC/NFD, symlinks, and firmlinks cannot bypass it.
 */
export function isWithinEntity(rootDir, candidate) {
  const rootKey = entityKey(rootDir);
  if (rootKey) {
    const {existing} = deepestExisting(candidate);
    let cur = existing;
    while (true) {
      const k = entityKey(cur);
      if (k && k[0] === rootKey[0] && k[1] === rootKey[1]) return true;
      const parent = dirname(cur);
      if (parent === cur) return false;
      cur = parent;
    }
  }
  // rootDir does not exist yet on disk: compare deepest existing ancestors by entity, then normalized tail.
  const root = deepestExisting(rootDir);
  const cand = deepestExisting(candidate);
  if (root.symlinkError || cand.symlinkError) return false;
  if (!sameEntity(root.existing, cand.existing)) return false;
  if (cand.tail.length < root.tail.length) return false;
  const ci = isCaseInsensitiveFs(root.existing);
  const norm = segment => ci ? segment.normalize('NFC').toLowerCase() : segment.normalize('NFC');
  return root.tail.every((segment, index) => norm(segment) === norm(cand.tail[index]));
}

const SLUG = /^[a-z0-9][a-z0-9-]*$/;
const WAV = /^[a-z0-9][a-z0-9-]*\.wav$/;
const SVG = /^[a-z0-9][a-z0-9-]*\.svg$/;
export const SHARED_GENERATED_ASSET_SLUGS = Object.freeze(['frameforge-scans']);
export const viteFsPath = path => { const rest = path.slice('/@fs/'.length); return /^[A-Za-z]:\//.test(rest) ? rest : `/${rest}`; };
export const PROJECT_MEDIA_TYPES = Object.freeze({'.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.oga': 'audio/ogg', '.flac': 'audio/flac', '.aac': 'audio/aac', '.opus': 'audio/ogg', '.aif': 'audio/aiff', '.aiff': 'audio/aiff', '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime', '.m4v': 'video/mp4', '.mkv': 'video/x-matroska', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif'});
/** Extra formats allowed only under `/assets/generated/` (sanitized SVG, glTF + sidecars, HDR, GeoJSON, manifests). */
export const GENERATED_ASSET_TYPES = Object.freeze({
  ...PROJECT_MEDIA_TYPES,
  '.svg': 'image/svg+xml',
  '.gltf': 'model/gltf+json',
  '.glb': 'model/gltf-binary',
  '.bin': 'application/octet-stream',
  '.hdr': 'image/vnd.radiance',
  '.exr': 'image/x-exr',
  '.ktx2': 'image/ktx2',
  '.geojson': 'application/geo+json',
  '.json': 'application/json',
});
export const isSharedGeneratedAssetSlug = slug => SHARED_GENERATED_ASSET_SLUGS.includes(slug);

export function hasValidProjectMarker(folder) {
  const folderInfo = statOrNull(folder);
  if (!folderInfo?.isDirectory()) return false;
  const info = lstatOrNull(resolve(folder, 'frameforge.json'));
  return !!info && !info.isSymbolicLink() && info.isFile();
}

function findProjectMarker(start, stopAt = null, includeSelf = true) {
  const {existing, tail} = deepestExisting(start);
  if (stopAt && tail.length === 0 && sameEntity(existing, stopAt)) return null;
  const startInfo = lstatOrNull(existing);
  let folder = (includeSelf || tail.length > 0) && startInfo?.isDirectory() ? existing : dirname(existing);
  while (true) {
    if (stopAt && sameEntity(folder, stopAt)) return null;
    if (lstatOrNull(resolve(folder, 'frameforge.json'))) return folder;
    const parent = dirname(folder);
    if (parent === folder) return null;
    folder = parent;
  }
}

/** True if `target` (or any ancestor below `root`) goes through a symlink (valid or broken) or escapes `root`. */
export function hasSymlinkEscape(root, target) {
  const rootKey = entityKey(root);
  if (!rootKey || deepestExisting(target).symlinkError || !isWithinEntity(root, target)) return true;
  let cur = resolve(target);
  while (true) {
    const info = lstatOrNull(cur);
    const curKey = entityKey(cur);
    if (info?.isSymbolicLink()) {
      if (curKey && curKey[0] === rootKey[0] && curKey[1] === rootKey[1]) {
        const parent = dirname(cur);
        return parent === cur || isWithinEntity(root, parent) || findProjectMarker(parent, null, true) !== null;
      }
      return true;
    }
    if (curKey && curKey[0] === rootKey[0] && curKey[1] === rootKey[1]) return false;
    const parent = dirname(cur);
    if (parent === cur) return true;
    cur = parent;
  }
}

function lexicalOwner(engineRoot, pathAbs) {
  const prefixes = [];
  let cur = resolve(pathAbs);
  while (true) {
    prefixes.push(cur);
    const parent = dirname(cur);
    if (parent === cur) break;
    cur = parent;
  }
  prefixes.reverse();
  let kind = 'orphan';
  let root = null;
  for (const p of prefixes) {
    const info = lstatOrNull(p);
    if (!info) break;
    if (info.isSymbolicLink()) {
      if (kind !== 'orphan') break;
      const d = deepestExisting(p);
      const targetInfo = statOrNull(p);
      if (d.symlinkError || !targetInfo?.isDirectory()) break;
      const realP = realpathSync.native(p);
      if (sameEntity(realP, engineRoot)) {
        kind = 'engine';
        root = engineRoot;
        continue;
      }
      if (lstatOrNull(resolve(realP, 'frameforge.json'))) {
        if (hasValidProjectMarker(realP)) {
          kind = 'project';
          root = realP;
        } else {
          kind = 'invalid_project';
          root = realP;
        }
        continue;
      }
      if (isWithinEntity(engineRoot, realP) || findProjectMarker(realP, null, true) !== null) {
        break;
      }
      continue;
    }
    if (!info.isDirectory()) continue;
    if (sameEntity(p, engineRoot)) {
      kind = 'engine';
      root = engineRoot;
    } else if (lstatOrNull(resolve(p, 'frameforge.json'))) {
      if (hasValidProjectMarker(p)) {
        kind = 'project';
        root = realpathSync.native(p);
      } else {
        kind = 'invalid_project';
        root = p;
      }
    }
  }
  return {kind, root};
}

function resolvedOwner(engineRoot, pathAbs) {
  const d = deepestExisting(pathAbs);
  if (d.symlinkError) return {kind: 'error', root: null};
  if (isWithinEntity(engineRoot, pathAbs)) {
    const nested = findProjectMarker(pathAbs, engineRoot, true);
    if (nested !== null) {
      return hasValidProjectMarker(nested)
        ? {kind: 'project', root: realpathSync.native(nested)}
        : {kind: 'invalid_project', root: nested};
    }
    return {kind: 'engine', root: engineRoot};
  }
  const found = findProjectMarker(pathAbs, null, true);
  if (found !== null) {
    return hasValidProjectMarker(found)
      ? {kind: 'project', root: realpathSync.native(found)}
      : {kind: 'invalid_project', root: found};
  }
  return {kind: 'orphan', root: null};
}

function sameOwner(a, b) {
  if (a.kind !== b.kind) return false;
  if (a.kind === 'engine' || a.kind === 'orphan') return true;
  if (a.kind === 'project') return !!(a.root && b.root && sameEntity(a.root, b.root));
  return false;
}

function classifyOwner(engine, targetPath) {
  const engineRoot = canonicalNative(engine);
  const envProject = process.env.FRAMEFORGE_PROJECT;
  const candidate = targetPath ?? process.env.VIDEO_ENTRY;
  if (envProject) {
    const envInfo = deepestExisting(envProject);
    if (envInfo.symlinkError || envInfo.tail.length > 0) return {kind: 'invalid', root: null};
    const envLex = lexicalOwner(engineRoot, envProject);
    const envReal = resolvedOwner(engineRoot, envProject);
    if (envLex.kind === 'invalid_project' || envReal.kind === 'invalid_project' || !sameOwner(envLex, envReal)) {
      return {kind: 'invalid', root: null};
    }
    if (envReal.kind === 'engine') {
      if (!sameEntity(envInfo.existing, engineRoot) || hasSymlinkEscape(engineRoot, envProject)) {
        return {kind: 'invalid', root: null};
      }
    } else if (envReal.kind === 'project') {
      const projRoot = envReal.root;
      if (!projRoot || !sameEntity(envInfo.existing, projRoot) || !hasValidProjectMarker(projRoot) || hasSymlinkEscape(projRoot, envProject)) {
        return {kind: 'invalid', root: null};
      }
      if (candidate) {
        if (deepestExisting(candidate).symlinkError) return {kind: 'invalid', root: null};
        const lex = lexicalOwner(engineRoot, candidate);
        const real = resolvedOwner(engineRoot, candidate);
        if (lex.kind !== 'project' || real.kind !== 'project' || !sameOwner(lex, real) || !sameEntity(real.root, projRoot)) {
          return {kind: 'invalid', root: null};
        }
        if (hasSymlinkEscape(projRoot, candidate)) return {kind: 'invalid', root: null};
        if (findProjectMarker(candidate, projRoot, false) !== null) return {kind: 'invalid', root: null};
      }
      return {kind: 'project', root: projRoot};
    } else {
      return {kind: 'invalid', root: null};
    }
  }
  if (!candidate) return {kind: 'engine', root: engineRoot};
  if (deepestExisting(candidate).symlinkError) return {kind: 'invalid', root: null};
  const lex = lexicalOwner(engineRoot, candidate);
  const real = resolvedOwner(engineRoot, candidate);
  if (lex.kind === 'invalid_project' || real.kind === 'invalid_project' || !sameOwner(lex, real)) {
    return {kind: 'invalid', root: null};
  }
  if (real.kind === 'engine') {
    if (hasSymlinkEscape(engineRoot, candidate)) return {kind: 'invalid', root: null};
    return {kind: 'engine', root: engineRoot};
  }
  if (real.kind === 'project') {
    if (envProject) return {kind: 'invalid', root: null};
    if (hasSymlinkEscape(real.root, candidate)) return {kind: 'invalid', root: null};
    return {kind: 'project', root: real.root};
  }
  if (envProject) return {kind: 'invalid', root: null};
  if (lstatOrNull(candidate)?.isSymbolicLink()) return {kind: 'invalid', root: null};
  return {kind: 'orphan', root: null};
}

/** Canonical root of the external project (via FRAMEFORGE_PROJECT or frameforge.json above targetPath/VIDEO_ENTRY), or null for the engine itself. */
export function projectRoot(engine, targetPath) {
  const owner = classifyOwner(engine, targetPath);
  return owner.kind === 'project' ? owner.root : null;
}

export const externalProject = (engine, targetPath) => classifyOwner(engine, targetPath).kind !== 'engine';

/** An explicitly named, non-symlink project public file wins over engine public. */
export function projectPublicMedia(engine, src, explicitProject) {
  const project = explicitProject ? canonicalNative(explicitProject) : projectRoot(engine);
  if (!project || sameEntity(project, engine) || !src.startsWith('/')) return null;
  let path = src.split(/[?#]/)[0];
  try { path = decodeURIComponent(path); } catch { throw new Error('Project media path must stay within public/ and contain no symlinks.'); }
  if (path.includes('\0') || path.includes('\\')) throw new Error('Project media path must stay within public/ and contain no symlinks.');
  const parts = path.split('/').filter(Boolean);
  if (parts.some(part => part === '..' || part === '.' || part.includes('\\'))) throw new Error('Project media path must stay within public/ and contain no symlinks.');
  let current = project;
  for (const part of ['public', ...parts]) {
    current = resolve(current, part);
    const info = lstatOrNull(current);
    if (!info) return null;
    if (info.isSymbolicLink()) throw new Error('Project media path must stay within public/ and contain no symlinks.');
  }
  if (!lstatOrNull(current)?.isFile()) return null;
  if (!PROJECT_MEDIA_TYPES[extname(current).toLowerCase()]) throw new Error(`Unsupported project media format: ${extname(current) || '(no extension)'}.`);
  const resolvedFile = realpathSync.native(current);
  if (!isWithinEntity(resolve(project, 'public'), resolvedFile)) throw new Error('Project media path must stay within public/ and contain no symlinks.');
  rejectEngineGeneratedMedia(engine, resolvedFile, project);
  return resolvedFile;
}

const ASSET_PATH_ERROR = 'Project asset path must stay within public/assets/generated/ and contain no symlinks.';

/** Normalize and parse a URL pathname targeting `/assets/generated/...` (including encoding, duplicate slashes, dot segments, and case variants on case-insensitive filesystems). */
export function parseGeneratedAssetPath(engine, src, isExternal = externalProject(engine)) {
  if (typeof src !== 'string' || !src.startsWith('/')) return null;
  let path = src.split(/[?#]/, 1)[0] ?? '';
  for (let i = 0; i < 4; i++) {
    let decoded;
    try { decoded = decodeURIComponent(path); } catch { throw new Error(ASSET_PATH_ERROR); }
    if (decoded === path) break;
    path = decoded;
  }
  if (path.includes('\0')) throw new Error(ASSET_PATH_ERROR);
  const hasBackslash = path.includes('\\');
  const slashed = path.replaceAll('\\', '/');
  const rawParts = slashed.split('/').filter(Boolean);
  const hasDotSegment = rawParts.some(part => part === '.' || part === '..');
  // Let engine runs use their original public-file resolution for dot segments.
  if (hasDotSegment && !hasBackslash && !isExternal) return null;
  const normalized = posix.normalize('/' + slashed.replace(/^\/+/, ''));
  const normParts = normalized.split('/').filter(Boolean);
  const ci = isCaseInsensitiveFs(engine);
  const segEq = (a, b) => (ci ? a.normalize('NFC').toLowerCase() === b : a.normalize('NFC') === b);
  let targetsGenerated = normParts.length >= 2 && segEq(normParts[0], 'assets') && segEq(normParts[1], 'generated');
  if (!targetsGenerated && hasDotSegment) {
    // Also catch dot-segment paths that climb out of public/ and re-enter <engine>/public/assets/generated/.
    const engineRoot = canonicalNative(engine);
    const engineGenRoot = resolve(engineRoot, 'public', 'assets', 'generated');
    const resolvedFromPublic = resolve(engineRoot, 'public', '.' + slashed);
    if (isWithinEntity(engineGenRoot, resolvedFromPublic)) targetsGenerated = true;
  }
  if (!targetsGenerated) {
    if (hasBackslash) throw new Error(ASSET_PATH_ERROR);
    return null;
  }
  if (hasBackslash || hasDotSegment) throw new Error(ASSET_PATH_ERROR);
  const slug = normParts[2] ?? '';
  const parts = normParts.slice(3);
  const canonicalSlug = ci ? SHARED_GENERATED_ASSET_SLUGS.find(s => segEq(slug, s)) ?? slug : slug;
  const isShared = isSharedGeneratedAssetSlug(canonicalSlug);
  return {slug: canonicalSlug, parts, isShared, normalized};
}

/**
 * Single decision point for reading a `/assets/generated/...` URL.
 * Normalizes and classifies `src` first (dot segments, duplicate slashes, percent-encoding, case variants).
 * Returns `null` when `src` does not target `/assets/generated/...`.
 * Throws on malformed paths, dot-segment/backslash traversal into `/assets/generated/`, symlink escapes, or disallowed formats.
 * Outside the engine, returns a file path only from the active project's `public/assets/generated/` or the shared cache; never falls back to engine.
 */
export function resolveGeneratedAsset(engine, src, options = {}) {
  if (typeof src !== 'string' || !src.startsWith('/')) return null;
  const {explicitProject, targetPath, allowedTypes = GENERATED_ASSET_TYPES} = options;
  const isExternal = explicitProject ? !sameEntity(explicitProject, engine) : externalProject(engine, targetPath);
  const parsed = parseGeneratedAssetPath(engine, src, isExternal);
  if (!parsed) return null;
  const engineRoot = canonicalNative(engine);

  if (parsed.isShared) {
    if (parsed.parts.length === 0) {
      return {...parsed, kind: 'missing', file: null, mime: null, isExternal, project: null};
    }
    let current = engineRoot;
    for (const part of ['.cache', parsed.slug, ...parsed.parts]) {
      current = resolve(current, part);
      const info = lstatOrNull(current);
      if (!info) return {...parsed, kind: 'missing', file: null, mime: null, isExternal, project: null};
      if (info.isSymbolicLink()) throw new Error('Shared asset cache path must stay within .cache/ and contain no symlinks.');
    }
    if (!lstatOrNull(current)?.isFile()) {
      return {...parsed, kind: 'missing', file: null, mime: null, isExternal, project: null};
    }
    const mime = allowedTypes[extname(current).toLowerCase()];
    if (!mime) throw new Error(`Unsupported generated asset format: ${extname(current) || '(no extension)'}.`);
    const resolvedFile = realpathSync.native(current);
    if (!isWithinEntity(resolve(engineRoot, '.cache', parsed.slug), resolvedFile)) {
      throw new Error('Shared asset cache path must stay within .cache/ and contain no symlinks.');
    }
    return {...parsed, kind: 'shared', file: resolvedFile, mime, isExternal, project: null};
  }

  if (isExternal) {
    const project = explicitProject ? canonicalNative(explicitProject) : projectRoot(engine, targetPath);
    if (!project || sameEntity(project, engineRoot) || !parsed.slug || parsed.parts.length === 0) {
      return {...parsed, kind: 'missing', file: null, mime: null, isExternal: true, project: project && !sameEntity(project, engineRoot) ? project : null};
    }
    let current = project;
    for (const part of ['public', 'assets', 'generated', parsed.slug, ...parsed.parts]) {
      current = resolve(current, part);
      const info = lstatOrNull(current);
      if (!info) return {...parsed, kind: 'missing', file: null, mime: null, isExternal: true, project};
      if (info.isSymbolicLink()) throw new Error(ASSET_PATH_ERROR);
    }
    if (!lstatOrNull(current)?.isFile()) {
      return {...parsed, kind: 'missing', file: null, mime: null, isExternal: true, project};
    }
    const mime = allowedTypes[extname(current).toLowerCase()];
    if (!mime) throw new Error(`Unsupported generated asset format: ${extname(current) || '(no extension)'}.`);
    const resolvedFile = realpathSync.native(current);
    if (!isWithinEntity(resolve(project, 'public', 'assets', 'generated'), resolvedFile)) {
      throw new Error(ASSET_PATH_ERROR);
    }
    rejectEngineGeneratedMedia(engine, resolvedFile, project);
    return {...parsed, kind: 'project', file: resolvedFile, mime, isExternal: true, project};
  }

  if (!parsed.slug || parsed.parts.length === 0) {
    return {...parsed, kind: 'missing', file: null, mime: null, isExternal: false, project: null};
  }
  const engineGenRoot = resolve(engineRoot, 'public', 'assets', 'generated');
  const candidate = resolve(engineGenRoot, parsed.slug, ...parsed.parts);
  if (!isWithinEntity(engineGenRoot, candidate)) throw new Error(ASSET_PATH_ERROR);
  if (!statOrNull(candidate)?.isFile()) {
    return {...parsed, kind: 'missing', file: null, mime: null, isExternal: false, project: null};
  }
  const mime = allowedTypes[extname(candidate).toLowerCase()] ?? null;
  return {...parsed, kind: 'engine', file: candidate, mime, isExternal: false, project: null};
}

/** Resolve a shared-cache asset (`/assets/generated/<shared-slug>/...`) strictly inside `<engine>/.cache/<shared-slug>/`. */
export function sharedGeneratedAsset(engine, src) {
  const resolved = resolveGeneratedAsset(engine, src);
  return resolved?.kind === 'shared' ? {file: resolved.file, mime: resolved.mime} : null;
}

/** Resolve an external project's generated asset (`/assets/generated/<slug>/...`) strictly inside `<project>/public/assets/generated/`. */
export function projectGeneratedAsset(engine, src, explicitProject) {
  const resolved = resolveGeneratedAsset(engine, src, explicitProject ? {explicitProject} : undefined);
  return resolved?.kind === 'project' ? {file: resolved.file, mime: resolved.mime} : null;
}

/** Target path for generated SVG (`<project>/public/assets/generated/<slug>/<file>`) with symlink checks; null when outside the engine without a valid project. */
export function projectGeneratedAssetPath(engine, slug, file, targetPath) {
  if (!SLUG.test(slug) || !SVG.test(file) || isSharedGeneratedAssetSlug(slug)) throw new Error('Invalid generated asset path.');
  const project = projectRoot(engine, targetPath);
  if (!project) return null;
  let current = project;
  for (const part of ['public', 'assets', 'generated', slug, file]) {
    current = resolve(current, part);
    const info = lstatOrNull(current);
    if (!info) continue;
    if (info.isSymbolicLink()) throw new Error('Project asset path must stay within public/assets/generated/ and contain no symlinks.');
  }
  if (!isWithinEntity(project, current)) throw new Error('Project asset path must stay within public/assets/generated/ and contain no symlinks.');
  rejectSharedAudio(engine, current, project);
  return current;
}

/** Target path for generated audio (<project>/public/audio/generated/<slug>/<file>) with symlink checks; null when outside the engine without a valid project. */
export function projectGeneratedAudioPath(engine, slug, file, targetPath) {
  if (!SLUG.test(slug) || !WAV.test(file)) throw new Error('Invalid generated audio path.');
  const project = projectRoot(engine, targetPath);
  if (!project) return null;
  let current = project;
  for (const part of ['public', 'audio', 'generated', slug, file]) {
    current = resolve(current, part);
    const info = lstatOrNull(current);
    if (!info) continue;
    if (info.isSymbolicLink()) throw new Error('Project media path must stay within public/ and contain no symlinks.');
  }
  if (!isWithinEntity(project, current)) throw new Error('Project media path must stay within public/ and contain no symlinks.');
  rejectSharedAudio(engine, current, project);
  return current;
}

function rejectGeneratedRead(engine, file, targetPath, checkAssets) {
  if (!externalProject(engine, targetPath)) return;
  const {symlinkError} = deepestExisting(file);
  const sharedRoot = resolve(engine, 'public/audio/generated');
  if (symlinkError || isWithinEntity(sharedRoot, file)) {
    throw new Error('External project access to engine-generated audio is disabled: the shared files may belong to another project. Use project-generated audio, explicitly supplied audio or a full-mix snapshot.');
  }
  if (!checkAssets || !isWithinEntity(resolve(engine, 'public/assets/generated'), file)) return;
  const inSharedCache = SHARED_GENERATED_ASSET_SLUGS.some(slug => {
    const cache = resolve(engine, '.cache', slug);
    return isWithinEntity(cache, file) && !hasSymlinkEscape(engine, cache);
  });
  if (!inSharedCache) throw new Error('External project access to engine public/assets/generated/ is disabled. Use project-generated assets or the shared cache.');
}

/** Keep the audio-only policy for generated write targets. */
export function rejectSharedAudio(engine, file, targetPath) {
  rejectGeneratedRead(engine, file, targetPath, false);
}

/** Apply the generated media policy to the file a reader would open. */
export function rejectEngineGeneratedMedia(engine, file, targetPath) {
  rejectGeneratedRead(engine, file, targetPath, true);
}

export {sep};
