import {existsSync, constants, openSync, closeSync, readSync, fstatSync, mkdtempSync} from 'node:fs';
import {mkdir, mkdtemp, rm, link, copyFile, readdir, readFile, writeFile} from 'node:fs/promises';
import {setTimeout as sleep} from 'node:timers/promises';
import {once} from 'node:events';
import {createHash} from 'node:crypto';
import {tmpdir} from 'node:os';
import {basename, dirname, resolve, join, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawn, spawnSync} from 'node:child_process';
import {writeArtifacts} from './artifacts.mjs';
import {atempoChain, remoteCachePath} from './video-frames.mjs';
import {isWithinEntity, PROJECT_MEDIA_TYPES, projectPublicMedia, rejectEngineGeneratedMedia, resolveGeneratedAsset, sameEntity} from './audio-guard.mjs';
import {parseLoudnorm} from './silence-detect.mjs';
import audioTarget from './render-audio-target.json' with {type: 'json'};

const project = fileURLToPath(new URL('../', import.meta.url));
const ffmpegPath = () => process.env.FFMPEG_PATH || 'ffmpeg';
// PNG is sRGB; without an explicit bt709 matrix and tags, 1080p players guess and saturated greens drift.
const bt709 = pix => `scale=out_color_matrix=bt709:out_range=tv,format=${pix},setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv`;
/** Output containers by extension: their default codec and audio codec, and the muxer flags added to every encode and concat. */
const CONTAINERS = {
  mp4: {codec: 'h264', audio: 'aac', mux: ['-movflags', '+faststart']},
  webm: {codec: 'vp9', audio: 'opus', mux: []},
  mov: {codec: 'prores', audio: 'pcm', mux: ['-movflags', '+faststart']},
  gif: {codec: 'gif', audio: 'none', mux: []},
  png: {codec: 'png', audio: 'none', mux: []},
  // The hls muxer cuts only on keyframes, so one is forced every 4 s; the segment pattern is added at encode time beside the staged playlist. One playlist, so no chunks.
  m3u8: {codec: 'h264', audio: 'aac', mux: ['-force_key_frames', 'expr:gte(t,n_forced*4)', '-f', 'hls', '-hls_time', '4', '-hls_playlist_type', 'vod'], chunked: false},
};
/** Pixel formats per codec as [opaque, with alpha]; null means the codec cannot carry alpha. `chunked`: segments concat with -c copy (a container may override it). */
const CODECS = {
  h264: {pix: ['yuv420p', null], crf: 18, containers: ['mp4', 'mov', 'm3u8'], chunked: true},
  vp9: {pix: ['yuv420p', 'yuva420p'], crf: 32, containers: ['webm'], chunked: true},
  prores: {pix: ['yuv444p10le', 'yuva444p10le'], crf: null, containers: ['mov'], chunked: true},
  gif: {pix: ['pal8', 'pal8'], crf: null, containers: ['gif'], chunked: false},
  png: {pix: ['rgb24', 'rgba'], crf: null, containers: ['png'], chunked: false},
};
export const AUDIO = {aac: ['-c:a', 'aac', '-b:a', '192k'], opus: ['-c:a', 'libopus', '-b:a', '160k'], pcm: ['-c:a', 'pcm_s16le'], none: []};
const isPngSequence = output => output.endsWith('/') || /%0\d+d/.test(basename(output));
const imageOutputExists = file => new Error(`Output already exists: ${file}. Choose a new PNG path or frame folder, or move the existing PNG before retrying.`);

function requireContactSheetFile(output) {
  if (!/\.png$/i.test(output) || isPngSequence(output)) {
    throw new Error('--frames requires a single .png contact sheet path. Use --frame-range for a PNG sequence folder.');
  }
}

/** The output format for an output path: container from its extension (a trailing `/` or `%0Nd` is a PNG sequence), codec and audio by
 * container unless overridden, the pixel format by codec and `transparent`. Throws for combinations ffmpeg cannot write. */
