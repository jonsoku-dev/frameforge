import {lstatSync, readlinkSync, realpathSync, statSync} from 'node:fs';
import {basename, dirname, extname, resolve, sep} from 'node:path';

function lstatOrNull(path) {
  try { return lstatSync(path, {bigint: true}); } catch (error) { if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return null; throw error; }
}

function statOrNull(path) {
  try { return statSync(path, {bigint: true}); } catch (error) { if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return null; throw error; }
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
  let hops = 0;
  while (true) {
    if (statOrNull(cur)) {
      return {existing: realpathSync.native(cur), tail};
    }
    const linfo = lstatOrNull(cur);
    if (linfo?.isSymbolicLink() && hops < 16) {
      cur = resolve(dirname(cur), readlinkSync(cur));
      hops++;
      continue;
    }
    const parent = dirname(cur);
    if (parent === cur) return {existing: cur, tail};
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
  const ca = canonicalNative(a).normalize('NFC'), cb = canonicalNative(b).normalize('NFC');
  const base = deepestExisting(a).existing;
  return isCaseInsensitiveFs(base) ? ca.toLowerCase() === cb.toLowerCase() : ca === cb;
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
  if (!sameEntity(root.existing, cand.existing)) return false;
  if (cand.tail.length < root.tail.length) return false;
  const ci = isCaseInsensitiveFs(root.existing);
  const norm = segment => ci ? segment.normalize('NFC').toLowerCase() : segment.normalize('NFC');
  return root.tail.every((segment, index) => norm(segment) === norm(cand.tail[index]));
}

const SLUG = /^[a-z0-9][a-z0-9-]*$/;
const WAV = /^[a-z0-9][a-z0-9-]*\.wav$/;
export const viteFsPath = path => { const rest = path.slice('/@fs/'.length); return /^[A-Za-z]:\//.test(rest) ? rest : `/${rest}`; };
export const PROJECT_MEDIA_TYPES = Object.freeze({'.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.oga': 'audio/ogg', '.flac': 'audio/flac', '.aac': 'audio/aac', '.opus': 'audio/ogg', '.aif': 'audio/aiff', '.aiff': 'audio/aiff', '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime', '.m4v': 'video/mp4', '.mkv': 'video/x-matroska', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif'});

function findProjectRoot(start, stopAt = null) {
  const {existing} = deepestExisting(start);
  const startInfo = lstatOrNull(existing);
  let folder = startInfo?.isDirectory() ? existing : dirname(existing);
  while (true) {
    if (stopAt && sameEntity(folder, stopAt)) return null;
    const marker = resolve(folder, 'frameforge.json');
    const info = lstatOrNull(marker);
    if (info) {
      // Stop at the nearest frameforge.json even if it is a broken symlink (matches Python os.path.lexists).
      // A symlinked or non-file frameforge.json is never trusted as a valid project root.
      return info.isSymbolicLink() || !info.isFile() ? null : realpathSync.native(folder);
    }
    const parent = dirname(folder);
    if (parent === folder) return null;
    folder = parent;
  }
}

/** True if `target` (or any ancestor below `root`) goes through a symlink (valid or broken) or escapes `root`. */
export function hasSymlinkEscape(root, target) {
  const rootKey = entityKey(root);
  if (!rootKey || !isWithinEntity(root, target)) return true;
  const rootAbs = resolve(root);
  let cur = resolve(target);
  while (true) {
    const info = lstatOrNull(cur);
    if (info?.isSymbolicLink()) return cur !== rootAbs || !sameEntity(cur, rootAbs);
    const curKey = entityKey(cur);
    if (curKey && curKey[0] === rootKey[0] && curKey[1] === rootKey[1]) return false;
    const parent = dirname(cur);
    if (parent === cur) return true;
    cur = parent;
  }
}

/** Canonical root of the external project (via FRAMEFORGE_PROJECT or frameforge.json above targetPath/VIDEO_ENTRY), or null for the engine itself. */
export function projectRoot(engine, targetPath) {
  if (process.env.FRAMEFORGE_PROJECT) {
    if (sameEntity(process.env.FRAMEFORGE_PROJECT, engine)) return null;
    return canonicalNative(process.env.FRAMEFORGE_PROJECT);
  }
  const candidate = targetPath ?? process.env.VIDEO_ENTRY;
  if (!candidate) return null;
  const stopAt = isWithinEntity(engine, candidate) ? engine : null;
  return findProjectRoot(candidate, stopAt);
}

export const externalProject = (engine, targetPath) => {
  if (process.env.FRAMEFORGE_PROJECT && !sameEntity(process.env.FRAMEFORGE_PROJECT, engine)) return true;
  const candidate = targetPath ?? process.env.VIDEO_ENTRY;
  if (candidate) {
    if (!isWithinEntity(engine, candidate)) return true;
    const {existing} = deepestExisting(candidate);
    const entryInfo = lstatOrNull(existing);
    let folder = entryInfo?.isDirectory() ? existing : dirname(existing);
    while (!sameEntity(folder, engine)) {
      if (lstatOrNull(resolve(folder, 'frameforge.json'))) return true;
      const parent = dirname(folder);
      if (parent === folder) break;
      folder = parent;
    }
  }
  return false;
};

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
  rejectSharedAudio(engine, resolvedFile);
  return resolvedFile;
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
  rejectSharedAudio(engine, current);
  return current;
}

/** Reject any path whose real filesystem entity lives inside <engine>/public/audio/generated (including aliases, casing, and Unicode variants). */
export function rejectSharedAudio(engine, file) {
  if (!externalProject(engine)) return;
  const sharedRoot = resolve(engine, 'public/audio/generated');
  if (isWithinEntity(sharedRoot, file)) {
    throw new Error('External project access to engine-generated audio is disabled: the shared files may belong to another project. Use project-generated audio, explicitly supplied audio or a full-mix snapshot.');
  }
}

export {sep};
