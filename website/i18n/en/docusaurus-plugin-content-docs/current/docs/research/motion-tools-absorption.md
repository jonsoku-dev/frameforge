# Absorption report of five motion graphics agent tools (2026-10-24) {#모션그래픽-에이전트-도구-다섯-가지의-흡수-보고-2026-10-24}

User needs: Analyze five video tools for coding agents (HTML frame renderer and its skill bundle, standard engine's official Agent Skills, MCP for Blender, math animation skills, and generative art skills) with REA and incorporate the functions into Frameforge. This document is the analysis object and evidence, license boundary, functional checklist, absorption method, and verification record. Write according to the same rules as other research documents. “Observation” is a fact confirmed by opening a file, and “inference” is a judgment drawn from it. The names of these tools are not included in the product code, API, skills, or brief (independent implementation rules of [docs/legal/](../legal/) and `CONTRIBUTING.md`).

## 1. Analysis targets and REA evidence {#1-분석-대상과-rea-증거}

All were received as shallow clones on 2026-10-24. REA creates an inventory identifier (root sha256) for the entire directory with `analyze_javascript_application` and parses only the JavaScript/TypeScript original into a syntax graph. Python and Markdown are only inventoryed (REA's limitation notes: "JavaScript and HTML were parsed as inert text"). The evidence bundle was exported to Session Scratch (10 records, 178,814,169 bytes). `verification.json` and `rea.motion_tools` have the same value.

| target | commit | License (observation) | root sha256 | Parent Evidence ID | What REA parses |
| --- | --- | --- | --- | --- | --- |
| HTML Frame Renderer Monorepo (`heygen-com/hyperframes`) | `cf7266d81586` | Apache-2.0 (`LICENSE`) | `789673d94a2637bfd15e46377dbb49c3a54b30aac21ada58d857364de3dad7a8` | `ev_a4b5bd32e3b89ba8ef0e1f522b1a75a7d7106b456852a6664e4e8dc36451fe65` | 12 selected files (adapter types, 5 Lint rules, 6 CLI commands), 51,158 AST nodes, 586 findings. The remaining 6,784 files are inventory only. |
| Standard Engine Agent Skills (`remotion-dev/skills` 4.0.538) | `6c67adcd9cdb` | No license file (observation: no fields `license` in `package.json`) | `551f80b5ceafcaadfc7fdb9ed097c7d16ac5c653f57fc93be401104f83c756e9` | `ev_15a84bfcfdb8e8bcc0728a71b25722d58f6bf15cdb4da190e4eaea5002ae171a` | 45 JS/TSX files (example code and scripts for map techniques). I did not refer to this code, I only read the Markdown instructions as a public document. |
| Blender용 MCP (`ahujasid/blender-mcp`, PyPI `mcp-for-blender`) | `5a3618fccb2d` | MIT (`LICENSE`), separate telemetry clause in `TERMS_AND_CONDITIONS.md` | `81b66cd7e61ac04c3862b4b8c8f3fe8e07836c9f370d4d52807d223199542543` | `ev_8ccfb91292402f3d1c5257e262a0cf2615da79e51028e33811407188de0f6dbe` | No JS (1 inline script in viewport HTML not parsed). The tool surface was read by greping the `@mcp.tool` decorator of `src/blender_mcp/server.py`. |
| Math Animation Skill (`Yusuke710/manim-skill`) | `a0048d9e2654` | MIT | `bdacdb1282b2c84247e33337744eadfcafad6f5ed08968af956c080242823bc0` | `ev_be02c32958c1ed1acf50b7540e12a1a1f33e3c952fe0ca25df55fe0d28dfa8c3` | No JS (viewer HTML inline script not parsed). I read `SKILL.md` and `tools/README.md` |
| Generative Art Skill (`algorithmic-art` out of `anthropics/skills`) | `dbd4588f9e10` | Apache-2.0 (`skills/algorithmic-art/LICENSE.txt`) | `17de4ae72b4455325bf369ba8815a569dd0d52fbb7d9bd90bafd2b1aa3d28025` | `ev_5ea5c88b986dea5e0e83c7b3087171a642330cca9b3c755543571186566b4fc7` | `templates/generator_template.js` 1 (269 AST nodes). Only refer to the work order in `SKILL.md` |

## 2. License boundaries and absorption methods {#2-라이선스-경계와-흡수-방식}

- Apache-2.0 (HTML frame renderer, generative art skills): Reads and implements patterns independently. Since the code has not been moved, there is no notification obligation. If you need to move it, include an Apache notice in `THIRD_PARTY_NOTICES.md`.
- Baseline Engine Agent Skills: Markdown guidelines are read only as a public document due to the lack of a license declaration (allowance of `docs/legal/remotion-license-review.md`: public document). The `.tsx` example code and script of the guidance technique were not opened or moved.
- MIT (MCP for Blender, math animation skills): I just brought the idea. I didn't move the code. MCP's telemetry for Blender and paid creation model integration are not imported.
- Common: Frameforge does not have an MCP server (decided on 2026-10-20). All functionality comes as a JSON specification next to Spot, as well as idempotent scripts, React components, and inspection scripts.

## 3. Functional comparison table {#3-기능-대조표}

“Existence” refers to the state of Frameforge at the time of launch on 2026-10-24, and “absorbed” refers to what came into this work (implementation files in Section 4).

### 3.1 HTML frame renderer and its skill set {#31-html-프레임-렌더러와-그-스킬-묶음}

| Function (observation) | When to start | absorption |
| --- | --- | --- |
| Crystalline lint, machine readable codes (`css_transition_used`, etc., over 130) | Yes (`scripts/lint.mjs`, 4 types of codes) | Lint coverage maintained. Add `text_outside_safe` `text_overlap` `contrast_low` `text_too_small` to Studio Audit |
| Snapshot sheet, `--against` contrast | Yes | maintain |
| Parallel/streaming render, freeze frame reuse | Yes | maintain |
| Output containers: mp4, webm (VP9 alpha), mov (ProRes 4444), png sequence, hls | mp4 only | webm(VP9, alpha), mov(ProRes 4444, alpha), gif, png sequence, `--transparent` `--crf` `--scale` `--muted`. HLS(`.m3u8`) |
| Approximately 210 block catalogs (lower third, code, charts, maps, backgrounds, transitions, VFX, cards) | 44 types of motif kits, 11 types of shapes, 6 types of transitions | `src/blocks/` Catalog: Text 6, Lower Third 1×6 Variant, Card 6, Chart 6, Code 1×4 Mode, Diagram 4. Background as `generative`. Map blocks are on hold because they require geographic data |
| Motion doctrine (vector law, one flow direction, speed-tuned seam, cut in mid-motion, seam gate) | Motion family three rules only | `references/seams.md` (doctrine), `src/packages/seams.tsx` (seam curve), `scripts/seam-check.mjs` (measure the seam vector from `*.motion.json` left by the render and report it as `seam_mirrored_vector`, etc.) |
| Subtitle overlay model (drop/rail/embed) | SRT parsing only | `references/captions.md`, `<Subtitles style="rail"|"embed">` |
| CLI self-verification: `beats`, `tts`, `transcribe`, `contrast-*`, `layout`, `check` | frame-check, flash-check, 음량 보고 | `src/packages/beats.ts` + `scripts/assets/beats.py`, `scripts/assets/voice.py`, contrast/layout of studio audit, `frameforge check` integration (frame, flash, seam, narration). Transcription is `scripts/transcribe.mjs` (whisper.cpp, installed 2026-10-24) |
| External animation library adapter (seek contract) | Lottie adapter only | `<Seekable>`/`useSeekable` (Web Animations or seek adapter). The default is still React frame functions |

### 3.2 Base Engine Agent Skills (documentation only) {#32-기준-엔진-agent-skills문서만}

| Subject file (observation) | When to start | absorption |
| --- | --- | --- |
| text-highlights (hand-drawn annotations: highlights, circles, underlines, boxes, parentheses) | None | `src/packages/annotations.tsx` 6 types, seed roughness, percentage coordinates without DOM measurements |
| light-leaks, effects, color-correction (exposure, color temperature, contrast, saturation, LUT) | blur, colorMatrix | `colorCorrectionEffect` `lutEffect`(.cube) `lightLeakEffect` `vignetteEffect` `grainEffect` |
| voiceover (TTS → measure length → calculate composition length) | None | `narration.json` → `voice.py` → `narration.timing.json` → `useNarration` |
| captions (transcription, SRT, display) | Parsing/Serialization | `<Subtitles>`, `captionsFromTiming` → SRT |
| silence-detection | None | `scripts/silence-detect.mjs` |
| audio-visualization | Yes (`visualizeAudio`) | maintain |
| maps | None | `MapOutline`, `RouteMap`, `Markers` and `geo.py` (Natural Earth public data). No tile map provider |
| video-editing(Track), multi-scene, calculate-metadata | Yes | maintain |

### 3.3 Blender용 MCP {#33-blender용-mcp}

| Tool surface (observation, `server.py`) | absorption |
| --- | --- |
| `get_scene_info`, `execute_blender_code`, `look` (viewport capture) | File instead of socket: `3d.json` specification → render deterministic PNG sequence (`scripts/assets/blender.py`, `blender_scene.py`) with `blender -b --python`, play with `<ImageSequence>`. The user script is `subject.kind: "script"` |
| `search_assets`, `import_asset`(Poly Haven, Sketchfab, Poly Pizza) | Poly Haven CC0 only (`scripts/assets/models.py`, no key required, source and license locked to `models.lock.json`). Sketchfab and Poly Pizza on hold due to key terms and conditions |
| `generate_3d` (Paid creation model) | not imported |
| Telemetry, trajectory recording | not imported |
| Repeat viewport check | Instead, use contact sheets and a studio. |

### 3.4 Math Animation Skills {#34-수학-애니메이션-스킬}

| Step (observation, `SKILL.md`) | absorption |
| --- | --- |
| Narration first → Local TTS → Measure length → Code uses measurements as time budget | Same order. Provider tier: ElevenLabs (key) → kokoro-onnx (en/ja) → macOS `say` (with ko) → Length estimate silence. On this machine, `say` produces Korean. |
| `add_subcaption` per scene and subtitle lint (overlapping, overflow) | `<Subtitles>` and `scripts/narration-check.mjs` |
| Formula `MathTex` | `<Formula tex draw>`(KaTeX, MIT, devDependency) |
| Timestamp capture feedback from viewer | Studio change requests (frame freeze, C key) play the same role. No additional implementation |
| Session Folder Isolation | Product already isolated as `public/*/generated/<slug>/` |

### 3.5 Generative art skills {#35-제너레이티브-아트-스킬}

| element (observation) | absorption |
| --- | --- |
| Write the algorithm philosophy first and then express it in code | First step of `skills/frameforge-generative/SKILL.md` (prompt.md header statement) |
| Seed random number, parameter object, viewer slider | `<Generative seed params>`, system-specific parameter schema → Studio Tuning tab variables |
| Flow fields, particles, noise fields | `flowField` `particles` `starfield` `meshGradient` `halftone` `ripples` `voronoi` `noiseLines` `aurora`, all pure functions of the frame |
| Interactive HTML output | Converted to video frame. No state accumulation between frames |

## 4. Implementation files and verification {#4-구현-파일과-검증}

The work was divided into seven work streams and carried out in parallel on 2026-10-24. Owned files and verifications are in each reference document: `docs/reference/blocks-text.md`, `blocks-data.md`, `seams.md`, `voice.md`, `three-d.md`, `effects.md`, `generative.md`, `tooling.md`. Integrated verification results (type check, number of tests, benchmark, sample render and frame-check) are written in `verification.json` and `CHANGELOG.md`.

## 5. What was not confirmed {#5-확인하지-못한-것}

- Of the 210 block catalogs of the HTML frame renderer, the block-specific implementations were not opened (title list only). The absorbed block is an independent implementation of the function indicated by the title.
- The license for the standard engine Agent Skills has no declaration in the repository, so it is likely to follow the monorepo's license. So I just wrote a list of topics without even citing Markdown.
- The Python code of MCP for Blender was not parsed by REA. The tool surface is a list of decorators read by grep.
- kokoro-onnx and ElevenLabs providers did not run on this machine (package not installed, no key). Only `say` and silent estimation were run.
