import assert from 'node:assert/strict';
import test from 'node:test';
import {spawnSync} from 'node:child_process';
import {mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {addFilm, ENGINE, filmId, findProject, parseArgs, renameTemplate} from '../bin/frameforge.mjs';

test('CLI reference count matches the commands shown by help', () => {
  const help = spawnSync(process.execPath, [join(ENGINE, 'bin/frameforge.mjs'), 'help'], {encoding: 'utf8'});
  assert.equal(help.status, 0, help.stderr);
  const commands = [...help.stdout.matchAll(/^ {2}([a-z][a-z-]*) /gm)].map(match => match[1]);
  const reference = readFileSync(join(ENGINE, 'docs/reference/cli.md'), 'utf8');
  assert.match(reference, new RegExp(`CLI 작업 명령 ${commands.length}개`));
  assert.ok(commands.includes('raster-sheet'));
});

test('findProject walks up to frameforge.json and reads its films folder', () => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'ff-cli-')));
  writeFileSync(join(root, 'frameforge.json'), JSON.stringify({engine: ENGINE, films: 'videos'}));
  mkdirSync(join(root, 'videos/a/b'), {recursive: true});
  assert.deepEqual(findProject(join(root, 'videos/a/b')), {root, films: join(root, 'videos')});
  assert.equal(findProject(ENGINE), null, 'the engine checkout has no frameforge.json, so commands use examples/samples');
});

test('filmId turns a slug into a composition id that starts with a letter', () => {
  assert.equal(filmId('demo-spot'), 'DemoSpot');
  assert.equal(filmId('intro'), 'Intro');
  assert.equal(filmId('3d-reel'), 'Film3dReel');
});

test('renameTemplate applies every rename the template brief lists to the shipped template', () => {
  const dir = join(ENGINE, 'examples/samples/_template');
  const spot = renameTemplate(readFileSync(join(dir, 'Spot.tsx'), 'utf8'), 'demo-spot', 'DemoSpot');
  assert.ok(spot.includes('export function DemoSpot()') && !spot.includes('TemplateSpot'));
  const entry = renameTemplate(readFileSync(join(dir, 'entry.tsx'), 'utf8'), 'demo-spot', 'DemoSpot');
  assert.ok(entry.includes('id="DemoSpot" component={DemoSpot}'));
  assert.match(renameTemplate(readFileSync(join(dir, 'prompt.md'), 'utf8'), 'demo-spot', 'DemoSpot'), /^# demo-spot$/m);
  assert.match(renameTemplate(readFileSync(join(dir, 'brief.md'), 'utf8'), 'demo-spot', 'DemoSpot'), /^# demo-spot$/m);
});

test('addFilm adds one import and one Composition line and keeps existing films', () => {
  const index = "import {Composition, registerRoot} from 'frameforge';\n\nregisterRoot(() => <>\n</>);\n";
  const tag = '<Composition id="DemoSpot" component={DemoSpot} durationInFrames={600} fps={30} width={1920} height={1080} />';
  const once = addFilm(index, 'demo-spot', 'DemoSpot', `registerRoot(() => ${tag});`);
  const twice = addFilm(once, 'second', 'Second', 'registerRoot(() => <Composition id="Second" component={Second} durationInFrames={90} fps={30} width={1080} height={1080} />);');
  assert.equal(twice, `import {Composition, registerRoot} from 'frameforge';\nimport {DemoSpot} from './demo-spot/Spot';\nimport {Second} from './second/Spot';\n\nregisterRoot(() => <>\n  ${tag}\n  <Composition id="Second" component={Second} durationInFrames={90} fps={30} width={1080} height={1080} />\n</>);\n`);
  assert.throws(() => addFilm('registerRoot(() => <A />);', 'x', 'X', `registerRoot(() => ${tag});`), /must end with/);
});

test('parseArgs keeps positionals up to the first flag and passes flags on verbatim', () => {
  assert.deepEqual(parseArgs(['render', 'demo-spot', 'DemoSpot', 'out.mp4', '--frame-range', '0-59', '--pipe']), {command: 'render', positional: ['demo-spot', 'DemoSpot', 'out.mp4'], flags: ['--frame-range', '0-59', '--pipe']});
  assert.deepEqual(parseArgs(['mcp', '--port', '4330']), {command: 'mcp', positional: [], flags: ['--port', '4330']});
  assert.deepEqual(parseArgs([]), {command: 'help', positional: [], flags: []});
});

test('init + new scaffolds clean project files without self-replacements, template leftovers, or repo-internal steps', () => {
  const scratch = realpathSync(mkdtempSync(join(tmpdir(), 'ff-new-clean-')));
  const project = join(scratch, 'workspace');
  const cli = (cwd: string, ...args: string[]) => spawnSync(process.execPath, [join(ENGINE, 'bin/frameforge.mjs'), ...args], {cwd, encoding: 'utf8'});
  try {
    const init = cli(scratch, 'init', project);
    assert.equal(init.status, 0, init.stderr);
    const made = cli(project, 'new', 'demo-spot');
    assert.equal(made.status, 0, made.stderr);
    const filmDir = join(project, 'films/demo-spot');
    const files = readdirSync(filmDir).sort();
    assert.deepEqual(files, ['Spot.tsx', 'brief.md', 'entry.tsx', 'prompt.md']);
    const selfReplace = /\b(?:change|rename|replace)\s+`?([^\s`]+)`?\s+to\s+`?\1`?/i;
    const leftovers = ['_template', 'TemplateSpot', '"slug": "template"', 'TODO-slug'];
    const repoInternal = ['Copy this folder', 'examples/samples', 'renders/samples', 'node bin/frameforge.mjs', 'docs/samples/rules.md', 'skills/frameforge-'];
    for (const file of files) {
      const content = readFileSync(join(filmDir, file), 'utf8');
      assert.doesNotMatch(content, selfReplace, `${file} must not contain a self-referential "A to A" rename instruction`);
      for (const token of leftovers) assert.ok(!content.includes(token), `${file} must not retain template leftover "${token}"`);
      for (const internal of repoInternal) assert.ok(!content.includes(internal), `${file} must not contain repo-internal guidance "${internal}"`);
    }
    const spot = readFileSync(join(filmDir, 'Spot.tsx'), 'utf8');
    assert.ok(spot.includes("rng('demo-spot')") && spot.includes('seed="demo-spot"'), 'Spot.tsx replaces slug placeholders');
    const plan = readFileSync(join(filmDir, 'prompt.md'), 'utf8');
    assert.match(plan, /^# demo-spot$/m);
    assert.ok(plan.includes('composition id `DemoSpot`'));
  } finally {
    rmSync(scratch, {recursive: true, force: true});
  }
});
