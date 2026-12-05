// Checks each snake_case word in single-line backtick spans against live tool names, top-level inputSchema keys, and the allowlist below.
// Checks single-word tool names in explicit MCP slots, plus read_skill names, docs/* preambles, and clone-only markers.
// Outside explicit slots, single-word typos such as filmnew and truncated names that match arguments such as audio_snapshot pass.
// Single-word names in MCP tool table parentheses and names without backticks in fenced code are unchecked.
// An unmarked clone-only command after a comma in the same clause as a clone-only marker can pass.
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

function assertOptionalReferences({source, text}: GuidanceEntry) {
  // Catch accidental required reading. Intentional evasions such as Unicode hyphens or names split across lines are out of scope.
  const lines = text.split(/\r?\n/);
  const lastHeadingOrStep = lines.reduce((last, line, index) => /^ {0,3}(?:#{1,6}|\d+\.)[ \t]/.test(line) ? index : last, -1);
  let optional = false;
  for (const [index, line] of lines.entries()) {
    if (/^ {0,3}#{1,6}[ \t]+Optional references(?:[ \t]+#+)?[ \t]*$/i.test(line)) {
      assert.equal(index, lastHeadingOrStep, `${source}:${index + 1}: Optional references must be the final section`);
      optional = true;
    }
    if (optional && /^-\s/.test(line)) continue;
    for (const [name] of line.matchAll(/\b(?:frameforge-[\w-]+|docs\/[\w.-]+)(?:\/[\w.-]+)*/gi)) {
      if (['frameforge-create', 'frameforge-maker', 'frameforge-reviewer'].includes(name.toLowerCase())) continue;
      assert.fail(`${source}:${index + 1}: ${name} must appear in the optional references list`);
    }
  }
}

const FILM_LOCAL_MD = new Set(['brief.md', 'prompt.md', 'CREDITS.md', 'README.md']);
const NON_SKILL_FRAMEFORGE_IDS = new Set([
  'frameforge-local',
  'frameforge-maker',
  'frameforge-reviewer',
  'frameforge-mcp',
]);
const MCP_TOOL_PREFIX = 'mcp__plugin_frameforge_frameforge__';
const SNAKE_CASE_WORD = /\b[a-z][a-z0-9]*_[a-z0-9_]+\b/g;
const NON_TOOL_IDENTIFIERS = new Set([
  // MCP workflow prompt IDs and a Codex MCP config key.
  'make_explainer', 'make_motion_film', 'tool_timeout_sec',
  // Engine dependency directory.
  'node_modules',
  // Map data properties and example Poly Haven asset IDs.
  'adm0_a3', 'iso_a2', 'iso_a3', 'name_ko', 'name_long',
  'ceramic_vase_01', 'horse_statue_01', 'marble_bust_01', 'rubber_duck_toy', 'vintage_pocket_watch',
  // Blender helpers and properties referenced by the 3D guide.
  'camera_pose', 'subject_pose', 'sweep_level', 'material_index', 'taa_render_samples',
  'compositing_node_group', 'import_scene', 'node_tree', 'read_factory_settings', 'use_adaptive_sampling',
  'use_animated_seed', 'use_empty', 'use_stamp_',
  // Python module names included in the Blender render's manifest hash.
  'blender_builtins', 'blender_looks', 'blender_scene', 'blender_studio',
  // GLSL uniforms in the generative recipes and shader API.
  'u_accent', 'u_beat', 'u_cell', 'u_cells', 'u_center', 'u_dilate', 'u_flare', 'u_flow',
  'u_frame', 'u_ink', 'u_light', 'u_mix', 'u_orbit', 'u_paper', 'u_resolution', 'u_rings',
  'u_seed', 'u_shape', 'u_slices', 'u_soft', 'u_speed', 'u_spin', 'u_style', 'u_tilt', 'u_time', 'u_zoom', 'u_c', 'u_x',
  // FFmpeg option and loudnorm filter parameter in audio-score examples.
  'map_metadata', 'print_format',
  // Fields printed by score-report.py.
  'crest_db', 'dip_db', 'loudest_second', 'over_before_db', 'over_rest_db', 'peak_db', 'peak_dbfs',
  'pre_gap_ms', 'rms_db', 'rms_follows_energy', 'rms_per_second', 'transient_db',
  // Finding codes reported by caption/render, seam, and narration checks.
  'contrast_low', 'corner_hud', 'element_cropped', 'subject_overlaps_text', 'text_overlap',
  'seam_axis_swap', 'seam_dead_beat', 'seam_mirrored_vector', 'seam_no_motion_data', 'seam_pingpong',
  'seam_speed_mismatch', 'seam_unmeasured',
  'embed_adjacent', 'line_empty', 'line_overlap', 'line_past_end', 'line_too_fast', 'scene_inside_line', 'voice_missing',
]);
const CLONE_ONLY_COMMANDS: {pattern: RegExp; label: string; flag?: string}[] = [
  {pattern: /\bnpx\s+tsc\b/g, label: 'npx tsc'},
  {pattern: /\bnpm\s+test\b/g, label: 'npm test'},
  {pattern: /\bnpx\s+tsx\s+--test\b/g, label: 'npx tsx --test'},
  {pattern: /\bscore-report\.py\b/g, label: 'score-report.py'},
  {pattern: /\bsnapshot-diff\.mjs\b/g, label: 'snapshot-diff.mjs'},
  {pattern: /\bnpm\s+run\s+beats\b/g, label: 'npm run beats'},
  {pattern: /\bnpm\s+run\s+geo\b/g, label: 'npm run geo'},
  {pattern: /\bgeo\.py\s+--self-check\b/g, label: 'geo.py --self-check'},
  {pattern: /\bblender\.py\s+--self-check\b/g, label: 'blender.py --self-check'},
  {pattern: /\bmodels\.py\s+--self-check\b/g, label: 'models.py --self-check'},
  {pattern: /\bvoice\.py\s+--self-check\b/g, label: 'voice.py --self-check'},
  {pattern: /\bnpm\s+run\s+skill:install\b/g, label: 'npm run skill:install'},
  {pattern: /(?<![a-zA-Z0-9-])--inspect\b/g, label: '--inspect', flag: '--inspect'},
  {pattern: /(?<![a-zA-Z0-9-])--review\b/g, label: '--review', flag: '--review'},
  {pattern: /(?<![a-zA-Z0-9-])--pipe\b/g, label: '--pipe', flag: '--pipe'},
  {pattern: /(?<![a-zA-Z0-9-])--force\b/g, label: '--force', flag: '--force'},
  {pattern: /(?<![a-zA-Z0-9-])--hold\b/g, label: '--hold', flag: '--hold'},
  {pattern: /(?<![a-zA-Z0-9-])--scenes\b/g, label: '--scenes', flag: '--scenes'},
  {pattern: /(?<![a-zA-Z0-9-])--window\b/g, label: '--window', flag: '--window'},
];
const CLONE_ONLY_MARKER = /\b(?:repository-clone-only|clone-only)\b/i;

/** Splits one prose line into sentence/semicolon clauses outside backticks so clone-only markers must attach to the command's own clause. */
function splitClauses(line: string): {start: number; end: number; text: string}[] {
  const out: {start: number; end: number; text: string}[] = [];
  let inCode = false;
  let start = 0;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]!;
    if (ch === '`') {
      inCode = !inCode;
      continue;
    }
    if (inCode) continue;
    const next = line[i + 1] ?? '';
    if (ch === ';') {
      out.push({start, end: i + 1, text: line.slice(start, i + 1)});
      start = i + 1;
      continue;
    }
    if ((ch === '.' || ch === '?' || ch === '!') && (next === '' || /\s/.test(next))) {
      // Do not split on numbered list markers ("1. ") or abbreviations ("e.g.", "i.e.").
      const before = line.slice(start, i);
      if (/^\s*\d+$/.test(before) || /\b(?:e\.g|i\.e)$/i.test(before)) continue;
      out.push({start, end: i + 1, text: line.slice(start, i + 1)});
      start = i + 1;
    }
  }
  if (start < line.length) out.push({start, end: line.length, text: line.slice(start)});
  return out;
}

