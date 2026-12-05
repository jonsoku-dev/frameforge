import {spawn} from 'node:child_process';
import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

async function runMediaInspector(argsForScratch, prefix, label, signal) {
  if (process.platform === 'win32') throw new Error(`Saved-video ${label} requires POSIX openat and /dev/fd support.`);
  const script = fileURLToPath(new URL('./video-frames.py', import.meta.url));
  const scratch = await mkdtemp(join(tmpdir(), prefix));
  try { return await new Promise((resolvePromise, reject) => {
    if (signal?.aborted) return reject(new Error(`Video ${label} cancelled.`));
    const child = spawn('python3', [script, ...argsForScratch(scratch)], {stdio: ['ignore', 'pipe', 'pipe'], detached: true});
    let stdout = '', stderr = '', stopped = '';
    const stop = reason => {
      if (stopped) return;
      stopped = reason;
      try { process.kill(-child.pid, 'SIGKILL'); } catch { child.kill('SIGKILL'); }
    };
    const timer = setTimeout(() => stop('timed out'), 120_000);
    const onAbort = () => stop('cancelled');
    signal?.addEventListener('abort', onAbort, {once: true});
    child.stdout.on('data', chunk => { stdout += chunk; if (stdout.length > 20 * 1024 * 1024) stop('output limit exceeded'); });
    child.stderr.on('data', chunk => { stderr = (stderr + chunk).slice(-4000); });
    child.once('error', error => { clearTimeout(timer); signal?.removeEventListener('abort', onAbort); reject(error); });
    child.once('close', code => {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
      if (stopped || code !== 0) return reject(new Error(`Video ${label} ${stopped || 'failed'}: ${stderr.trim()}`));
      try {
        resolvePromise(JSON.parse(stdout));
      } catch { reject(new Error(`Invalid video ${label} result.`)); }
    });
  }); } finally { await rm(scratch, {recursive: true, force: true}); }
}

/** Inspect only explicitly selected frames of a saved project MP4. */
export async function inspectVideoFrames(projectRoot, video, frames, maxDimension, signal) {
  if (!Array.isArray(frames) || !frames.length || frames.length > 8 || frames.some(frame => !Number.isSafeInteger(frame) || frame < 0 || frame > 1_000_000)) throw new Error('frames must contain 1–8 integers from 0 to 1000000.');
  if (!Number.isSafeInteger(maxDimension) || maxDimension < 64) throw new Error('max_dimension must be an integer of at least 64.');
  const report = await runMediaInspector(
    scratch => [projectRoot, video, JSON.stringify(frames), String(maxDimension), scratch],
    'frameforge-video-frames-',
    'inspection',
    signal,
  );
  return {source: report.source, images: report.images.map(image => ({...image, data: Buffer.from(image.data, 'base64')}))};
}

/** Inspect stream metadata and audio volume/silence measurements of a saved project MP4. */
export async function inspectMediaInfo(projectRoot, video, signal) {
  return runMediaInspector(
    scratch => ['--media-info', projectRoot, video, scratch],
    'frameforge-media-info-',
    'inspection',
    signal,
  );
}

/** Validate a saved MP4 with the same path rules as media_info. */
export async function resolveProjectMp4(projectRoot, video, signal) {
  return runMediaInspector(
    () => ['--resolve-path', projectRoot, video],
    'frameforge-video-path-',
    'path validation',
    signal,
  );
}
