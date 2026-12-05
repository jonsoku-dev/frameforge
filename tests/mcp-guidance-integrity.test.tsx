import assert from 'node:assert/strict';
import test from 'node:test';
import {existsSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, relative} from 'node:path';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {ENGINE} from '../bin/frameforge.mjs';

type Result = {content: {type: string; text?: string}[]; isError?: boolean};
const body = (result: Result) => result.content.map(item => item.text ?? '').join('\n');

export type GuidanceEntry = {source: string; text: string};

const FILM_LOCAL_MD = new Set(['brief.md', 'prompt.md', 'CREDITS.md', 'README.md']);
const NON_SKILL_FRAMEFORGE_IDS = new Set([
  'frameforge-local',
  'frameforge-maker',
  'frameforge-reviewer',
  'frameforge-mcp',
]);
const CLONE_ONLY_COMMANDS = [
  /\bnpx\s+tsc\b/,
  /\bnpm\s+test\b/,
  /\bnpx\s+tsx\s+--test\b/,
  /\bscore-report\.py\b/,
  /\bsnapshot-diff\.mjs\b/,
  /\bnpm\s+run\s+beats\b/,
  /\bnpm\s+run\s+geo\b/,
  /\bgeo\.py\s+--self-check\b/,
  /\bblender\.py\s+--self-check\b/,
  /\bmodels\.py\s+--self-check\b/,
  /\bvoice\.py\s+--self-check\b/,
  /\bnpm\s+run\s+skill:install\b/,
  /--inspect\b/,
  /--review\b/,
];
const CLONE_ONLY_MARKER = /repository-clone-only|clone-only|on a repository clone/i;

