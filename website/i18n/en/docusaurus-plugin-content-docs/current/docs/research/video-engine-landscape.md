# Programmatic Video Engine Survey: Comparison for Frameforge Design (2026-10-20) {#프로그래매틱-비디오-엔진-조사-frameforge-설계를-위한-비교-2026-10-20}

This article compares Remotion, HyperFrames, Motion Canvas, Revideo, and MotionForge to determine the next steps for Frameforge. Next to each claim, I wrote the file path or document URL that I opened directly. “Observation” is a fact confirmed by opening a file, and “inference” is a judgment drawn from that fact. Those that could not be opened or confirmed are collected separately in the last section.

## Survey criteria {#조사-기준}

| project | Repositories opened | commit you pinned | way |
| --- | --- | --- | --- |
| Remotion | `remotion-dev/remotion` | `main` (2026-10-20 raw view, standard commit for legal review document is `051aeb2`) | Read only `packages/` list, `packages/docs/docs/*.mdx` public document, `LICENSE.md` with GitHub API. Does not open implementation files |
| HyperFrames | `heygen-com/hyperframes` | `f503387` | shallow clone (skip Git LFS), README, package README, core source |
| Motion Canvas | `motion-canvas/motion-canvas` | `7b91435` | shallow clone, core source |
| Revideo | `midrender/revideo` (`redotvideo/revideo` redirects to this address, `full_name` value from GitHub API) | `b5de67a` | shallow clone, core source and docs package |
| MotionForge (A) | `codedbytahir/motionforge` | `d0f2466` | shallow clone |
| MotionForge (B) | `codewithwan/motionforge` | `7576e05` | shallow clone |
| Theatre.js | `theatre-js/theatre` | README만 | For license verification |

## My app: Frameforge {#내-앱-frameforge}

Frameforge is a local video tool created with React 19, TypeScript, and Vite. `src/core/index.tsx` and `src/core/math.ts` are part of the Remotion public API (`Composition`, `Sequence`, `Series`, `Loop`, `Freeze`, `useCurrentFrame`, `useVideoConfig`, `interpolate`, `spring`, `random`, `delayRender`, `googleFont`) were implemented independently using MIT. The Vite alias `frameforge` points to this implementation, so existing Remotion compositions can be upgraded by changing the import specifier to `frameforge` (the community example in the repository at the time did that). The scope of implementation has since expanded significantly (`docs/research/feature-parity-roadmap.md`).

The core's time model is simple (observation, `src/core/index.tsx`). `FrameProvider` adds `{frame, config}` to `TimelineContext`, and `Sequence` applies `playbackRate` and `trimBefore` to `parent.frame - from` to create a new child context. Render wait is handled by module global `pending` map and `whenRenderReady()` polling. At the time of writing, `Video` and `OffthreadVideo` threw an exception immediately upon call. It is currently implemented with ffmpeg frame extraction (roadmap steps B and F). `Audio` supports only constant volume and trim.

`src/studio/main.tsx`, at the time of writing, was a preview screen with only scene list, playback, and slider navigation. Now it's Studio 2.0 (Rail, Stage, Inspector four tabs, Timeline, `docs/studio/spec.md`). If `?render` query is added, `configure(props)`, `renderFrame(id, frame, props)`, and `audit()` are exposed to `window.__FRAMEFORGE__`. `audit()` finds and reports letter truncation, and is also displayed at the bottom of the preview as “Text N places.”

`scripts/render.mjs` launches the Vite development server, runs Chrome directly with `--headless=new --remote-debugging-port=0`, and then attaches to the CDP with Node built-in `fetch` and `WebSocket`. For each frame, `renderFrame` is evaluated, `Page.captureScreenshot` is written to the PNG to disk, and when finished, `libx264` and `yuv420p` are encoded with system FFmpeg. Output is posted atomically as a hard link. At the time of writing it was serial render, now there is `--concurrency` chunk parallel and `--pipe` streaming (4.2, 4.3). Audio was posted on 2026-10-20. `Audio` registers the absolute starting frame in the registry, and the renderer collects it for each frame and shuffles it into `adelay`/`amix` (with the proposal in 4.4 implemented).

The independent CLI `scripts/render.mjs` was rewritten with the Chrome DevTools Protocol without `puppeteer-core` on 2026-10-20, and on the same day, the two demos (600 frames and 450 frames) were rendered to the end and confirmed with ffprobe. The parallel/pipe proposals in 4.2 and 4.3 below are built on top of this CLI.