export function outputFormat(output, {codec, audioCodec, transparent = false, crf, gifFps} = {}) {
  const sequence = isPngSequence(output);
  const name = basename(output), dot = name.lastIndexOf('.');
  const container = sequence ? 'png' : dot < 0 ? '' : name.slice(dot + 1).toLowerCase();
  const spec = CONTAINERS[container];
  if (!spec) throw new Error(`Unknown output ${output}; use .mp4, .webm, .mov, .gif, .m3u8 or a PNG sequence (a folder/ or frames/%05d.png).`);
  if (container === 'png' && !sequence) throw new Error('A .png output needs --frames (contact sheet) or a sequence pattern (a folder/ or %05d.png).');
  const chosen = CODECS[codec ?? spec.codec];
  if (!chosen) throw new Error(`Unknown codec ${codec}; use ${Object.keys(CODECS).join(', ')}.`);
  if (!chosen.containers.includes(container)) throw new Error(`${codec} does not go into .${container}; use .${chosen.containers.join(' or .')}.`);
  const pixFmt = chosen.pix[transparent ? 1 : 0];
  if (!pixFmt) throw new Error(`${codec ?? spec.codec} cannot carry alpha; render --transparent to .webm, .mov, .gif or a PNG sequence.`);
  const audio = spec.audio === 'none' ? 'none' : audioCodec ?? spec.audio;
  if (!AUDIO[audio]) throw new Error(`Unknown audio codec ${audio}; use aac, opus, pcm or none.`);
  if (gifFps !== undefined && !(gifFps > 0)) throw new Error('--gif-fps must be a positive number.');
  return {container, codec: codec ?? spec.codec, pixFmt, audio, sequence, transparent, crf: crf ?? chosen.crf, gifFps, mux: spec.mux, chunked: spec.chunked ?? chosen.chunked};
}
/** ffmpeg video arguments for a format; `size` (the scaled output size) adds a resample so every frame lands at that size. */
export function videoArgs({codec, pixFmt, crf, gifFps, transparent}, count, size) {
  const vf = pix => `${size ? `scale=${size.width}:${size.height},` : ''}${bt709(pix)}`;
  const tags = ['-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709'];
  const frames = count === undefined ? [] : ['-frames:v', String(count)];
  switch (codec) {
    case 'h264': return [...frames, '-vf', vf('yuv420p'), '-c:v', 'libx264', '-crf', String(crf), '-preset', 'slow', '-x264-params', 'colorprim=bt709:transfer=bt709:colormatrix=bt709:range=tv'];
    case 'vp9': return [...frames, '-vf', vf(pixFmt), '-c:v', 'libvpx-vp9', '-pix_fmt', pixFmt, '-b:v', '0', '-crf', String(crf), '-row-mt', '1', ...(transparent ? ['-auto-alt-ref', '0'] : []), ...tags];
    case 'prores': return [...frames, '-vf', vf(pixFmt), '-c:v', 'prores_ks', '-profile:v', '4', '-pix_fmt', pixFmt, '-vendor', 'apl0', ...tags];
    // Two passes over the frames in one command: the palette from the whole sequence, then the mapping.
    case 'gif': return ['-filter_complex', `[0:v]${gifFps ? `fps=${gifFps},` : ''}split[a][b];[a]palettegen=reserve_transparent=${transparent ? 1 : 0}[p];[b][p]paletteuse=dither=bayer:bayer_scale=3${transparent ? ':alpha_threshold=128' : ''}`, '-loop', '0'];
    default: throw new Error(`${codec} is written as files, not encoded.`);
  }
}
/** Resolve a public media path for render audio/motion inputs via the shared generated-asset policy before falling back to project/engine public/. */
function resolveRenderPublicMedia(src, label) {
  const asset = resolveGeneratedAsset(project, src, {allowedTypes: PROJECT_MEDIA_TYPES});
  if (asset) {
    if (asset.file) return asset.file;
    throw new Error(`${label}: ${src}`);
  }
  const projectFile = projectPublicMedia(project, src);
  if (projectFile) return projectFile;
  const publicDirectory = join(project, 'public');
  const engineFile = resolve(publicDirectory, '.' + decodeURIComponent(src.split(/[?#]/, 1)[0] ?? ''));
  rejectEngineGeneratedMedia(project, engineFile);
  if (!isWithinEntity(publicDirectory, engineFile) || !existsSync(engineFile)) throw new Error(`${label}: ${src}`);
  return engineFile;
}

// Lossy codecs can raise peaks after the limiter.
const limiterCeiling = audio => audioTarget.TP - (audio.includes('aac') || audio.includes('libopus') ? 2 : 0);
const maxLimiterReduction = 6;

/** Build the same mix for either the loudness probe (null gain) or the final encode. */
export function encodeArgs(video, encode, fps, count, segments, output, offset = 0, audio = AUDIO.aac, gainDb = 0) {
  if (!segments.length || !audio.length) return ['-n', ...video, ...encode, output];
  const measure = gainDb === null;
  const inputs = [], chains = [];
  for (const [index, {clip, first, last}] of segments.entries()) {
    // A clip from an https:// Video was downloaded once into .cache/remote by the frame server; everything else lives under public/.
    const remote = /^https:\/\//i.test(clip.src);
    const file = remote
      ? remoteCachePath(project, clip.src)
      : resolveRenderPublicMedia(clip.src, 'Audio src must name a file under public/ or a downloaded https:// URL');
    if (remote && !existsSync(file)) throw new Error(`Audio src must name a file under public/ or a downloaded https:// URL: ${clip.src}`);
    const seconds = frame => (frame / fps).toFixed(6);
    const rate = clip.playbackRate ?? 1;
    inputs.push('-ss', seconds(clip.trimBefore + (first - clip.startFrame) * rate), '-t', seconds((last - first + 1) * rate), '-i', file);
    const delay = Math.round((first - offset) / fps * 1000);
    // Derived motion sounds carry a pan (-1..1); constant-power so a centred sound keeps its level.
    const pan = segments[index].pan ? `,pan=stereo|c0=${(Math.cos((segments[index].pan + 1) * Math.PI / 4) * Math.SQRT2).toFixed(4)}*c0|c1=${(Math.sin((segments[index].pan + 1) * Math.PI / 4) * Math.SQRT2).toFixed(4)}*c1` : '';
    chains.push(`[${measure ? index : index + 1}:a]${atempoChain(rate)}volume=${clip.volume}${pan},adelay=${delay}|${delay}[a${index}]`);
  }
  // Three stems: voice (the narration file), music (other clips mounted at frame 0) and effects. Music ducks under voice
  // (slow release, so speech sits on top of the bed) and under the effects stem so each effect reads as an event, not a splice.
  const voice = segments.map((segment, index) => /\/voice\.wav$/i.test(segment.clip.src) ? index : -1).filter(index => index >= 0);
  const music = segments.map((segment, index) => segment.clip.startFrame === 0 && !voice.includes(index) ? index : -1).filter(index => index >= 0);
  const effects = segments.map((_, index) => index).filter(index => !music.includes(index) && !voice.includes(index));
  const label = list => list.map(index => `[a${index}]`).join('');
  const sum = (list, out) => list.length === 1 ? `${label(list)}acopy[${out}]` : `${label(list)}amix=inputs=${list.length}:normalize=0:dropout_transition=0[${out}]`;
  // sidechaincompress stops at the shorter input, so the key is padded with silence or the bed would end with the last effect.
  const duck = (bed, key, out, release) => `[${key}]asplit[${key}key][${key}out];[${key}key]apad[${key}pad];[${bed}][${key}pad]sidechaincompress=threshold=0.02:ratio=4:attack=5:release=${release}:level_sc=1[${out}]`;
  const stems = [];
  let bed = null;
  if (music.length) { stems.push(sum(music, 'music')); bed = 'music'; }
  if (voice.length) { stems.push(sum(voice, 'vo')); if (bed) { stems.push(duck(bed, 'vo', 'underv', 250)); bed = 'underv'; } }
  if (effects.length) { stems.push(sum(effects, 'fx')); if (bed) { stems.push(duck(bed, 'fx', 'ducked', 180)); bed = 'ducked'; } }
  const outs = [bed, voice.length ? (bed && bed !== 'vo' ? 'voout' : null) : null, effects.length ? (bed && bed !== 'fx' ? 'fxout' : null) : null].filter(Boolean);
  const samples = Math.round(count / fps * 48000);
  const bounded = `,aresample=48000,aformat=channel_layouts=stereo,apad,atrim=end_sample=${samples},asetpts=N/SR/TB`;
  const mix = (outs.length > 1
    ? `${chains.join(';')};${stems.join(';')};${outs.map(out => `[${out}]`).join('')}amix=inputs=${outs.length}:normalize=0:dropout_transition=0`
    : `${chains.join(';')};${label(segments.map((_, index) => index))}amix=inputs=${segments.length}:normalize=0:dropout_transition=0`) + bounded;
  if (measure) return ['-hide_banner', '-nostats', ...inputs, '-filter_complex', mix + ',loudnorm=print_format=json[mix]', '-map', '[mix]', '-f', 'null', '-'];
  // Oversample to catch inter-sample peaks and compensate the limiter's lookahead.
  const limit = 10 ** (limiterCeiling(audio) / 20);
  const master = `,volume=${gainDb}dB,aresample=192000,alimiter=limit=${limit}:level=0:latency=1,aresample=48000,asetpts=N/SR/TB[mix]`;
  // The MOV/MP4 edit list otherwise rounds audio duration to whole milliseconds.
  const timescale = /\.(mp4|mov)$/i.test(output) ? ['-movie_timescale', '48000'] : [];
  return ['-n', ...video, ...inputs, '-filter_complex', mix + master, '-map', '0:v', '-map', '[mix]', ...encode, ...audio, '-ar', '48000', '-ac', '2', ...timescale, output];
}

export async function encodeMixed(video, encode, fps, count, segments, output, offset, audio) {
  let gainDb = 0, audioMaster;
  if (segments.length && audio.length) {
    const {inputI, inputTp} = parseLoudnorm(await run(ffmpegPath(), encodeArgs([], [], fps, count, segments, output, offset, audio, null)));
    // Below the loudness gate (including digital silence), default to unity gain.
    const targetGain = Number.isFinite(inputI) ? audioTarget.I - inputI : 0;
    const gainCap = Number.isFinite(inputTp) ? limiterCeiling(audio) - inputTp + maxLimiterReduction : Infinity;
    gainDb = Math.min(targetGain, gainCap);
    if (gainDb < targetGain) audioMaster = {status: 'PEAK_LIMITED', targetLufs: audioTarget.I, inputLufs: Number.isFinite(inputI) ? inputI : null, inputTruePeakDbtp: inputTp, gainDb: Number(gainDb.toFixed(2))};
  }
  await run(ffmpegPath(), encodeArgs(video, encode, fps, count, segments, output, offset, audio, gainDb));
  return audioMaster;
}
/** Adds a finding to the audit with its first frame, count and observed frames. */
export function noteFinding(audit, finding, frame) {
  const key = JSON.stringify([finding.code, finding.text, finding.side, finding.block]);
  const seen = audit.get(key);
  if (seen) {
    if (seen.at.at(-1) !== frame) { seen.frames++; seen.at.push(frame); }
  } else audit.set(key, {frame, frames: 1, at: [frame], ...finding});
}

/** The longest run of consecutive frames in `at` (any order; parallel chunks note frames out of order). */
const longestRun = at => { let best = 0, run = 0, last = NaN; for (const f of [...at].sort((a, b) => a - b)) { run = f === last + 1 ? run + 1 : 1; best = Math.max(best, run); last = f; } return best; };

/** Allowed text clips are always reported. Other findings use the layout persistence thresholds. */
export function persistentFindings(audit, {fps, total, sheet, lastFrame, includesLastFrame}) {
  const persist = sheet ? 1 : Math.min(total, Math.ceil(fps * 0.3));
  return [...audit.values()].filter(item => item.code === 'allowed_text_clipped' || (item.code === 'corner_hud' ? item.frames > total / 2 : item.code === 'text_outside_safe' && !sheet ? longestRun(item.at) >= persist : item.frames >= persist))
    .map(({at, ...item}) => {
      if (item.code !== 'allowed_text_clipped') return {...item, status: 'INFO'};
      const frames = [...new Set(at)].sort((a, b) => a - b);
      const frameRanges = [];
      for (const frame of frames) {
        const run = frameRanges.at(-1);
        if (run && frame === run[1] + 1) run[1] = frame;
        else frameRanges.push([frame, frame]);
      }
      const clippedAtLastFrame = includesLastFrame ? frames.at(-1) === lastFrame : null;
      const ranges = frameRanges.map(([from, to]) => from === to ? String(from) : `${from}-${to}`).join(', ');
      const ending = clippedAtLastFrame === null ? 'not rendered' : clippedAtLastFrame ? 'clipped' : 'clear';
      return {...item, frame: frames[0], frames: frames.length, status: 'INFO', frameRanges, clippedAtLastFrame,
        message: `"${item.text}" ${item.side}${item.block ? ` in <${item.block}>` : ''}: allowed clipping at frames ${ranges}; final frame ${lastFrame}: ${ending}`};
    });
}

export function splitFrames(from, to, concurrency, fps) {
  const count = to - from + 1;
  const n = Math.max(1, Math.min(concurrency, Math.floor(count / (2 * fps))));
  const chunks = [];
  for (let index = 0, start = from; index < n; index++) {
    const size = Math.floor(count / n) + (index < count % n ? 1 : 0);
    chunks.push({index, start, end: start + size - 1});
    start += size;
  }
  return chunks;
}
/** Joins per-chunk audio segment lists (in chunk order): a segment that resumes the previous frame of the same key extends it. */
export function mergeSegments(lists) {
  const merged = [], latest = new Map();
  for (const segment of lists.flat()) {
    const previous = latest.get(segment.clip.key);
    if (previous && previous.last === segment.first - 1) previous.last = segment.last;
    else { const copy = {...segment}; merged.push(copy); latest.set(segment.clip.key, copy); }
  }
  return merged;
}
/** A motion effect must have a real duration; guessing can truncate its tail. */
export function probeMotionSoundDuration(file) {
  const probe = process.env.FFPROBE_PATH || 'ffprobe';
  const result = spawnSync(probe, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file], {encoding: 'utf8'});
  const diagnostic = result.stderr ?? '';
  if (result.error || result.status !== 0 || diagnostic.length) throw new Error(`Could not probe MotionSound duration for ${file}: ${result.error?.message || diagnostic.trim() || (diagnostic.length ? 'ffprobe emitted diagnostic output' : `ffprobe exited ${result.status}`)}`);
  const seconds = Number(result.stdout.trim());
  if (!Number.isFinite(seconds) || seconds <= 0) throw new Error(`Invalid MotionSound duration for ${file}: ${result.stdout.trim() || '(empty)'}`);
  return seconds;
}

// Only the CLI can construct a prepared snapshot, after private staging and metadata validation.
const preparedSnapshots = new WeakSet();
const fdExec = 'import os,sys; os.lseek(3,0,os.SEEK_SET); os.set_inheritable(3,True); os.execvp(sys.argv[1],sys.argv[1:])';

function snapshotDigest(fd) {
  const before = fstatSync(fd, {bigint: true});
  if (!before.isFile()) throw new Error('Audio snapshot is not a regular file.');
  if (before.size > 512n * 1024n * 1024n) throw new Error('Audio snapshot exceeds the 512 MiB limit.');
  const hash = createHash('sha256'), buffer = Buffer.allocUnsafe(1024 * 1024);
  let offset = 0;
  while (BigInt(offset) < before.size) {
    const count = readSync(fd, buffer, 0, Math.min(buffer.length, Number(before.size) - offset), offset);
    if (!count) break;
    hash.update(buffer.subarray(0, count));
    offset += count;
  }
  const after = fstatSync(fd, {bigint: true});
  if (before.dev !== after.dev || before.ino !== after.ino || before.size !== after.size || before.mtimeNs !== after.mtimeNs || before.ctimeNs !== after.ctimeNs || BigInt(offset) !== after.size) throw new Error('Audio snapshot changed during verification.');
  return hash.digest('hex');
}

function prepareAudioSnapshot(root, snapshot, manifest, scratch, id, frameRange, scratchState) {
  if (!frameRange || frameRange.length !== 2 || !frameRange.every(Number.isSafeInteger) || frameRange[0] < 0 || frameRange[0] > frameRange[1]) throw new Error('Audio snapshot requires an inclusive --frame-range.');
  if (process.platform === 'win32' || !existsSync('/dev/fd')) throw new Error('Audio snapshots require POSIX openat and /dev/fd support.');
  const stage = spawnSync('python3', [join(project, 'scripts', 'audio-snapshot.py'), 'stage', root, snapshot, manifest, scratch, '--scratch-fd'], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe', scratchState.fd], timeout: 120000, maxBuffer: 1024 * 1024});
  if (stage.error || stage.status !== 0) throw new Error(`Audio snapshot staging failed: ${stage.error?.message || stage.stderr?.trim() || `exit ${stage.status}`}`);
  const result = JSON.parse(stage.stdout);
  scratchState.fileDev = result.snapshotDev;
  scratchState.fileIno = result.snapshotIno;
  if (result.composition !== id) throw new Error('Audio snapshot composition does not match the selected composition.');
  if (frameRange[1] >= result.durationInFrames || (frameRange[0] === 0 && frameRange[1] === result.durationInFrames - 1)) throw new Error('Audio snapshot requires a partial range inside the manifest duration.');
  const fd = openSync(result.snapshot, constants.O_RDONLY | constants.O_NOFOLLOW);
  try {
    const actual = fstatSync(fd, {bigint: true});
    if (String(actual.dev) !== result.snapshotDev || String(actual.ino) !== result.snapshotIno) throw new Error('Audio snapshot staged file changed identity.');
    if (snapshotDigest(fd) !== result.sha256) throw new Error('Audio snapshot changed after staging.');
    const probe = spawnSync('python3', ['-c', fdExec, process.env.FFPROBE_PATH || 'ffprobe', '-v', 'error', '-protocol_whitelist', 'file,pipe', '-f', 'wav', '-show_entries', 'format=duration:stream=codec_type,codec_name,sample_rate,channels', '-of', 'json', '/dev/fd/3'], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe', fd], timeout: 30000, maxBuffer: 1024 * 1024});
    if (probe.error || probe.status !== 0 || probe.stderr?.length) throw new Error(`Audio snapshot WAV probe failed: ${probe.error?.message || probe.stderr?.trim() || `exit ${probe.status}`}`);
    let metadata;
    try { metadata = JSON.parse(probe.stdout); } catch { throw new Error('Audio snapshot WAV probe returned invalid JSON.'); }
    const streams = metadata.streams;
    if (!Array.isArray(streams) || streams.length !== 1 || streams[0].codec_type !== 'audio' || !/^pcm_[a-z0-9]+$/.test(streams[0].codec_name ?? '')) throw new Error('Audio snapshot must contain one PCM WAV stream.');
    const sampleRate = Number(streams[0].sample_rate), channels = Number(streams[0].channels), duration = Number(metadata.format?.duration);
    if (!Number.isSafeInteger(sampleRate) || sampleRate <= 0 || !Number.isSafeInteger(channels) || channels <= 0 || !Number.isFinite(duration) || duration <= 0) throw new Error('Audio snapshot WAV metadata is invalid.');
    const expected = result.durationInFrames / result.fps;
    if (!Number.isFinite(expected) || Math.abs(duration - expected) > 1 / sampleRate + 0.000001) throw new Error('Audio snapshot WAV duration does not match the manifest.');
    const prepared = Object.freeze({...result, fd, sampleRate, channels, source: snapshot, manifest});
    preparedSnapshots.add(prepared);
    return prepared;
  } catch (error) { closeSync(fd); throw error; }
}

function encodeSnapshotArgs(video, encode, fps, count, snapshot, output, offset, audio) {
  // The numbered input already contains exactly count frames. Limiting video packets can
  // stop ffmpeg before it drains the resampled audio at fractional frame rates.
  const framesAt = encode.indexOf('-frames:v');
  const snapshotEncode = framesAt < 0 ? encode : [...encode.slice(0, framesAt), ...encode.slice(framesAt + 2)];
  return ['-v', 'error', '-xerror', '-n', ...video, '-ss', (offset / fps).toFixed(9), '-protocol_whitelist', 'file,pipe', '-f', 'wav', '-i', '/dev/fd/3',
    '-map', '0:v:0', '-map', '1:a:0', ...snapshotEncode, ...audio, '-ar', '48000', '-ac', '2', '-t', (count / fps).toFixed(9), output];
}
const run = (command, args, fd) => new Promise((resolveRun, reject) => {
  const child = fd === undefined
    ? spawn(command, args, {stdio: ['ignore', 'ignore', 'pipe']})
    : spawn('python3', ['-c', fdExec, command, ...args], {stdio: ['ignore', 'ignore', 'pipe', fd]});
  let stderr = '';
  child.stderr.on('data', (part) => { stderr = (stderr + part).slice(-8000); });
  child.on('error', reject);
  child.on('close', (code) => code === 0 && (fd === undefined || !stderr.length) ? resolveRun(stderr) : reject(new Error(`${command} exited ${code}: ${stderr}`)));
});

// A page is not returned until after Chrome has started and connected. Keep
// the child itself while it is opening as well, so CLI cancellation can stop
// precisely the browsers this renderer launched before exiting.
const liveBrowsers = new Set();

/** One headless Chrome with its own profile, connected over DevTools, navigated to the render page and configured with `inputProps`. */
async function openPage(chrome, url, inputProps, profile) {
  // shortcut: window starts at 1920x1080 because the composition size is only known after configure; the device-metrics override sets the real size.
  const browser = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--window-size=1920,1080', '--hide-scrollbars', '--force-device-scale-factor=1', '--disable-background-networking', '--no-first-run', '--enable-blink-features=CanvasDrawElement', 'about:blank'], {stdio: 'ignore'});
  liveBrowsers.add(browser);
  browser.once('exit', () => liveBrowsers.delete(browser));
  browser.on('error', () => {});
  let socket;
  const close = async () => {
    socket?.close();
    if (browser.exitCode === null && browser.signalCode === null) {
      const exited = new Promise(done => browser.once('exit', done));
      browser.kill('SIGTERM');
      if (await Promise.race([exited.then(() => true), sleep(2000)]) !== true) { browser.kill('SIGKILL'); await exited; }
    }
  };
  try {
    let port;
    for (const deadline = Date.now() + 10000; !port; await sleep(50)) {
      if (Date.now() > deadline) throw new Error('Chrome did not write DevToolsActivePort within 10 s.');
      port = await readFile(join(profile, 'DevToolsActivePort'), 'utf8').then(text => text.includes('\n') && text.split('\n')[0], () => undefined);
    }
    const target = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(item => item.type === 'page');
    if (!target) throw new Error('Chrome exposed no page target.');
    socket = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((open, fail) => { socket.onopen = open; socket.onerror = () => fail(new Error('Could not connect to Chrome DevTools.')); });
    let nextId = 0;
    const pending = new Map(), listeners = {}, pageErrors = [];
    socket.onmessage = ({data}) => {
      const message = JSON.parse(data);
      if (!message.id) return listeners[message.method]?.(message.params);
      const call = pending.get(message.id); if (!call) return; pending.delete(message.id);
      message.error ? call.reject(new Error(`${call.method}: ${message.error.message}`)) : call.resolve(message.result);
    };
    socket.onclose = () => { for (const call of pending.values()) call.reject(new Error('Chrome DevTools connection closed.')); pending.clear(); };
    // A page reload mid-call (e.g. Vite HMR) can leave a call unanswered; fail instead of hanging. 120 s exceeds settle()'s three 30 s waits.
    const send = (method, params = {}) => new Promise((resolveSend, reject) => {
      const id = ++nextId;
      const timer = setTimeout(() => { pending.delete(id); reject(new Error(`${method} timed out after 120 s.`)); }, 120000);
      pending.set(id, {method, resolve: value => { clearTimeout(timer); resolveSend(value); }, reject: error => { clearTimeout(timer); reject(error); }});
      socket.send(JSON.stringify({id, method, params}));
    });
    listeners['Runtime.exceptionThrown'] = ({exceptionDetails}) => pageErrors.push(exceptionDetails.exception?.description || exceptionDetails.text);
    await send('Page.enable');
    await send('Runtime.enable');
    await send('Page.addScriptToEvaluateOnNewDocument', {source: `window.__FRAMEFORGE_INPUT__ = ${JSON.stringify(inputProps)};`});
    const loaded = new Promise(done => { listeners['Page.loadEventFired'] = done; });
    const navigation = await send('Page.navigate', {url: url.href});
    if (navigation.errorText) throw new Error(`Navigation failed: ${navigation.errorText}`);
    await loaded;
    for (const deadline = Date.now() + 30000; !(await send('Runtime.evaluate', {expression: '!!(window.__FRAMEFORGE__ || window.__FRAMEFORGE_ERROR__)', returnByValue: true})).result.value; await sleep(50)) {
      if (Date.now() > deadline) throw new Error('Timed out after 30 s waiting for window.__FRAMEFORGE__.');
    }
    const configured = await send('Runtime.evaluate', {expression: `(async (props) => {
      if (!window.__FRAMEFORGE__) return {error: window.__FRAMEFORGE_ERROR__, compositions: null};
      const compositions = await window.__FRAMEFORGE__.configure(props);
      return {error: window.__FRAMEFORGE_ERROR__, compositions};
    })(${JSON.stringify(inputProps)})`, awaitPromise: true, returnByValue: true});
    if (configured.exceptionDetails) throw new Error(configured.exceptionDetails.exception?.description || configured.exceptionDetails.text);
    const registry = configured.result.value;
    if (registry.error) throw new Error(registry.error);
    const evaluate = async expression => (await send('Runtime.evaluate', {expression, returnByValue: true})).result?.value;
    return {send, evaluate, pageErrors, registry, close};
  } catch (error) { await close(); throw error; }
}

/** Renders one frame and returns its capture hints; page errors fail the frame. */
async function renderFrame(page, id, frame, inputProps) {
  const rendered = await page.send('Runtime.evaluate', {expression: `window.__FRAMEFORGE__.renderFrame(${JSON.stringify(id)}, ${frame}, ${JSON.stringify(inputProps)})`, awaitPromise: true, returnByValue: true});
  if (rendered.exceptionDetails) page.pageErrors.push(rendered.exceptionDetails.exception?.description || rendered.exceptionDetails.text);
  if (page.pageErrors.length) throw new Error(`Composition error: ${page.pageErrors.join('; ')}`);
  return rendered.result?.value ?? {skip: false, clip: null};
}
// shortcut: clipped frames are not composited back onto a full frame, so every frame of one render must share the clip size; composite them if partial clipping is needed
const capture = async (page, hints) => Buffer.from((await page.send('Page.captureScreenshot', {format: 'png', ...(hints.clip ? {clip: {...hints.clip, scale: 1}} : {})})).data, 'base64');

/** Renders `list` in order into `sink(index, png, sameAsPrevious)`; with `collect`, also gathers audio segments and writes artifacts.
 * Layout findings go into `audit` through noteFinding. */
async function renderList(page, {id, selected, inputProps, list, collect, outDir, scratch, sink, onFrame, audit, size, transparent}) {
  // A clip that unmounts and remounts under the same key becomes a new segment.
  const segments = [], openSegments = new Map();
  // One frame-sized PNG, made on the first Experimental.Null frame, in the same pixel layout as Chrome's captures (opaque RGB, or RGBA when transparent): a mixed sequence makes ffmpeg misread the others.
  let blank = null, frameSize = null, previous = null, identical = 0;
  for (const [index, frame] of list.entries()) {
    const hints = await renderFrame(page, id, frame, inputProps);
    for (const finding of await page.evaluate('window.__FRAMEFORGE__.audit()') ?? []) noteFinding(audit, finding, frame);
    if (collect) for (const clip of await page.evaluate('window.__FRAMEFORGE__.audio()')) {
      const open = openSegments.get(clip.key);
      if (open && open.last === frame - 1) open.last = frame;
      else { const segment = {clip, first: frame, last: frame}; segments.push(segment); openSegments.set(clip.key, segment); }
    }
    if (collect) await writeArtifacts(await page.evaluate('window.__FRAMEFORGE__.artifacts()'), outDir);
    // ffmpeg rescales or drops frames whose size differs from the first, so a mixed sequence fails here instead of encoding garbage.
    const size = hints.clip && !hints.skip ? `${hints.clip.width}x${hints.clip.height}` : `${selected.width}x${selected.height}`;
    if ((frameSize ??= size) !== size) throw new Error(`Composition error: frame ${frame} captures ${size} but earlier frames are ${frameSize}; Experimental.Clipper must clip every rendered frame to one size.`);
    if (hints.skip && !blank) {
      const file = join(scratch, 'blank.png');
      await run(ffmpegPath(), ['-n', '-f', 'lavfi', '-i', `color=c=${transparent ? 'black@0' : 'black'}:s=${size.width}x${size.height},format=${transparent ? 'rgba' : 'rgb24'}`, '-frames:v', '1', file]);
      blank = await readFile(file);
    }
    const png = hints.skip ? blank : await capture(page, hints);
    // Static stretches capture the same bytes; the sink stores them once (a hard link on disk).
    const hash = createHash('sha1').update(png).digest('hex');
    if (hash === previous) identical++;
    await sink(index, png, hash === previous);
    previous = hash;
    onFrame();
  }
  return {segments, frameSize, identical};
}
const diskSink = directory => (index, png, same) => {
  const file = join(directory, `${String(index).padStart(8, '0')}.png`);
  return same ? link(join(directory, `${String(index - 1).padStart(8, '0')}.png`), file) : writeFile(file, png);
};
/** An ffmpeg encoding PNGs from stdin (image2pipe) into a video-only file with the given video arguments. */
function pipeEncoder(fps, encode, output) {
  const child = spawn(ffmpegPath(), ['-n', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-', ...encode, output], {stdio: ['pipe', 'ignore', 'pipe']});
  let stderr = '';
  child.stderr.on('data', part => { stderr = (stderr + part).slice(-8000); });
  child.stdin.on('error', () => {});  // EPIPE surfaces as the exit code below
  const done = new Promise((resolveDone, reject) => {
    child.on('error', reject);
    child.on('exit', code => code === 0 ? resolveDone() : reject(new Error(`ffmpeg exited ${code}: ${stderr}`)));
  });
  done.catch(() => {});
  const sink = async (_, png) => { if (!child.stdin.write(png)) await Promise.race([once(child.stdin, 'drain'), done]); };
  return {sink, finish: () => { child.stdin.end(); return done; }, kill: () => child.kill('SIGKILL')};
}

/** Original local renderer. Public option names mirror a small documented subset. */
/** With `frames`, renders only those frames and tiles them into one PNG contact sheet instead of encoding a video.
 * `frameRange` [from, to] renders that inclusive range; `concurrency` splits it across that many Chromes (chunks of at least 2 s);
 * `pipe` streams PNGs to ffmpeg instead of writing them; `checkIdempotent` compares two captures of selected frames.
 * `idempotentFrames` optionally chooses the frames to check; they must be included in the rendered output.
 * The container follows the output extension (see outputFormat); `codec`, `audioCodec`, `crf`, `gifFps` override its defaults; `transparent`
 * captures over a clear page and encodes alpha; `scale` multiplies the output size (device scale factor). */
export async function renderMedia({serveUrl, composition, outputLocation, inputProps = {}, codec, audioCodec, crf, gifFps, transparent = false, scale = 1, frames, frameRange, concurrency = 1, pipe = false, checkIdempotent = false, idempotentFrames, audioSnapshot, onProgress}) {
  if (audioSnapshot !== undefined && !preparedSnapshots.has(audioSnapshot)) throw new Error('Audio snapshots must be prepared through the snapshot CLI.');
  if (frames && (!frames.length || frames.some(frame => !Number.isInteger(frame) || frame < 0))) throw new Error('frames must be a non-empty list of non-negative integers.');
  if (frames && frameRange) throw new Error('frames and frameRange cannot be combined.');
  if (frameRange && !(Array.isArray(frameRange) && frameRange.length === 2 && frameRange.every(Number.isInteger) && 0 <= frameRange[0] && frameRange[0] <= frameRange[1])) throw new Error('frameRange must be [from, to] with 0 <= from <= to integers.');
  if (idempotentFrames !== undefined && !checkIdempotent) throw new Error('idempotentFrames requires checkIdempotent.');
  if (idempotentFrames !== undefined && (!Array.isArray(idempotentFrames) || !idempotentFrames.length || idempotentFrames.some(frame => !Number.isInteger(frame) || frame < 0))) throw new Error('idempotentFrames must be a non-empty list of non-negative integers.');
  if (!Number.isInteger(concurrency) || concurrency < 1) throw new Error('concurrency must be a positive integer.');
  if (!(scale > 0)) throw new Error('scale must be a positive number.');
  if (!outputLocation) throw new Error('outputLocation is required.');
  if (frames) requireContactSheetFile(outputLocation);
  const format = frames ? null : outputFormat(outputLocation, {codec, audioCodec, transparent, crf, gifFps});
  if (format && !format.chunked && (concurrency > 1 || pipe)) { console.warn(`${format.container} output renders in one chunk; --concurrency and --pipe are ignored`); concurrency = 1; pipe = false; }
  // A sequence writes <folder>/<frame>.png (or the given %0Nd pattern) and refuses to overwrite the first frame.
  const sequencePattern = format?.sequence ? (outputLocation.endsWith('/') ? join(outputLocation, '%05d.png') : outputLocation) : null;
  const sequenceFile = frame => sequencePattern.replace(/%0(\d+)d/, (_, width) => String(frame).padStart(Number(width), '0'));
  const firstOutput = sequencePattern ? sequenceFile(frameRange?.[0] ?? 0) : outputLocation;
  if (existsSync(resolve(firstOutput))) {
    throw frames || sequencePattern ? imageOutputExists(firstOutput) : new Error(`Output already exists: ${firstOutput}`);
  }
  const url = new URL(serveUrl);
  if (!['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)) throw new Error('The local renderer accepts loopback serveUrl only.');
  const chrome = process.env.CHROME_PATH || [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome',
  ].find(existsSync);
  if (!chrome) throw new Error('Set CHROME_PATH to your installed Chrome/Chromium executable.');
  url.searchParams.set('render', '1');
  const directory = await mkdtemp(join(tmpdir(), 'frameforge-'));
  const pages = [], encoders = [];
  const open = async name => { const page = await openPage(chrome, url, inputProps, join(directory, name)); pages.push(page); return page; };
  try {
    const lead = await open('profile-0');
    const id = typeof composition === 'string' ? composition : composition?.id;
    const selected = lead.registry.compositions.find(item => item.id === id);
    if (!selected) throw new Error(`Unknown composition ${id}. Available: ${lead.registry.compositions.map(item => item.id).join(', ')}`);
    if (audioSnapshot && (selected.id !== audioSnapshot.composition || selected.fps !== audioSnapshot.fps || selected.durationInFrames !== audioSnapshot.durationInFrames)) throw new Error('Audio snapshot manifest does not match the selected composition metadata.');
    const size = {width: selected.width * scale, height: selected.height * scale};
    if (!Number.isInteger(size.width) || !Number.isInteger(size.height)) throw new Error(`scale ${scale} makes a fractional output size ${size.width}x${size.height}.`);
    if (format && ['yuv420p', 'yuva420p'].includes(format.pixFmt) && (size.width % 2 || size.height % 2)) throw new Error(`${format.codec} output requires even width and height (got ${size.width}x${size.height}).`);
    const [from, to] = frameRange ?? [0, selected.durationInFrames - 1];
    if (to >= selected.durationInFrames) throw new Error(`frameRange ends at ${to} but ${id} has ${selected.durationInFrames} frames.`);
    const audioContext = !audioSnapshot && format && format.audio !== 'none' && (from > 0 || to < selected.durationInFrames - 1)
      ? {status: 'NOT_VERIFIED', reason: 'Partial render does not analyze frames outside the selected range.'}
      : undefined;
    const wanted = frames ?? Array.from({length: to - from + 1}, (_, index) => from + index);
    if (sequencePattern) {
      const existing = wanted.find(frame => existsSync(resolve(sequenceFile(frame))));
      if (existing !== undefined) throw imageOutputExists(sequenceFile(existing));
    }
    const wantedSet = idempotentFrames && new Set(wanted);
    if (idempotentFrames?.some(frame => !wantedSet.has(frame))) throw new Error('idempotentFrames must be included in the rendered frames.');
    const probe = checkIdempotent ? [...new Set(idempotentFrames ?? [wanted[0], wanted[Math.floor(wanted.length / 2)], wanted.at(-1)])] : undefined;
    const metrics = {width: selected.width, height: selected.height, deviceScaleFactor: scale, mobile: false};
    // The studio stylesheet paints the render page white; a transparent render clears that and Chrome's own default so captures keep alpha.
    const prepare = async page => {
      await page.send('Emulation.setDeviceMetricsOverride', metrics);
      if (!transparent) return;
      await page.send('Emulation.setDefaultBackgroundColorOverride', {color: {r: 0, g: 0, b: 0, a: 0}});
      await page.evaluate("document.documentElement.style.background = 'transparent'; document.body.style.background = 'transparent';");
    };
    const audit = new Map();
    if (checkIdempotent) {
      // Its own page, so the out-of-order frames leave no motion or artifact state in the render.
      const page = await open('profile-idempotent');
      await prepare(page);
      const shots = [];
      for (const pass of [0, 1]) for (const [index, frame] of probe.entries()) {
        const hints = await renderFrame(page, id, frame, inputProps);
        const png = hints.skip ? Buffer.alloc(0) : await capture(page, hints);
        if (pass === 0) shots.push(png);
        else if (!png.equals(shots[index])) throw new Error(`frame_not_idempotent: frame ${frame} produced different PNG bytes on a second capture.`);
      }
      await page.close();
    }
    const chunks = frames ? [{index: 0, start: 0, end: 0}] : splitFrames(from, to, concurrency, selected.fps);
    const pagesFor = [lead, ...await Promise.all(chunks.slice(1).map(({index}) => open(`profile-${index}`)))];
    const chunked = !frames && (chunks.length > 1 || pipe);
    let rendered = 0;
    const onFrame = () => { rendered++; onProgress?.({renderedFrames: rendered, totalFrames: wanted.length, progress: rendered / wanted.length}); };
    // The first failing chunk closes every page so the others stop at their next call instead of finishing their range.
    let failure;
    const outDir = sequencePattern ? dirname(resolve(sequencePattern)) : dirname(resolve(outputLocation));
    const encode = count => [...videoArgs(format, count, scale !== 1 ? size : undefined), ...format.mux];
    const renderChunk = async (chunk, page, attempt) => {
      await prepare(page);
      const scratch = join(directory, `chunk-${chunk.index}${attempt ? `-retry${attempt}` : ''}`);
      await mkdir(scratch);
      const list = frames ?? wanted.slice(chunk.start - from, chunk.end - from + 1);
      const video = join(scratch, `video.${format?.container}`);
      const encoder = pipe && !frames ? pipeEncoder(selected.fps, encode(list.length), video) : null;
      if (encoder) encoders.push(encoder);
      const result = await renderList(page, {id, selected, inputProps, list, collect: !frames, outDir, scratch, sink: encoder?.sink ?? diskSink(scratch), onFrame, audit, size, transparent});
      if (encoder) await encoder.finish();
      else if (chunked) await run(ffmpegPath(), ['-n', '-framerate', String(selected.fps), '-i', join(scratch, '%08d.png'), ...encode(list.length), video]);
      return {...result, scratch, video};
    };
    const settled = await Promise.allSettled(chunks.map(async chunk => {
      try {
        return await renderChunk(chunk, pagesFor[chunk.index], 0);
      } catch (error) {
        // A composition error repeats on any page; a crashed or stalled Chrome does not, so that chunk gets one fresh browser.
        if (failure || /^Composition error/.test(String(error?.message ?? error)) || chunk.index === 0) throw error;
        console.warn(`chunk ${chunk.index} failed (${String(error?.message ?? error).split('\n')[0]}); retrying once`);
        const page = await open(`profile-${chunk.index}-retry`);
        return await renderChunk(chunk, page, 1);
      }
    }).map(work => work.catch(async error => { failure ??= error; await Promise.all(pages.map(page => page.close())); throw error; })));
    if (failure) throw failure;
    const results = settled.map(item => item.value);
    const sizes = new Set(results.map(item => item.frameSize));
    if (sizes.size > 1) throw new Error(`Composition error: chunks capture different sizes (${[...sizes].join(', ')}); Experimental.Clipper must clip every rendered frame to one size.`);
    const segments = mergeSegments(results.map(item => item.segments));
    const lastFrame = selected.durationInFrames - 1;
    const findings = persistentFindings(audit, {fps: selected.fps, total: wanted.length, sheet: !!frames, lastFrame, includesLastFrame: wanted.includes(lastFrame)});
    const allowedTextClips = findings.filter(item => item.code === 'allowed_text_clipped');
    // Sounds the engine derived from motion: each plays its whole file, panned, and yields to any authored effect within half a second.
    if (!frames) {
      // Motion sounds come from the whole frame sequence on one page, so the first page walks the other chunks' frames without capturing.
      for (const frame of wanted.slice(chunks[0].end - from + 1)) await renderFrame(lead, id, frame, inputProps);
      const derived = audioSnapshot ? [] : await lead.evaluate(`window.__FRAMEFORGE__.soundClips(${selected.fps})`) ?? [];
      const authored = segments.filter(({clip}) => clip.startFrame > 0).map(({first}) => first);
      const lengths = new Map();
      // Silent outputs retain motion evidence but do not need audio files or duration probes.
      for (const clip of format.audio === 'none' ? [] : derived) {
        if (authored.some(first => Math.abs(first - clip.startFrame) < selected.fps / 2)) continue;
        const file = resolveRenderPublicMedia(clip.src, 'MotionSound src must name a file under public/');
        if (!lengths.has(file)) lengths.set(file, probeMotionSoundDuration(file));
        const last = Math.min(to, clip.startFrame + Math.ceil(lengths.get(file) * selected.fps) - 1);
        if (last < clip.startFrame) continue;
        segments.push({clip: {key: clip.key, src: clip.src, volume: clip.volume, trimBefore: 0, startFrame: clip.startFrame}, first: clip.startFrame, last, pan: clip.pan});
      }
      // Motion dump for scripts/seam-check.mjs: every probe sample of the whole sequence, written next to the output (inside a sequence folder).
      await mkdir(outDir, {recursive: true});
      await writeFile(sequencePattern ? join(outDir, 'motion.json') : `${resolve(outputLocation)}.motion.json`, JSON.stringify({composition: id, fps: selected.fps, from, to, samples: await lead.evaluate('window.__FRAMEFORGE__.motion()') ?? [], sounds: derived, ...(allowedTextClips.length ? {audit: allowedTextClips} : {}), audioExpected: !!format && format.audio !== 'none' && (!!audioSnapshot || segments.length > 0), ...(audioContext ? {audioContext} : {}), ...(audioSnapshot ? {audioSnapshot: {source: audioSnapshot.source, sha256: audioSnapshot.sha256, from, to, semanticMatch: 'NOT_VERIFIED'}} : {})}));
      if (derived.length) console.log(JSON.stringify({motionSounds: derived.map(clip => ({frame: clip.startFrame, role: clip.role, intensity: Math.round(clip.intensity * 100) / 100, pan: clip.pan, file: clip.src.split('/').pop()}))}));
    }
    if (findings.length) console.log(JSON.stringify({audit: findings}));
    await mkdir(outDir, {recursive: true});
    const staging = await mkdtemp(join(outDir, '.frameforge-'));
    let audioMaster;
    try {
      // Staged under the output's own name: an HLS playlist lists its segments by that name, and every staged file is published beside it.
      const staged = join(staging, basename(outputLocation));
      const count = wanted.length, fps = selected.fps;
      const mixed = format?.audio === 'none' ? [] : segments;
      const hls = format?.container === 'm3u8' ? ['-hls_segment_filename', staged.replace(/\.m3u8$/i, '_%03d.ts')] : [];
      if (frames) {
        const columns = Math.min(4, frames.length);
        await run(ffmpegPath(), ['-n', '-i', join(results[0].scratch, '%08d.png'), '-vf', `scale=480:-1,tile=${columns}x${Math.ceil(frames.length / columns)}:padding=4:color=white`, '-frames:v', '1', staged]);
      } else if (sequencePattern) {
        // shortcut: the scratch PNGs are copied as captured (scale applies, nothing is re-encoded); the staging folder is unused.
        for (const [index, frame] of wanted.entries()) await copyFile(join(results[0].scratch, `${String(index).padStart(8, '0')}.png`), resolve(sequenceFile(frame)), constants.COPYFILE_EXCL);
      } else if (!chunked) {
        const video = ['-framerate', String(fps), '-i', join(results[0].scratch, '%08d.png')];
        // The PNG sequence already ends at count. A frame cap can stop the audio encoder before its final packet.
        const args = [...encode(audioSnapshot || !mixed.length ? count : undefined), ...hls];
        if (audioSnapshot) await run(ffmpegPath(), encodeSnapshotArgs(video, args, fps, count, audioSnapshot, staged, from, AUDIO[format.audio]), audioSnapshot.fd);
        else audioMaster = await encodeMixed(video, args, fps, count, mixed, staged, from, AUDIO[format.audio]);
      } else {
        // Chunks share codec settings, so the concat demuxer joins them without re-encoding; audio is mixed once over the whole range.
        const listFile = join(directory, 'chunks.txt');
        await writeFile(listFile, results.map(item => `file '${item.video}'\n`).join(''));
        const video = results.length === 1 ? ['-i', results[0].video] : ['-f', 'concat', '-safe', '0', '-i', listFile];
        const args = ['-c:v', 'copy', ...format.mux];
        if (audioSnapshot) await run(ffmpegPath(), encodeSnapshotArgs(video, args, fps, count, audioSnapshot, staged, from, AUDIO[format.audio]), audioSnapshot.fd);
        else audioMaster = await encodeMixed(video, args, fps, count, mixed, staged, from, AUDIO[format.audio]);
      }
      if (audioSnapshot && snapshotDigest(audioSnapshot.fd) !== audioSnapshot.sha256) throw new Error('Audio snapshot changed during encoding.');
      // Same-filesystem hard links publish complete files atomically and refuse overwrite; HLS segments land before the playlist that names them.
      if (!sequencePattern) for (const file of (await readdir(staging)).sort((a, b) => Number(a === basename(staged)) - Number(b === basename(staged)))) await link(join(staging, file), join(outDir, file));
    } catch (error) {
      if ((frames || sequencePattern) && error.code === 'EEXIST') throw imageOutputExists(error.dest ?? firstOutput);
      throw error;
    } finally { await rm(staging, {recursive: true, force: true}); }
    const identicalFrames = results.reduce((sum, item) => sum + item.identical, 0);
    return {outputLocation: resolve(sequencePattern ?? outputLocation), composition: selected, frames: wanted.length, chunks: chunks.length, identicalFrames, identicalShare: Math.round(identicalFrames / wanted.length * 1000) / 1000, ...(format ? {format: {container: format.container, codec: format.codec, pixFmt: format.pixFmt, audio: format.audio, width: size.width, height: size.height}} : {}), auditFindings: findings.length, ...(audioContext ? {audioContext} : {}), ...(audioMaster ? {audioMaster} : {}), ...(checkIdempotent ? {idempotent: true, idempotentFrames: probe} : {}), ...(audioSnapshot ? {audioSnapshot: {source: audioSnapshot.source, sha256: audioSnapshot.sha256, composition: audioSnapshot.composition, fps: audioSnapshot.fps, durationInFrames: audioSnapshot.durationInFrames, from, to, semanticMatch: 'NOT_VERIFIED'}} : {})};
  } finally {
    for (const encoder of encoders) encoder.kill();
    await Promise.all(pages.map(page => page.close()));
    // Chrome profile writers may briefly outlive browser exit. Retry transient
    // filesystem errors only within this render's scratch tree; still reject on exhaustion.
    await rm(directory, {recursive: true, force: true, maxRetries: 5, retryDelay: 100});
  }
}

async function main() {
  const options = {}, positional = [];
  for (let index = 2; index < process.argv.length; index++) {
    const arg = process.argv[index];
    if (arg === '--idempotent-frames') {
      const value = process.argv[++index];
      if (typeof value !== 'string' || !/^\d+(,\d+)*$/.test(value)) throw new Error('--idempotent-frames requires a comma-separated list of non-negative integers.');
      options[arg] = value;
    }
    else if (arg === '--audio-snapshot' || arg === '--audio-snapshot-manifest') {
      const value = process.argv[++index];
      if (!value || value.startsWith('--') || options[arg] !== undefined) throw new Error(`${arg} requires exactly one project-relative path.`);
      options[arg] = value;
    }
    else if (['--frames', '--concurrency', '--frame-range', '--codec', '--audio-codec', '--crf', '--scale', '--gif-fps'].includes(arg)) options[arg] = process.argv[++index];
    else if (['--pipe', '--check-idempotent', '--transparent', '--muted'].includes(arg)) options[arg] = true;
    else positional.push(arg);
  }
  const frames = options['--frames']?.split(',').map(Number);
  const idempotentFrames = options['--idempotent-frames']?.split(',').map(Number);
  if (idempotentFrames && !options['--check-idempotent']) throw new Error('--idempotent-frames requires --check-idempotent.');
  const [entry = 'examples/samples/index.tsx', id = 'KitLaunch', output = 'renders/kit-launch.mp4', propsJson = '{}'] = positional;
  if (entry === '--help') {
    console.log(`npm run render -- [entry.tsx] [composition-id] [output] [input-props-json] [--frames 30,120,240] [--frame-range 0-299] [--concurrency 3] [--pipe] [--check-idempotent] [--idempotent-frames 0,30,120]
                 [--audio-snapshot project-relative.wav --audio-snapshot-manifest project-relative.json]
                 [--codec h264|vp9|prores|gif|png] [--audio-codec aac|opus|pcm|none] [--muted] [--crf N] [--transparent] [--scale S] [--gif-fps N]
Requires local Chrome and FFmpeg. calculateMetadata runs before encoding. <Audio> and <Video> sound from public/ or a downloaded https:// URL is mixed in (volume, trim, playbackRate via atempo, pan for motion sounds); Video frames come from ffmpeg extraction.
Output format by extension: .mp4 h264 + aac (default), .webm vp9 (libvpx-vp9, -b:v 0 -crf 32) + opus, .mov prores_ks 4444 + pcm_s16le, .gif (palettegen/paletteuse, --gif-fps caps the rate, no sound), .m3u8 HLS (h264 + aac in 4 s .ts segments named <name>_%03d.ts beside the playlist, one chunk, no --transparent), a PNG sequence when the output ends with / or holds %05d (numbered by frame, nothing encoded). --codec overrides the codec, --audio-codec the sound codec (--muted skips the mix), --crf the quality.
--transparent renders over a clear page and keeps alpha (webm yuva420p, mov yuva444p10le, gif palette, png rgba; an error for h264). --scale S multiplies the output size (device scale factor; width and height must stay integers, even for h264 and vp9).
--frames writes a PNG contact sheet of those frames instead of a video. --frame-range renders an inclusive range; --concurrency N splits it across N Chromes (chunks of at least 2 s; gif, m3u8 and PNG sequences render in one chunk); --pipe streams frames to ffmpeg instead of writing PNGs; --check-idempotent compares two captures of the first, middle and last output frames. --idempotent-frames selects output frames to check instead and requires --check-idempotent. The result lists the tested frames; untested frames are not checked.
--audio-snapshot and --audio-snapshot-manifest use a project-local PCM WAV full mix in a partial --frame-range; they require audio output and disable automatic asset generation. The source's semantic match to the current composition is not verified.
Render reports allowed text clipping and persistent layout findings as INFO in {"audit": [...]}. Layout findings (text outside the 5% safe area, overlapping text, low contrast, small labels, a data-subject element cropped by the frame or covering text) have a threshold of 0.3 s (one run for text outside the safe area). A corner_hud must be present for more than half the frames (mark an intended HUD with data-hud="allow"). A video render writes <output>.motion.json for seam-check and text-clip reporting. FRAMEFORGE_PORT changes the Vite port (default 4318).`);
    return;
  }
  if (frames) requireContactSheetFile(output);
  const inputProps = JSON.parse(propsJson);
  if (!inputProps || typeof inputProps !== 'object' || Array.isArray(inputProps)) throw new Error('input-props-json must be a JSON object.');
  const frameRange = options['--frame-range']?.split('-').map(Number);
  const concurrency = options['--concurrency'] === undefined ? 1 : Number(options['--concurrency']);
  const numberOr = (name, fallback) => options[name] === undefined ? fallback : Number(options[name]);
  process.env.VIDEO_ENTRY = resolve(process.cwd(), entry);
  const wantsSnapshot = options['--audio-snapshot'] !== undefined || options['--audio-snapshot-manifest'] !== undefined;
  let audioSnapshot, scratch, server, scratchState;
  const priorGuard = process.env.FRAMEFORGE_SNAPSHOT_NO_GENERATE;
  const cancelRender = () => {
    // MCP sends SIGTERM to the request's process group. Chrome can survive
    // SIGTERM after the group leader exits, so stop only our tracked browsers
    // before this process exits and the active page handles become unreachable.
    for (const browser of liveBrowsers) {
      if (browser.exitCode === null && browser.signalCode === null) browser.kill('SIGKILL');
    }
    try { if (scratchState) scratchState.clean(); } catch (error) { console.error(`Audio snapshot cancellation cleanup failed: ${error.message}`); }
    try { if (audioSnapshot) closeSync(audioSnapshot.fd); } catch {}
    process.exit(143);
  };
  process.once('SIGTERM', cancelRender);
  try {
    if (wantsSnapshot) {
      if (!options['--audio-snapshot'] || !options['--audio-snapshot-manifest']) throw new Error('Audio snapshot requires both --audio-snapshot and --audio-snapshot-manifest.');
      if (frames || !/^\d+-\d+$/.test(options['--frame-range'] ?? '')) throw new Error('Audio snapshot requires a partial --frame-range and cannot be used with --frames.');
      const snapshotFormat = outputFormat(output, {codec: options['--codec'], audioCodec: options['--muted'] ? 'none' : options['--audio-codec'], transparent: !!options['--transparent'], crf: numberOr('--crf', undefined), gifFps: numberOr('--gif-fps', undefined)});
      if (snapshotFormat.audio === 'none') throw new Error('Audio snapshot requires an output with audio; --muted and silent formats are unsupported.');
      if (existsSync(resolve(output))) throw new Error(`Output already exists: ${output}`);
      // Synchronous creation and listener registration leave no event-loop gap in
      // which a completed scratch directory can be orphaned by SIGTERM.
      scratch = mkdtempSync(join(tmpdir(), 'frameforge-snapshot-'));
      scratchState = {fd: openSync(scratch, constants.O_RDONLY | constants.O_DIRECTORY | constants.O_NOFOLLOW)};
      const cleanScratch = () => {
        const result = spawnSync('python3', [join(project, 'scripts', 'audio-snapshot.py'), 'cleanup', scratch, scratchState.fileDev ?? '', scratchState.fileIno ?? ''], {stdio: ['ignore', 'pipe', 'pipe', scratchState.fd], encoding: 'utf8', timeout: 10000});
        if (result.error || result.status !== 0) console.error(`Audio snapshot scratch retained: ${result.error?.message || result.stderr?.trim() || `exit ${result.status}`}`);
        closeSync(scratchState.fd);
        scratchState = undefined;
      };
      scratchState.clean = cleanScratch;
      audioSnapshot = prepareAudioSnapshot(process.env.FRAMEFORGE_PROJECT || process.cwd(), options['--audio-snapshot'], options['--audio-snapshot-manifest'], scratch, id, frameRange, scratchState);
      process.env.FRAMEFORGE_SNAPSHOT_NO_GENERATE = '1';
    } else {
      // Generated audio is not committed; build this composition's score first so the mix never misses a file.
      const spec = [join(dirname(process.env.VIDEO_ENTRY), 'audio.json')].find(existsSync);
      if (spec && spawnSync('python3', [join(project, 'scripts', 'assets', 'score.py'), spec], {cwd: project, stdio: 'inherit'}).status !== 0) throw new Error(`Audio generation failed for ${spec}`);
      const narration = [join(dirname(process.env.VIDEO_ENTRY), 'narration.json')].find(existsSync);
      if (narration && spawnSync('python3', [join(project, 'scripts', 'assets', 'voice.py'), narration], {cwd: project, stdio: 'inherit'}).status !== 0) throw new Error(`Voice generation failed for ${narration}`);
      const art = join(dirname(process.env.VIDEO_ENTRY), 'assets.json');
      if (existsSync(art) && spawnSync('python3', [join(project, 'scripts', 'assets', 'art.py'), art], {cwd: project, stdio: 'inherit'}).status !== 0) throw new Error(`Asset resolution failed for ${art}`);
    }
    const {createServer} = await import('vite');
    const port = Number(process.env.FRAMEFORGE_PORT) || 4318;
    // Each render port keeps its own dependency cache so two renders never re-optimize into one folder.
    server = await createServer({root: project, configFile: join(project, 'vite.config.ts'), cacheDir: join(project, 'node_modules', `.vite-render-${port}`), server: {host: '127.0.0.1', port, strictPort: true, hmr: false}});
    const began = performance.now();
    await server.listen();
    const result = await renderMedia({serveUrl: `http://127.0.0.1:${port}`, composition: id, outputLocation: output, inputProps, frames, frameRange, concurrency, pipe: !!options['--pipe'], checkIdempotent: !!options['--check-idempotent'], idempotentFrames, audioSnapshot,
      codec: options['--codec'], audioCodec: options['--muted'] ? 'none' : options['--audio-codec'], crf: numberOr('--crf', undefined), gifFps: numberOr('--gif-fps', undefined), scale: numberOr('--scale', 1), transparent: !!options['--transparent'], onProgress: ({renderedFrames, totalFrames}) => {
      if (renderedFrames % 30 === 0 || renderedFrames === totalFrames) console.log(`${renderedFrames}/${totalFrames} frames`);
    }});
    console.log(JSON.stringify({...result, seconds: (performance.now() - began) / 1000}, null, 2));
  } finally {
    try { if (server) await server.close(); }
    finally {
      try { try { if (scratchState) scratchState.clean(); } finally { if (audioSnapshot) closeSync(audioSnapshot.fd); } }
      finally { process.removeListener('SIGTERM', cancelRender); if (priorGuard === undefined) delete process.env.FRAMEFORGE_SNAPSHOT_NO_GENERATE; else process.env.FRAMEFORGE_SNAPSHOT_NO_GENERATE = priorGuard; }
    }
  }
}
if (process.argv[1] && sameEntity(process.argv[1], fileURLToPath(import.meta.url))) main().catch(error => {console.error(error.message); process.exitCode = 1;});
