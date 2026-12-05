// Read-only environment and project checks for the Frameforge MCP `doctor` tool.
// Never installs packages, downloads files, writes bytecode caches, or mutates the workspace.
import {spawnSync} from 'node:child_process';
import {accessSync, constants, existsSync, statSync} from 'node:fs';
import {homedir} from 'node:os';
import {dirname, join} from 'node:path';

export const MIN_NODE_MAJOR = 24;
export const VTRACER_VERSION = '0.6.15';

// Must match scripts/render.mjs's Chrome lookup order.
export const CHROME_CANDIDATES = [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/usr/bin/google-chrome',
];

// Must match scripts/assets/blender.py's CANDIDATES order.
export const BLENDER_CANDIDATES = [
  '/opt/homebrew/bin/blender',
  '/Applications/Blender.app/Contents/MacOS/Blender',
  '/usr/bin/blender',
  '/snap/bin/blender',
];

const CORE_NODE_PACKAGES = [
  {name: 'vite', file: 'node_modules/vite/bin/vite.js'},
  {name: 'react', file: 'node_modules/react/package.json'},
  {name: 'react-dom', file: 'node_modules/react-dom/package.json'},
  {name: 'tsx', file: 'node_modules/tsx/package.json'},
];

const isFile = path => {
  try { return existsSync(path) && statSync(path).isFile(); } catch { return false; }
};

const isExecutableFile = path => {
  if (!isFile(path)) return false;
  if (process.platform === 'win32') return true;
  try { accessSync(path, constants.X_OK); return true; } catch { return false; }
};

const quotePath = path => (/^[A-Za-z0-9_./:-]+$/.test(path) ? path : `'${path.replaceAll("'", "'\\''")}'`);

/** Checks whether the engine's node_modules and core packages needed by render, studio and art exist. */
export function checkNodeModules(engine) {
  const dir = join(engine, 'node_modules');
  const fix = `cd ${quotePath(engine)} && npm ci`;
  if (!existsSync(dir)) {
    return {ok: false, status: 'missing', path: dir, detail: 'engine node_modules is missing', fix};
  }
  const missing = CORE_NODE_PACKAGES.filter(pkg => !existsSync(join(engine, pkg.file))).map(pkg => pkg.name);
  if (missing.length) {
    return {ok: false, status: 'incomplete', path: dir, detail: `missing engine packages: ${missing.join(', ')}`, fix};
  }
  return {ok: true, status: 'ok', path: dir, detail: 'installed'};
}

function checkNode(nodeVersion) {
  const raw = String(nodeVersion ?? process.versions.node).replace(/^v/, '');
  const major = Number(raw.split('.')[0]);
  const ok = Number.isFinite(major) && major >= MIN_NODE_MAJOR;
  return ok
    ? {ok: true, status: 'ok', version: `v${raw}`, required: `>=${MIN_NODE_MAJOR}`, path: process.execPath, detail: `v${raw}`}
    : {
      ok: false,
      status: 'outdated',
      version: `v${raw}`,
      required: `>=${MIN_NODE_MAJOR}`,
      path: process.execPath,
      detail: `Node v${raw} is older than required v${MIN_NODE_MAJOR}`,
      fix: 'Install Node.js 24 or newer (https://nodejs.org or `brew install node`)',
    };
}

function checkChrome(env, candidates = CHROME_CANDIDATES) {
  if (env.CHROME_PATH) {
    if (!isFile(env.CHROME_PATH)) {
      return {
        ok: false,
        status: 'missing',
        path: env.CHROME_PATH,
        source: 'CHROME_PATH',
        detail: `CHROME_PATH does not point to an existing file: ${env.CHROME_PATH}`,
        fix: 'Set CHROME_PATH to your installed Chrome/Chromium executable',
      };
    }
    if (!isExecutableFile(env.CHROME_PATH)) {
      return {
        ok: false,
        status: 'invalid',
        path: env.CHROME_PATH,
        source: 'CHROME_PATH',
        detail: `CHROME_PATH is not executable: ${env.CHROME_PATH}`,
        fix: 'Set CHROME_PATH to an executable Chrome/Chromium binary (or restore execute permissions)',
      };
    }
    return {ok: true, status: 'ok', path: env.CHROME_PATH, source: 'CHROME_PATH', detail: env.CHROME_PATH};
  }
  // scripts/render.mjs picks the first existing default candidate via `.find(existsSync)`.
  const existing = candidates.find(existsSync);
  if (existing) {
    if (!isExecutableFile(existing)) {
      return {
        ok: false,
        status: 'invalid',
        path: existing,
        source: 'default',
        detail: `Default Chrome candidate is not executable: ${existing}`,
        fix: 'Install Google Chrome or Chromium, or set CHROME_PATH=<path-to-chrome>',
      };
    }
    return {ok: true, status: 'ok', path: existing, source: 'default', detail: existing};
  }
  return {
    ok: false,
    status: 'missing',
    path: null,
    detail: 'Chrome/Chromium not found in default paths and CHROME_PATH is unset',
    fix: 'Install Google Chrome or Chromium, or set CHROME_PATH=<path-to-chrome>',
  };
}

