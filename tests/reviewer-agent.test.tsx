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
  assert.match(body, /independently of the maker's verdict/);
  assert.match(body, /film_list[^\n.]*folder[^\n.]*Read/i);
  assert.match(body, /MET.*UNMET.*NOT VERIFIED/);
  assert.match(body, /keep the review read-only/i);
  assert.match(body, /without an overall grade/i);
  assert.match(body, /video_frames/);
  assert.match(body, /brief\.md.*prompt\.md.*for intent/);
  assert.match(body, /The maker's claims about the result in `brief\.md` or `prompt\.md` are not evidence\./);
  assert.match(body, /media_info.*audio presence and loudness/);
  assert.match(body, /playback.*listening.*NOT VERIFIED/i);
});

test('make command delegates saved-MP4 review and re-review to frameforge-reviewer with fallback preserved', () => {
  assert.match(makeCommand, /`frameforge-reviewer`/);
  assert.match(makeCommand, /Give the reviewer only the request, slug, saved MP4, reference and composition start frame if partial/i);
  assert.match(makeCommand, /If the reviewer is unavailable, inspect the saved MP4 and brief here/i);
  assert.match(makeCommand, /Send defects to the maker and review the same intervals and final MP4 again/i);
  const create = readFileSync(join(ENGINE, 'skills/frameforge-create/SKILL.md'), 'utf8');
  assert.match(create, /Inspect frames from the exact saved MP4 with `video_frames`/);
  assert.match(create, /Stills and contact sheets do not verify a saved MP4\./);
  assert.match(create, /Saved MP4 frame 0 corresponds to the requested composition start/);
  assert.match(create, /verify facts against their sources/i);
  assert.match(create, /NOT VERIFIED/);
});
