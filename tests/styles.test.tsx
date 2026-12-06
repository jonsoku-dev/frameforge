import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';
import ts from 'typescript';
import {z} from 'zod';
import {createElement, type ElementType} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {ENGINE} from '../bin/frameforge.mjs';
import {springTokens} from '../src/core/math';
import {NeonLight, NeonStroke, NeonText, neonJourney, StyleCanvas as GlowCanvas} from '../styles/glow-sketch/kit';
import {BentoBars, BentoCard, BentoDonut, BentoLine, BentoRing, StyleCanvas as BentoCanvas} from '../styles/bento-dashboard/kit';
import {CloudBank, PaperLayer, PaperTerrain, StyleCanvas as PaperCanvas} from '../styles/paper-cutout/kit';
import {buildStyleKitApi} from '../scripts/style-kit-api.mjs';

const styleCli = (...args: string[]) => execFileSync(process.execPath, [join(ENGINE, 'bin/frameforge.mjs'), 'style', ...args], {encoding: 'utf8'});
const label = z.string().trim().min(1);
const range = z.object({min: z.number(), default: z.number(), max: z.number()})
  .refine(({min, default: value, max}) => min <= value && value <= max);
const schema = z.object({
  id: z.string().regex(/^[a-z]+(?:-[a-z]+)*$/),
  number: z.number().int().positive(),
  name: label.regex(/[가-힣]/),
  pack: label,
  summary: label,
  look: z.array(label).min(2),
  motion: z.object({start: label, move: label, end: label}),
  params: z.object({duration: range.refine(value => value.min > 0), intensity: range.refine(value => value.min >= 0)}),
  springs: z.array(z.enum(Object.keys(springTokens))).min(1),
  examples: z.array(label).min(2).max(3),
  referenceScene: label,
});

test('style kits reject malformed color, size and gap controls with their expected formats', () => {
  const cases: [ElementType, Record<string, unknown>, RegExp][] = [
    [BentoCanvas, {background: null}, /StyleCanvas background.*CSS color string/],
    [BentoCanvas, {color: 5}, /StyleCanvas color.*CSS color string/],
    [BentoCard, {colors: 'red'}, /BentoCard colors.*Expected an object/],
    [BentoCard, {colors: {background: 123}}, /BentoCard colors.background.*CSS color string/],
    [BentoRing, {trackColor: 5}, /BentoRing trackColor.*CSS color string/],
    [BentoLine, {axisSize: -10}, /BentoLine axisSize.*positive number/],
    [BentoLine, {axisSize: NaN}, /BentoLine axisSize.*positive number/],
    [BentoLine, {legendSize: Infinity}, /BentoLine legendSize.*positive number/],
    [BentoBars, {legendGap: NaN}, /BentoBars legendGap.*nonnegative number/],
    [BentoBars, {legendGap: '10px'}, /BentoBars legendGap.*nonnegative number/],
    [BentoDonut, {legendGap: 12}, /BentoDonut legendGap.*CSS gap string/],
    [CloudBank, {colors: ['red', 'blue', 'green']}, /CloudBank colors.*5 CSS color strings/],
    [CloudBank, {colors: 'red'}, /CloudBank colors.*5 CSS color strings/],
    [PaperCanvas, {skyColors: ['red', 'blue']}, /StyleCanvas skyColors.*3 CSS color strings/],
    [NeonStroke, {coreColor: 12}, /NeonStroke coreColor.*CSS color string/],
    [NeonStroke, {wobble: -1}, /NeonStroke wobble.*nonnegative number/],
    [NeonText, {x: 0, y: 0, text: 'Label', size: 0}, /NeonText size.*positive number/],
  ];
  for (const [Component, props, expected] of cases) {
    assert.throws(() => renderToStaticMarkup(createElement(Component, props)), expected);
  }
});

test('glow journey arrives before the final second and stays at its destination', () => {
  const timing = {fps: 30, durationInFrames: 240, from: 10};
  assert.deepEqual(neonJourney({...timing, frame: 10}), {travel: 0, arrival: 210});
  assert.equal(neonJourney({...timing, frame: 110}).travel, .5);
  for (const frame of [210, 239]) assert.equal(neonJourney({...timing, frame}).travel, 1);
});

