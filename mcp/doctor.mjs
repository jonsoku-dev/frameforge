// Read-only environment and project checks for the Frameforge MCP `doctor` tool.
// Never installs packages, downloads files, writes bytecode caches, or mutates the workspace.
import {spawnSync} from 'node:child_process';
import {accessSync, constants, existsSync, lstatSync, readFileSync, statSync} from 'node:fs';
import {homedir} from 'node:os';
import {delimiter, dirname, join} from 'node:path';
import {hasValidProjectMarker, sameEntity} from '../scripts/audio-guard.mjs';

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

const isFile = path => {
  try { return existsSync(path) && statSync(path).isFile(); } catch { return false; }
};

const isExecutableFile = path => {
  if (!isFile(path)) return false;
  if (process.platform === 'win32') return true;
  try { accessSync(path, constants.X_OK); return true; } catch { return false; }
};

const hasPathSeparator = value => value.includes('/') || (process.platform === 'win32' && value.includes('\\'));

function resolveOnPath(command, env) {
  const rawPath = env.PATH ?? '';
  if (!rawPath) return {found: null, nonExecutable: null};
  const dirs = rawPath.split(delimiter).filter(Boolean);
  const exts = process.platform === 'win32'
    ? (env.PATHEXT || '.COM;.EXE;.BAT;.CMD').split(';').filter(Boolean)
    : [''];
  let nonExecutable = null;
  for (const dir of dirs) {
    for (const ext of exts) {
      const file = ext && !command.toLowerCase().endsWith(ext.toLowerCase()) ? `${command}${ext}` : command;
      const candidate = join(dir, file);
      if (!isFile(candidate)) continue;
      if (isExecutableFile(candidate)) return {found: candidate, nonExecutable: null};
      nonExecutable ??= candidate;
    }
  }
  return {found: null, nonExecutable};
}

const quotePath = path => (/^[A-Za-z0-9_./:-]+$/.test(path) ? path : `'${path.replaceAll("'", "'\\''")}'`);

function matchesPlatformList(list, current) {
  const positives = list.filter(item => typeof item === 'string' && !item.startsWith('!'));
  const negatives = list.filter(item => typeof item === 'string' && item.startsWith('!')).map(item => item.slice(1));
  if (negatives.includes(current)) return false;
  return positives.length === 0 || positives.includes(current);
}

function matchesPlatform(meta) {
  if (Array.isArray(meta.os) && !matchesPlatformList(meta.os, process.platform)) return false;
  if (Array.isArray(meta.cpu) && !matchesPlatformList(meta.cpu, process.arch)) return false;
  return true;
}

const summarizeList = (items, limit = 5) =>
  items.length <= limit ? items.join(', ') : `${items.slice(0, limit).join(', ')} (+${items.length - limit} more)`;

/** Checks whether the engine's node_modules matches package-lock.json (allowing absent optional/other-platform packages). */
export function checkNodeModules(engine) {
  const dir = join(engine, 'node_modules');
  const fix = `cd ${quotePath(engine)} && npm ci`;
  if (!existsSync(dir)) {
    return {ok: false, status: 'missing', path: dir, detail: 'engine node_modules is missing', fix};
  }
  const lockPath = join(engine, 'package-lock.json');
  if (!existsSync(lockPath)) {
    return {ok: false, status: 'incomplete', path: dir, detail: 'package-lock.json is missing; cannot verify node_modules', fix};
  }
  let lock;
  try {
    lock = JSON.parse(readFileSync(lockPath, 'utf8'));
  } catch {
    return {ok: false, status: 'incomplete', path: dir, detail: 'package-lock.json is unreadable', fix};
  }
  const packages = lock?.packages;
  if (!packages || typeof packages !== 'object' || Array.isArray(packages)) {
    return {ok: false, status: 'incomplete', path: dir, detail: 'package-lock.json has no packages map', fix};
  }

  const missing = [];
  const mismatched = [];
  const missingBins = [];
  let checked = 0;

  for (const [rel, meta] of Object.entries(packages)) {
    if (!rel.startsWith('node_modules/') || !meta || typeof meta !== 'object' || meta.link || typeof meta.version !== 'string') continue;
    const pkgName = rel.slice('node_modules/'.length);
    const pkgDir = join(engine, rel);
    const pkgJsonPath = join(pkgDir, 'package.json');
    if (!existsSync(pkgJsonPath)) {
      if (meta.optional || !matchesPlatform(meta)) continue;
      missing.push(pkgName);
      continue;
    }
    checked++;
    let installedVersion = null;
    try {
      const installed = JSON.parse(readFileSync(pkgJsonPath, 'utf8'));
      installedVersion = typeof installed?.version === 'string' ? installed.version : null;
    } catch {
      installedVersion = null;
    }
    if (installedVersion !== meta.version) {
      mismatched.push(`${pkgName} (expected ${meta.version}, found ${installedVersion ?? 'unreadable'})`);
      continue;
    }
    if (meta.bin) {
      const bins = typeof meta.bin === 'string' ? [meta.bin] : Object.values(meta.bin);
      for (const binRel of bins) {
        if (typeof binRel === 'string' && !existsSync(join(pkgDir, binRel))) {
          missingBins.push(`${pkgName}/${binRel}`);
        }
      }
    }
  }

  if (missing.length || mismatched.length || missingBins.length) {
    const parts = [];
    if (missing.length) parts.push(`missing ${missing.length} package(s): ${summarizeList(missing)}`);
    if (mismatched.length) parts.push(`version mismatch (${mismatched.length}): ${summarizeList(mismatched)}`);
    if (missingBins.length) parts.push(`missing binary file(s): ${summarizeList(missingBins)}`);
    return {
      ok: false,
      status: 'incomplete',
      path: dir,
      checked,
      detail: `${parts.join('; ')} (against package-lock.json)`,
      fix,
    };
  }
  if (checked === 0) {
    return {
      ok: false,
      status: 'incomplete',
      path: dir,
      checked,
      detail: 'package-lock.json has no verifiable node_modules packages',
      fix,
    };
  }
  return {ok: true, status: 'ok', path: dir, checked, detail: `installed (${checked} packages match package-lock.json)`};
}

