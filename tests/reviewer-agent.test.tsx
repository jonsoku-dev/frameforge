import assert from 'node:assert/strict';
import test from 'node:test';
import {existsSync, mkdtempSync, readFileSync, realpathSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {isAbsolute, join} from 'node:path';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {ENGINE} from '../bin/frameforge.mjs';

type Result = {content: {type: string; text?: string}[]; isError?: boolean};
const bodyText = (result: Result) => result.content.map(item => item.text ?? '').join('\n');

const MCP_PREFIX = 'mcp__plugin_frameforge_frameforge__';
const reviewerRaw = readFileSync(join(ENGINE, 'agents/frameforge-reviewer.md'), 'utf8');
const makeCommand = readFileSync(join(ENGINE, 'commands/make.md'), 'utf8');

function parseAgent(raw: string) {
  const match = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(raw);
  assert.ok(match, 'agent file must have YAML frontmatter');
  const fields: Record<string, string> = {};
  for (const line of match[1].split('\n')) {
    const colon = line.indexOf(':');
    assert.ok(colon > 0, `invalid frontmatter line: ${line}`);
    fields[line.slice(0, colon).trim()] = line.slice(colon + 1).trim();
  }
  const tools = (fields.tools ?? '').split(',').map(item => item.trim()).filter(Boolean);
  return {fields, tools, body: match[2].trim()};
}

test('frameforge-reviewer exposes only Read and registered readOnlyHint: true MCP tools', async () => {
  const {fields, tools, body} = parseAgent(reviewerRaw);
  assert.equal(fields.name, 'frameforge-reviewer');
  assert.ok(fields.description.length > 0, 'reviewer must have a description');
  assert.ok(body.split('\n').length <= 40, `reviewer body must stay within 40 lines (got ${body.split('\n').length})`);
  assert.equal(new Set(tools).size, tools.length, 'reviewer tools must not contain duplicates');

  const nonMcpTools = tools.filter(name => !name.startsWith(MCP_PREFIX));
  assert.deepEqual(nonMcpTools, ['Read'], 'only Read is allowed as a non-MCP built-in tool');

  const mcpTools = tools.filter(name => name.startsWith(MCP_PREFIX)).map(name => name.slice(MCP_PREFIX.length));
  assert.ok(mcpTools.length > 0, 'reviewer must include read-only MCP review tools');

  const scratch = realpathSync(mkdtempSync(join(tmpdir(), 'ff-reviewer-test-')));
  const client = new Client({name: 'reviewer-agent-test', version: '0'});
  try {
    await client.connect(new StdioClientTransport({
      command: process.execPath,
      args: [join(ENGINE, 'bin/frameforge.mjs'), 'mcp'],
      cwd: scratch,
      stderr: 'pipe',
    }));
    const serverTools = (await client.listTools()).tools;
    const byName = new Map(serverTools.map(tool => [tool.name, tool]));

    for (const name of mcpTools) {
      const registered = byName.get(name);
      assert.ok(registered, `reviewer MCP tool "${name}" must be registered on the MCP server`);
      assert.equal(registered.annotations?.readOnlyHint, true, `reviewer tool "${name}" must have readOnlyHint: true`);
      assert.equal(registered.annotations?.destructiveHint, false, `reviewer tool "${name}" must have destructiveHint: false`);
    }

    const forbidden = [
      'film_files', 'render', 'still', 'contact_sheet', 'score', 'art', 'voice',
      'blender', 'models', 'studio_start', 'studio_stop', 'project_init', 'film_new',
      'audio_snapshot_prepare',
    ];
    for (const name of forbidden) {
      assert.ok(!mcpTools.includes(name), `reviewer must not receive write/render tool "${name}"`);
    }
    for (const serverTool of serverTools) {
      if (serverTool.annotations?.readOnlyHint !== true) {
        assert.ok(!mcpTools.includes(serverTool.name), `reviewer must not receive non-read-only tool "${serverTool.name}"`);
      }
    }
  } finally {
    await client.close();
    rmSync(scratch, {recursive: true, force: true});
  }
});

test('film_list returns an existing absolute folder path for each film in engine and external projects', async () => {
  const scratch = realpathSync(mkdtempSync(join(tmpdir(), 'ff-reviewer-test-')));
  const project = join(scratch, 'project');
  const client = new Client({name: 'reviewer-film-list-test', version: '0'});
  try {
    await client.connect(new StdioClientTransport({
      command: process.execPath,
      args: [join(ENGINE, 'bin/frameforge.mjs'), 'mcp'],
      cwd: scratch,
      stderr: 'pipe',
    }));
    const call = (name: string, args: Record<string, unknown> = {}) => client.callTool({name, arguments: args}) as Promise<Result>;

    // Default engine project (no frameforge.json in scratch -> ENGINE/examples/samples)
    const engineRes = await call('film_list');
    assert.ok(!engineRes.isError, bodyText(engineRes));
    const engineData = JSON.parse(bodyText(engineRes)) as {project: string; films: {slug: string; folder: string; id: string; files: string[]}[]};
    assert.equal(engineData.project, ENGINE);
    assert.ok(engineData.films.length > 0, 'engine project should list sample films');
    for (const film of engineData.films) {
      assert.ok(isAbsolute(film.folder), `engine film folder must be absolute: ${film.folder}`);
      assert.equal(film.folder, join(ENGINE, 'examples/samples', film.slug));
      assert.ok(existsSync(join(film.folder, 'entry.tsx')), `entry.tsx must exist in ${film.folder}`);
      assert.ok(film.files.includes('entry.tsx'));
    }

    // External project (project_init + film_new)
    assert.ok(!(await call('project_init', {dir: project})).isError);
    assert.ok(!(await call('film_new', {slug: 'demo-spot'})).isError);
    const extRes = await call('film_list', {project});
    assert.ok(!extRes.isError, bodyText(extRes));
    const extData = JSON.parse(bodyText(extRes)) as {project: string; films: {slug: string; folder: string; id: string; files: string[]}[]};
    assert.equal(extData.project, project);
    assert.equal(extData.films.length, 1);
    const [demo] = extData.films;
    assert.equal(demo.slug, 'demo-spot');
    assert.equal(demo.id, 'DemoSpot');
    assert.ok(isAbsolute(demo.folder), `external film folder must be absolute: ${demo.folder}`);
    assert.equal(demo.folder, join(project, 'films', 'demo-spot'));
    assert.ok(existsSync(join(demo.folder, 'entry.tsx')));
    assert.ok(existsSync(join(demo.folder, 'brief.md')));
    assert.ok(demo.files.includes('entry.tsx') && demo.files.includes('brief.md'));
  } finally {
    await client.close();
    rmSync(scratch, {recursive: true, force: true});
  }
});

test('frameforge-reviewer guidance enforces independent, read-only, evidence-based review', () => {
  const {body} = parseAgent(reviewerRaw);
  const requiredRules = [
    "Do not accept the maker's self-assessment or score as input; if any are included, never use the maker's verdict as evidence.",
    'These read-only rules take precedence over any write, edit, shell, or render steps in the skill; skip unavailable actions (such as shell checks, rendering, or editing `prompt.md`) and report any judgment depending on unavailable actions or unprovided inputs (such as render logs, `audit`, or `motionSounds`) as `NOT VERIFIED`:',
    'If the saved video, brief, reference, mapping, playback, or listening cannot be verified, mark the affected judgment `NOT VERIFIED`.',
  ];
  for (const rule of requiredRules) {
    assert.ok(body.includes(rule), `reviewer body must contain exact rule sentence: ${rule}`);
  }
  assert.match(body, /read_skill.*frameforge-check\/review/);
  assert.match(body, /film_list[^\n.]*folder[^\n.]*Read/i);
  assert.match(body, /MET.*UNMET.*NOT VERIFIED/);
  assert.match(body, /do not edit files, render replacements, or write code fixes/i);
  assert.match(body, /never assign a score or overall grade/i);
  assert.match(body, /video_frames/);
  assert.match(body, /media_info/);
  assert.match(body, /Read `brief\.md` and `prompt\.md` only as intent and plan; treat any claims about results written there as claims to verify against the saved MP4, not as evidence\./);
  assert.match(body, /use `media_info` only to check track presence and loudness; mark mood, rhythm, or synchronization `NOT VERIFIED` unless you actually listened\./);
  assert.match(body, /playback.*listening/i);
});

test('make command delegates saved-MP4 review and re-review to frameforge-reviewer with fallback preserved', () => {
  assert.match(makeCommand, /frameforge-reviewer/);
  assert.match(makeCommand, /hand review to the `frameforge-reviewer` subagent with only the verbatim request, film slug, and saved MP4 path/i);
  assert.match(makeCommand, /without supplying a score or the maker's verdict/i);
  assert.match(makeCommand, /if `frameforge-reviewer` is unavailable, review the actual render and brief here/i);
  assert.match(makeCommand, /Return that defect list to the maker for correction, then have `frameforge-reviewer` inspect the same revised intervals and final render/i);
  assert.match(makeCommand, /video_frames/);
  assert.match(makeCommand, /`still` and `contact_sheet` render the current source and do not prove what is in a saved MP4/);
  assert.match(makeCommand, /NOT VERIFIED/);
  assert.match(makeCommand, /verify facts against their sources/i);
  assert.match(makeCommand, /map partial output frame 0 to the recorded composition start/i);
});
