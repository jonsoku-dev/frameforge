import {existsSync, lstatSync, realpathSync} from 'node:fs';
import {dirname, extname, isAbsolute, relative, resolve, sep} from 'node:path';

const canonical = path => existsSync(path) ? realpathSync(path) : resolve(path);
const insideDir = (root, candidate) => { const rel = relative(root, candidate); return !rel || (!rel.startsWith(`..${sep}`) && rel !== '..' && !isAbsolute(rel)); };
const SLUG = /^[a-z0-9][a-z0-9-]*$/;
const WAV = /^[a-z0-9][a-z0-9-]*\.wav$/;
export const viteFsPath = path => { const rest = path.slice('/@fs/'.length); return /^[A-Za-z]:\//.test(rest) ? rest : `/${rest}`; };
export const PROJECT_MEDIA_TYPES = Object.freeze({'.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.oga': 'audio/ogg', '.flac': 'audio/flac', '.aac': 'audio/aac', '.opus': 'audio/ogg', '.aif': 'audio/aiff', '.aiff': 'audio/aiff', '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime', '.m4v': 'video/mp4', '.mkv': 'video/x-matroska', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif'});

function findProjectRoot(start, stopAt = null) {
  let folder = canonical(start);
  if (existsSync(folder) && !lstatSync(folder).isDirectory()) folder = dirname(folder);
  while (true) {
    if (stopAt && folder === stopAt) return null;
    const marker = resolve(folder, 'frameforge.json');
    if (existsSync(marker)) {
      const info = lstatSync(marker);
      return info.isSymbolicLink() || !info.isFile() ? null : folder;
    }
    const parent = dirname(folder);
    if (parent === folder) return null;
    folder = parent;
  }
}

/** True if `target` (or any ancestor below canonical `root`) goes through a symlink or escapes `root`. */
export function hasSymlinkEscape(root, target) {
  const rootReal = canonical(root);
  const targetReal = canonical(target);
  if (!insideDir(rootReal, targetReal)) return true;
  let cur = resolve(target);
  while (true) {
    if (canonical(cur) === rootReal) return false;
    if (existsSync(cur) && lstatSync(cur).isSymbolicLink()) return true;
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
    let folder = existsSync(entry) && lstatSync(entry).isDirectory() ? entry : dirname(entry);
    while (folder !== root) {
      if (existsSync(resolve(folder, 'frameforge.json'))) return true;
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
    let info;
    try { info = lstatSync(current); } catch (error) { if (error.code === 'ENOENT') return null; throw error; }
    if (info.isSymbolicLink()) throw new Error('Project media path must stay within public/ and contain no symlinks.');
  }
  if (!lstatSync(current).isFile()) return null;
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
    let info;
    try { info = lstatSync(current); } catch (error) { if (error.code === 'ENOENT') continue; throw error; }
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