function checkNode(nodeVersion) {
  const raw = String(nodeVersion ?? process.versions.node).replace(/^v/, '');
  const major = Number(raw.split('.')[0]);
  const ok = Number.isFinite(major) && major >= MIN_NODE_MAJOR;
  return ok
    ? {ok: true, status: 'ok', version: `v${raw}`, required: `>=${MIN_NODE_MAJOR}`, path: process.execPath, executionChecked: true, verification: 'running_process', detail: `v${raw}`}
    : {
      ok: false,
      status: 'outdated',
      version: `v${raw}`,
      required: `>=${MIN_NODE_MAJOR}`,
      path: process.execPath,
      executionChecked: true,
      verification: 'running_process',
      detail: `Node v${raw} is older than required v${MIN_NODE_MAJOR}`,
      fix: 'Install Node.js 24 or newer (https://nodejs.org or `brew install node`)',
    };
}

function checkChrome(env, candidates = CHROME_CANDIDATES) {
  const checkMeta = {executionChecked: false, verification: 'executable_file_only'};
  if (env.CHROME_PATH) {
    if (!hasPathSeparator(env.CHROME_PATH)) {
      const {found, nonExecutable} = resolveOnPath(env.CHROME_PATH, env);
      if (found) {
        return {
          ok: true,
          status: 'ok',
          command: env.CHROME_PATH,
          path: found,
          source: 'CHROME_PATH',
          ...checkMeta,
          detail: `${found} (executable file found on PATH; not launched to verify startup)`,
        };
      }
      if (nonExecutable) {
        return {
          ok: false,
          status: 'invalid',
          command: env.CHROME_PATH,
          path: nonExecutable,
          source: 'CHROME_PATH',
          ...checkMeta,
          detail: `CHROME_PATH command is not executable: ${nonExecutable}`,
          fix: 'Set CHROME_PATH to an executable Chrome/Chromium binary (or restore execute permissions)',
        };
      }
      return {
        ok: false,
        status: 'missing',
        command: env.CHROME_PATH,
        path: null,
        source: 'CHROME_PATH',
        ...checkMeta,
        detail: `CHROME_PATH command not found on PATH: ${env.CHROME_PATH}`,
        fix: 'Set CHROME_PATH to your installed Chrome/Chromium executable',
      };
    }
    if (!isFile(env.CHROME_PATH)) {
      return {
        ok: false,
        status: 'missing',
        path: env.CHROME_PATH,
        source: 'CHROME_PATH',
        ...checkMeta,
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
        ...checkMeta,
        detail: `CHROME_PATH is not executable: ${env.CHROME_PATH}`,
        fix: 'Set CHROME_PATH to an executable Chrome/Chromium binary (or restore execute permissions)',
      };
    }
    return {
      ok: true,
      status: 'ok',
      path: env.CHROME_PATH,
      source: 'CHROME_PATH',
      ...checkMeta,
      detail: `${env.CHROME_PATH} (executable file found; not launched to verify startup)`,
    };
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
        ...checkMeta,
        detail: `Default Chrome candidate is not executable: ${existing}`,
        fix: 'Install Google Chrome or Chromium, or set CHROME_PATH=<path-to-chrome>',
      };
    }
    return {
      ok: true,
      status: 'ok',
      path: existing,
      source: 'default',
      ...checkMeta,
      detail: `${existing} (executable file found; not launched to verify startup)`,
    };
  }
  return {
    ok: false,
    status: 'missing',
    path: null,
    ...checkMeta,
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
    ? {ok: true, status: 'ok', command, ...(source ? {source} : {}), version: probe.output, executionChecked: true, verification: 'version_command', detail: probe.output}
    : {ok: false, status: 'missing', command, ...(source ? {source} : {}), executionChecked: true, verification: 'version_command', detail: probe.reason, fix};
}