test('style kit controls reach the SVG palette, parallax and chart labels', () => {
  const skies = (['sunset', 'day', 'night', 'snow'] as const)
    .map(skyPalette => renderToStaticMarkup(<PaperCanvas skyPalette={skyPalette} />));
  assert.equal(new Set(skies.map(svg => svg.match(/stop-color="[^"]+"/)?.[0])).size, 4);
  for (const svg of skies) assert.doesNotMatch(svg, /<circle/);
  assert.equal(renderToStaticMarkup(<PaperCanvas />), skies[3]);
  assert.match(renderToStaticMarkup(<PaperCanvas sun={[300, 250]} />), /<circle cx="300" cy="250"/);
  assert.match(renderToStaticMarkup(<PaperCanvas skyColors={['#123', '#456', '#789']} />),
    /stop-color="#123".*stop-color="#456".*stop-color="#789"/);
  assert.match(renderToStaticMarkup(<PaperLayer depth={1} travel={1}>{null}</PaperLayer>), /translate\([^)]* 24\)/);
  assert.match(renderToStaticMarkup(<PaperLayer depth={1} travel={1} verticalTravel={0}>{null}</PaperLayer>), /translate\([^)]* 0\)/);
  assert.match(renderToStaticMarkup(<GlowCanvas glowColor="#abc" midColor="#456" background="#123" />),
    /stop-color="#abc".*stop-color="#456".*stop-color="#123"/);
  assert.match(renderToStaticMarkup(<BentoBars bars={[{label: 'Spring', value: 4, highlight: true}]} progress={[1]}
    max={10} unit="books" viewWidth={620} viewHeight={260} axisSize={23} legendSize={27} valueSize={30} />),
    /viewBox="0 0 620 260".*font-size="23".*font-size="27".*font-size="30"/);
  assert.match(renderToStaticMarkup(<CloudBank x={0} y={0} colors={['#123', '#234', '#345', '#456', '#567']} />),
    /fill="#234".*fill="#123".*fill="#456".*fill="#345".*fill="#567"/);
  assert.match(renderToStaticMarkup(<BentoRing value={80} label="Progress" trackColor="#abc" />), /stroke="#abc"/);
  assert.match(renderToStaticMarkup(<BentoLine values={[1, 2]} max={2} progress={1} label="Sales" labels={['M', 'T']} axisSize={21} legendSize={28} />),
    /font-size="21".*font-size="28"/);
  assert.match(renderToStaticMarkup(<BentoDonut items={[{name: 'Bread', share: 100}]} progress={1} legendGap="5px 8px" />), /gap:5px 8px/);
  assert.match(renderToStaticMarkup(<BentoCard title="Sales" tone="sage" colors={{background: '#fed', color: '#321', border: '#876'}}>₩9,000</BentoCard>),
    /background:#fed;color:#321;border:1px solid #876/);
});

test('style folders satisfy the catalog schema and resolve through the CLI by ID, number and name', async () => {
  const root = join(ENGINE, 'styles');
  const cli = styleCli;
  const entries = readdirSync(root, {withFileTypes: true}).filter(entry => entry.isDirectory());
  const listed = JSON.parse(cli('list'));
  const ids = new Set<string>();
  const numbers = new Set<number>();
  for (const {name} of entries) {
    const dir = join(root, name);
    const style = schema.parse(JSON.parse(readFileSync(join(dir, 'style.json'), 'utf8')));
    assert.equal(style.id, name);
    assert.ok(!ids.has(style.id) && !numbers.has(style.number), `Duplicate catalog ID or number: ${name}`);
    ids.add(style.id);
    numbers.add(style.number);
    const guide = readFileSync(join(dir, 'STYLE.md'), 'utf8');
    assert.ok(guide.trim() && [...guide].length <= 4000, name);
    for (const file of ['kit.tsx', 'sample/entry.tsx']) assert.ok(readFileSync(join(dir, file), 'utf8').trim(), file);
    assert.equal(readFileSync(join(dir, 'sample.png')).subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
    assert.equal(cli('get', name), cli('get', String(style.number)));
    const found = JSON.parse(cli('get', name));
    assert.deepEqual(found.style, style);
    assert.equal(found.guide, guide);
    assert.equal(found.kit.importPath, `frameforge/styles/${name}/kit`);
    assert.ok(found.kit.example.includes(found.kit.importPath));
    const kit = await import(join(dir, 'kit.tsx'));
    const args = z.object({name: label, type: label, optional: z.boolean(), default: label.optional()});
    const exports = z.record(label, z.object({description: label, args: z.array(args), properties: z.array(label).optional()})).parse(found.kit.exports);
    assert.deepEqual(Object.keys(exports).sort(), Object.keys(kit).sort());
    for (const [component, {args}] of Object.entries(exports)) {
      for (const {name: arg, type} of args) {
        assert.doesNotMatch(type, /\b(?:keyof|typeof)\b/, `${name}/${component}.${arg} has an unresolved type: ${type}`);
      }
    }
    assert.ok(JSON.parse(cli('search', style.name)).some((result: {id: string}) => result.id === name));
  }
  assert.deepEqual(listed.map((style: {number: number}) => style.number), [...numbers].sort((a, b) => a - b));
  for (const key of ['motion', 'intensity', 'default', 'music']) assert.deepEqual(JSON.parse(cli('search', key)), []);
  for (const value of ['glow-sketch', 'illustration', 'gentle', '출발점과 목적지']) {
    assert.ok(JSON.parse(cli('search', value)).some((result: {id: string}) => result.id === 'glow-sketch'));
  }
  assert.equal(readFileSync(join(root, 'kit-api.json'), 'utf8'), buildStyleKitApi(ENGINE), 'Regenerate style signatures with npm run build:mcp');
  const glow = JSON.parse(cli('get', 'glow-sketch')).kit.exports;
  assert.deepEqual(glow.NeonTrace.args.find((arg: {name: string}) => arg.name === 'width'), {name: 'width', type: 'number', optional: true, default: '2'});
  assert.deepEqual(glow.NeonTrace.args.find((arg: {name: string}) => arg.name === 'intensity'), {name: 'intensity', type: 'number', optional: true, default: '1'});
});

const publishedKit = (id: string) => z.object({
  importPath: label,
  exports: z.record(label, z.object({call: z.enum(['jsx', 'object', 'property']), example: label})),
}).parse(JSON.parse(styleCli('get', id)).kit);
const publishedStyles = () => z.array(z.object({id: label})).parse(JSON.parse(styleCli('list')));

test('published style examples type-check against their kits', () => {
  const config = ts.readConfigFile(join(ENGINE, 'tsconfig.json'), ts.sys.readFile);
  const {options, fileNames} = ts.parseJsonConfigFileContent(config.config, ts.sys, ENGINE);
  const sources = new Map(publishedStyles().map(({id}) => {
    const {importPath, exports} = publishedKit(id);
    const expressions = Object.values(exports).map(({example}) => `(${example});`).join('\n');
    return [join(ENGINE, 'styles', id, '__published_examples.tsx'), `import {${Object.keys(exports).join(', ')}} from '${importPath}';
const frame = 36, fps = 30, durationInFrames = 240;
${expressions}`];
  }));
  const host = ts.createCompilerHost(options);
  const getSourceFile = host.getSourceFile;
  host.getSourceFile = (file, ...args) => {
    const source = sources.get(file);
    return source === undefined ? getSourceFile(file, ...args) : ts.createSourceFile(file, source, args[0]);
  };
  const program = ts.createProgram([...sources.keys(), ...fileNames.filter(file => file.endsWith('.d.ts'))], options, host);
  const diagnostics = ts.getPreEmitDiagnostics(program);
  assert.equal(diagnostics.length, 0, ts.formatDiagnostics(diagnostics, host));
});

test('every expression from style get renders in Chrome across all three kits', {timeout: 120000}, t => {
  const project = mkdtempSync(join(tmpdir(), 'ff-kit-expressions-'));
  t.after(() => rmSync(project, {recursive: true, force: true}));
  writeFileSync(join(project, 'frameforge.json'), JSON.stringify({engine: ENGINE, films: 'films'}));
  const entries = publishedStyles();
  assert.equal(entries.length, 3);
  for (const {id} of entries) {
    const {importPath, exports} = publishedKit(id);
    const jsx: string[] = [];
    const values: string[] = [];
    for (const [name, {call, example}] of Object.entries(exports)) {
      if (name === 'StyleCanvas') jsx.unshift(example);
      else if (call === 'jsx') jsx.push(example);
      else values.push(`[${JSON.stringify(name)}, ${example}]`);
    }
    const entry = join(project, `${id}.tsx`);
    const group = id === 'bento-dashboard' ? 'div' : 'svg';
    writeFileSync(entry, `import {Composition, registerRoot, useCurrentFrame, useVideoConfig} from 'frameforge';
import {${Object.keys(exports).join(', ')}} from '${importPath}';
function Scene() {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  for (const [name, result] of [${values.join(', ')}]) {
    const fields = typeof result === 'object' ? Object.values(result) : [result];
    if (!fields.length || fields.some(field => !(typeof field === 'string' || Number.isFinite(field)))) {
      throw new Error(name + ' returned an invalid example value');
    }
  }
  return <>${jsx[0]}<${group}>${jsx.slice(1).join('')}</${group}></>;
}
registerRoot(() => <Composition id="Examples" component={Scene} width={1440} height={810} fps={30} durationInFrames={240} />);
`);
    const render = spawnSync(process.execPath, [
      join(ENGINE, 'scripts/render.mjs'), entry, 'Examples', join(project, `${id}.png`), '--frames', '36', '--scale', '.5',
    ], {encoding: 'utf8', env: {...process.env, FRAMEFORGE_PROJECT: project, FRAMEFORGE_PORT: process.env.FRAMEFORGE_PORT ?? '4458'}});
    assert.equal(render.status, 0, `${id}: ${render.stdout}\n${render.stderr}`);
    assert.equal(readFileSync(join(project, `${id}.png`)).subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
    t.diagnostic(`${id}: rendered ${Object.keys(exports).length} published expressions`);
  }
});

test('style kits report the allowed values for each invalid enum', () => {
  // @ts-expect-error JavaScript callers can pass an invalid tone.
  assert.throws(() => BentoCard({title: 'Test', tone: 'toString', children: null}),
    /BentoCard tone "toString" is invalid\. Allowed values: plain, hero, sage\./);
  // @ts-expect-error JavaScript callers can pass an invalid sky palette.
  assert.throws(() => renderToStaticMarkup(<PaperCanvas skyPalette="rain" />),
    /StyleCanvas skyPalette "rain" is invalid\. Allowed values: sunset, day, night, snow\./);
  // @ts-expect-error JavaScript callers can pass an invalid terrain form.
  assert.throws(() => renderToStaticMarkup(<PaperTerrain y={0} fill="white" edge="blue" form="mountain" />),
    /PaperTerrain form "mountain" is invalid\. Allowed values: hill, dune, wave\./);
  // @ts-expect-error JavaScript callers can pass an invalid light surface.
  assert.throws(() => renderToStaticMarkup(<NeonLight x={0} y={0} rx={10} ry={10} color="white" surface="glass" />),
    /NeonLight surface "glass" is invalid\. Allowed values: wash, reflection\./);
});

test('style catalog refuses symlinked entries and guides', {skip: process.platform === 'win32'}, t => {
  const temp = mkdtempSync(join(tmpdir(), 'frameforge-style-'));
  t.after(() => rmSync(temp, {recursive: true, force: true}));
  const root = join(temp, 'styles');
  const fixture = join(root, 'glow-sketch');
  mkdirSync(fixture, {recursive: true});
  copyFileSync(join(ENGINE, 'styles/catalog.mjs'), join(root, 'catalog.mjs'));
  const outside = join(temp, 'outside.md');
  writeFileSync(outside, 'outside content');
  symlinkSync(outside, join(fixture, 'STYLE.md'));
  symlinkSync(join(ENGINE, 'styles/glow-sketch'), join(root, 'linked'));
  symlinkSync(join(ENGINE, 'styles/glow-sketch/style.json'), join(fixture, 'style.json'));
  const evalCatalog = (code: string) => spawnSync(process.execPath, ['--input-type=module', '-e', `import {listStyles, getStyle} from './styles/catalog.mjs'; ${code}`], {cwd: temp, encoding: 'utf8'});
  assert.equal(evalCatalog('console.log(JSON.stringify(listStyles()))').stdout.trim(), '[]');
  rmSync(join(fixture, 'style.json'));
  copyFileSync(join(ENGINE, 'styles/glow-sketch/style.json'), join(fixture, 'style.json'));
  const get = evalCatalog('getStyle("glow-sketch")');
  assert.equal(get.status, 1);
  assert.match(get.stderr, /STYLE\.md/);
  assert.doesNotMatch(get.stdout + get.stderr, /outside content/);
});