/** Extracts backticked lowercase tool names from a list fragment (skipping parenthetical option lists like `(with optional ...)`). */
function extractBacktickedTools(fragment: string): string[] {
  const stripped = fragment.replace(/\([^)]*\)/g, ' ');
  const found: string[] = [];
  for (const m of stripped.matchAll(/`([a-z][a-z0-9_]*)`/g)) {
    found.push(m[1]!);
  }
  return found;
}

/** Validates skills, references, prompts, agents, and commands against live `read_skill` names and MCP `tools/list`. */
export function validateGuidanceTexts(
  entries: GuidanceEntry[],
  {skillNames, toolNames, argumentNames = new Set<string>(), promptNames = new Set<string>()}: {
    skillNames: ReadonlySet<string>;
    toolNames: ReadonlySet<string>;
    argumentNames?: ReadonlySet<string>;
    promptNames?: ReadonlySet<string>;
  },
): string[] {
  const errors: string[] = [];
  for (const {source, text} of entries) {
    const lines = text.split('\n');
    for (const [index, line] of lines.entries()) {
      for (const [, , span] of line.matchAll(/(?<!`)(`+)(.*?)(?<!`)\1(?!`)/g)) {
        for (const [name] of span.matchAll(SNAKE_CASE_WORD)) {
          if (name.startsWith(MCP_TOOL_PREFIX)) {
            const tool = name.slice(MCP_TOOL_PREFIX.length);
            if (!toolNames.has(tool)) errors.push(`${source}:${index + 1}: MCP tool "${tool}" is not in tools/list`);
          } else if (!toolNames.has(name) && !argumentNames.has(name) && !NON_TOOL_IDENTIFIERS.has(name)) {
            errors.push(`${source}:${index + 1}: unknown snake_case identifier "${name}" (not an MCP tool, argument, or allowlisted term). If this is a legitimate non-tool, non-argument term, add it to NON_TOOL_IDENTIFIERS in this test with a comment explaining why.`);
          }
        }
      }
    }
    // Strip YAML frontmatter when checking body lines, while still checking frontmatter `tools:` separately.
    const fm = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(text);
    if (fm) {
      const toolsLine = /^tools:\s*(.+)$/m.exec(fm[1]);
      if (toolsLine) {
        const lineNumber = fm[1].slice(0, toolsLine.index).split('\n').length + 1;
        for (const raw of toolsLine[1].split(',').map(item => item.trim()).filter(Boolean)) {
          if (raw.startsWith(MCP_TOOL_PREFIX)) {
            const tool = raw.slice(MCP_TOOL_PREFIX.length);
            if (!toolNames.has(tool)) errors.push(`${source}:${lineNumber}: frontmatter MCP tool "${tool}" not in tools/list`);
          }
        }
      }
    }
    const bodyStart = fm ? fm[1].split('\n').length + 2 : 0;
    let inFence = false;
    let fenceIntro = '';
    let mcpToolColIndex = -1;

    for (let idx = bodyStart; idx < lines.length; idx++) {
      const line = lines[idx]!;
      const loc = `${source}:${idx + 1}`;

      if (/^\s*```/.test(line)) {
        inFence = !inFence;
        continue;
      }

      const trimmed = line.trim();
      const isTableRow = !inFence && trimmed.startsWith('|') && trimmed.endsWith('|');
      if (isTableRow) {
        const cells = trimmed.slice(1, -1).split('|').map(c => c.trim());
        if (cells.every(c => /^[-:\s]+$/.test(c))) continue;
        const mcpCol = cells.findIndex(c => /^MCP\s+tool$/i.test(c));
        if (mcpCol >= 0) {
          mcpToolColIndex = mcpCol;
          continue;
        }
      } else {
        mcpToolColIndex = -1;
      }

      // Every explicitly marked MCP tool (prefix, MCP tool/도구 label, on-MCP-host slot, table column, or prompt step) must exist in `tools/list`.
      if (!inFence) {
        const checkTool = (name: string, kind: string) => {
          if (!toolNames.has(name) && !promptNames.has(name)) {
            errors.push(`${loc}: ${kind} "${name}" is not in tools/list`);
          }
        };
        for (const m of line.matchAll(/mcp__plugin_frameforge_frameforge__([a-z0-9_]+)/g)) {
          if (!toolNames.has(m[1]!)) errors.push(`${loc}: MCP tool "${m[1]}" is not in tools/list`);
        }
        for (const m of line.matchAll(/\bMCP(?:\s+(?:tools?|도구(?:로|인)?)(?:\s+|:\s*)|:\s*)((?:`[a-z][a-z0-9_]*`(?:\s*(?:,|\/|\band\b|\bor\b)\s*)?)+)/g)) {
          for (const name of extractBacktickedTools(m[1]!)) checkTool(name, 'MCP tool');
        }
        // Catch "`tool` MCP tool" / "`tool` MCP 도구" (excluding explicit negations like "no MCP `geo` tool" and "`frameforge` MCP tool `read_skill`").
        for (const m of line.matchAll(/`([a-z][a-z0-9_]*)`\s+MCP\s+(?:tool\b|도구)/g)) {
          const at = m.index ?? 0;
          const before = line.slice(Math.max(0, at - 24), at);
          const after = line.slice(at + m[0].length);
          if (/\b(?:no|not\s+an?|without\s+(?:an?\s+)?)\s*(?:MCP\s+)?$/i.test(before)) continue;
          if (/^(?:로|인)?(?:\s+|:\s*)`[a-z][a-z0-9_]*`/.test(after)) continue;
          checkTool(m[1]!, 'MCP tool');
        }
        // Catch "`tool` ... on MCP hosts" (single or slash/comma-separated tools; skip sub-action arg like "`film_files` `delete` on MCP hosts").
        for (const m of line.matchAll(/((?:`[a-z][a-z0-9_]*`(?:\s*(?:,|\/|\band\b|\bor\b)\s*)?)+)(?:\s+with\b[^,;.)]*)?\s+on\s+MCP(?:-only)?\s+hosts?\b/g)) {
          const before = line.slice(0, m.index ?? 0);
          if (/`[a-z][a-z0-9_]*`\s+$/.test(before)) continue;
          for (const name of extractBacktickedTools(m[1]!)) checkTool(name, 'MCP-host tool');
        }
        // Catch "On MCP hosts, use/call/run/invoke `tool`..."
        for (const m of line.matchAll(/\b[Oo]n\s+MCP(?:-only)?\s+hosts?[,:]?\s+(?:use|call|run|invoke)\s+((?:`[a-z][a-z0-9_]*`(?:\s*\([^)]*\))?(?:\s*(?:,|\/|\band\b|\bor\b)\s*)?)+)/g)) {
          for (const name of extractBacktickedTools(m[1]!)) checkTool(name, 'MCP-host tool');
        }
        // Catch tools named in the "MCP tool" column of command tables.
        if (isTableRow && mcpToolColIndex >= 0) {
          const cells = trimmed.slice(1, -1).split('|').map(c => c.trim());
          const cell = cells[mcpToolColIndex] ?? '';
          for (const name of extractBacktickedTools(cell)) checkTool(name, 'Commands table MCP tool');
        }
        // Catch tool names invoked in MCP prompt workflow steps.
        if (source.startsWith('prompt:') && /^\d+\.\s/.test(trimmed)) {
          for (const [, name] of line.matchAll(/\b(?:[Rr]un|[Cc]all|[Ii]nvoke)\s+`?([a-z][a-z0-9_]*)`?/g)) {
            if (!argumentNames.has(name)) checkTool(name, 'prompt step MCP tool');
          }
          for (const [name] of line.matchAll(SNAKE_CASE_WORD)) {
            if (!argumentNames.has(name)) checkTool(name, 'prompt step MCP tool');
          }
        }
      }

      // The MCP preamble covers repository paths and clone-only commands in served engine docs.
      if (source.startsWith('docs/')) continue;

      // Disallow relative/file-path references and markdown file links to skills or repo docs.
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

      // Every read_skill id (explicit or backticked) must resolve in `skillNames`.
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

      // Every clone-only CLI command or flag must carry a clone-only marker on its own command/clause (not merely earlier on the same line).
      if (inFence) {
        for (const {pattern, label, flag} of CLONE_ONLY_COMMANDS) {
          pattern.lastIndex = 0;
          for (const _m of line.matchAll(pattern)) {
            const hasMarker = CLONE_ONLY_MARKER.test(fenceIntro) && (!flag || fenceIntro.includes(flag));
            if (!hasMarker) {
              errors.push(`${loc}: fenced clone-only command/flag "${label}" lacks a repository-clone-only marker in its introducing line`);
            }
          }
        }
      } else if (isTableRow) {
        const cells = trimmed.slice(1, -1).split('|').map(c => c.trim());
        const mcpCell = mcpToolColIndex >= 0 ? (cells[mcpToolColIndex] ?? '') : cells[cells.length - 1] ?? '';
        for (const {pattern, label, flag} of CLONE_ONLY_COMMANDS) {
          pattern.lastIndex = 0;
          for (const _m of line.matchAll(pattern)) {
            const rowCloneOnly = /^\s*repository-clone-only\b/i.test(mcpCell) || /^\s*clone-only\b/i.test(mcpCell);
            const flagMarked = flag ? (CLONE_ONLY_MARKER.test(mcpCell) && mcpCell.includes(flag)) : CLONE_ONLY_MARKER.test(mcpCell);
            if (!rowCloneOnly && !flagMarked) {
              errors.push(`${loc}: table clone-only command/flag "${label}" lacks repository-clone-only marker in MCP column`);
            }
          }
        }
      } else {
        const clauses = splitClauses(line);
        for (const {pattern, label} of CLONE_ONLY_COMMANDS) {
          pattern.lastIndex = 0;
          for (const m of line.matchAll(pattern)) {
            const at = m.index ?? 0;
            const clause = clauses.find(c => at >= c.start && at < c.end)?.text ?? line;
            if (!CLONE_ONLY_MARKER.test(clause)) {
              errors.push(`${loc}: clone-only command/flag "${label}" lacks repository-clone-only marker in its clause`);
            }
          }
        }
      }

      if (!inFence && trimmed.length > 0) fenceIntro = line;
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
    const argumentNames = new Set(toolList.flatMap(tool => Object.keys(tool.inputSchema.properties ?? {})));
    const skillList = JSON.parse(body(await call('read_skill'))) as string[];
    const skillNames = new Set(skillList);

    // Every advertised read_skill name must return non-empty content; docs/* entries must carry the MCP-host preamble once, while skills/refs do not.
    const docNames = skillList.filter(name => name.startsWith('docs/'));
    assert.ok(docNames.length >= 13, `expected at least 13 docs/* entries, got ${docNames.length}`);
    const entries: GuidanceEntry[] = [];
    for (const name of skillList) {
      const res = await call('read_skill', {name});
      assert.equal(res.isError, false, `read_skill(${name}) failed: ${body(res)}`);
      const text = body(res);
      assert.ok(text.trim().length > 0, `read_skill(${name}) returned empty content`);
      if (name.startsWith('docs/')) {
        entries.push({source: name, text});
        assert.match(text, /^> \*\*Note for MCP-only hosts:\*\*/);
        assert.match(text.split('\n')[0]!, /repository-clone/i);
        assert.match(text.split('\n')[0]!, /frameforge-best-practices/);
        assert.match(text.split('\n')[0]!, /read_skill/);
        assert.equal(text.match(/> \*\*Note for MCP-only hosts:\*\*/g)?.length, 1, `preamble must appear once in ${name}`);
      } else {
        assert.doesNotMatch(text, /^> \*\*Note for MCP-only hosts:\*\*/, `non-doc ${name} must not carry the docs preamble`);
      }
    }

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

    // Count all shipped entry points together, excluding the caller's request.
    const production = entries.filter(({source}) => source.startsWith('prompt:make_') || [
      'commands/make.md', 'agents/frameforge-maker.md', 'agents/frameforge-reviewer.md', 'skills/frameforge-create/SKILL.md',
    ].includes(source));
    assert.equal(production.length, 6);
    const lengths = production.map(entry => {
      const text = entry.text.replace('sample request', '');
      assertOptionalReferences({...entry, text});
      return [entry.source, [...text].length] as const;
    });
    const total = lengths.reduce((sum, [, length]) => sum + length, 0);
    assert.ok(total <= 8000, `Mandatory film workflow totals ${total} characters: ${JSON.stringify(lengths)}`);
    console.log(`Film workflow: ${total} characters ${JSON.stringify(Object.fromEntries(lengths))}`);

    const errors = validateGuidanceTexts(entries, {skillNames, toolNames, argumentNames, promptNames});
    assert.deepEqual(errors, [], `guidance integrity failures:\n${errors.join('\n')}`);

    // Verify font guidance unification and factual accuracy against engine behavior.
    const kinetic = body(await call('read_skill', {name: 'frameforge-best-practices/kinetic-type'}));
    const bespoke = body(await call('read_skill', {name: 'frameforge-best-practices/bespoke'}));
    const bestPractices = body(await call('read_skill', {name: 'frameforge-best-practices'}));
    const samplesRules = body(await call('read_skill', {name: 'docs/samples-rules'}));
    const motionGraphics = body(await call('read_skill', {name: 'docs/motion-graphics'}));
    const productExplainer = body(await call('read_skill', {name: 'docs/product-explainer'}));
    assert.doesNotMatch(kinetic, /never a system face/i);
    assert.doesNotMatch(kinetic, /for DOM and canvas alike/i);
    assert.match(kinetic, /frameforge-best-practices\/bespoke/);
    assert.match(bespoke, /loadFont/);
    assert.match(bespoke, /googleFont/);
    assert.match(bespoke, /public\/fonts\/line-seed\//);
    assert.match(bespoke, /cannot serve custom font files/i);
    assert.match(bespoke, /does not await `loadFont\(\)`/);
    assert.match(samplesRules, /frameforge-best-practices\/bespoke/);
    assert.match(motionGraphics, /frameforge-best-practices\/bespoke/);
    assert.doesNotMatch(motionGraphics, /Google Fonts에서 두 가족까지/);
    assert.doesNotMatch(motionGraphics, /docs\/guides\/assets\.md` 3절/);
    assert.match(productExplainer, /frameforge-best-practices\/bespoke/);
    // Verify selective-reading rule is preserved (not inverted to "read every referenced").
    assert.match(bestPractices, /Read only the reference file your step needs\./);
    assert.doesNotMatch(bestPractices, /read every referenced/i);
  } finally {
    await client.close();
    rmSync(scratch, {recursive: true, force: true});
  }
});

const workflowMutations = {
  A: 'read `frameforge-motion`',
  B: 'call read_skill frameforge-best-practices',
  C: 'read the frameforge-motion skill in full and follow it',
  D: 'read docs/guides/motion-graphics.md in full',
  E: 'use read_skill with name "frameforge-motion/visual-development"',
  F: 'read the Frameforge-Motion skill in full and follow it',
};

for (const [id, text] of Object.entries(workflowMutations)) {
  test(`film workflow rejects mutation ${id}`, () => {
    assert.throws(() => assertOptionalReferences({source: id, text}), /must appear in the optional references list/);
  });
}

test('film workflow only allows optional references in list items under their heading', () => {
  const text = 'Read Frameforge-Create.\n## Optional references\n- frameforge-motion\n- docs/audio-score';
  assert.doesNotThrow(() => assertOptionalReferences({source: 'valid', text}));
  assert.throws(() => assertOptionalReferences({source: 'after list', text: `${text}\n## Next step\n- Read frameforge-motion`}), /Optional references must be the final section/);
  assert.throws(() => assertOptionalReferences({source: 'duplicate heading', text: `## Optional references\n## Workflow\n${text}`}), /Optional references must be the final section/);
  assert.throws(() => assertOptionalReferences({source: 'before steps', text: `${text}\n1. Make the film.`}), /Optional references must be the final section/);
  assert.throws(() => assertOptionalReferences({source: 'prose', text: `${text}\nRead docs/audio-score`}), /must appear in the optional references list/);
});

test('guidance validator fails on unresolved refs, nonexistent single-word or snake_case tools, same-line clone-only loopholes, and unmarked clone-only flags', () => {
  const skillNames = new Set(['frameforge-check', 'frameforge-check/review', 'docs/audio-score']);
  const toolNames = new Set(['check', 'read_skill', 'video_frames', 'media_info', 'render', 'lint']);

  const badRefErrors = validateGuidanceTexts(
    [{source: 'synthetic/bad-ref.md', text: 'Follow `frameforge-check/missing` and `../other/SKILL.md` and `docs/missing.md`.'}],
    {skillNames, toolNames},
  );
  assert.ok(badRefErrors.some(e => e.includes('frameforge-check/missing')), `expected missing skill ref error, got: ${badRefErrors.join('; ')}`);
  assert.ok(badRefErrors.some(e => e.includes('../other/SKILL.md')), `expected relative path error, got: ${badRefErrors.join('; ')}`);
  assert.ok(badRefErrors.some(e => e.includes('docs/missing.md')), `expected doc path error, got: ${badRefErrors.join('; ')}`);

  const badToolErrors = validateGuidanceTexts(
    [{source: 'synthetic/bad-tool.md', text: '---\ntools: mcp__plugin_frameforge_frameforge__nonexistent_tool\n---\nCall MCP tool `missing_tool` or `ghost_action`.\nRun `bogustool` on MCP hosts.\nOn MCP hosts, use `fakeone`.\n| Do | `cli` | `phantom` |\n'}],
    {skillNames, toolNames},
  );
  assert.ok(badToolErrors.some(e => e.includes('nonexistent_tool')), `expected frontmatter tool error, got: ${badToolErrors.join('; ')}`);
  assert.ok(badToolErrors.some(e => e.includes('missing_tool')), `expected MCP tool error, got: ${badToolErrors.join('; ')}`);
  assert.ok(badToolErrors.some(e => e.includes('ghost_action')), `expected snake_case tool error, got: ${badToolErrors.join('; ')}`);
  assert.ok(badToolErrors.some(e => e.includes('bogustool')), `expected single-word tool error, got: ${badToolErrors.join('; ')}`);
  assert.ok(badToolErrors.some(e => e.includes('fakeone')), `expected MCP-host tool error, got: ${badToolErrors.join('; ')}`);

  // Same-line "on a repository clone" earlier on the line must NOT excuse unmarked `npx tsc` / `npm test` in the next sentence.
  const sameLineLoopholeErrors = validateGuidanceTexts(
    [{source: 'synthetic/same-line.md', text: '2. Run determinism lint (`lint` on MCP hosts; `npm run lint:video -- <entry.tsx>` on a repository clone). Type checking (`npx tsc --noEmit`) and engine tests (`npm test`) are local: skip them.'}],
    {skillNames, toolNames},
  );
  assert.ok(sameLineLoopholeErrors.some(e => e.includes('npx tsc')), `expected npx tsc error, got: ${sameLineLoopholeErrors.join('; ')}`);
  assert.ok(sameLineLoopholeErrors.some(e => e.includes('npm test')), `expected npm test error, got: ${sameLineLoopholeErrors.join('; ')}`);

  // Unmarked clone-only CLI flags (--pipe, --force, --hold, --scenes, --window) must fail even when another part of the line says "repository clone".
  const flagErrors = validateGuidanceTexts(
    [{source: 'synthetic/flags.md', text: 'From a repository clone: `npm run render` (`--pipe` is local).\nUse `--force`, `--hold 0`, `--scenes 0,30`, and `--window 12`.'}],
    {skillNames, toolNames},
  );
  for (const flag of ['--pipe', '--force', '--hold', '--scenes', '--window']) {
    assert.ok(flagErrors.some(e => e.includes(flag)), `expected unmarked ${flag} error, got: ${flagErrors.join('; ')}`);
  }

  // Table row with bogus tool in MCP tool column must fail.
  const tableErrors = validateGuidanceTexts(
    [{source: 'synthetic/table.md', text: '| Need | CLI (repository clone) | MCP tool |\n| --- | --- | --- |\n| X | `npm run foo` | `bogustabletool` |\n'}],
    {skillNames, toolNames},
  );
  assert.ok(tableErrors.some(e => e.includes('bogustabletool')), `expected table MCP tool error, got: ${tableErrors.join('; ')}`);

  // Korean "MCP 도구" label and bogus prompt-step tools must fail.
  const labelAndPromptErrors = validateGuidanceTexts(
    [
      {source: 'synthetic/ko.md', text: 'MCP 도구 `bogus_ko` 또는 `ghost_ko` MCP 도구를 호출한다.'},
      {source: 'synthetic/labels.md', text: 'MCP tools: `fakecolon`\nMCP 도구로 `fakeparticle`를 실행하고 MCP 도구인 `fakepredicate`를 호출한다.'},
      {source: 'prompt:sample', text: '1. Run bogus_step and call ghostcmd.\n'},
    ],
    {skillNames, toolNames},
  );
  assert.ok(labelAndPromptErrors.some(e => e.includes('bogus_ko')), `expected Korean MCP 도구 error, got: ${labelAndPromptErrors.join('; ')}`);
  assert.ok(labelAndPromptErrors.some(e => e.includes('ghost_ko')), `expected trailing Korean MCP 도구 error, got: ${labelAndPromptErrors.join('; ')}`);
  for (const name of ['fakecolon', 'fakeparticle', 'fakepredicate']) {
    assert.ok(labelAndPromptErrors.some(e => e.includes(`MCP tool "${name}"`)), `expected explicit label error for ${name}`);
  }
  assert.ok(labelAndPromptErrors.some(e => e.includes('bogus_step')), `expected prompt step snake_case error, got: ${labelAndPromptErrors.join('; ')}`);
  assert.ok(labelAndPromptErrors.some(e => e.includes('ghostcmd')), `expected prompt step verb error, got: ${labelAndPromptErrors.join('; ')}`);

  const identifierErrors = validateGuidanceTexts(
    [
      {source: 'docs/synthetic', text: 'Use `video_frames sample_arg`; reports use `line_overlap`.\nInspect with ``missing_frames() wrong_arg``.'},
      {source: 'prompt:sample', text: '1. Call video_frames with sample_arg.\n2. Run `sample_arg` through the workflow.'},
    ],
    {skillNames, toolNames, argumentNames: new Set(['sample_arg'])},
  );
  assert.deepEqual(identifierErrors, [
    'docs/synthetic:2: unknown snake_case identifier "missing_frames" (not an MCP tool, argument, or allowlisted term). If this is a legitimate non-tool, non-argument term, add it to NON_TOOL_IDENTIFIERS in this test with a comment explaining why.',
    'docs/synthetic:2: unknown snake_case identifier "wrong_arg" (not an MCP tool, argument, or allowlisted term). If this is a legitimate non-tool, non-argument term, add it to NON_TOOL_IDENTIFIERS in this test with a comment explaining why.',
  ]);

  // Normal prose citing engine JS helpers or CLI binaries must pass (no false positives).
  const proseErrors = validateGuidanceTexts(
    [
      {source: 'synthetic/prose.md', text: 'Call `interpolate` or `spring` with the current frame.\nOn a repository clone, run `ffmpeg` to inspect streams.\n'},
      {source: 'synthetic/labels.md', text: 'Use the `frameforge` MCP tool: `check`. `frameforge` MCP 도구인 `check`를 실행한다.'},
    ],
    {skillNames, toolNames},
  );
  assert.deepEqual(proseErrors, [], `expected legitimate prose to pass, got: ${proseErrors.join('; ')}`);
});
