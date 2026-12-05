# Change history {#변경-이력}

This project follows [Semantic Versioning](https://semver.org/lang/ko/). The format follows [Keep a Changelog](https://keepachangelog.com/ko/1.1.0/).

## [Unreleased] {#unreleased}

### Fixed {#fixed}

- Raise the formula renderer KaTeX to 0.18.10 to fix a dependency vulnerability (GHSA-238p-pmpm-9mq7) where existing prototype corruption could affect trust settings. Existing trust settings of `<Formula>` will not change.

- Limit the Mesa llvmpipe worker default in Blender children to one to prevent EEVEE re-render pixel fluctuations in software GL without turning off visual effects. The explicit `LP_NUM_THREADS` is kept and the valid value is included in the render cache hash.
- When Blender re-render byte comparison fails, all comparison PNGs and hash/runtime/execution records are saved in the ignore target diagnostic folder. Existing strict assertions are maintained and no file is created on success. This is a diagnostic change for an unresolved determinism problem.

- MCP `studio_start` no longer incorrectly reports another server on the port in use or a studio in another project as the requesting studio. Canceling the start request or calling `studio_stop` will also stop the starting studio.

- When deleting a Chromium temporary profile after a render exits intermittently fails with ENOTEMPTY, wait for the browser to exit and apply a limited retry to only that render's temporary directory. Nontransient errors and retry exhaustion are still reported as failures.

- Fix bloom setup error by differentiating between scene compositors in Blender 4.2–4.3 and older Glare properties, 4.4+ sockets, and newer compositor groups. The existing version adds intensity-adjusted Bloom to the original and preserves alpha, and size quantization and brightness differences between versions are specified in the 3D document.

- paths Add independent reference executable values to three of Oracle's proven Linux x64 / Node 24.22.1 runtime differences. The intensity compared to the original fixture is preserved, and the correct supplementary value is selected only when the Node·V8·Platform·Math function fingerprints all match. No claims are made for success in other environments.

- Run tests, benchmarks, and art catalogs directly with Node 24's installed `tsx` loader, eliminating the CLI wrapper's unnecessary IPC socket dependency. There are no changes to the inspection items or judgment criteria.

- Both `openvdb`/`pyopenvdb` names of OpenVDB Python bindings are supported, and dependency/ABI errors are passed as is.

- Compatible handling of Blender 4.2–4.x EEVEE identifiers and material/world node initialization. Instead of hiding Python execution errors with exit 0/no frame, pass the failure code and stderr.

### remove {#제거}

- External services that require a fee/key: ElevenLabs (sound effect generation, voice), Recraft (vector drawings), Suno (music stubs) and environment variables `ELEVENLABS_API_KEY`, `RECRAFT_API_KEY`, `SUNO_API_KEY`. The sound effect is Openverse CC0 → composite, the picture is host file → `FRAMEFORGE_IMAGE_COMMAND` → Openverse CC0 SVG → kit, and the voice is kokoro → say → silence. Free services (Openverse, Google Fonts, Poly Haven, Natural Earth, whisper model) remain the same.

### add {#추가}

- Regardless of whether **Link quality review of inspection orders** or `/frameforge:check` is a numerical FAIL, the existing review skills are first read and the reason for the rejection of the saved video, brief, or transfer is checked. Numerical PASS is not treated as acceptance of creative quality, leaving gaps in actual observation range and playback/listening. Static regression checks only verify this guideline connection and do not prove actual video quality or host execution.

- **Integration of new work templates** In reality, `film_new` removes the four-color limit, enforced Google Fonts, no freezes, and the requirement for user confirmation every time from the brief, planning, and code comments copied. As with current production skills, it uses licensed fonts/media, intended reading stops, and representative scene critiques, and distinguishes between diagnostic PASS and user quality acceptance. Template regression checking ensures that old instructions are not brought back in new projects.

- **Integrated narration check input connection** `check` passes the work scene table and the specified frame rate to `narration-check`. Corrects an issue where narration found in individual inspections, such as scene transitions or exceeding the length due to the frame rate, were missed in the integrated inspection.

- **3D scene expansion check** Diagnosis of floor and background boundaries that are revealed when the verified camera is widened or lowered, and marks that penetrate into the detailed fabric are added to the production guidelines. The intended set representation is preserved, and markings are verified on the actual deformed surface as intended for printing, embroidery, and raised badges.
- **Link from verification scene to full edit** Production agent · make · MCP instructions divide short scene verification into intermediate steps and guide you to check the original frame and overall time axis mapping, object and compensation status between scenes, sound effect location of the entire music, and actual source resolution. We do not report the success of a short proof copy as a completed full video.
- **Partially rendered audio snapshot** You can cut and use the sound of partial renders with the full PCM WAV mix and explicit manifest within a project already prepared in POSIX. No additional out-of-bounds React frame evaluation or auto-generated preflight is performed, and the entire selected WAV is read for hash verification. Semantic correspondence between the snapshot and the current source, perceptual sound quality and complete offline execution are not guaranteed.
- **Observation of saved video frames** MCP `video_frames` returns selected frames and actual timestamp·file SHA-256 from MP4 in project. It is POSIX only and freeze frame viewing is not normal speed playback or listening. The `render.frame_range` schema also improves compatibility with two integer arrays.
- **Transition frame repeat inspection** Specifying `--check-idempotent --idempotent-frames 0,30,120` for a full video render will capture the selected frame twice, compare them, and write a physical checklist in the results. In MCP `render`, it is designated as `idempotent_frames`. The basic first, middle, and last three frame inspections remain the same. The aesthetic quality of uninspected frames and images is not verified by this inspection.
- **Motion graphics status and feedback design** Production skills and agent/MCP prompts cover pre- and post-incident information, gaze, reading time, and fixing and reviewing specific defects. Intentional stopping and unverified playback/listening are distinguished, and the basis for comparison is recorded in `docs/research/motion-comparison-2026-10.md`.

- **Connection between MCP server and Claude·OpenAI** `frameforge mcp` (`mcp/server.mjs`, stdio default, `--http` checks 127.0.0.1 Streamable HTTP and Host): Tools `project_init`, `film_new`, `film_list`, `film_files` (Reject paths/symbolic links outside the work folder), `brief_check`, `lint`, `score`, `render` (progress notification, time limit), `contact_sheet`·`still` (PNG to image), `check`, `studio_start`/`studio_stop`, `read_skill`, prompt `make_motion_film`, `make_explainer`. `mcpServers`, `commands/` (make, check, studio), `agents/frameforge-maker.md` from the Claude Code plugin, `mcpb/manifest.json` and `npm run pack:mcpb` from the Claude Desktop extension, `.codex-plugin/mcp.json` from the Codex plugin, and `mcp.json`, portable `examples/agents/openai-agents.py`. Dependencies `@modelcontextprotocol/sdk` 1.32.1, `zod` 4.6.6.
- **Make it yourself first** Motion graphics works (showreel, ident, launch, promo) use self-rendering code. Runtime `<Canvas2D draw>` (picture after waiting for font), `<Bloom>`, `rng(seed)` random number sequence in `<ThreeCanvas>`, reference `references/bespoke.md`. For blocks, kits, and presets, see Appendix `references/utilities.md`. `references/showreel.md` only left standards and self-inspection. The template is the starting point of the three layers of shader, canvas, and DOM, and the previous explanation video pattern was `examples/samples/explainer-patterns/`. The audit does not count the overlap of identical letters with `aria-hidden`·`data-fx="ghost"` duplicate letters, and the intellectual standard is 0.3 seconds (letters outside the margin are followed at once by 0.3 seconds).
- **Blender 3D Skills and Studio** Skills `frameforge-3d-modeling`, `-3d-materials`, `-3d-lighting`, `-3d-animation`, `-3d-review`. Procedural softbox studio in `3d.json`, hollow class `subject.liquid`, glass `absorption`·`density`·`frost`, `view`(standard·agx·neutral), league `three-point`·`product`·`rim` and `light.ratio`, Automatic framing that doesn't get cut off if you subtract `subject.ops`, `subject.keys`, `motionBlur`, `scatter`, `denoise`, `radius`. The default `head` is a CC0 scanned bust (maintains normal map, sculpted bust if offline). `npm run blender -- <3d.json> --inspect` and `--review` (six-way sheets). Cycles erases PNG render-time text chunks so the same picture has the same bytes.
- **Protagonist shader presets** `shaders.planet`, `sun`, `sliced` (SDF bust·torus knot·lump, gloss·scanline·wireframe, `u_orbit`, `u_mix`), `orbits`. A 3D protagonist illuminated without assets.
- **Kinetic letter blocks** `WordBeat`, `Thread`, `TextField`, `WhipPan`, `BauhausMosaic`, `Toggle`(`src/blocks/kinetic.tsx`) and note `references/kinetic-type.md`.
- **inspection** Thank you code `corner_hud` (small letters left in the corner of more than half of the video, allowed with `data-hud="allow"`). `featureless` (3 consecutive flat or blurry frames) and `end hold` (last 2 seconds motion share less than 0.5) in frame-check.
- Create **concept first** Rule: `Concept:` paragraph before Structure. `references/showreel.md` was changed from a set scene list to a series-specific menu, eight named palettes, and a rule of no more than two series.
- **shader** `<Shader frag width height uniforms palette seed>`(`src/packages/shader.tsx`) and presets `shaders.iris`, `tunnel`, `liquid`, `grainField`, `gradientMesh`, `streaks`, `cubeField`. WebGL2, integer hashes, compilation errors are errors in that frame.
- **Post-processing effects** `<Glow>`, `<ChromaticShift>`, `<Scanlines>`, `<VhsGlitch>`, `<Extrude>`(`src/packages/post.tsx`).
- **kit props** `Bottle` (label, `tilt`, `bottleNeck`) and `Glass` (`fill`, `liquid`, `ice`, `glassLevel`).
- **Score Self-Check** `python3 scripts/assets/score.py --self-check`. For each hit, measure the transient, ducking back and forth, and the emphasis of the hit when created.

### fix {#고침}

- Fixes an issue where image loading failed because the PNG·JPEG·WebP·AVIF URL of **Project image path** external project `public/` was lost in the engine directory. Existing project path/symlink checking and public creation audio protection are maintained.

- **External project audio protection** Projects with the same slug can overwrite the engine's public-generated audio or read files from other projects, blocking external projects from writing, standard serving, and mixing publicly-generated audio until project-specific generation is implemented. Normal render preflight on external `audio.json`·`narration.json` also fails. Non-generated media from explicitly prepared project `public/` is available and takes precedence over engine media of the same name. Image/3D creation paths, arbitrary user code, and full access to the operating system are outside the scope of this protection.
- Inaudible hit: The song and the hit passed one limiter together and both hit the same ceiling (0 dB at peak). The music is played at the ceiling, and the hitting floor is limited to 4 dB above it. The weight of a tight hit does not go below 0.4. When created, the impact must be at least 4 dB louder than the previous 200 ms. `GENERATION` v4.
- The template's first appearance in the scene starts a few frames before the cut, so the cut frame is not empty.
- `blockMask` leaves a margin of 0.4em below and 0.3em on the left and right (Bodoni Moda italic j is cut to the left). `Clipped text` The error tells you the name of the block and how to fix it.
- score.py stopped at 90 bpm, 18.667 seconds due to a numpy shape error because the pad tail was longer than the automation curve.
- The render audit counted the letters hidden behind the opaque card in 3D as `text_overlap`.

- **Auxiliary movements and flow** `drift`, `breathe`(`src/packages/ambient.ts`), `<Stream>`/`streamPath`(`src/packages/stream.tsx`), all taken from `frameforge`.
- **thanks** `element_cropped` (`data-subject` element extends more than 2% outside the frame), `subject_overlaps_text` (main character obscures more than 20% of text).
- **block catalog** `src/blocks/`(`@/blocks`): letter 6, lower third 6 variants, card 6, chart 6, code block (4 modes), diagram 4. Common prop contract, motion probe, `CATALOG`. Samples `blocks-reel`, `data-reel`. Skill `frameforge-blocks`.
- **seam** `src/packages/seams.tsx`(`cutTheCurve`, `zoomThrough`, `inverseZoom`, `rackFocus`, `waterfallCut`, `waterfallEntry`, `nudge`, `<Seam>`) and `scripts/seam-check.mjs` (the seam at `<out>.motion.json` that the render uses) Measure the vectors `seam_mirrored_vector`, `seam_axis_swap`, `seam_dead_beat`, `seam_speed_mismatch`, `seam_pingpong`). Doctrine `references/seams.md`. Sample `seam-reel`.
- **narration** `scripts/assets/voice.py` (ElevenLabs, kokoro-onnx, macOS `say`, length estimate silent sequence, line-wise hash cache, `narration.timing.json`), `useNarration`, `<Voiceover>`, `<Subtitles>` (rail/embed), `<Formula>` (KaTeX), `scripts/narration-check.mjs`. Once you have the renderer and development server `narration.json`, you create the voice, and the music is pushed below the voice in the mix. Subtitle doctrine `references/captions.md`. Sample `narrated-explainer`. Skill `frameforge-voice`.
- **3D** `scripts/assets/blender.py` and `blender_scene.py` (`3d.json` shots rendered as deterministic PNG sequence with headless Blender), `scripts/assets/models.py` (Poly Haven CC0 model·HDRI, `models.lock.json`), `<ImageSequence>`, `<Model>`, `<Turntable>`, `<StudioLights>`. Sample `turntable-spot`. Skill `frameforge-3d`.
- **Creation background and effects** `<Generative>` and 9 types of systems, effects `colorCorrectionEffect`, `lutEffect`(.cube), `lightLeakEffect`, `vignetteEffect`, `grainEffect`, hand-drawn annotation `Highlight`, `Encircle`, `Underline`, `StrikeThrough`, `Box`, `Bracket`. Sample `generative-ident`. Skill `frameforge-generative`.
- **Renderer output** `.webm` (VP9, alpha), `.mov` (ProRes 4444, alpha), `.gif`, PNG sequence, `--transparent`, `--scale`, `--crf`, `--codec`, `--audio-codec`, `--muted`, `--strict-audit`. Each render leaves `<out>.motion.json` (movement record).
- **Gratitude and Tools** Studio `audit()` reports `text_outside_safe`, `text_overlap`, `contrast_low`, `text_too_small`, and the render log shows the line `audit`. Four check tables (frame, flash, seam, narration): `beatGrid`/`beatsFromSpec`/`loadBeats` and `scripts/assets/beats.py`, `scripts/silence-detect.mjs`, and `frameforge check`.
- **map blocks** `MapOutline`, `RouteMap`, `Markers` (`src/blocks/maps.tsx`) and `scripts/assets/geo.py` (Natural Earth public data, filters, simplifications, `geo.lock.json`). Sample `map-story`.
- **HLS output** `.m3u8`(h264/aac, 4 second fragment). **voice transcription** `scripts/transcribe.mjs` (whisper.cpp, including Korean, SRT and Caption JSON). **external animation adapter** `<Seekable>`, `useSeekable` (Drives Web Animations or seek adapters as frames).
- After two cross-reviews, I made changes: Blender script subject (mug, tile), Aurora curve border, one copy of subtitles, and `<Seam>` background bleed.
- Investigation Record `docs/research/motion-tools-absorption.md` (5 REA Evidence and Absorption Methods for Agents). Dependency `katex`(devDependencies).