The goal is to enable AI agents like Claude to create advertising and motion graphics videos using deterministic frame functions. The legal boundary is at `docs/legal/remotion-license-review.md`. The Remotion implementation code is not copied or moved closely, but only uses public documents, public types, and black box operations. Apache-2.0 and MIT projects allow you to read deeply and re-implement patterns, and provide citations when copying code.

## 1. Architecture comparison {#1-아키텍처-비교}

| item | Remotion | HyperFrames | Motion Canvas | Revideo | MotionForge (A / B) |
| --- | --- | --- | --- | --- | --- |
| Composition expression | React component | HTML file + `data-*` attribute | Canvas scene graph created with TSX (`2d/src/lib/components`) | Same as Motion Canvas | A: React component, B: `project.config.json` + single `index.html` |
| time model | `useCurrentFrame()` Random access | `data-start`/`data-duration`, `FrameAdapter.seekFrame(frame)` | Generator `yield*`, `Thread.time` signal | Same, variable is signal (`Variables.ts`) | A: Frame number context, B: Paused GSAP timeline |
| Render Pipeline | Headless Chrome + FFmpeg (`@remotion/renderer`), WebCodecs client render (`@remotion/web-renderer`) | Headless Chrome `HeadlessExperimental.beginFrame` + FFmpeg | Browser Canvas, `Exporter.handleFrame`, FFmpeg plugin | Browser Canvas + WebCodecs (`mp4-wasm`), audio only Node FFmpeg | A: SVG `foreignObject`→Canvas→`VideoEncoder`/`MediaRecorder`, B: Puppeteer PNG + FFmpeg |
| Preview/Editor | Studio, visual props editing, `@remotion/player` | Studio, `<hyperframes-player>`, `snapshot` CLI | Editor (`ui` package), time event | Editor, React `<Player/>` | A: Next.js app, B: `?debug=1` Scrub panel |
| Batch/Distribute | `renderMedia`의 `frameRange`, `concurrency`, Lambda, Cloud Run | `parallelCoordinator`, AWS Lambda, render HTTP server | None (export from editor) | `renderVideo({workers})`, `renderPartialVideo()` | None |
| license | Remotion License (Free License / Company License) | Apache License 2.0 | MIT License | MIT License | 둘 다 MIT License |