function probePython(code, env) {
  // -B + PYTHONDONTWRITEBYTECODE prevents Python from writing __pycache__/*.pyc during read-only checks.
  return probeCommand('python3', ['-B', '-c', code], {...env, PYTHONDONTWRITEBYTECODE: '1'});
}

function checkPythonModule(pythonOk, moduleName, versionCode, env, {detailMissing, fix, optional = false, purpose}) {
  const base = {...(optional ? {optional: true} : {}), ...(purpose ? {purpose} : {}), executionChecked: pythonOk, verification: 'python_import'};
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
    if (!hasPathSeparator(env.BLENDER_PATH)) {
      const {found, nonExecutable} = resolveOnPath(env.BLENDER_PATH, env);
      if (!found && nonExecutable) {
        return {ok: false, status: 'invalid', optional: true, command: env.BLENDER_PATH, path: nonExecutable, source: 'BLENDER_PATH', executionChecked: false, verification: 'version_command', detail: `BLENDER_PATH command is not executable: ${nonExecutable}`, purpose, fix};
      }
      if (!found) {
        return {ok: false, status: 'missing', optional: true, command: env.BLENDER_PATH, path: null, source: 'BLENDER_PATH', executionChecked: false, verification: 'version_command', detail: `BLENDER_PATH command not found on PATH: ${env.BLENDER_PATH}`, purpose, fix};
      }
      const probe = probeCommand(env.BLENDER_PATH, ['--version'], env, 10_000);
      return probe.ok
        ? {ok: true, status: 'ok', optional: true, command: env.BLENDER_PATH, path: found, source: 'BLENDER_PATH', version: probe.output, executionChecked: true, verification: 'version_command', detail: probe.output, purpose}
        : {ok: false, status: 'invalid', optional: true, command: env.BLENDER_PATH, path: found, source: 'BLENDER_PATH', executionChecked: true, verification: 'version_command', detail: probe.reason, purpose, fix};
    }
    if (!isFile(env.BLENDER_PATH)) {
      return {ok: false, status: 'missing', optional: true, path: env.BLENDER_PATH, source: 'BLENDER_PATH', executionChecked: false, verification: 'version_command', detail: `BLENDER_PATH does not exist: ${env.BLENDER_PATH}`, purpose, fix};
    }
    if (!isExecutableFile(env.BLENDER_PATH)) {
      return {ok: false, status: 'invalid', optional: true, path: env.BLENDER_PATH, source: 'BLENDER_PATH', executionChecked: false, verification: 'version_command', detail: `BLENDER_PATH is not executable: ${env.BLENDER_PATH}`, purpose, fix};
    }
    const probe = probeCommand(env.BLENDER_PATH, ['--version'], env, 10_000);
    return probe.ok
      ? {ok: true, status: 'ok', optional: true, path: env.BLENDER_PATH, source: 'BLENDER_PATH', version: probe.output, executionChecked: true, verification: 'version_command', detail: probe.output, purpose}
      : {ok: false, status: 'invalid', optional: true, path: env.BLENDER_PATH, source: 'BLENDER_PATH', executionChecked: true, verification: 'version_command', detail: probe.reason, purpose, fix};
  }
  let probed = false;
  let lastFailure = null;
  const pathLookup = resolveOnPath('blender', env);
  if (pathLookup.found) {
    probed = true;
    const onPath = probeCommand('blender', ['--version'], env, 10_000);
    if (onPath.ok) {
      return {ok: true, status: 'ok', optional: true, command: 'blender', path: pathLookup.found, source: 'PATH', version: onPath.output, executionChecked: true, verification: 'version_command', detail: onPath.output, purpose};
    }
    lastFailure = `${pathLookup.found}: ${onPath.reason}`;
  }
  for (const candidate of candidates) {
    if (!isExecutableFile(candidate)) continue;
    probed = true;
    const probe = probeCommand(candidate, ['--version'], env, 10_000);
    if (probe.ok) {
      return {ok: true, status: 'ok', optional: true, path: candidate, source: 'default', version: probe.output, executionChecked: true, verification: 'version_command', detail: probe.output, purpose};
    }
    lastFailure = `${candidate}: ${probe.reason}`;
  }
  return {
    ok: false,
    status: 'missing',
    optional: true,
    executionChecked: probed,
    verification: 'version_command',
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
  const base = {optional: true, executionChecked: pythonOk, verification: 'python_import_and_files', purpose};
  if (!pythonOk) {
    return {ok: false, status: 'missing', ...base, detail: 'python3 is unavailable', fix: installFix};
  }
  const probe = probePython('import kokoro_onnx; print("installed")', env);
  if (!probe.ok) {
    return {ok: false, status: 'missing', ...base, detail: 'kokoro_onnx is not installed', fix: installFix};
  }
  const missingFiles = [
    ...(!isFile(modelPath) ? [modelPath] : []),
    ...(!isFile(voicesPath) ? [voicesPath] : []),
  ];
  if (missingFiles.length) {
    return {
      ok: false,
      status: 'incomplete',
      ...base,
      detail: `kokoro_onnx is installed, but model files are missing: ${missingFiles.join(', ')}`,
      fix: `Download kokoro-v1.0.onnx and voices-v1.0.bin from kokoro-onnx releases to ${modelDir} (or set KOKORO_MODEL and KOKORO_VOICES)`,
    };
  }
  return {ok: true, status: 'ok', ...base, detail: 'kokoro_onnx and model files available', model: modelPath, voices: voicesPath};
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
      detailMissing: 'NumPy could not be imported by python3',
      fix: 'Use a Python environment with NumPy on PATH: PATH="/path/to/python-env/bin:$PATH" frameforge score <slug>. Give the MCP server the same PATH before starting it.',
    },
  );
  if (python3.ok && !numpy.ok) {
    const executable = probePython('import sys; print(sys.executable)', env);
    if (executable.ok) numpy.detail = `NumPy could not be imported by Python ${executable.output}`;
  }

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

  const isEngine = sameEntity(project.root, engine);
  let projectInfo;
  if (isEngine) {
    projectInfo = {
      root: project.root,
      films: project.films,
      kind: 'engine_samples',
      isUserProject: false,
      usesEngineSamples: true,
      hint: 'Defaulting to the engine\'s examples/samples; call project_init with an absolute folder path to create a user project.',
    };
  } else if (hasValidProjectMarker(project.root)) {
    projectInfo = {
      root: project.root,
      films: project.films,
      kind: 'user_project',
      isUserProject: true,
      usesEngineSamples: false,
    };
  } else {
    const markerPath = join(project.root, 'frameforge.json');
    const markerInfo = lstatSync(markerPath, {throwIfNoEntry: false});
    const detail = markerInfo?.isSymbolicLink()
      ? `${markerPath} is a symbolic link; Frameforge requires a non-symlink regular file frameforge.json (audio generation will reject this project).`
      : markerInfo && !markerInfo.isFile()
        ? `${markerPath} is not a regular file; Frameforge requires a non-symlink regular file frameforge.json (audio generation will reject this project).`
        : `${project.root} does not have a valid regular file frameforge.json (audio generation will reject this project).`;
    const fix = markerInfo?.isSymbolicLink()
      ? `Replace the symlink ${markerPath} with a regular frameforge.json file (copy its contents or run \`frameforge init\` in a clean project folder).`
      : `Create a valid project with a regular frameforge.json file using project_init or \`frameforge init <dir>\`.`;
    projectInfo = {
      root: project.root,
      films: project.films,
      kind: 'invalid_project',
      isUserProject: false,
      usesEngineSamples: false,
      detail,
      fix,
    };
  }

  const required = {node_modules: nodeModules, node, chrome, ffmpeg, ffprobe, python3, numpy};
  const optional = {blender, vtracer, kokoro};
  const ready = Object.values(required).every(item => item.ok) && projectInfo.kind !== 'invalid_project';
  const next = [];
  if (!nodeModules.ok) next.push(`Call setup (runs \`npm ci\` in ${engine}) or run: ${nodeModules.fix}`);
  for (const [name, item] of Object.entries(required)) {
    if (name !== 'node_modules' && !item.ok && item.fix) next.push(`${name}: ${item.fix}`);
  }
  if (projectInfo.kind === 'invalid_project') next.push(`project: ${projectInfo.fix}`);
  else if (projectInfo.usesEngineSamples) next.push(projectInfo.hint);

  return {ready, engine, project: projectInfo, required, optional, next};
}