### changed {#바뀜}

- **Distinguish between action and continuity** Distinguish between evidence that the object's path is continuous and evidence that the character actually carried or inserted it. Production guidelines have been strengthened to check the support/push/release of the hand and the reaction target in the final camera as the actual storage section.

- **Sorting 3D Fabrication Instructions** builtin The criteria for priority, uniform cropping, fixed end stop, and number of modifications have been organized according to the actual scene purpose and observation basis. We allow self-created assets and local scenes, and first evaluate representative screens and short actions that combine real typography and environments. We don't pass up the visual quality solely on the use of 3D or technical numbers.

- **Motion continuity and character diagnosis** The production path was specified to collate contact, object possession, body reaction, and completion status into actual sequences. The `text_overlap` message specifies that it is a DOM bounding box overlap, not an actual ink occlusion, and maintains the inspection criteria and diagnosis status.

- **Production from representative scenes** Motion skills·MCP prompts·maker·make commands are connected to first observe and modify representative scenes and key movements with real assets, typography, and lighting. We have organized a uniform number of shapes and colors, media restrictions, and movement guidelines for passing the diagnosis. This is a production process improvement and does not guarantee professional quality or user acceptance.
- **Entertainment Production Review** The motion skill guides you through reviewing the rewards' goals, conditions, small screen information hierarchy, and music scene beats and visual connections according to the brief. The limits of game/music local experiments and actual observations are recorded in `docs/research/entertainment-validation-2026-11.md`.
- **Editing the work and criticizing the results** MCP production prompts and skills read the brief, history, and sound of existing works and guide you to modify only the necessary files to reflect the latest explicit instructions. The corresponding events of the standard and candidate are compared in the actual stored video, specific differences are corrected, and the same section is re-examined. Partial MCP renders return the requested range of configured frames, and the pre-generation and network side effects of still image renders are not limited to frame selection alone. These guidelines alone do not guarantee autonomous results or creative quality parity for new session agents.
- **Partial Audio Context and MCP Cancellation** Audio contexts outside the range of non-snapshot partial renders are marked with `NOT_VERIFIED`. POSIX MCP cancellation signals a per-request process group, and when the CLI renderer receives SIGTERM, it attempts to terminate the Chrome it is tracking. Force-quitting of the renderer, separate session descendants, and complete cleanup of Chrome secondary processes and Windows are not guaranteed.
- **Motion sound effect length** When the renderer follows `FFPROBE_PATH` and cannot determine the length, it reports an error rather than arbitrarily replacing it with 1 second. Partial renders without an explicit full mix snapshot may result in missing motion sound tails before starting.
- **long motion sound sequence** Fixed an issue where the minimum and maximum values of many motion samples were calculated in an iterative manner and failed due to JavaScript function argument limits. We do not guarantee the performance of the entire render of the actual long-term video.
- **Frame Check Integrity** Do not report invalid FPS, explicit holds that leave less than two frames to compare, or decoding errors detected by FFmpeg as passes. For short videos where the default hold is longer than the video, the entire frame is analyzed.
- **Boundary Check Status** `frameforge check` does not enclose unmeasured boundaries with a PASS, but displays WARN or SKIP and the reason. The actual measurement error is FAIL and does not change the existing frame-check criteria. `pass` of MCP `check` is true only when all rows are PASS, and executions including WARN·SKIP without errors are distinguished by `noFailures: true`.
- **frame-check** Default end stop reduced from 2 seconds to 1 second (`--hold`). If the frozen section exceeds 1 second compared to the frame 0.5 seconds ago, it fails and outputs `motion share`. The old stopping indicator (compare to previous frame, fail at 4 seconds) only prints. Sample renders made with the old rules fail this criterion (`docs/research/benchmark-loop.md`).
- **letter blocks** `GlyphRise` default is word unit (`by="word"`, `stagger` 1, `rise` 8), `Typewriter` default is word unit (`by="word"`, `speed` 4). The character unit is `by="glyph"`.
- **Sort rules** Maintain the intended reading hold and causality of the process, and select auxiliary movements, typography, and texture according to the purpose of the scene and actual observation. Technical diagnostic results are reported separately from creative judgments.
- The default entry point for the studio and `npm run render` and `__VIDEO_ENTRY__` is `examples/samples/index.tsx`. The renderer's default composition is `KitLaunch`.
- `art.py` reads the motif kit list only from `src/assets/catalog.ts`. If it fails to read (the engine doesn't have `npm install`), it fails instead of falling back to a fixed list.
- Sound density checks (0.5 second intervals, up to sets every 4 seconds) are always turned on in MP4 renders.
- `verification.json` and `docs/reference/verification.md` only write down the current storage status.

### remove {#제거-1}

- The first demo entry points `examples/index.tsx` and `examples/Opening.tsx`, and the unused `tests/fixtures/entry.tsx`.
- Applicable sections of `examples/community/`, `community-compatibility.json`, and `THIRD_PARTY_NOTICES.md` for third party compatibility demos.
- External article summary `docs/references/opus-5-5/`.
- Nine comparative experimental works `cmp-motion-*` and plug-in test works `plugin-smoke-claude`, `plugin-smoke-codex`, and `docs/samples/compare.md`, `plan.md`, `reviews/`, and `docs/studio/process-log.md`. The results of the comparison are written in two sentences in `docs/guides/model-playbook.md`.
- Fourteen works created before the current rules (saas-launch, kinetic-typo, data-story, event-teaser, app-onboarding, logo-reveal, podcast-promo, education-explainer, countdown-hype, product-feature, recipe-steps, fitness-timer, travel-poster, weather-brief). The plan that Studio Test was reading has been moved to `tests/fixtures/`.
- `FRAMEFORGE_SFX_GUARD=off` escape route, `examples/<slug>.audio.json` specification location, `GENERATION` transfer memo, `src/components/magicui/magic-card.tsx` that was not used.
- The committed `scripts/assets/__pycache__/`. I added `__pycache__/` and `*.pyc` to `.gitignore`.

## [0.1.0] - 2026-10-20 {#010---2026-10-20}

This is the first public version. This is a partially compatible prototype. The numbers below are for repository root `verification.json`.

### add {#추가-1}

- **Core API.** `Composition`, `Folder`, `Still`, `Sequence`(`playbackRate`, `trimBefore`, `freeze`), `Series`, `Loop`, `Freeze`, `AbsoluteFill`, `Img`, `staticFile`, `interpolate`, `interpolateColors`, `spring`, `measureSpring`, `Easing`, `random`, `delayRender` series, `calculateMetadata`, `getInputProps`, `googleFont`. The math function is correct (`compatibility-benchmark.json`) within `1e-6` with the reference package 4.0.537 runtime value.
- **Media.** `Audio`, `Video`, `OffthreadVideo` (FFmpeg frame extraction), `AnimatedImage`(`ImageDecoder`), `Solid`, `CanvasImage`, `HtmlInCanvas`, `createEffect`, `Artifact`, `Track`, `Interactive`, `IFrame`.
- **package.** transition (`TransitionSeries`, fade, slide, wipe, flip, clockWipe, iris), player (`Player`, `Thumbnail`), path, shape, noise, motion blur, transformation and style interpolation, subtitles (SRT, VTT, TikTok style binding), layout measurement, audio/video utility, font load, zod schema helper, preload, `ThreeCanvas`, `Lottie`. Compare with 13,000 package oracles.
- **Renderer.** `scripts/render.mjs`. With Node's built-in `WebSocket`, it attaches to Chrome DevTools Protocol to capture PNG and creates H.264 (bt709 tag) and AAC 48 kHz with FFmpeg. `--frames` contact sheets, `--frame-range`, `--concurrency` (parallel chunks), `--pipe`, `--check-idempotent`.
- **Studio 2.0.** Composition rails, safe area overlay, Planning/Process/Coordination/Output tabs, Scene/Sound/Inspection/Process timeline, render queue and results card. The server API is loopback only.
- **Sound.** Music synthesis in `audio.json` for each work (`score.py`), sound effect resolution (ElevenLabs creation, Openverse CC0, in order of synthesis), drawing sound effect viewpoints from movement (`useMotionSound`, `MotionProbe`, `MotionSound`), sidechain ducking, sound effect density guard.
- **Asset.** 44-parameter motif kit (`src/assets/`), `assets.json` solver (`art.py`: host file, image command, Recraft, Openverse CC0 SVG, kit), SVG cleanup and palette recoloring, `<Art>`.
- **Inspection.** character truncation guard (render failure, studio display), deterministic lint (`npm run lint:video`), `frame-check` (blank screen, freeze, cornering, small elements), `flash-check` (approximate broadcast flash guidelines), `snapshot-diff` (PSNR), `score-report.py` (loudness).
- **CLI.** `bin/frameforge.mjs`(`init`, `new`, `studio`, `render`, `score`, `art`, `lint`, `check`) creates a piece in an out-of-repository project.
- **Agent plugin.** 7 skills plus Claude Code, Codex manifest, and marketplace files. `npm run skill:install`, `npm run skill:uninstall`.
- **document.** Installation, uninstallation, agent installation prompt, manual installation, API·Studio·Rendering·Inspection Reference, Contribution Guide, Security Policy, Third Party Notice.

### known limitations {#알려진-한계}

- We have not verified that the existing Remotion project can be run without modification or that it will produce the same output on a pixel-by-pixel basis.
- Music generation providers `elevenlabs`, `suno` are stubs.
- Created music, assets, and caches are stored in the engine storage even outside of the project.
- It has not been deployed to the npm registry.
