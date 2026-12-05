import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
import {test} from 'node:test';
import {z} from 'zod';
import {ENGINE} from '../bin/frameforge.mjs';
import {springTokens} from '../src/core/math';
import {neonJourney} from '../styles/glow-sketch/kit';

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

test('glow journey arrives before the final second and stays at its destination', () => {
  const timing = {fps: 30, durationInFrames: 240, from: 10};
  assert.deepEqual(neonJourney({...timing, frame: 10}), {travel: 0, arrival: 210});
  assert.equal(neonJourney({...timing, frame: 110}).travel, .5);
  for (const frame of [210, 239]) assert.equal(neonJourney({...timing, frame}).travel, 1);
});

test('style folders satisfy the catalog schema and resolve through the CLI by ID, number and name', async () => {
  const root = join(ENGINE, 'styles');
  const cli = (...args: string[]) => execFileSync(process.execPath, [join(ENGINE, 'bin/frameforge.mjs'), 'style', ...args], {encoding: 'utf8'});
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
    const exports = z.record(label, label).parse(found.kit.exports);
    assert.deepEqual(Object.keys(exports).sort(), Object.keys(kit).sort());
    assert.ok(JSON.parse(cli('search', style.name)).some((result: {id: string}) => result.id === name));
  }
  assert.deepEqual(listed.map((style: {number: number}) => style.number), [...numbers].sort((a, b) => a - b));
});