function probeCommand(command, args, env, timeout = 5000) {
  const run = spawnSync(command, args, {encoding: 'utf8', env, stdio: ['ignore', 'pipe', 'pipe'], timeout});
  if (!run.error && run.status === 0) {
    const first = `${run.stdout ?? ''}\n${run.stderr ?? ''}`.trim().split(/\r?\n/)[0] || 'ok';
    return {ok: true, output: first};
  }
  const reason = run.error?.code === 'ENOENT'
    ? `${command} not found`
    : (run.error?.message || run.stderr?.trim() || run.stdout?.trim() || `exit ${run.status}`);
  return {ok: false, reason};
}

function checkBinary(command, args, {env, source, fix}) {
  const probe = probeCommand(command, args, env);
  return probe.ok
    ? {ok: true, status: 'ok', command, ...(source ? {source} : {}), version: probe.output, detail: probe.output}
    : {ok: false, status: 'missing', command, ...(source ? {source} : {}), detail: probe.reason, fix};
}

function probePython(code, env) {
  // -B + PYTHONDONTWRITEBYTECODE prevents Python from writing __pycache__/*.pyc during read-only checks.
  return probeCommand('python3', ['-B', '-c', code], {...env, PYTHONDONTWRITEBYTECODE: '1'});
}

function checkPythonModule(pythonOk, moduleName, versionCode, env, {detailMissing, fix, optional = false, purpose}) {
  const base = {...(optional ? {optional: true} : {}), ...(purpose ? {purpose} : {})};
  if (!pythonOk) {
    return {ok: false, status: 'missing', ...base, detail: 'python3 is unavailable', fix};
  }
  const probe = probePython(versionCode, env);
  return probe.ok
    ? {ok: true, status: 'ok', ...base, version: probe.output, detail: `${moduleName} ${probe.output}`}
    : {ok: false, status: 'missing', ...base, detail: detailMissing, fix};
}

function checkBlender(env, candidates = BLENDER_CANDIDATES) {
  const purpose = 'Render 3D shots in 3d.json via the blender tool';
  const fix = 'Install Blender (`brew install --cask blender` on macOS or https://www.blender.org/download/) or set BLENDER_PATH';
  if (env.BLENDER_PATH) {
    if (!isFile(env.BLENDER_PATH)) {
      return {ok: false, status: 'missing', optional: true, path: env.BLENDER_PATH, source: 'BLENDER_PATH', detail: `BLENDER_PATH does not exist: ${env.BLENDER_PATH}`, purpose, fix};
    }
    if (!isExecutableFile(env.BLENDER_PATH)) {
      return {ok: false, status: 'invalid', optional: true, path: env.BLENDER_PATH, source: 'BLENDER_PATH', detail: `BLENDER_PATH is not executable: ${env.BLENDER_PATH}`, purpose, fix};
    }
    const probe = probeCommand(env.BLENDER_PATH, ['--version'], env, 10_000);
    return probe.ok
      ? {ok: true, status: 'ok', optional: true, path: env.BLENDER_PATH, source: 'BLENDER_PATH', version: probe.output, detail: probe.output, purpose}
      : {ok: false, status: 'missing', optional: true, path: env.BLENDER_PATH, source: 'BLENDER_PATH', detail: probe.reason, purpose, fix};
  }
  const onPath = probeCommand('blender', ['--version'], env, 10_000);
  if (onPath.ok) {
    return {ok: true, status: 'ok', optional: true, command: 'blender', source: 'PATH', version: onPath.output, detail: onPath.output, purpose};
  }
  let lastFailure = null;
  for (const candidate of candidates) {
    if (!isExecutableFile(candidate)) continue;
    const probe = probeCommand(candidate, ['--version'], env, 10_000);
    if (probe.ok) {
      return {ok: true, status: 'ok', optional: true, path: candidate, source: 'default', version: probe.output, detail: probe.output, purpose};
    }
    lastFailure = `${candidate}: ${probe.reason}`;
  }
  return {
    ok: false,
    status: 'missing',
    optional: true,
    detail: lastFailure ? `Blender candidates failed (${lastFailure})` : 'Blender not found on PATH, BLENDER_PATH, or default locations',
    purpose,
    fix,
  };
}