/** Validates skills, references, prompts, agents, and commands against live `read_skill` names and MCP `tools/list`. */
export function validateGuidanceTexts(
  entries: GuidanceEntry[],
  {skillNames, toolNames, promptNames = new Set<string>()}: {skillNames: ReadonlySet<string>; toolNames: ReadonlySet<string>; promptNames?: ReadonlySet<string>},
): string[] {
  const errors: string[] = [];
  for (const {source, text} of entries) {
    // Strip YAML frontmatter when checking body lines, while still checking frontmatter `tools:` separately.
    const fm = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(text);
    if (fm) {
      const toolsLine = /^tools:\s*(.+)$/m.exec(fm[1]);
      if (toolsLine) {
        for (const raw of toolsLine[1].split(',').map(item => item.trim()).filter(Boolean)) {
          if (raw.startsWith('mcp__plugin_frameforge_frameforge__')) {
            const tool = raw.slice('mcp__plugin_frameforge_frameforge__'.length);
            if (!toolNames.has(tool)) errors.push(`${source}: frontmatter MCP tool "${tool}" not in tools/list`);
          }
        }
      }
    }
    const content = fm ? fm[2] : text;
    const lines = content.split('\n');
    for (let idx = 0; idx < lines.length; idx++) {
      const line = lines[idx]!;
      const loc = `${source}:${idx + 1}`;

      // 1. Disallow relative/file-path references and markdown file links to skills or repo docs.
      for (const m of line.matchAll(/\.\.\/[a-zA-Z0-9_./-]+\.md/g)) {
        errors.push(`${loc}: relative markdown path "${m[0]}" must use a read_skill name`);
      }
      for (const m of line.matchAll(/\breferences\/[a-zA-Z0-9_.-]+\.md/g)) {
        errors.push(`${loc}: relative reference path "${m[0]}" must use a read_skill name`);
      }
      for (const m of line.matchAll(/\bdocs\/[a-zA-Z0-9_./-]+\.md\b/g)) {
        errors.push(`${loc}: repository doc path "${m[0]}" must use a read_skill docs/<name> id`);
      }
      for (const m of line.matchAll(/\bskills\/frameforge-[a-z0-9_./-]+/g)) {
        if (m[0] === 'skills/frameforge-*' || m[0] === 'skills/frameforge-*/') continue;
        errors.push(`${loc}: repository skill path "${m[0]}" must use a read_skill name`);
      }
      for (const m of line.matchAll(/\]\(([^)]+\.md)\)/g)) {
        errors.push(`${loc}: markdown file link "${m[1]}" must use a read_skill name`);
      }
      for (const m of line.matchAll(/\b([a-zA-Z0-9_-]+\.md)\b/g)) {
        if (!FILM_LOCAL_MD.has(m[1])) {
          errors.push(`${loc}: bare markdown filename "${m[1]}" must use a read_skill name`);
        }
      }

      // 2. Every read_skill id (explicit or backticked) must resolve in `skillNames`.
      for (const m of line.matchAll(/\bread_skill\s+(?:with\s+`?name:\s*"?)?([a-z0-9-]+(?:\/[a-z0-9-]+)?)/g)) {
        const ref = m[1]!;
        if (ref === 'with' || ref === 'name' || ref === 'by') continue;
        if (!skillNames.has(ref)) errors.push(`${loc}: read_skill target "${ref}" is not in read_skill list`);
      }
      for (const m of line.matchAll(/`((?:frameforge-[a-z0-9-]+|docs)(?:\/[a-z0-9-]+)?)`/g)) {
        const ref = m[1]!;
        if (NON_SKILL_FRAMEFORGE_IDS.has(ref)) continue;
        if (!skillNames.has(ref)) errors.push(`${loc}: referenced guidance "${ref}" is not in read_skill list`);
      }

      // 3. Every named MCP tool must exist in `tools/list`.
      for (const m of line.matchAll(/mcp__plugin_frameforge_frameforge__([a-z0-9_]+)/g)) {
        if (!toolNames.has(m[1]!)) errors.push(`${loc}: MCP tool "${m[1]}" is not in tools/list`);
      }
      for (const m of line.matchAll(/\bMCP\s+tool\s+`([a-z0-9_]+)`/gi)) {
        if (!toolNames.has(m[1]!)) errors.push(`${loc}: MCP tool "${m[1]}" is not in tools/list`);
      }
      for (const m of line.matchAll(/`([a-z][a-z0-9]*_[a-z0-9_]+)`/g)) {
        const ident = m[1]!;
        // Ignore known non-tool snake_case identifiers (GLSL uniforms, audit codes, seam codes, narration codes, env/props).
        if (/^(?:u_|seam_|line_|scene_|embed_|voice_|text_|element_|subject_|corner_|contrast_|audio_snapshot(?:_manifest)?$|frame_range$|idempotent_frames$|max_dimension$|timeout_minutes$|iso_a3$|adm0_a3$|marble_bust_01$|horse_statue_01$|rubber_duck_toy$|vintage_pocket_watch$|ceramic_vase_01$|transient_db$|over_before_db$|node_modules$|no_)/.test(ident)) {
          continue;
        }
        if (ident === 'frameforge_frameforge' || ident.startsWith('mcp__')) continue;
        if (!toolNames.has(ident) && !promptNames.has(ident)) errors.push(`${loc}: snake_case tool reference "${ident}" is not in tools/list`);
      }

      // 4. Every clone-only CLI command must carry a repository-clone-only marker on the same line (or description frontmatter skipped).
      for (const pattern of CLONE_ONLY_COMMANDS) {
        if (pattern.test(line) && !CLONE_ONLY_MARKER.test(line)) {
          errors.push(`${loc}: clone-only command matching ${pattern} lacks repository-clone-only marker`);
        }
      }
    }
  }
  return errors;
}

function walkMarkdown(dir: string): string[] {
  if (!existsSync(dir)) return [];
  const out: string[] = [];
  for (const entry of readdirSync(dir, {withFileTypes: true})) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkMarkdown(full));
    else if (entry.name.endsWith('.md')) out.push(full);
  }
  return out.sort();
}

test('all skill, reference, prompt, agent, and command references resolve via read_skill and MCP tools/list', async () => {
  const scratch = realpathSync(mkdtempSync(join(tmpdir(), 'ff-guidance-check-')));
  const client = new Client({name: 'guidance-integrity-test', version: '0'});
  try {
    await client.connect(new StdioClientTransport({
      command: process.execPath,
      args: [join(ENGINE, 'bin/frameforge.mjs'), 'mcp'],
      cwd: scratch,
      stderr: 'pipe',
    }));
    const call = (name: string, args: Record<string, unknown> = {}) => client.callTool({name, arguments: args}) as Promise<Result>;

    const toolList = (await client.listTools()).tools;
    const toolNames = new Set(toolList.map(tool => tool.name));
    const skillList = JSON.parse(body(await call('read_skill'))) as string[];
    const skillNames = new Set(skillList);

    // Every advertised read_skill name must actually return non-empty content.
    for (const name of skillList) {
      const res = await call('read_skill', {name});
      assert.equal(res.isError, false, `read_skill(${name}) failed: ${body(res)}`);
      assert.ok(body(res).trim().length > 0, `read_skill(${name}) returned empty content`);
    }

    const entries: GuidanceEntry[] = [];
    for (const dir of ['skills', 'agents', 'commands']) {
      for (const file of walkMarkdown(join(ENGINE, dir))) {
        entries.push({source: relative(ENGINE, file), text: readFileSync(file, 'utf8')});
      }
    }
    const prompts = (await client.listPrompts()).prompts;
    const promptNames = new Set(prompts.map(prompt => prompt.name));
    for (const prompt of prompts) {
      const got = await client.getPrompt({name: prompt.name, arguments: {request: 'sample request'}});
      const text = got.messages.map(msg => ('text' in msg.content ? msg.content.text : '')).join('\n');
      entries.push({source: `prompt:${prompt.name}`, text});
    }

    const errors = validateGuidanceTexts(entries, {skillNames, toolNames, promptNames});
    assert.deepEqual(errors, [], `guidance integrity failures:\n${errors.join('\n')}`);

    // Verify font guidance unification: kinetic-type no longer contradicts bespoke.md.
    const kinetic = body(await call('read_skill', {name: 'frameforge-best-practices/kinetic-type'}));
    const bespoke = body(await call('read_skill', {name: 'frameforge-best-practices/bespoke'}));
    assert.doesNotMatch(kinetic, /never a system face/i);
    assert.match(kinetic, /frameforge-best-practices\/bespoke/);
    assert.match(bespoke, /loadFont/);
    assert.match(bespoke, /googleFont/);
  } finally {
    await client.close();
    rmSync(scratch, {recursive: true, force: true});
  }
});

test('guidance validator fails on an unresolved reference, a nonexistent MCP tool, and an unmarked clone-only command', () => {
  const skillNames = new Set(['frameforge-check', 'frameforge-check/review', 'docs/audio-score']);
  const toolNames = new Set(['check', 'read_skill', 'video_frames', 'media_info']);

  const badRefErrors = validateGuidanceTexts(
    [{source: 'synthetic/bad-ref.md', text: 'Follow `frameforge-check/missing` and `../other/SKILL.md` and `docs/missing.md`.'}],
    {skillNames, toolNames},
  );
  assert.ok(badRefErrors.some(e => e.includes('frameforge-check/missing')), `expected missing skill ref error, got: ${badRefErrors.join('; ')}`);
  assert.ok(badRefErrors.some(e => e.includes('../other/SKILL.md')), `expected relative path error, got: ${badRefErrors.join('; ')}`);
  assert.ok(badRefErrors.some(e => e.includes('docs/missing.md')), `expected doc path error, got: ${badRefErrors.join('; ')}`);

  const badToolErrors = validateGuidanceTexts(
    [{source: 'synthetic/bad-tool.md', text: '---\ntools: mcp__plugin_frameforge_frameforge__nonexistent_tool\n---\nCall MCP tool `missing_tool` or `ghost_action`.'}],
    {skillNames, toolNames},
  );
  assert.ok(badToolErrors.some(e => e.includes('nonexistent_tool')), `expected frontmatter tool error, got: ${badToolErrors.join('; ')}`);
  assert.ok(badToolErrors.some(e => e.includes('missing_tool')), `expected MCP tool error, got: ${badToolErrors.join('; ')}`);
  assert.ok(badToolErrors.some(e => e.includes('ghost_action')), `expected snake_case tool error, got: ${badToolErrors.join('; ')}`);

  const unmarkedCloneErrors = validateGuidanceTexts(
    [{source: 'synthetic/unmarked-cli.md', text: 'Run `npx tsc --noEmit` and `npm test` before finishing.'}],
    {skillNames, toolNames},
  );
  assert.ok(unmarkedCloneErrors.length >= 2, `expected unmarked clone-only errors, got: ${unmarkedCloneErrors.join('; ')}`);
});
