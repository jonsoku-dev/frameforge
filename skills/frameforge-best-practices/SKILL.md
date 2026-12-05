---
name: frameforge-best-practices
description: Make deterministic motion-graphics and explainer videos with the Frameforge engine (React frame functions, bespoke WebGL, canvas and three.js rendering, generated music, motion-derived sound effects, a deterministic renderer and checks). Use when the user asks for a video, spot, ad, intro, explainer, reel, ident or caption film, or asks to render, check, fix or tune one. Works the same in Claude Code, Codex, Cursor and Grok Build.
---


# Frameforge best practices

Motion-graphics films (showreel, ident, launch, promo, "show off") follow `frameforge-motion` only; the rules below are for explainers, process, caption, chart and data films.

The task skills (`frameforge-create`, `frameforge-assets`, `frameforge-render`, `frameforge-studio`, `frameforge-check`) and the lever skills (`frameforge-blocks`, `frameforge-voice`, `frameforge-3d`, `frameforge-generative`) provide workflows and references. Read only the reference file your step needs. On a repository clone, the repository root is two folders above this file (it holds `package.json` with `"name": "frameforge-local"`) and every repository path below is relative to it. On MCP-only hosts, when you read a referenced skill, reference, or doc, call `read_skill` with its name and use the MCP tools listed below; skip steps marked repository-clone-only and report that they were skipped.

## The one workflow

1. **Plan** → for a new film write `examples/samples/<slug>/prompt.md` from the request and gaps in `brief.md`; for a revision preserve the existing plan and update only what is needed. The template covers: Inputs, Direction (a `Concept:` paragraph first: the single idea, its world, one recurring hero, a palette derived from the concept, the signature moves and the code that makes each, how motion enacts each line of copy; then a `Banned:` line), Structure (BPM, bars, one row per beat or bar in absolute frames), Build (the rendering plan: layers, techniques, camera, fonts), Second pass, Gotchas. Show the Structure table before code. Rules: `docs/samples-rules` (read via `read_skill`) is binding. Template: created by `film_new` on MCP hosts (or `examples/samples/_template/` on a clone). Nothing in this repository's docs or examples is a scene, palette or line to reuse: if the scene list could be pasted into another prompt's film unchanged, start again.
2. **Build, by film kind** →
   - Motion graphics (showreel, reel, ident, launch, promo, brand film, "show off"): follow `frameforge-motion`. Choose typography, media and rendering techniques for the concept; helpers and contracts are in `frameforge-best-practices/bespoke`.
   - Explainer, process, captions, charts, data, or a calm film the request asks for: the utilities appendix (`frameforge-best-practices/utilities`: blocks, the motif kit and `assets.json`, shader presets, generative backgrounds, post effects, narration, a rendered 3D hero). Select assets for their expressive fit and rights, then inspect their actual integration; details in `frameforge-best-practices/assets`.
3. **Motion** → for a new film, write `Spot.tsx` as a pure function of `useCurrentFrame()`. For a revision, make only the needed changes to existing relevant files instead of replacing `Spot.tsx` by default. Match motion, cuts and settled reading time to the brief. Plan what each shot adds, where attention moves, and how the ending serves the message. Use `frameforge-best-practices/seams` and a music grid when they serve the edit. Keep readable words whole and in contrast; mark DOM subjects `data-subject` when useful. Frame-check measures holds, sparse frames and end motion against fixed thresholds; review each result against the intended shot and report any conflict without changing the diagnostic result.
   **Second pass** → within the authorized scope, inspect relevant states and the last requested frame. Before rendering a contact sheet (`contact_sheet`) or still (`still`), check whether asset generation, network requests or other out-of-range effects are permitted; frame selection alone does not prevent them. If this route is not allowed or cannot be assessed, use an authorized observation method (`video_frames`, `media_info` on an existing saved MP4) or mark affected observations NOT VERIFIED. Critique the scene purposes and revise weak compositions, actions or timing; inspect the revision with an authorized method.
