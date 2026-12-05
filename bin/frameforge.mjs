#!/usr/bin/env node
import {spawnSync} from 'node:child_process';
import {cpSync, existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, renameSync, writeFileSync} from 'node:fs';
import {basename, dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {getStyle, listStyles} from "../styles/catalog.mjs";
import {loadMcpServer} from '../mcp/entry.mjs';
import {summarizeClipRanges} from '../scripts/text-clip-audit.mjs';

export const ENGINE = fileURLToPath(new URL('..', import.meta.url)).replace(/\/$/, '');
const SLUG = /^[a-z0-9][a-z0-9-]*$/;
const USAGE = `frameforge <command>
  init <dir>                       새 프로젝트를 만든다 (films/_template, frameforge.json, package.json, README.md)
  new <slug> [--style <id|number>]  기본 또는 스타일 시작 코드를 films/index.tsx에 등록한다
  style list | get <id|number> | search <word>
                                   스타일 목록, 사용법과 샘플을 찾는다
  studio [--port 4317]             스튜디오를 연다
  render <slug|entry.tsx> <Id> <out.mp4|.webm|.mov|.gif|folder/> [props-json] [--frame-range 0-59] [--frames ..] [--concurrency N] [--pipe] [--check-idempotent] [--idempotent-frames 0,30,59]
                                   [--codec ..] [--audio-codec ..] [--muted] [--crf N] [--transparent] [--scale S] [--gif-fps N]
                                   [--audio-snapshot <wav> --audio-snapshot-manifest <manifest.json>]
  audio-snapshot-prepare <wav> <Id> <fps> <frames> --output <manifest.json>
                                   기존 전체 음향의 매니페스트를 새로 만든다
  score <slug>                     audio.json으로 음악과 효과음을 만든다
  art <slug>                       assets.json으로 에셋을 해결한다
  voice <slug>                     narration.json으로 음성과 narration.timing.json을 만든다
  blender <slug> [--frames a-b]    3d.json의 샷을 헤드리스 Blender로 렌더한다
  models <slug>                    models.json의 CC0 모델·HDRI를 받는다
  seam-check <video>.motion.json [--prompt prompt.md|--scenes a,b]
  narration-check <slug> [--prompt prompt.md]
  lint <slug|entry.tsx>            결정성 린트
  check <video.mp4> [--fps N] [--film <slug|folder>] [--prompt prompt.md] [--json]
                                   frame-check, flash-check, seam-check(<video>.motion.json이 있을 때), narration-check(narration.timing.json이 있을 때)를 한 표로
  mcp [--project <dir>] [--http --port 4319] [--allow-host <host>]
                                   MCP 서버(기본 stdio, --http는 127.0.0.1의 Streamable HTTP /mcp). 위 명령을 도구로 낸다`;

/** The nearest folder at or above `start` holding frameforge.json, with its films folder; null inside the engine checkout. */
export function findProject(start) {
  for (let dir = resolve(start); ; dir = dirname(dir)) {
    const file = join(dir, 'frameforge.json');
    if (existsSync(file)) {
      const root = realpathSync(dir);
      return {root, films: resolve(root, JSON.parse(readFileSync(file, 'utf8')).films ?? 'films')};
    }
    if (dirname(dir) === dir) return null;
  }
}

/** Composition id and component name for a slug: demo-spot -> DemoSpot. Ids must start with a letter. */
export function filmId(slug) {
  const id = slug.split('-').filter(Boolean).map(part => part[0].toUpperCase() + part.slice(1)).join('');
  return /^[A-Za-z]/.test(id) ? id : `Film${id}`;
}

/** Applies template renames to a copied film: component and composition id, audio folder, audio spec import and slug, slug placeholders. */
export function renameTemplate(text, slug, id) {
  return text.replaceAll('TemplateSpot', id).replaceAll('/audio/generated/template/', `/audio/generated/${slug}/`).replaceAll('./template.audio.json', './audio.json')
    .replace(/"slug":\s*"template"/, `"slug": "${slug}"`).replaceAll('TODO-slug', slug);
}

/** Adds one import and the entry's <Composition> tag to a films index whose root ends in `</>);`. */
export function addFilm(index, slug, id, entry) {
  const tag = /<Composition\b[^>]*\/>/.exec(entry)?.[0];
  if (!tag) throw new Error(`${slug}/entry.tsx has no <Composition ... /> tag.`);
  const close = index.lastIndexOf('</>');
  if (close < 0) throw new Error('films/index.tsx must end with registerRoot(() => <> ... </>);');
  const lines = index.slice(0, close).split('\n');
  const lastImport = lines.findLastIndex(line => line.startsWith('import '));
  lines.splice(lastImport + 1, 0, `import {${id}} from './${slug}/Spot';`);
  return `${lines.join('\n').replace(/\n*$/, '\n')}  ${tag}\n${index.slice(close)}`;
}

/** Splits argv into the command, positional arguments (up to the first --flag) and the flags, passed on verbatim. */
export function parseArgs(argv) {
  const [command = 'help', ...rest] = argv;
  const cut = rest.findIndex(arg => arg.startsWith('--'));
  return {command, positional: cut < 0 ? rest : rest.slice(0, cut), flags: cut < 0 ? [] : rest.slice(cut)};
}

const flag = (flags, name) => { const at = flags.indexOf(name); return at < 0 ? undefined : flags[at + 1]; };

/** Where films live: the project's films folder, or examples/samples inside the engine. */
const filmsOf = project => project?.films ?? join(ENGINE, 'examples/samples');

/** A path given as-is (has a slash or the extension) or <films>/<slug>/<name>. */
function filmFile(project, target, name) {
  if (!target) throw new Error(`slug가 필요합니다.\n${USAGE}`);
  if (target.includes('/') || target.endsWith(name.slice(name.lastIndexOf('.')))) return resolve(target);
  if (!SLUG.test(target)) throw new Error(`slug는 소문자, 숫자, 하이픈만 씁니다: ${target}`);
  const file = join(filmsOf(project), target, name);
  if (!existsSync(file)) throw new Error(`${file} 이 없습니다.`);
  return file;
}

function run(command, args, project, extraEnv = {}) {
  const env = {...process.env, ...extraEnv, ...(project ? {FRAMEFORGE_PROJECT: project.root} : {})};
  const result = spawnSync(command, args, {cwd: ENGINE, stdio: 'inherit', env});
  if (result.error) throw result.error;
  return result.status ?? 1;
}

/** The one-line detail of a check's output: frame-check's FAIL line or its header, flash-check's worst second, otherwise the first non-empty line. */
export function summarize(name, stdout, stderr) {
  const lines = `${stdout}\n${stderr}`.split('\n').map(line => line.trim()).filter(Boolean);
  if (name === 'frame-check') return lines.find(line => /^FAIL/.test(line)) ?? lines[0] ?? '';
  if (name === 'flash-check') {
    try { const report = JSON.parse(stdout); return `worst second ${report.worstSecondFlashes} flashes (limit 3), ${report.mergedTransitions} transitions`; } catch { /* not JSON: fall through to the first line */ }
  }
  return lines[0] ?? '';
}

/** frame-check, flash-check, seam-check and narration-check when their inputs exist; each row is {check, status, detail}. */
export function runChecks(video, {fps, folder, prompt, project} = {}) {
  const script = name => join(ENGINE, 'scripts', `${name}.mjs`);
  const motion = `${video}.motion.json`;
  const brief = prompt ?? (folder && existsSync(join(folder, 'prompt.md')) ? join(folder, 'prompt.md') : undefined);
  const timing = folder && join(folder, 'narration.timing.json');
  const optional = (name, input, missing) => !existsSync(script(name)) ? `scripts/${name}.mjs 없음` : !input ? missing : !existsSync(input) ? `${basename(input)} 없음` : null;
  const plan = [
    {check: 'frame-check', args: [script('frame-check'), video, ...(fps ? ['--fps', fps] : []), '--json']},
    {check: 'flash-check', args: [script('flash-check'), video, ...(fps ? [fps] : [])]},
    {check: 'seam-check', skip: optional('seam-check', motion, ''), args: [script('seam-check'), motion, ...(brief ? ['--prompt', brief] : []), '--json']},
    {check: 'narration-check', skip: optional('narration-check', timing, '--film 없음'), args: [script('narration-check'), folder ?? '', ...(brief ? ['--prompt', resolve(brief)] : []), ...(fps ? ['--fps', fps] : [])]},
  ];
  let audioExpected = false;
  const rows = plan.map(({check, skip, args}) => {
    if (skip) return {check, status: 'SKIP', detail: skip};
    const result = spawnSync(process.execPath, args, {cwd: ENGINE, encoding: 'utf8', env: {...process.env, ...(project ? {FRAMEFORGE_PROJECT: project.root} : {})}});
    if (check === 'seam-check' && !result.error) {
      try {
        const report = JSON.parse(result.stdout);
        if (!Array.isArray(report.boundaries) || !Array.isArray(report.skipped) || !Array.isArray(report.findings)) throw new Error('invalid seam-check report');
        if (result.status !== 0 && (result.status !== 1 || !report.findings.some(f => f.severity === 'error'))) {
          throw new Error('seam-check execution failed');
        }
        audioExpected = report.audioExpected === true;
        const findings = report.findings.map(f => `${f.code} @${f.boundary}`);
        const detail = [`${report.boundaries.length} seam(s) checked`, ...findings, ...(report.skipped.length ? [`outside render: ${report.skipped.join(', ')}`] : [])].join('; ');
        if (report.findings.length || (report.skipped.length && report.boundaries.length)) return {check, status: 'INFO', detail};
        if (report.skipped.length) return {check, status: 'SKIP', detail};
        if (!report.boundaries.length) {
          const declaredNoCuts = brief && /^[ \t]*(?:[-*][ \t]*)?Cuts:[ \t]*`?none`?(?=$|[ \t.(])/im.test(readFileSync(brief, 'utf8'));
          return declaredNoCuts ? {check, status: 'SKIP', detail: 'Cuts: none'} : {check, status: 'INFO', detail: 'no cut boundaries detected; none were measured'};
        }
        return {check, status: 'PASS', detail};
      } catch (error) {
        return {check, status: 'FAIL', detail: result.status === 0 ? `invalid seam-check report: ${error.message}` : summarize(check, result.stderr ?? '', result.stdout ?? '')};
      }
    }
    if (check === 'frame-check' && (result.status === 0 || result.status === 1) && !result.error && !result.stderr) {
      try {
        const report = JSON.parse(result.stdout);
        if (report.pass) return {check, status: 'PASS', detail: `${report.file} ${report.width}x${report.height} ${report.frames}f (hold ${report.hold})`};
        return {check, status: report.blank ? 'FAIL' : 'INFO', detail: report.fails.join('; ')};
      } catch (error) {
        return {check, status: 'FAIL', detail: `invalid frame-check report: ${error.message}`};
      }
    }
    const detail = result.error ? String(result.error) : summarize(check, result.stdout ?? '', result.stderr ?? '');
    if (check === 'narration-check' && result.status === 1 && !result.stderr) {
      const findings = result.stdout.split('\n').filter(line => /^FAIL \w+:/.test(line));
      if (findings.length && findings.every(line => /^FAIL (line_too_fast|embed_adjacent|scene_inside_line):/.test(line))) {
        return {check, status: 'INFO', detail: findings.map(line => line.slice(5)).join(' · ')};
      }
    }
    return {check, status: result.status === 0 ? 'PASS' : 'FAIL', detail};
  });
  if (!existsSync(motion)) {
    rows.push({check: 'audio', status: 'SKIP', detail: `${basename(motion)} 없음. 예상 오디오를 확인할 수 없습니다.`});
  } else if (audioExpected) {
    const probe = spawnSync(process.env.FFPROBE_PATH || 'ffprobe', ['-v', 'error', '-select_streams', 'a:0', '-show_entries', 'stream=index', '-of', 'csv=p=0', video], {encoding: 'utf8'});
    const present = probe.status === 0 && !!probe.stdout.trim();
    rows.push({check: 'audio', status: present ? 'PASS' : 'FAIL', detail: present ? 'Audio stream present' : probe.error?.message || probe.stderr?.trim() || 'Expected audio stream is missing'});
  }
  if (existsSync(motion)) {
    try {
      const {audit} = JSON.parse(readFileSync(motion, 'utf8'));
      for (const finding of Array.isArray(audit) ? audit : []) {
        if (finding?.code === 'allowed_text_clipped' && typeof finding.message === 'string') {
          // Older motion sidecars include the full range list in both fields.
          const detail = Array.isArray(finding.frameRanges)
            ? finding.message.replace(/(allowed clipping at frames )[\d, -]+(?=; final frame \d+:)/, (_, prefix) => prefix + summarizeClipRanges(finding.frameRanges))
            : finding.message;
          rows.push({check: 'text-clip', status: 'INFO', detail});
        }
      }
    } catch (error) {
      if (!rows.some(row => row.check === 'seam-check' && row.status === 'FAIL')) {
        rows.push({check: 'text-clip', status: 'FAIL', detail: `Cannot read ${basename(motion)}: ${error.message}`});
      }
    }
  }
  return rows;
}

export function checkTable(rows) {
  const width = Math.max(...rows.map(row => row.check.length));
  return rows.map(row => `${row.check.padEnd(width)}  ${row.status.padEnd(4)}  ${row.detail}`).join('\n');
}

const README = `# Frameforge 프로젝트

이 폴더는 Frameforge 엔진 밖에서 영상을 만드는 프로젝트다. 엔진 위치는 \`frameforge.json\`의 \`engine\`에 적혀 있다.

- \`films/index.tsx\` 스튜디오와 렌더가 읽는 진입 파일. \`frameforge new <slug>\`가 import 한 줄과 \`<Composition>\` 한 줄을 더한다.
- \`films/<slug>/\` 영상 하나: \`Spot.tsx\`(프레임 함수), \`entry.tsx\`(이 영상만 등록), \`audio.json\`(음악과 효과음 명세), \`brief.md\`(요청 원문과 빈틈), \`prompt.md\`(기획).
- \`films/_template/\` \`frameforge new\`가 복사하는 원본. 고치면 이후 새 영상에 반영된다.
- \`renders/\` 스튜디오에서 요청한 렌더 결과.

명령:

\`\`\`sh
frameforge new my-spot                                  # films/my-spot 만들기, id는 MySpot
frameforge score my-spot                                # 음악과 효과음 생성
frameforge studio                                       # 스튜디오 (http://127.0.0.1:4317)
frameforge render my-spot MySpot out.mp4 --frame-range 0-59
frameforge check out.mp4                                # 빈 화면, 정지, 깜빡임 검사
\`\`\`

\`frameforge\`가 PATH에 없으면 \`node <engine>/bin/frameforge.mjs\`로 부른다. 엔진 저장소에서 \`npm link\`를 한 번 하면 PATH에 올라간다.

생성 오디오(음악·효과음·음성)와 생성 에셋(이미지·3D·모델·지도)은 이 프로젝트의 \`public/audio/generated/<slug>/\`과 \`public/assets/generated/<slug>/\`에 저장되며 엔진의 공용 생성 폴더에 쓰거나 다른 프로젝트의 같은 slug 파일로 대신 풀리지 않는다.
`;

const INDEX = `import {Composition, registerRoot} from 'frameforge';

registerRoot(() => <>
</>);
`;

function init(target) {
  if (!target) throw new Error(`폴더가 필요합니다.\n${USAGE}`);
  const root = resolve(target);
  if (existsSync(join(root, 'frameforge.json'))) throw new Error(`${root} 에는 이미 frameforge.json이 있습니다.`);
  const template = join(root, 'films/_template');
  if (existsSync(template)) throw new Error(`${template} 가 이미 있습니다.`);
  cpSync(join(ENGINE, 'examples/samples/_template'), template, {recursive: true});
  renameSync(join(template, 'template.audio.json'), join(template, 'audio.json'));
  writeFileSync(join(template, 'Spot.tsx'), readFileSync(join(template, 'Spot.tsx'), 'utf8').replaceAll('./template.audio.json', './audio.json'));
  writeFileSync(join(root, 'frameforge.json'), `${JSON.stringify({engine: ENGINE, films: 'films'}, null, 2)}\n`);
  if (!existsSync(join(root, 'films/index.tsx'))) writeFileSync(join(root, 'films/index.tsx'), INDEX);
  if (!existsSync(join(root, 'package.json'))) writeFileSync(join(root, 'package.json'), `${JSON.stringify({name: basename(root).toLowerCase().replace(/[^a-z0-9-]/g, '-'), private: true, scripts: {studio: 'frameforge studio', render: 'frameforge render'}}, null, 2)}\n`);
  if (!existsSync(join(root, 'README.md'))) writeFileSync(join(root, 'README.md'), README);
  console.log(`${root} 를 만들었습니다. cd ${target} && frameforge new <slug>`);
}

const styleStarters = {
  'bento-dashboard': {
    parts: ', BentoCard, BentoBars',
    scene: `<StyleCanvas>
      <BentoCard title="주간 출고" tone="hero" style={{marginTop: 80}}>
        <BentoBars max={150} unit="건" bars={[
          {label: '월', value: 72}, {label: '화', value: 94}, {label: '수', value: 83},
          {label: '목', value: 112}, {label: '금', value: 136, highlight: true},
        ]} progress={[0, 1, 2, 3, 4].map(i => Math.min(1, Math.max(0, (travel - i * .15) * 3)))} />
      </BentoCard>
    </StyleCanvas>`,
  },
  'glow-sketch': {
    parts: ', NeonStroke, NeonPulse',
    setup: '  const orbit = "M240 405a480 250 0 1 0 960 0a480 250 0 1 0-960 0";\n',
    scene: `<StyleCanvas>
      <NeonStroke d={orbit} width={5} draw={Math.min(1, .25 + travel)} />
      <NeonPulse d={orbit} width={9} phase={travel / 2} />
    </StyleCanvas>`,
  },
  'paper-cutout': {
    parts: ', PaperLayer, PaperTerrain, paper',
    scene: `<StyleCanvas sun={[960, 312]} sunRadius={140}>
      <PaperLayer depth={1} travel={travel} sweep={270}>
        <PaperTerrain y={445} fill={paper.plum} edge={paper.lilac} />
      </PaperLayer>
    </StyleCanvas>`,
  },
};

function newFilm(project, slug, styleKey) {
  if (!slug || !SLUG.test(slug)) throw new Error(`slug는 소문자, 숫자, 하이픈만 씁니다: ${slug ?? ''}`);
  const films = filmsOf(project);
  const folder = join(films, slug);
  if (existsSync(folder)) throw new Error(`${folder} 가 이미 있습니다.`);
  const id = filmId(slug);
  const index = join(films, 'index.tsx');
  if (styleKey !== undefined) {
    const {style, kit} = getStyle(styleKey);
    const fps = 30;
    const duration = Math.round(style.params.duration.default * fps);
    const entry = `import {Composition, registerRoot} from 'frameforge';
import {${id}} from './Spot';

registerRoot(() => <Composition id="${id}" component={${id}} durationInFrames={${duration}} fps={${fps}} width={1920} height={1080} />);
`;
    const registered = addFilm(readFileSync(index, 'utf8'), slug, id, entry);
    const starter = Object.hasOwn(styleStarters, style.id) ? styleStarters[style.id] : undefined;
    const spot = starter ? `import {Audio, useCurrentFrame, useVideoConfig} from 'frameforge';
import {StyleCanvas${starter.parts}} from '${kit.importPath}';

export const ${id} = () => {
  const frame = useCurrentFrame();
  const {durationInFrames, fps} = useVideoConfig();
  const travel = Math.min(1, frame / (durationInFrames - fps));
${starter.setup ?? ''}  return <>
    ${starter.scene}
    <Audio src="/audio/generated/${slug}/music.wav" />
  </>;
};
` : `import {Audio} from 'frameforge';
import {StyleCanvas} from '${kit.importPath}';

export const ${id} = () => <>
  <StyleCanvas />
  <Audio src="/audio/generated/${slug}/music.wav" />
</>;
`;
    const {energy, ...music} = style.music;
    const audio = {
      slug, fps, durationSeconds: duration / fps, ...music,
      sections: [{from: 0, to: duration / fps, energy}],
      seed: style.number, loudness: {I: -24, TP: -2},
    };
    const brief = readFileSync(join(ENGINE, 'examples/samples/_template/brief.md'), 'utf8');
    mkdirSync(folder);
    writeFileSync(join(folder, 'Spot.tsx'), spot);
    writeFileSync(join(folder, 'entry.tsx'), entry);
    writeFileSync(join(folder, 'audio.json'), JSON.stringify(audio, null, 2) + '\n');
    writeFileSync(join(folder, 'brief.md'), renameTemplate(brief, slug, id));
    writeFileSync(index, registered);
  } else {
    const own = join(films, '_template');
    cpSync(existsSync(own) ? own : join(ENGINE, 'examples/samples/_template'), folder, {recursive: true});
    if (!existsSync(join(folder, 'brief.md'))) cpSync(join(ENGINE, 'examples/samples/_template/brief.md'), join(folder, 'brief.md'));  // a project template made before the brief step
    if (existsSync(join(folder, 'template.audio.json'))) renameSync(join(folder, 'template.audio.json'), join(folder, 'audio.json'));
    for (const name of readdirSync(folder)) if (/\.(tsx|ts|json|md)$/.test(name)) writeFileSync(join(folder, name), renameTemplate(readFileSync(join(folder, name), 'utf8'), slug, id));
    writeFileSync(index, addFilm(readFileSync(index, 'utf8'), slug, id, readFileSync(join(folder, 'entry.tsx'), 'utf8')));
  }
  console.log(`${folder} 를 만들고 ${index} 에 ${id} 를 등록했습니다.`);
}

export function main(argv) {
  const cwd = process.cwd();
  const {command, positional, flags} = parseArgs(argv);
  const project = findProject(cwd);
  const node = process.execPath;
  switch (command) {
    case 'init': return init(positional[0]), 0;
    case 'new': {
      if (positional.length !== 1 || (flags.length && (flags.length !== 2 || flags[0] !== '--style' || !flags[1].trim() || flags[1].startsWith('--')))) {
        throw new Error('frameforge new <slug> [--style <id|number>]');
      }
      newFilm(project, positional[0], flags[1]);
      return 0;
    }
    case 'style': {
      const [action, value] = positional;
      const usage = 'frameforge style list | get <id|number> | search <word>';
      if (flags.length || (action === 'list' ? positional.length !== 1 : positional.length !== 2 || !value.trim())) throw new Error(usage);
      if (action !== 'list' && action !== 'get' && action !== 'search') throw new Error(usage);
      console.log(JSON.stringify(action === 'get' ? getStyle(value) : listStyles(value), null, 2));
      return 0;
    }
    case 'studio': {
      const port = flag(flags, '--port');
      return run(node, [join(ENGINE, 'node_modules/vite/bin/vite.js'), '--host', '127.0.0.1', ...(port ? ['--port', port] : [])], project, project ? {VIDEO_ENTRY: join(project.films, 'index.tsx')} : {});
    }
    case 'render': {
      const [target, ...rest] = positional;
      const entry = target === undefined ? [] : [filmFile(project, target, 'entry.tsx')];
      // the output is the third positional; resolve it against the caller's folder because the renderer runs in the engine (a trailing / means a PNG sequence)
      if (rest[1] !== undefined) rest[1] = resolve(cwd, rest[1]) + (rest[1].endsWith('/') ? '/' : '');
      return run(node, [join(ENGINE, 'scripts/render.mjs'), ...entry, ...rest, ...flags], project);
    }
    case 'audio-snapshot-prepare': {
      if (positional.length !== 4 || flags.length !== 2 || flags[0] !== '--output' || !flags[1] || flags[1].startsWith('--')) throw new Error('audio-snapshot-prepare requires <wav> <Id> <fps> <frames> --output <manifest.json>.');
      return run('python3', [join(ENGINE, 'scripts/audio-snapshot.py'), 'prepare', project?.root ?? ENGINE, ...positional, ...flags], project);
    }
    case 'score': return run('python3', [join(ENGINE, 'scripts/assets/score.py'), filmFile(project, positional[0], 'audio.json')], project);
    case 'art': return run('python3', [join(ENGINE, 'scripts/assets/art.py'), filmFile(project, positional[0], 'assets.json')], project);
    case 'voice': return run('python3', [join(ENGINE, 'scripts/assets/voice.py'), filmFile(project, positional[0], 'narration.json')], project);
    case 'blender': return run('python3', [join(ENGINE, 'scripts/assets/blender.py'), filmFile(project, positional[0], '3d.json'), ...flags], project);
    case 'models': return run('python3', [join(ENGINE, 'scripts/assets/models.py'), filmFile(project, positional[0], 'models.json')], project);
    case 'seam-check': return run(node, [join(ENGINE, 'scripts/seam-check.mjs'), ...positional, ...flags], project);
    case 'narration-check': return run(node, [join(ENGINE, 'scripts/narration-check.mjs'), dirname(filmFile(project, positional[0], 'narration.json')), ...flags], project);
    case 'lint': return run(node, [join(ENGINE, 'scripts/lint.mjs'), filmFile(project, positional[0], 'entry.tsx')], project);
    case 'check': {
      const video = positional[0] && resolve(cwd, positional[0]);
      if (!video || !existsSync(video)) throw new Error(`영상 파일이 필요합니다: ${positional[0] ?? ''}`);
      const film = flag(flags, '--film');
      const folder = film === undefined ? undefined : film.includes('/') ? resolve(cwd, film) : join(filmsOf(project), film);
      const prompt = flag(flags, '--prompt');
      const rows = runChecks(video, {fps: flag(flags, '--fps'), folder, prompt: prompt ? resolve(cwd, prompt) : undefined, project});
      console.log(flags.includes('--json') ? JSON.stringify(rows, null, 1) : checkTable(rows));
      return rows.some(row => row.status === 'FAIL') ? 1 : 0;
    }
    // async: the server keeps the process alive, so no exit code is returned
    case 'mcp': return void loadMcpServer(ENGINE).then(({server}) => server.serve(flags)).catch(error => { console.error(error instanceof Error ? error.message : String(error)); process.exitCode = 1; });
    case 'help': case '--help': case '-h': return console.log(USAGE), 0;
    default: throw new Error(`모르는 명령: ${command}\n${USAGE}`);
  }
}

// realpath: under npm link argv[1] is the .bin symlink, not this file
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { process.exitCode = main(process.argv.slice(2)); }
  catch (error) { console.error(error instanceof Error ? error.message : String(error)); process.exitCode = 1; }
}