Remotion License Summary (Observation, `LICENSE.md`). Free License qualification is "an individual", "a for-profit organization with up to 3 employees", "a non-profit or not-for-profit organization", and is an evaluation stage before commercial use. Other commercial organizations must purchase a Company License. The FAQ states that there are no functional differences (`packages/docs/docs/license/faq.mdx`). The derivative works restriction is the next sentence under the Free License section. Since the Company License clause only states that it grants the permitted uses of the Free License, it is inferred that this restriction also applies to Company License holders. “It is not allowed to copy or modify Remotion code for the purpose of selling, renting, licensing, relicensing, or sublicensing your own derivative of Remotion.” There is a notice at the head of the same file indicating that the wording will change in 5.0 (PR #3750, filed in Legal Review). It is also recorded in legal documents that each package is a mixture of MIT (`@remotion/paths`, `@remotion/shapes`, etc.) and Remotion License.

Theater.js only opened README. The core (`@theatre/core`) is Apache-2.0, the studio (`@theatre/studio`) is AGPL 3.0, and the last push was 2024-08-14. Studio code cannot be mixed with MIT products, so it is not covered further in this document.

## 2. Well-made parts of each project {#2-각-프로젝트에서-잘-만든-부분}

### Remotion {#remotion}

DX and the learning curve. For those who know React, one model called “a function that receives a frame number and returns the screen” is enough. `flickering.mdx` summarizes this model with four checks: the same frame is always the same screen, does not depend on frame order, does not move from rest, and does not allow random numbers other than `random()`.

Determinism and stability. Since the renderer divides the frames across multiple tabs, if the frame function is not pure, it is immediately revealed as a flicker (`flickering.mdx`). In other words, it is a structure where parallelism enforces determinism. `delayRender` and the media component are responsible for waiting for assets.

Animation control. The combination of `interpolate`, `spring`, `Sequence`, and `Series` is intuitive. Time shifts are revealed in a component tree structure, so you can read (infer) the timing just by looking at the code.

AI agent affinity. Equipped with official Agent Skills (`/remotion-best-practices`, `/remotion-markup`, `/remotion-render`, etc., `ai/skills.mdx`), MCP, and documentation for each plugin (`ai/` directory list). `schemas.mdx` includes the prompt to be given to the agent in the document.

Server/deployment suitability. `renderMedia` has abundant operating options, including `frameRange`, `concurrency`, `everyNthFrame`, `separateAudioTo`, `forSeamlessAacConcatenation`, `repro`, and `cancelSignal` (option list for `renderer/render-media.mdx`). `distributed-rendering.mdx` releases the blueprint of its own distributed renderer. The core rule is "Every chunk must render the same amount of frames, except the last one", and it is explained that this is due to AAC audio seams.

Scalability and ecosystem. There are dozens of packages under `packages/`, including transitions, lottie, three, skia, captions, whisper, media-parser, webcodecs, and web-renderer (GitHub API list). Visual editing infers the control from `defaultProps` and, if it is an inline literal, saves it back as code (`visual-editing.mdx`).

### HyperFrames {#hyperframes}

DX and the learning curve. `index.html` is played as is without a build step (README "Why HyperFrames?"). Timing is the `data-start`, `data-duration`, and `data-track-index` properties, and animation is a method of registering a paused GSAP timeline at `window.__timelines` (README "How It Works").

crystallinity. The document nails the rules down briefly. No wall clocks, no seedless random numbers, no fetches during render, fixed size and fps, finite length (`docs/concepts/determinism.mdx`). The frame time is an integer operation using `time = floor(frame) / fps`. The capture is atomic with `HeadlessExperimental.beginFrame` (observation, `beginFrameCapture` of `packages/engine/src/services/screenshotService.ts`). There is also a recommendation to fix Chromium, fonts, and FFmpeg with Docker renders.

Performance. Static frame deduplication is turned on by default in `frameCapture.ts`. For consecutive frames with the same bytes, the previous buffer was reused, and PSNR verification was added (observation, `staticDedup*` field of `packages/engine/src/services/frameCapture.ts`, `psnrDb` import of `parallelCoordinator.ts`). `streamingEncoder.ts` exports PNG directly to FFmpeg without writing it to disk (`packages/engine/README.md`).

Animation control. `FrameAdapter` is a small contract of five fields (observation, `packages/core/src/adapters/types.ts`).

```ts
interface FrameAdapter {
  id: string;
  init?: (ctx: FrameAdapterContext) => Promise<void> | void;
  getDurationFrames: () => number;
  seekFrame: (frame: number) => Promise<void> | void;
  destroy?: () => Promise<void> | void;
}
```

The contract document requires that forward, backward, and random searches all result in the same state, and that asynchronous operations must finish before capture (Contract clause in `docs/concepts/frame-adapters.mdx`). GSAP, Lottie, Three.js, CSS, and WAAPI are placed under the same contract.

AI agent affinity. This item is the strongest. There are 21 skills, a router skill (`/hyperframes`) and a `/remotion-to-hyperframes` transplant skill (README "Skills"). A linter produces machine-readable code. Examples: `css_transition_used`("runs on the browser clock and cannot be sought deterministically"), `missing_timeline_registry`, `root_missing_dimensions`, `timeline_id_mismatch`(observation, `packages/lint/src/rules/core.ts`). CLI includes `lint`, `check`, `snapshot`, `validate`, `inspect`, `keyframes`, `layout`, `contrast-*` (observation, `packages/cli/src/commands/`). `snapshot` supports several key frames or equally spaced frames, magnification of specific elements, and comparison with a reference image (`--against ref.mp4`) (example string in `snapshot.ts`). It is a tool that allows the agent to verify the image on its own without rendering the entire image (inference).

Server/Deployment. `@hyperframes/producer` provides `createRenderJob`/`executeRenderJob` and HTTP render servers (`startServer`, `POST /render`), and outputs mp4, webm (VP9 alpha), mov (ProRes 4444), png-sequence, and hls (`packages/producer/README.md`). `WorkerTask` of `parallelCoordinator.ts` has `startFrame`, `endFrame`, `outputFrameOffset`, and `stride` for interleaved distribution.

Scalability. Declare an input that can be changed to `data-composition-variables` with a type (`docs/concepts/variables.mdx`). Install blocks using the catalog (`hyperframes add`).

### Motion Canvas {#motion-canvas}

DX and the learning curve. Generator syntax (`yield* waitFor(1)`) may be unfamiliar at first, but it is good for describing “things that happen in order.” On the other hand, React experiences are rarely reused (inference).

crystallinity. For each scene, `Random` is created as the seed of the metafile (observation, `packages/core/src/scenes/GeneratorScene.ts` lines 150, 289). `Thread` compensates for waiting shorter than one frame by setting aside `fixed` time, which is a multiple of the frame length, in addition to `time` (observation, `packages/core/src/threading/Thread.ts`).

One important observation. Search is not a random approach. When `PlaybackManager.seek(frame)` goes back or goes to another scene, it `reset()` the scene and repeats `next()` until the target frame (observation, `packages/core/src/app/PlaybackManager.ts` lines 83-108). Rendering the end frame of a long scene requires simulating the previous part again, which is disadvantageous for frame-by-frame distribution (inference).

Animation control. Flow operators such as `all`, `any`, `chain`, `sequence`, `loop`, `delay` are in `packages/core/src/flow/`. `waitUntil('event')` waits for a named time event with length `useDuration(event)` and reads it from the metafile (observation, `packages/core/src/flow/scheduling.ts`). Dragging this event on the editor timeline changes its timing without modifying the code (doc comment "Time events are displayed on the timeline and can be edited", same file). It is strong at matching narration.

AI agent affinity. I couldn't find a separate agent tool. The structure of placing time events in a meta file (JSON) is good for the agent to only edit numbers (inference).

Server/Deployment. The `Exporter` interfaces (`configuration`, `start(sounds, duration)`, `handleFrame(canvas, frame, sceneFrame, sceneName, signal, context)`, `stop`) are clean (observation, `packages/core/src/app/Exporter.ts`). FFmpeg integration is done through a bridge on the Vite server (`packages/ffmpeg/server/FFmpegBridge.ts`). The headless batch render API is not in the core.

Scalability. Attach the plug-in with `makePlugin` and `DefaultPlugin` (`packages/core/src/plugin/`). The 2D components include `Latex`, `Code`, `CodeBlock`, and `Camera`, making it strong in explanation videos.

### Revideo {#revideo}

DX. Using the Motion Canvas model as is, the README puts agent creation at the forefront, saying "A scene is plain TypeScript, so Claude or Codex can produce one from a prompt."

Performance and pipeline. Frame drawing and video encoding are done with Canvas and WebCodecs `VideoEncoder` in the browser, and FFmpeg on the Node side only extracts and merges audio (observation, `packages/docs/src/content/guide/rendering-videos.mdx` "How does Rendering work?"). The implementation uses `createWebCodecsEncoder` of `mp4-wasm` (observation, `packages/core/src/exporter/WasmExporter.ts`). The document claims that it is faster than the screenshot method because there is no PNG round trip ("almost always faster than real-time"). It was not measured directly.

Server/Deployment. Parallelize on one machine with `RenderSettings.workers` of `renderVideo()`, and raise the Vite port by one for each worker (`viteBasePort`, observation, `packages/renderer/server/render-video.ts` lines 27-58). Expose `renderPartialVideo({workerId, numWorkers})` for serverless use, and combine the results into `concatenateMedia()` and `mergeAudioWithVideo()`. Frame division is the `framesPerWorker` calculation around `packages/renderer/client/render.ts` line 117.

Audio. `packages/ffmpeg/src/generate-audio.ts` cuts, delays, and mixes the audio for each clip with the `atrim`, `adelay`, and `amix` filters. Frameforge provides the shortest reference when attaching audio.

Caution. There is a PostHog anonymous render collection in the README and it is turned off with `DISABLE_TELEMETRY=true`. When importing patterns, telemetry is not imported.

### MotionForge {#motionforge}

The name is ambiguous. A GitHub search shows several repositories with the same name, and I opened two of them with README and LICENSE. The two are unrelated, and both are MIT. It is difficult to say that both are established engines.

MotionForge (A), `codedbytahir/motionforge`. It is a React/Next.js project that advocates “Free open-source Remotion alternative”. The export wraps the DOM in SVG `foreignObject`, draws it on a Canvas, and encodes it with `VideoEncoder` or `MediaRecorder` (observation, line `packages/motionforge/src/renderer/export.ts` 75~Line 111, 204~305). It waits once for `requestAnimationFrame` and once for `setTimeout(20)` per frame (around line 430 of the same file). The comment in the WebCodecs path admits that it may not be a valid WebM as it concatenates chunks without container muxing (around line 254). There is the expression "Remotion-like framework" in the source comments (lines `core/types.ts`, `utils/animation.ts` 1). Legal note: I have not verified that this code is a port of the Remotion implementation, so importing it into Frameforge runs the risk of bypassing the limitations it was intended to avoid. It's better not to even refer to ideas.

MotionForge (B), `codewithwan/motionforge`. It is not an engine, but an Agent Skill (`SKILL.md`, `metadata.based_on: bang-motion by Bang Tutorial (MIT)`). Define a project as `project.config.json` (style brief, scene list, asset list) and create a single `index.html` with a GSAP timeline. For rendering, PNG is extracted with Puppeteer and encoded with FFmpeg (`scripts/export-frames.mjs`, README "Render to MP4 / GIF"). What is worth seeing is not the technology but the directing rules. There are rules that can be checked mechanically, such as "Scenes change because the world or the camera moves", "At most two text tiers per scene", and "Motion every second" (README "What makes it not look like slides", the README provides a full list of `references/anti-ppt.md`, but does not check the file body). It is a device that raises the lower limit of quality when entrusting advertising videos to an agent (inference).

## 3. Remotion’s strengths and weaknesses, and complements to other projects {#3-remotion의-강점과-약점-그리고-다른-프로젝트의-보완}

Strengths. First, it is a `useCurrentFrame()`-based random access time model. Any frame can be calculated independently, making parallel, distributed, and partial re-render easy. The Motion Canvas series does not have this structure (observation `PlaybackManager.seek`). The biggest asset is that Frameforge already has this model. Second, you can use the entire React ecosystem. Third, render options and distributed render documentation have matured. Fourth, there are official Agent Skills and visual props editing.

| Weaknesses of Remotion | basis | Complementary projects and methods |
| --- | --- | --- |
| License: Company License for commercial organizations with 4 or more people; relicensing of derivative works is prohibited. | `LICENSE.md` | HyperFrames (Apache-2.0), Motion Canvas/Revideo (MIT). Frameforge aims for the same position with an independent implementation |
| Bundler and React are essential | HyperFrames README Comparison Table | HyperFrames: Build-free HTML. Agents only need to use one output |
| If you use the wall clock-based library (GSAP, CSS animation) as is, it will break. | `flickering.mdx` | HyperFrames `FrameAdapter`: Pause the external library and then run it with `seekFrame`. Linter blocks in advance with `css_transition_used` |
| Distributed render is actually driven by Lambda, so you have to implement it yourself. | `distributed-rendering.mdx` | Revideo `renderPartialVideo` + `concatenateMedia`, `WorkerTask` in HyperFrames `parallelCoordinator`. Both licenses allow pattern learning |
| Screenshot-based server renders have high PNG round-trip costs | Inference (same structure in Frameforge itself `render.mjs`) | Revideo: Canvas + WebCodecs. HyperFrames: Streaming encoder, static frame deduplication. Remotion itself also added the WebCodecs path with `@remotion/web-renderer` |
| Agent self-verification tool is render/still focused | `ai/skills.mdx` | HyperFrames `lint`/`check`/`snapshot --against`, machine readable error codes |
| Timing is embedded into the code as a number. | inference | Motion Canvas named time event (`waitUntil`), HyperFrames `data-composition-variables` |
| Directing quality is up to the author. | inference | Checkable rendering rules in MotionForge (B) |

## 4. Ideas to bring to Frameforge (in order of priority) {#4-frameforge에-가져올-아이디어-우선순위순}

Implementation status (evening 20-10-2026): 4.1 with `npm run lint:video` and `--check-idempotent`, 4.2·4.3 with `--frame-range`/`--concurrency`/`--pipe` and freeze frame hard links in `scripts/render.mjs`, 4.4 with audio mix, 4.5 with `--frames` contact sheet `scripts/snapshot-diff.mjs --against`, and 4.6 came in as `variables` in the Studio Adjustments tab. There is no 4.7 and 4.8 (GSAP adapter). The text below is from the time the proposal was written.

Below are all pattern-level suggestions. In Remotion, only the rules and option names written in the public document are used, and when moving code in HyperFrames and Revideo, the file path and license are left as comments.

### 4.1 Deterministic Lint and Machine Readable Error Codes (P0) {#41-결정성-린트와-기계-판독-오류-코드-p0}

Source: Four tests: HyperFrames `packages/lint/src/rules/core.ts`, Remotion `flickering.mdx`.

For the purposes of Frameforge, it is most effective to capture the indeterminacy of compositions written by agents before rendering. The static check looks for `Math.random(`, `Date.now(`, `performance.now(`, `requestAnimationFrame(`, `setInterval(`, CSS `transition`/`animation`/`@keyframes` in the entry file and its import graph. The runtime check draws the same frame twice in render mode and compares whether the DOM serialization or pixel hashes are the same. Attach it to the same surface as the already existing `audit()` (letter cut out).

```ts
// src/studio/main.tsx 의 window.__FRAMEFORGE__ 확장
type LintCode = 'wall_clock' | 'unseeded_random' | 'css_time_animation'
  | 'frame_not_idempotent' | 'text_clipped' | 'pending_delay_render';
interface LintFinding {
  code: LintCode; severity: 'error' | 'warning';
  compositionId: string; frame?: number;
  message: string; fixHint: string; // 에이전트가 그대로 읽고 고칠 수 있는 한 문장
}
interface FrameforgeBridge {
  audit(): Omit<ClippedText, 'element'>[];   // 기존
  lint(id: string, sampleFrames: number[]): Promise<LintFinding[]>; // 신규
}
```

Set `--lint-only` mode in `scripts/render.mjs` and output the result as JSON. Since `random()` is already a seed type, you can write “Use `random('seed')`” in `fixHint`.

### 4.2 Frame Range Split Parallel Render (P0) {#42-프레임-범위-분할-병렬-렌더-p0}

Source: `frameRange`/`concurrency` option names and chunk rules, Revideo `renderPartialVideo`, and HyperFrames `WorkerTask` from the Remotion documentation.

Frameforge's frame functions are already random access, so there are no structural obstacles to parallelization. Add `frameRange` and `concurrency` to `renderMedia`, have one Chrome process (or tab of the same Chrome) for each worker, and each worker encodes its range into a segment file and then merges them with the FFmpeg concat demuxer (`-f concat -c copy`). By separating the audio from the video and attaching it only once at the end, you avoid the AAC chunk boundary problems that the Remotion documentation warns about.

```ts
// scripts/render.mjs
interface RenderMediaOptions {
  serveUrl: string; composition: string; outputLocation: string;
  inputProps?: Record<string, unknown>;
  frameRange?: [number, number];   // 포함 구간, 0..durationInFrames-1
  concurrency?: number;            // 기본 1
}
interface Chunk { index: number; start: number; end: number; file: string }
// 청크는 마지막을 제외하고 같은 길이로 나눈다.
```

Render flow: 1 Vite server → `configure` 1-time metadata confirmation → Chunk planning → N workers each in CDP session `renderFrame` + capture + FFmpeg stdin encoding → concat → mux (if audio exists) → hard link posting. Only failed chunks are retried.

### 4.3 PNG disk round trip removal and static frame reuse (P1) {#43-png-디스크-왕복-제거와-정적-프레임-재사용-p1}

Source: Static deduplication of HyperFrames `streamingEncoder.ts`, `frameCapture.ts`.

At the time of writing, `render.mjs` writes a base64 PNG to disk for each frame and runs FFmpeg at the end. If you first launch FFmpeg with `-f image2pipe -i -` and write the decoded buffer to stdin, disk I/O and temporary space disappear. Since advertising videos have many still sections, PNGs with the same bytes as the previous frame are reused for hash comparison. The comparison is done in the buffer after capture, so there is no effect on accuracy. HyperFrames even makes predictions that skip the capture itself, but that part is postponed because verification costs are high.

`HeadlessExperimental.beginFrame` has the advantage of being an atomic capture, but requires `chrome-headless-shell` (browserManager explanation in HyperFrames `packages/engine/README.md`). Since it has not been tested by Frameforge, it will be determined after measurement.

### 4.4 Audio: FFmpeg mix after declaration collection (P1) {#44-오디오-선언-수집-후-ffmpeg-믹스-p1}

Source: Revideo `packages/ffmpeg/src/generate-audio.ts` (MIT), structure of HyperFrames `audioMixer.ts` (Apache-2.0). Just match the `<Audio>` public props name of Remotion.

`Audio` in `src/core/index.tsx` threw an exception at the time of writing. Since there is no need to play sound in render mode, `Audio` just registers its absolute starting frame and length in the registry while rendering and does not draw anything. In the preview, elements `<audio>` are synchronized to the current frame. For absolute frame calculations, `TimelineContext` must be loaded with an offset relative to the parent (currently there is only local `frame`).

```ts
// src/core/index.tsx
interface AudioClip {
  src: string;                 // staticFile() 결과
  startFrame: number;          // 루트 타임라인 기준 절대 프레임
  durationInFrames: number;
  trimBefore: number;          // 원본 오디오에서 건너뛸 프레임
  volume: number | number[];   // 상수 또는 프레임별 값
}
// 렌더 모드 브리지: window.__FRAMEFORGE__.audioClips(id): AudioClip[]
```

After creating the video, `scripts/render.mjs` applies volume to each clip, `atrim` and `adelay`, combines them with `amix`, and muxes them to AAC. Volume arrangement per frame is not supported at first and only constants are accepted. If you copy Revideo's filter configuration string, leave the source and MIT notice at the top of the file.

### 4.5 Contrast with snapshots for agents (P1) {#45-에이전트용-스냅샷과-대조-p1}

Source: HyperFrames `snapshot` command.

This is a command that selects only K representative frames as PNG and combines them into one contact sheet without rendering the entire file. Reuse the existing `renderFrame` and capture codes as is. The agent looks at this image and modifies the layout. `--against`, which gives a number of pixel differences from a reference image or previous snapshot, is also used in regression testing (same purpose as README's pixel comparison task).

```sh
npm run render -- snapshot examples/samples/kit-launch/entry.tsx KitLaunch --frames 0,45,90,300 --out renders/kit-launch-sheet.png
```

### 4.6 Declared input variable (P2) {#46-선언된-입력-변수-p2}

Source: HyperFrames `data-composition-variables`, `defaultProps` inference and Zod schema concepts from the Remotion document.

Advertisements often have the same design with only the text, color, and logo changed. An array of `CompositionDefinition` followed by an optional `variables` allows the studio to create the control, the CLI to validate the input JSON, and the agent to know what it can change. Start with a small JSON descriptor without adding any Zod dependencies.

```ts
type VariableSpec =
  | {id: string; type: 'string' | 'color' | 'asset'; label?: string; default: string}
  | {id: string; type: 'number'; label?: string; default: number; min?: number; max?: number}
  | {id: string; type: 'enum'; label?: string; default: string; options: string[]};
// CompositionDefinition.variables?: VariableSpec[]
```

### 4.7 Named Time Markers (P3) {#47-이름-붙은-시간-마커-p3}

Source: Motion Canvas `waitUntil`/`useDuration` and `scenes/timeEvents/`.

By having `useMarker('cta')` read the frame number from the JSON next to the composition, an agent or person can adjust the timing by just modifying the numbers instead of the code. However, Frameforge has a low priority because `from` of `Sequence` already plays the same role and can also be expressed as a variable (4.6). The generator time model itself is not imported as it loses random access.

### 4.8 External Animation Library Adapter (P3) {#48-외부-애니메이션-라이브러리-어댑터-p3}

Source: HyperFrames `FrameAdapter`.

When you want to use a library like GSAP within Frameforge, you can have the `useFrameAdapter(adapter)` hook call `seekFrame(useCurrentFrame())` for each render. The contract (same frame, same state, random navigation, asynchronous termination before capture) is rewritten by referring to the expression in the HyperFrames document. There is an advantage in that the agent uses GSAP knowledge instead of React, but it is not directly related to the existing Remotion compatibility goal.

## 5. Final summary {#5-최종-정리}

### TOP 5 features to be introduced {#도입할-기능-top-5}

| ranking | function | reason | Source | Implementation location |
| --- | --- | --- | --- | --- |
| 1 | Deterministic Lint + Machine Readable Error Code | Block the most common failures (flickering, indeterminacy) in agent-written images before rendering | HyperFrames lint, Remotion `flickering.mdx` | `src/studio/main.tsx` bridge, `scripts/render.mjs --lint-only` |
| 2 | `frameRange` + `concurrency` Parallel Render | Translating the benefits of random access models into real-world speeds | Remotion document option name, Revideo `renderPartialVideo`, HyperFrames `WorkerTask` | `scripts/render.mjs` |
| 3 | Collecting audio clips and mixing them with FFmpeg | Music and sound effects are essential in advertising videos, but there is maximum functionality at the time of writing. | Revideo `generate-audio.ts`, HyperFrames `audioMixer.ts` | `Audio`, `scripts/render.mjs` of `src/core/index.tsx` |
| 4 | Streaming encoding + static frame reuse | Eliminate disk I/O, reduce capture costs in advertisements with many pauses | HyperFrames `streamingEncoder.ts`, `frameCapture.ts` | `scripts/render.mjs` |
| 5 | Snapshot contact sheet and pixel contrast | Agent self-verification loop, regression testing | HyperFrames `snapshot` | `scripts/render.mjs` subcommand |

### Recommended implementation in this stack {#이-스택에서의-권장-구현}

Number 1 starts with a static check. Most of them can be caught at the regular expression level, and if you submit the result as `LintFinding[]` JSON, the agent will write it right away. A runtime idempotency check (rendering the same frame twice and then comparing) is sufficient to call `renderFrame` twice and compare the hashes of `document.getElementById('root').innerHTML`.

Number 2 is the smallest method of wrapping the current CDP code in a function and calling it N times without external dependence. Vite servers share one, and Chrome uses a separate temporary profile for each worker. Chunk output is created as MP4 segments with the same codec settings.

Number 3 is a core change that adds an absolute offset to `TimelineContext` first. Next, attach the render mode-specific registry and FFmpeg filter graph. Preview synchronization is done last.

Number 4 is a small change of changing `spawn(ffmpeg, ['-f','image2pipe','-framerate',fps,'-i','-', ...])` and using `stdin.write` instead of `writeFile`. Static reuse begins with a SHA-1 comparison of the PNG buffer.

Number 5 reuses the existing capture path and combines them into one image using the FFmpeg `tile` filter.

### What to Take from Remotion and What to Avoid {#remotion에서-가져올-것과-피할-것}

What we import are the public API names and argument types (`frameRange`, `concurrency` in `renderMedia`, `volume`, `trimBefore` in `<Audio>`), the operating rules written in the public documentation (chunk length rule, four blink checks, asset wait principle), and input/output pairs obtained from blackbox execution. It's the same way it's been done so far.

What to avoid is viewing and porting implementation files. In particular, `remotion`, `@remotion/renderer`, `@remotion/player`, `@remotion/cli` are Remotion Licenses, and `@remotion/transitions` is `UNLICENSED` (legal review document), so even if you want to match the behavior, only match the document and black box observation. MIT packages, such as `@remotion/paths` and `@remotion/shapes`, are also referred to only after checking the license for each package. Additionally, code from third-party projects that claim to be "Remotion-like" (such as MotionForge (A)) are not imported due to uncertain sources. The 5.0 license's prohibition on operating a rendering service does not apply directly unless Frameforge uses Remotion code, but when it goes to a hosting service, it undergoes legal review again.

### Step-by-step roadmap {#단계별-로드맵}

MVP (maintain current structure, no additional dependencies)
1. Independent CLI has been verified (2026-10-20). This step is over.
2. Deterministic static Lint and JSON output. Done (separate script instead of `npm run lint:video`, `--lint-only`).
3. FFmpeg stdin streaming encoding and hash-based static frame reuse. Completed (`--pipe`, SHA-1 hard link).
4. Snapshot contact sheet. Completed (`--frames`).

Extension 1 (Speed and Sound) 5. Merge `frameRange`, `concurrency`, concat. complete. 6. `TimelineContext` absolute offset, `Audio` clip collection, `adelay`/`amix` mix (constant volume). Implementation completed on 2026-10-20. 7. Runtime idempotency check (comparing dual renders of the same frame). Done (`--check-idempotent`, compare PNG bytes).

Extension 2 (Agent Workflow) 8. `variables` declaration and studio control, CLI input validation. The studio side is done (adjustment tab, `overrides.json`). 9. Frameforge-specific Agent Skill document (completed, `skills/frameforge-*`, `docs/plugin.md`): determinism rules, Lint code table, snapshot loop, MotionForge (B)-style checkable rendering rules. 10. Automate regression testing with pixel contrast (`--against`). The collation tool is complete (`scripts/snapshot-diff.mjs`).

Extension 3 (Optional) 11. `beginFrame` Capture experiments and measurements. 12. WebCodecs path for Canvas-only scenes (Revideo method). It cannot be applied to DOM scenes, so its scope is limited. 13. External library adapter, time marker, video frame extraction. Video frame extraction and Lottie adapter complete.

## What I didn't check {#확인하지-못한-것}

- HyperFrames' AWS Lambda, Cloud Run, and Cloud Render actions only looked at the package name and did not execute or read any code.
- We have not tested whether HyperFrames `beginFrame` capture works in the Frameforge environment (macOS, system Chrome).
- The Time Event UI in the Motion Canvas editor only confirmed the existence of the `EditableTimeEvents.ts` file and did not read the UI code.
- The boundary handling of the Revideo worker split (offset around line `render.ts` 117) was read but not verified by execution. “Faster than real-time” is a document claim and has not been measured.
- As for the actual performance of Remotion Lambda, inside Studio, `@remotion/web-renderer`, I only read the documentation.
- The code source of MotionForge (A) (whether it was ported to Remotion or not) was not confirmed. Other repositories with the same name (`mayalhc/motionforge`, `danusempack/motionforge`, etc.) were not opened.
- VideoFlow, html-video, and Diffusion Studio core did not open. Theater.js only reads the license section of the README.