4. **Sound** → follow the sound step in `frameforge-create`. For narration, see `frameforge-voice` and `frameforge-best-practices/captions`.
5. **Check** → after the second pass, inspect authorized check frames using a permitted method; run determinism lint (`lint` on MCP hosts; CLI: `npm run lint:video -- examples/samples/<slug>/entry.tsx`); on a repository clone also run `npx tsc --noEmit` and `npm test` (repository-clone-only: skip on MCP-only hosts and report them as skipped / `NOT VERIFIED`); then check the render's possible effects and authorization before rendering the requested range, or the whole film if authorized (`render`), and run `check` with the MP4 path and slug (CLI: `node bin/frameforge.mjs check renders/samples/<slug>.mp4 --film <slug>`: frame-check, flash-check, seam-check on the render's `.motion.json`, narration-check when the film speaks, and expected audio presence). For a film without narration, `narration-check` returns `SKIP` (not applicable), which keeps `pass` `false`; inspect `noFailures` and each returned row. A partial render does not establish whole-film status. Report each must and forbid clause as MET, UNMET or NOT VERIFIED with evidence and repeat every Gap. Preserve the actual technical check statuses. When available, review the authorized final output at playback speed and listen to the mix; a sheet and measurements do not establish playback or listening. See `frameforge-best-practices/checks` and `frameforge-check/review`.
6. **Studio** → `studio_start` / `studio_stop` on MCP hosts (CLI: `VIDEO_ENTRY=examples/samples/index.tsx npm run dev`, port 4317) shows every registered composition with the process log, tuning variables and renders. On a repository clone, register new films in `examples/samples/index.tsx` (`film_new` registers external projects automatically).

## Hard rules

- Deterministic frames only: no `Math.random`, wall clock, timers, CSS animations, no state carried between paints. Use `random(seed)`, `rng(seed)` streams and `noise2D/3D/4D` (`frameforge-best-practices/bespoke`).
- Copy in the brief's language; fictional brands with plausible, specific names (never "Client A"); sample numbers labelled once, small, in the film's language ("Sample data", "サンプルデータ", "샘플 데이터"; blocks pick the word from `lang` or their copy); real screens only in explainers, unmodified, with trademark notes in `prompt.md`.
- No shared audio or asset files committed: everything under `public/audio/generated/` and `public/assets/generated/` is produced on demand from the specs.
- Never show text in a garbled intermediate state while it is read: whole glyphs, no scramble, no half-erased swap. Fast glyph motion on the way in or out (a slam, a scatter) is motion, not a read.
- Keep required text readable and above decoration. Avoid unnecessary technique labels and corner HUD (the audit reports `corner_hud` unless the film opts in with `data-hud="allow"` and a reason). Inspect canvas and shader text using an authorized observation method because it is not in the render audit; report it NOT VERIFIED if no suitable method is available. Choose typography and visual sources for the brief and document rights and substitutions.
- Write what you did not verify in `prompt.md` and in your report. Keep the request verbatim and record gaps in `brief.md`.

## Commands

| Need | CLI (repository clone) | MCP tool |
| --- | --- | --- |
| Assets for one film | `npm run art -- examples/samples/<slug>/assets.json` | `art` |
| Render | `npm run render -- <entry.tsx> <Id> <out.mp4> [--frames 30,60] [--concurrency 3] [--frame-range a-b] [--pipe] [--check-idempotent]` | `render` (`--pipe` is repository-clone-only) |
| Contact sheet / still | `npm run render -- <entry.tsx> <Id> <sheet.png> --frames 30,120,240` | `contact_sheet` / `still` |
| Lint | `npm run lint:video -- <entry.tsx>` | `lint` |
| Composition check | `npm run frame-check -- <out.mp4>` | `check` (`--hold` flag is repository-clone-only) |
| Flash check | `node scripts/flash-check.mjs <out.mp4>` | `check` |
| Compare two renders | `node scripts/snapshot-diff.mjs --against old.mp4 new.mp4 [--threshold 40]` | repository-clone-only (skip on MCP-only hosts and report as skipped) |
| Voice for a narrated film | `npm run voice -- examples/samples/<slug>/narration.json` then `npm run narration-check -- examples/samples/<slug> --prompt examples/samples/<slug>/prompt.md` | `voice`, `check` |
| Seams of a render | `npm run seam-check -- renders/samples/<slug>.mp4.motion.json --prompt examples/samples/<slug>/prompt.md` | `check` (`--scenes`/`--window` flags are repository-clone-only) |
| 3D shots and CC0 models | `npm run blender -- examples/samples/<slug>/3d.json [--frames 0-1]`, `npm run models -- examples/samples/<slug>/models.json` | `blender`, `models` |
| Every check in one table | `node bin/frameforge.mjs check <out.mp4> --film <slug>` | `check` |
| Saved MP4 frames / streams & audio loudness | `ffprobe` / `ffmpeg` on a clone | `video_frames`, `media_info` |
| Other containers | `npm run render -- <entry.tsx> <Id> out.webm\|out.mov\|out.gif\|frames/ [--transparent] [--scale 2] [--crf 18]` | repository-clone-only (skip on MCP-only hosts and report as skipped) |
| Link the skills into agent folders | `npm run skill:install` | repository-clone-only (skip on MCP-only hosts and report as skipped) |
