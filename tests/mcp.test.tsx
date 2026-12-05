import assert from 'node:assert/strict';
import test from 'node:test';
import {existsSync, mkdtempSync, readFileSync, realpathSync, symlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {ENGINE} from '../bin/frameforge.mjs';

type Result = {content: {type: string; text?: string}[]; isError?: boolean};
const body = (result: Result) => result.content.map(item => item.text ?? '').join('\n');

test('the MCP server lists tools and prompts, reads skills, writes only inside a film folder and checks a brief', async () => {
  const scratch = realpathSync(mkdtempSync(join(tmpdir(), 'ff-mcp-')));
  const project = join(scratch, 'project');
  const client = new Client({name: 'mcp-test', version: '0'});
  await client.connect(new StdioClientTransport({command: process.execPath, args: [join(ENGINE, 'bin/frameforge.mjs'), 'mcp'], cwd: scratch, stderr: 'pipe'}));
  try {
    const call = (name: string, args: Record<string, unknown> = {}) => client.callTool({name, arguments: args}) as Promise<Result>;
    const toolNames = (await client.listTools()).tools.map(tool => tool.name).sort();
    assert.deepEqual(toolNames,
      ['art', 'audio_snapshot_prepare', 'blender', 'brief_check', 'check', 'contact_sheet', 'doctor', 'film_files', 'film_list', 'film_new', 'lint', 'media_info', 'models', 'project_init', 'read_skill', 'render', 'score', 'setup', 'still', 'studio_start', 'studio_stop', 'style_get', 'style_list', 'video_frames', 'voice']);
    assert.equal(toolNames.length, 25);
    const bundle = JSON.parse(readFileSync(join(ENGINE, 'mcpb/manifest.json'), 'utf8')) as {tools: {name: string}[]};
    assert.deepEqual(bundle.tools.map(tool => tool.name).sort(), toolNames, 'Desktop bundle lists the live MCP tools');
    assert.deepEqual((await client.listPrompts()).prompts.map(prompt => prompt.name).sort(), ['make_explainer', 'make_motion_film']);
    const motionPrompt = JSON.stringify((await client.getPrompt({name: 'make_motion_film', arguments: {request: '10초 아이덴트'}})).messages);
    assert.match(motionPrompt, /10초 아이덴트/);
    assert.match(motionPrompt, /prior and next information, focus, retained elements, transition and settled reading interval/);
    assert.match(motionPrompt, /NOT VERIFIED/);
    assert.match(motionPrompt, /Stills and audio measurements do not prove playback or listening/);
    assert.match(motionPrompt, /render the authorized range \(or whole film if authorized\)/i);
    assert.match(motionPrompt, /last requested frame/);
    assert.match(motionPrompt, /For a revision, use film_list and film_files/);
    assert.match(motionPrompt, /Do not call film_new on an existing slug/);
    assert.match(motionPrompt, /earlier requirements it explicitly supersedes/);
    assert.match(motionPrompt, /film_files write replaces the whole file/);
    assert.match(motionPrompt, /read any existing user-owned audio.json and relevant audio inputs first/);
    assert.match(motionPrompt, /selecting frames alone does not restrict those effects/);
    assert.doesNotMatch(motionPrompt, /2 goals in a first leg/);
    assert.match(motionPrompt, /before, during and after each key transition/);
    assert.match(motionPrompt, /Do not copy factual errors from a reference/);
    assert.match(motionPrompt, /saved MP4 frame 0 corresponds to the requested composition start/);
    assert.match(motionPrompt, /otherwise use a permitted host method, or mark saved-render observations NOT VERIFIED/);
    assert.match(motionPrompt, /contact_sheet and still render the current source and do not prove what is in a saved MP4/);
    const explainerPrompt = JSON.stringify((await client.getPrompt({name: 'make_explainer', arguments: {request: '무음 제품 사용법'}})).messages);
    assert.match(explainerPrompt, /무음 제품 사용법/);
    assert.match(explainerPrompt, /MET, UNMET or NOT VERIFIED/);
    assert.match(explainerPrompt, /actual check statuses/);
    assert.match(explainerPrompt, /Preserve requested audio or silence/);
    assert.match(explainerPrompt, /render the authorized range \(or whole film if authorized\)/i);
    assert.match(explainerPrompt, /for a revision use film_list and film_files/);
    assert.match(explainerPrompt, /earlier conditions explicitly superseded/);
    assert.match(explainerPrompt, /for a revision change only relevant existing files/);
    assert.match(explainerPrompt, /selecting frames alone does not restrict those effects/);
    assert.match(explainerPrompt, /align differing frame rates by time or event/);
    assert.match(explainerPrompt, /never delete user-owned files/);

    const styles = JSON.parse(body(await call('style_list')));
    assert.ok(Array.isArray(styles));
    for (const {id, number} of styles) {
      const byId = await call('style_get', {id});
      assert.ok(!byId.isError, body(byId));
      assert.equal(body(byId), body(await call('style_get', {id: number})));
    }
    assert.equal((await call('style_get', {id: '../package'})).isError, true);

    const names = JSON.parse(body(await call('read_skill')));
    assert.ok(names.includes('frameforge-motion') && names.includes('frameforge-best-practices/bespoke'));
    assert.ok(names.includes('frameforge-motion/visual-development'));
    assert.ok(names.includes('frameforge-check/review'));
    assert.ok(names.includes('frameforge-blocks/data') && names.includes('frameforge-blocks/maps'));
    assert.ok(names.includes('docs/audio-score') && names.includes('docs/samples-rules'));
    assert.equal(body(await call('read_skill', {name: 'frameforge-check/review'})), readFileSync(join(ENGINE, 'skills/frameforge-check/references/review.md'), 'utf8'));
    const audioScoreDoc = body(await call('read_skill', {name: 'docs/audio-score'}));
    assert.match(audioScoreDoc, /^> \*\*Note for MCP-only hosts:\*\*.*frameforge-best-practices.*read_skill.*\n\n/);
    assert.ok(audioScoreDoc.endsWith(readFileSync(join(ENGINE, 'docs/audio-score.md'), 'utf8')));
    const samplesRulesDoc = body(await call('read_skill', {name: 'docs/samples-rules'}));
    assert.match(samplesRulesDoc, /^> \*\*Note for MCP-only hosts:\*\*.*frameforge-best-practices.*read_skill.*\n\n/);
    assert.ok(samplesRulesDoc.endsWith(readFileSync(join(ENGINE, 'docs/samples/rules.md'), 'utf8')));
    assert.equal(body(await call('read_skill', {name: 'frameforge-blocks/data'})), readFileSync(join(ENGINE, 'skills/frameforge-blocks/data.md'), 'utf8'));
    const visualDevelopment = body(await call('read_skill', {name: 'frameforge-motion/visual-development'}));
    assert.equal(visualDevelopment, readFileSync(join(ENGINE, 'skills/frameforge-motion/references/visual-development.md'), 'utf8'));
    const motionSkill = body(await call('read_skill', {name: 'frameforge-motion'}));
    assert.equal(motionSkill, readFileSync(join(ENGINE, 'skills/frameforge-motion/SKILL.md'), 'utf8'));
    assert.match(motionSkill, /do not replace `Spot.tsx` by default/);
    assert.match(motionSkill, /selecting frames alone does not prevent them/);
    assert.match(motionSkill, /supersession|supersed/i);
    const createSkill = body(await call('read_skill', {name: 'frameforge-create'}));
    assert.equal(createSkill, readFileSync(join(ENGINE, 'skills/frameforge-create/SKILL.md'), 'utf8'));
    assert.match(createSkill, /Preserve requested audio or silence/);
    assert.match(createSkill, /supersed/i);
    assert.match(createSkill, /frame selection alone does not prevent them/);
    for (const name of ['frameforge-check', 'frameforge-blocks', 'frameforge-best-practices/bespoke']) {
      const guidance = body(await call('read_skill', {name}));
      assert.match(guidance, /asset generation, network requests and other out-of-range effects are permitted/);
      assert.match(guidance, /NOT VERIFIED/);
    }
    assert.match(createSkill, /Never delete user-owned files/);
    assert.equal((await call('read_skill', {name: '../package'})).isError, true, 'a traversal name is rejected');

    const init = await call('project_init', {dir: project});
    assert.ok(!init.isError, body(init));
    const made = await call('film_new', {slug: 'demo-spot'});
    assert.ok(!made.isError, body(made));
    assert.deepEqual(JSON.parse(body(await call('film_list'))).films.map((film: {slug: string; id: string}) => [film.slug, film.id]), [['demo-spot', 'DemoSpot']],
      'project_init made the new project the default');

    const tools = (await client.listTools()).tools;
    const filmFilesTool = tools.find(item => item.name === 'film_files');
    assert.equal(filmFilesTool?.annotations?.readOnlyHint, false);
    assert.equal(filmFilesTool?.annotations?.destructiveHint, true);
    assert.equal(filmFilesTool?.annotations?.idempotentHint, false);
    for (const name of ['art', 'blender', 'models']) {
      const entry = tools.find(item => item.name === name);
      assert.match(entry?.description ?? '', /public\/assets\/generated/);
      assert.deepEqual(entry?.annotations, {readOnlyHint: false, destructiveHint: false, openWorldHint: true}, `${name} annotations`);
    }
    assert.deepEqual(tools.find(item => item.name === 'doctor')?.annotations, {readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false}, 'doctor annotations');
    assert.deepEqual(tools.find(item => item.name === 'media_info')?.annotations, {readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false}, 'media_info annotations');
    assert.match(tools.find(item => item.name === 'media_info')?.description ?? '', /does not establish musical mood, rhythm/i);
    assert.match(tools.find(item => item.name === 'check')?.description ?? '', /narration-check returns SKIP.*noFailures/i);
    assert.deepEqual(tools.find(item => item.name === 'setup')?.annotations, {readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: true}, 'setup annotations');
    for (const name of ['score', 'voice']) {
      assert.match(tools.find(item => item.name === name)?.description ?? '', /<project>\/public\/audio\/generated\/<slug>\//);
    }
    assert.deepEqual(tools.find(item => item.name === 'voice')?.annotations, {readOnlyHint: false, destructiveHint: false, openWorldHint: false}, 'voice annotations');
    assert.match(tools.find(item => item.name === 'brief_check')?.description ?? '', /superseded numeric requirements can still produce findings/);
    for (const name of ['still', 'contact_sheet']) {
      assert.match(tools.find(item => item.name === name)?.description ?? '', /does not limit asset preflight/);
    }
    const beforeBrief = body(await call('film_files', {slug: 'demo-spot', action: 'read', path: 'brief.md'}));
    const beforeSource = body(await call('film_files', {slug: 'demo-spot', action: 'read', path: 'Spot.tsx'}));
    const mergedBrief = `${beforeBrief}\n## Revision record\nUse the new explicit duration; the prior duration is superseded.\n`;
    assert.ok(!(await call('film_files', {slug: 'demo-spot', action: 'write', path: 'brief.md', content: mergedBrief})).isError);
    assert.equal(body(await call('film_files', {slug: 'demo-spot', action: 'read', path: 'brief.md'})), mergedBrief);
    assert.equal(body(await call('film_files', {slug: 'demo-spot', action: 'read', path: 'Spot.tsx'})), beforeSource, 'merging a revision record does not alter unrelated source');

    const files = JSON.parse(body(await call('film_files', {slug: 'demo-spot', action: 'list'})));
    assert.ok(files.includes('Spot.tsx') && files.includes('brief.md'));
    assert.ok(!(await call('film_files', {slug: 'demo-spot', action: 'write', path: 'notes/a.md', content: 'hi'})).isError);
    assert.equal(readFileSync(join(project, 'films/demo-spot/notes/a.md'), 'utf8'), 'hi');
    for (const path of ['../index.tsx', '../../frameforge.json', '/etc/hosts', 'notes/../../x.md']) {
      const refused = await call('film_files', {slug: 'demo-spot', action: 'write', path, content: 'x'});
      assert.equal(refused.isError, true, `refuses ${path}`);
      assert.match(body(refused), /relative|escapes/);
    }
    symlinkSync(scratch, join(project, 'films/demo-spot/out'));
    assert.match(body(await call('film_files', {slug: 'demo-spot', action: 'write', path: 'out/x.md', content: 'x'})), /symlink/);
    assert.ok(!existsSync(join(scratch, 'x.md')), 'nothing written through the symlink');
    assert.equal((await call('film_files', {slug: '../etc', action: 'list'})).isError, true);

    assert.equal((await call('brief_check', {slug: 'demo-spot'})).isError, true, 'the template brief has no request yet');
    for (const name of ['brief.md', 'entry.tsx']) await call('film_files', {slug: 'demo-spot', action: 'write', path: name, content: readFileSync(join(ENGINE, 'tests/fixtures/brief', name), 'utf8')});
    const passed = await call('brief_check', {slug: 'demo-spot'});
    assert.ok(!passed.isError, body(passed));
    assert.equal((await call('check', {video: '/etc/hosts'})).isError, true, 'check refuses a video outside the project');
  } finally { await client.close(); }
});

test('film_files delete removes only single files inside a film folder and refuses directories, escapes and symlinks', async () => {
  const scratch = realpathSync(mkdtempSync(join(tmpdir(), 'ff-mcp-del-')));
  const project = join(scratch, 'project');
  const client = new Client({name: 'mcp-test-del', version: '0'});
  await client.connect(new StdioClientTransport({command: process.execPath, args: [join(ENGINE, 'bin/frameforge.mjs'), 'mcp'], cwd: scratch, stderr: 'pipe'}));
  try {
    const call = (name: string, args: Record<string, unknown> = {}) => client.callTool({name, arguments: args}) as Promise<Result>;
    assert.ok(!(await call('project_init', {dir: project})).isError);
    assert.ok(!(await call('film_new', {slug: 'demo-spot'})).isError);
    assert.ok(!(await call('film_files', {slug: 'demo-spot', action: 'write', path: 'notes/a.md', content: 'hi'})).isError);

    const delAudio = await call('film_files', {slug: 'demo-spot', action: 'delete', path: 'audio.json'});
    assert.ok(!delAudio.isError, body(delAudio));
    assert.ok(!existsSync(join(project, 'films/demo-spot/audio.json')));
    assert.ok(!JSON.parse(body(await call('film_files', {slug: 'demo-spot', action: 'list'}))).includes('audio.json'));

    const delNested = await call('film_files', {slug: 'demo-spot', action: 'delete', path: 'notes/a.md'});
    assert.ok(!delNested.isError, body(delNested));
    assert.ok(!existsSync(join(project, 'films/demo-spot/notes/a.md')));
    assert.equal((await call('film_files', {slug: 'demo-spot', action: 'delete', path: 'notes/a.md'})).isError, true, 'deleting missing file errors');

    const delDir = await call('film_files', {slug: 'demo-spot', action: 'delete', path: 'notes'});
    assert.equal(delDir.isError, true, 'refuses deleting a subdirectory');
    assert.match(body(delDir), /directory/i);
    assert.ok(existsSync(join(project, 'films/demo-spot/notes')), 'subdirectory remains intact');

    for (const path of ['.', '../index.tsx', '../../frameforge.json', '/etc/hosts', 'notes/../../x.md', 'notes/../brief.md']) {
      const refused = await call('film_files', {slug: 'demo-spot', action: 'delete', path});
      assert.equal(refused.isError, true, `delete refuses ${path}`);
      assert.match(body(refused), /relative|escapes/);
    }
    assert.ok(existsSync(join(project, 'films/index.tsx')) && existsSync(join(project, 'frameforge.json')) && existsSync(join(project, 'films/demo-spot/brief.md')));

    symlinkSync(scratch, join(project, 'films/demo-spot/out'));
    symlinkSync(join(project, 'films/demo-spot/brief.md'), join(project, 'films/demo-spot/brief-link.md'));
    symlinkSync(join(scratch, 'missing-target.md'), join(project, 'films/demo-spot/broken-link.md'));
    for (const path of ['out', 'out/x.md', 'brief-link.md', 'broken-link.md']) {
      const refused = await call('film_files', {slug: 'demo-spot', action: 'delete', path});
      assert.equal(refused.isError, true, `delete refuses symlink ${path}`);
      assert.match(body(refused), /symlink/);
    }
    assert.ok(existsSync(join(project, 'films/demo-spot/brief.md')), 'symlink target remains intact');
  } finally { await client.close(); }
});

test('MCP art, voice, blender and models propagate missing-spec and script failures as tool errors', async () => {
  const scratch = realpathSync(mkdtempSync(join(tmpdir(), 'ff-mcp-prod-')));
  const project = join(scratch, 'project');
  const client = new Client({name: 'mcp-test-prod', version: '0'});
  await client.connect(new StdioClientTransport({command: process.execPath, args: [join(ENGINE, 'bin/frameforge.mjs'), 'mcp'], cwd: scratch, stderr: 'pipe'}));
  try {
    const call = (name: string, args: Record<string, unknown> = {}) => client.callTool({name, arguments: args}) as Promise<Result>;
    assert.ok(!(await call('project_init', {dir: project})).isError);
    assert.ok(!(await call('film_new', {slug: 'demo-spot'})).isError);

    for (const toolName of ['art', 'voice', 'blender', 'models']) {
      const missing = await call(toolName, {slug: 'demo-spot'});
      assert.equal(missing.isError, true, `${toolName} errors when spec is missing`);
    }

    await call('film_files', {slug: 'demo-spot', action: 'write', path: 'assets.json', content: '{"slug":"BadSlug","assets":[]}'});
    const badArt = await call('art', {slug: 'demo-spot'});
    assert.equal(badArt.isError, true);
    assert.match(body(badArt), /exit 1/);
    assert.match(body(badArt), /slug must be lowercase/);

    await call('film_files', {slug: 'demo-spot', action: 'write', path: 'narration.json', content: '{"slug":"BadSlug","language":"en","lines":[]}'});
    const badVoice = await call('voice', {slug: 'demo-spot'});
    assert.equal(badVoice.isError, true);
    assert.match(body(badVoice), /exit 1/);
    assert.match(body(badVoice), /voice\.py/);
    assert.match(body(badVoice), /slug must equal the folder name 'demo-spot'/);

    const voiceSlug = `voice-ext-${process.pid}`;
    const engineVoiceDir = join(ENGINE, 'public/audio/generated', voiceSlug);
    assert.equal(existsSync(engineVoiceDir), false, 'engine generated audio folder starts absent');
    assert.ok(!(await call('film_new', {slug: voiceSlug})).isError);
    await call('film_files', {
      slug: voiceSlug,
      action: 'write',
      path: 'narration.json',
      content: JSON.stringify({slug: voiceSlug, language: 'en', voice: {provider: 'silent'}, lines: [{id: 'intro', text: 'External project voice test.'}]}),
    });
    const goodVoice = await call('voice', {slug: voiceSlug});
    assert.ok(!goodVoice.isError, body(goodVoice));
    assert.ok(existsSync(join(project, 'public/audio/generated', voiceSlug, 'voice.wav')), 'voice writes voice.wav into the external project');
    assert.ok(existsSync(join(project, 'films', voiceSlug, 'narration.timing.json')), 'voice writes narration.timing.json into the external film folder');
    assert.equal(existsSync(engineVoiceDir), false, 'voice does not write into engine public/audio/generated');

    const scoreSlug = `score-ext-${process.pid}`;
    const engineScoreDir = join(ENGINE, 'public/audio/generated', scoreSlug);
    assert.equal(existsSync(engineScoreDir), false, 'engine generated audio folder starts absent for score');
    assert.ok(!(await call('film_new', {slug: scoreSlug})).isError);
    await call('film_files', {
      slug: scoreSlug,
      action: 'write',
      path: 'audio.json',
      content: JSON.stringify({
        slug: scoreSlug,
        durationSeconds: 2,
        bpm: 120,
        key: 'C major',
        mood: 'warm',
        seed: 7,
        loudness: {I: -16, TP: -1},
        sections: [{from: 0, to: 1, energy: 0.4}, {from: 1, to: 2, energy: 0.6}],
        hits: [1],
        sfx: [{name: 'pop', preset: 'pop', source: 'synth', length: 0.2}],
      }),
    });
    const goodScore = await call('score', {slug: scoreSlug});
    assert.ok(!goodScore.isError, body(goodScore));
    assert.ok(existsSync(join(project, 'public/audio/generated', scoreSlug, 'music.wav')), 'score writes music.wav into the external project');
    assert.ok(existsSync(join(project, 'public/audio/generated', scoreSlug, 'pop.wav')), 'score writes synth sfx into the external project');
    assert.equal(existsSync(engineScoreDir), false, 'score does not write into engine public/audio/generated');

    await call('film_files', {slug: 'demo-spot', action: 'write', path: '3d.json', content: '{"slug":"BadSlug","shots":[]}'});
    const badBlender = await call('blender', {slug: 'demo-spot', frames: '0-1'});
    assert.equal(badBlender.isError, true);
    assert.match(body(badBlender), /exit 1/);
    assert.match(body(badBlender), /slug must be lowercase/);
    const badFlag = await call('blender', {slug: 'demo-spot', frames: '--force'});
    assert.equal(badFlag.isError, true, 'blender rejects non-range frames values');

    await call('film_files', {slug: 'demo-spot', action: 'write', path: 'models.json', content: '{"slug":"BadSlug","items":[]}'});
    const badModels = await call('models', {slug: 'demo-spot'});
    assert.equal(badModels.isError, true);
    assert.match(body(badModels), /exit 1/);
    assert.match(body(badModels), /slug must be lowercase/);
  } finally { await client.close(); }
});

test('a tunnelled HTTP server needs a token and rejects requests without it', async () => {
  const {spawn, spawnSync} = await import('node:child_process');
  const bin = join(ENGINE, 'bin/frameforge.mjs');
  const refused = spawnSync(process.execPath, [bin, 'mcp', '--http', '--port', '4391', '--allow-host', 'x.example'], {encoding: 'utf8', env: {...process.env, FRAMEFORGE_MCP_TOKEN: ''}});
  assert.notEqual(refused.status, 0);
  assert.match(refused.stderr + refused.stdout, /FRAMEFORGE_MCP_TOKEN/);
  const token = 'test-token-0123456789';
  const server = spawn(process.execPath, [bin, 'mcp', '--http', '--port', '4392', '--allow-host', 'x.example'], {env: {...process.env, FRAMEFORGE_MCP_TOKEN: token}, stdio: ['ignore', 'ignore', 'pipe']});
  try {
    await new Promise<void>((ready, fail) => { server.stderr!.on('data', chunk => String(chunk).includes('Frameforge MCP on') && ready()); server.once('exit', code => fail(new Error(`exited ${code}`))); });
    const post = (path: string, headers: Record<string, string> = {}) => fetch(`http://127.0.0.1:4392${path}`, {method: 'POST', headers: {'content-type': 'application/json', accept: 'application/json, text/event-stream', ...headers}, body: JSON.stringify({jsonrpc: '2.0', id: 1, method: 'tools/list'})});
    assert.equal((await post('/mcp')).status, 401);
    assert.equal((await post('/mcp', {authorization: 'Bearer wrong-token-0123456789'})).status, 401);
    assert.notEqual((await post('/mcp', {authorization: `Bearer ${token}`})).status, 401);
    assert.notEqual((await post(`/mcp/${token}`)).status, 401);
  } finally { server.kill(); }
});