function checkKokoro(pythonOk, env) {
  const purpose = 'Local neural narration TTS (en/ja) in the voice tool; macOS say and silent timing work without it';
  const modelPath = env.KOKORO_MODEL || join(homedir(), '.cache/frameforge/kokoro/kokoro-v1.0.onnx');
  const voicesPath = env.KOKORO_VOICES || join(homedir(), '.cache/frameforge/kokoro/voices-v1.0.bin');
  const modelDir = dirname(modelPath);
  const installFix = `python3 -m pip install --user kokoro-onnx (and download kokoro-v1.0.onnx and voices-v1.0.bin to ${modelDir} or set KOKORO_MODEL and KOKORO_VOICES)`;
  if (!pythonOk) {
    return {ok: false, status: 'missing', optional: true, detail: 'python3 is unavailable', purpose, fix: installFix};
  }
  const probe = probePython('import kokoro_onnx; print("installed")', env);
  if (!probe.ok) {
    return {ok: false, status: 'missing', optional: true, detail: 'kokoro_onnx is not installed', purpose, fix: installFix};
  }
  const missingFiles = [
    ...(!isFile(modelPath) ? [modelPath] : []),
    ...(!isFile(voicesPath) ? [voicesPath] : []),
  ];
  if (missingFiles.length) {
    return {
      ok: false,
      status: 'incomplete',
      optional: true,
      detail: `kokoro_onnx is installed, but model files are missing: ${missingFiles.join(', ')}`,
      purpose,
      fix: `Download kokoro-v1.0.onnx and voices-v1.0.bin from kokoro-onnx releases to ${modelDir} (or set KOKORO_MODEL and KOKORO_VOICES)`,
    };
  }
  return {ok: true, status: 'ok', optional: true, detail: 'kokoro_onnx and model files available', model: modelPath, voices: voicesPath, purpose};
}

/** Runs every read-only requirement check and reports the active default project status. */
export function runDoctor({engine, project, env = process.env, nodeVersion = process.versions.node, chromeCandidates = CHROME_CANDIDATES, blenderCandidates = BLENDER_CANDIDATES}) {
  const nodeModules = checkNodeModules(engine);
  const node = checkNode(nodeVersion);
  const chrome = checkChrome(env, chromeCandidates);
  const ffmpegCmd = env.FFMPEG_PATH || 'ffmpeg';
  const ffmpeg = checkBinary(ffmpegCmd, ['-version'], {
    env,
    source: env.FFMPEG_PATH ? 'FFMPEG_PATH' : undefined,
    fix: 'Install FFmpeg (`brew install ffmpeg` on macOS, `sudo apt install ffmpeg` on Debian/Ubuntu) or set FFMPEG_PATH',
  });
  // Match scripts/render.mjs, vite.config.ts, and scripts/assets/art.py: FFPROBE_PATH || 'ffprobe' (never inferred from FFMPEG_PATH).
  const ffprobeCmd = env.FFPROBE_PATH || 'ffprobe';
  const ffprobe = checkBinary(ffprobeCmd, ['-version'], {
    env,
    source: env.FFPROBE_PATH ? 'FFPROBE_PATH' : undefined,
    fix: 'Install FFmpeg/ffprobe (`brew install ffmpeg` on macOS, `sudo apt install ffmpeg` on Debian/Ubuntu) or set FFPROBE_PATH',
  });
  const python3 = checkBinary('python3', ['--version'], {
    env: {...env, PYTHONDONTWRITEBYTECODE: '1'},
    fix: 'Install Python 3 (`brew install python` on macOS, `sudo apt install python3` on Debian/Ubuntu)',
  });
  const numpy = checkPythonModule(
    python3.ok,
    'numpy',
    'import numpy; print(numpy.__version__)',
    env,
    {
      detailMissing: 'numpy is not installed in python3',
      fix: 'python3 -m pip install --user numpy (or `brew install numpy` if Homebrew Python blocks pip)',
    },
  );

  const blender = checkBlender(env, blenderCandidates);
  const vtracer = checkPythonModule(
    python3.ok,
    'vtracer',
    'import vtracer, importlib.metadata as m\ntry:\n print(m.version("vtracer"))\nexcept Exception:\n print("installed")',
    env,
    {
      detailMissing: 'vtracer is not installed (image-command PNGs stay raster)',
      fix: `python3 -m pip install --user vtracer==${VTRACER_VERSION}`,
      optional: true,
      purpose: 'Vectorize PNGs from FRAMEFORGE_IMAGE_COMMAND in the art tool',
    },
  );
  const kokoro = checkKokoro(python3.ok, env);

  const hasConfig = existsSync(join(project.root, 'frameforge.json'));
  const projectInfo = {
    root: project.root,
    films: project.films,
    kind: hasConfig ? 'user_project' : 'engine_samples',
    isUserProject: hasConfig,
    usesEngineSamples: !hasConfig,
    ...(hasConfig ? {} : {hint: 'Defaulting to the engine\'s examples/samples; call project_init with an absolute folder path to create a user project.'}),
  };

  const required = {node_modules: nodeModules, node, chrome, ffmpeg, ffprobe, python3, numpy};
  const optional = {blender, vtracer, kokoro};
  const ready = Object.values(required).every(item => item.ok);
  const next = [];
  if (!nodeModules.ok) next.push(`Call setup (runs \`npm ci\` in ${engine}) or run: ${nodeModules.fix}`);
  for (const [name, item] of Object.entries(required)) {
    if (name !== 'node_modules' && !item.ok && item.fix) next.push(`${name}: ${item.fix}`);
  }
  if (projectInfo.usesEngineSamples) next.push(projectInfo.hint);

  return {ready, engine, project: projectInfo, required, optional, next};
}
