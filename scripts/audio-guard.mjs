import {existsSync, lstatSync, realpathSync} from 'node:fs';
import {dirname, extname, isAbsolute, relative, resolve, sep} from 'node:path';

function lstatOrNull(path) {
  try { return lstatSync(path); } catch (error) { if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return null; throw error; }
}

/** Resolve the deepest existing ancestor via realpathSync so symlinked dirs and case-insensitive FS normalize even when the leaf is missing. */
function canonical(path) {
  const abs = resolve(path);
  if (existsSync(abs)) return realpathSync(abs);
  const tail = [];
  let cur = abs;
  while (true) {
    const parent = dirname(cur);
    if (parent === cur) return abs;
    tail.unshift(cur.slice(parent.length + (parent.endsWith(sep) ? 0 : 1)));
    cur = parent;
    if (existsSync(cur)) return resolve(realpathSync(cur), ...tail);
  }
}

const insideDir = (root, candidate) => { const rel = relative(root, candidate); return !rel || (!rel.startsWith(`..${sep}`) && rel !== '..' && !isAbsolute(rel)); };
const SLUG = /^[a-z0-9][a-z0-9-]*$/;
const WAV = /^[a-z0-9][a-z0-9-]*\.wav$/;
export const viteFsPath = path => { const rest = path.slice('/@fs/'.length); return /^[A-Za-z]:\//.test(rest) ? rest : `/${rest}`; };
export const PROJECT_MEDIA_TYPES = Object.freeze({'.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.oga': 'audio/ogg', '.flac': 'audio/flac', '.aac': 'audio/aac', '.opus': 'audio/ogg', '.aif': 'audio/aiff', '.aiff': 'audio/aiff', '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime', '.m4v': 'video/mp4', '.mkv': 'video/x-matroska', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif'});

function findProjectRoot(start, stopAt = null) {
  let folder = canonical(start);
  const startInfo = lstatOrNull(folder);
  if (startInfo && !startInfo.isDirectory()) folder = dirname(folder);
  while (true) {
    if (stopAt && folder === stopAt) return null;
    const marker = resolve(folder, 'frameforge.json');
    const info = lstatOrNull(marker);
    if (info) {
      // Stop at the nearest frameforge.json even if it is a broken symlink (matches Python os.path.lexists).
      // A symlinked or non-file frameforge.json is never trusted as a valid project root.
      return info.isSymbolicLink() || !info.isFile() ? null : folder;
    }
    const parent = dirname(folder);
    if (parent === folder) return null;
    folder = parent;
  }
}

/** True if `target` (or any ancestor below canonical `root`) goes through a symlink (valid or broken) or escapes `root`. */
export function hasSymlinkEscape(root, target) {
  const rootAbs = resolve(root);
  const rootReal = canonical(rootAbs);
  const targetReal = canonical(target);
  if (!insideDir(rootReal, targetReal)) return true;
  let cur = resolve(target);
  while (true) {
    const info = lstatOrNull(cur);
    if (info?.isSymbolicLink()) return cur !== rootAbs;
    if (canonical(cur) === rootReal) return false;
    const parent = dirname(cur);
    if (parent === cur) return true;
    cur = parent;
  }
}

/** Canonical root of the external project (via FRAMEFORGE_PROJECT or frameforge.json above targetPath/VIDEO_ENTRY), or null for the engine itself. */
export function projectRoot(engine, targetPath) {
  const root = canonical(engine);
  if (process.env.FRAMEFORGE_PROJECT) {
    const project = canonical(process.env.FRAMEFORGE_PROJECT);
    return project === root ? null : project;
  }
  const candidate = targetPath ?? process.env.VIDEO_ENTRY;
  if (!candidate) return null;
  const resolved = canonical(candidate);
  return findProjectRoot(resolved, insideDir(root, resolved) ? root : null);
}

export const externalProject = (engine, targetPath) => {
  const root = canonical(engine);
  if (process.env.FRAMEFORGE_PROJECT && canonical(process.env.FRAMEFORGE_PROJECT) !== root) return true;
  const candidate = targetPath ?? process.env.VIDEO_ENTRY;
  if (candidate) {
    const entry = canonical(candidate);
    if (!insideDir(root, entry)) return true;
    const entryInfo = lstatOrNull(entry);
    let folder = entryInfo?.isDirectory() ? entry : dirname(entry);
    while (folder !== root) {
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
  const project = explicitProject ? canonical(explicitProject) : projectRoot(engine);
  if (!project || project === canonical(engine) || !src.startsWith('/')) return null;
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
  rejectSharedAudio(engine, current);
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
  if (!insideDir(project, canonical(current))) throw new Error('Project media path must stay within public/ and contain no symlinks.');
  rejectSharedAudio(engine, current);
  return current;
}

/** Resolve aliases too: a symlink pointing at shared generated audio is not project-local audio. */
export function rejectSharedAudio(engine, file) {
  if (!externalProject(engine)) return;
  const lexicalRoot = resolve(engine, 'public/audio/generated');
  if (insideDir(lexicalRoot, resolve(file)) || insideDir(canonical(lexicalRoot), canonical(file))) {
    throw new Error('External project access to engine-generated audio is disabled: the shared files may belong to another project. Use project-generated audio, explicitly supplied audio or a full-mix snapshot.');
  }
}
