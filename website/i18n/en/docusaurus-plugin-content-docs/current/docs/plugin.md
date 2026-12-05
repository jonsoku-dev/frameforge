# Using Frameforge as an agent plugin (2026-10-20) {#frameforge를-에이전트-플러그인으로-쓰기-2026-10-20}

Frameforge is a portable agent plugin itself. We followed exactly what the baseline engine did (official documentation `docs/ai/claude-code-plugin`, `docs/ai/codex-plugin`, public manifests for monorepos `packages/agent-plugin`, `claude-code-plugin`): root `plugin.json` (agent-plugins.org schema) + `skills/<이름>/SKILL.md` + host-specific overlays (`.codex-plugin/plugin.json`, `.claude-plugin/plugin.json`) + Marketplace. File(`.claude-plugin/marketplace.json`, `.agents/plugins/marketplace.json`). Skill is the default path for hosts that read skills. For hosts that cannot read skills (Claude Desktop, claude.ai, ChatGPT, OpenAI Responses·Agents SDK), a local MCP server `frameforge mcp` will be installed starting from 2026-10-25. It is a thin layer that surrounds the CLI on the user's computer rather than a hosting server, and the skill text gives the same content as the `read_skill` tool.

## skill {#스킬}

| skill | Use |
| --- | --- |
| `frameforge-best-practices` | Full rules and reference documents (assets, motion, sound, checks, hosts). Entry point for other skills |
| `frameforge-create` | New work: Brief → Assets → Spot → audio.json → Register |
| `frameforge-motion` | Motion graphics (showreel, ident, launching, promotion): Design information, visual focus, and reading time for each event and implement it in a medium that suits the request. |
| `frameforge-assets` | Motif Kit, resolve assets.json (host image skill → creation → CC0 → kit), asset sheet |
| `frameforge-audio` | audio.json, generation/measurement, sound effects from movement |
| `frameforge-render` | 렌더 옵션(frame-range, concurrency, pipe, idempotent) |
| `frameforge-studio` | Floating the studio and taking stills |
| `frameforge-check` | Inspection order and cross-review |
| `frameforge-blocks` | Common contracts and selection methods for block catalogs (letters, lower thirds, cards, charts, codes, diagrams) |
| `frameforge-voice` | Narration first: narration.json → voice.py → scene with measured time → subtitle overlay → narration-check |
| `frameforge-3d` | 3d.json → Headless Blender PNG Sequence → ImageSequence, Poly Haven CC0 Model, ThreeCanvas Model |
| `frameforge-3d-modeling` | Picking subjects (scanned bust, builtin, Poly Haven, script), ordered subject.ops, auto-framing without clipping |
| `frameforge-3d-materials` | Look, clear/colored glass (IOR, absorption, liquid), actual PBR value, scan normal map maintenance, view color management |
| `frameforge-3d-lighting` | three-point·product·rim rig, key:fill:rim ratio for each subject, softbox studio |
| `frameforge-3d-animation` | Camera movement, subject.keys, motion blur of real movement, scatter, lens and movement rules |
| `frameforge-3d-review` | Numbers first (--inspect) followed by pictures (--review six-way sheet), one variable at a time |
| `frameforge-generative` | Algorithm declaration → Creation background system → Variable exposure, color correction, LUT, light leak, grain, hand drawing annotation |

When the user specifies a production model, the host proceeds with planning, assets, production, implementation, and modification with an approved model that can be actually used. The use of a kit is not mandated based on model rating alone. Requested settings and actual unconfirmed runtime IDs are reported separately. Image and vector tools are used after checking actual availability and permissions, and setting `FRAMEFORGE_IMAGE_COMMAND` does not authorize the use of separate paid services.

Motion production includes review of representative scenes from `frameforge-motion/visual-development`. Before the full timeline, we look at the scene with actual assets, typography, and lighting at delivery scale, fix the biggest visual weaknesses, and expand on key moves. This stage is connected to `/frameforge:make`, the maker agent, and MCP `make_motion_film`. The number of fixed shapes and colors or passing the machine inspection is not considered the standard for aesthetic completeness, and user quality rejection and inspection PASS are recorded separately.

## installation {#설치}

Check the installation and verification commands in [Host-specific installation documentation](install.md) and [Grok Build Guide](../website/docs/grok-build.md). When developing Claude Code plugins locally, open with `claude --plugin-dir /path/to/frameforge` and inspect with `claude plugin validate /path/to/frameforge`.

## Connection between MCP server and host {#mcp-서버와-호스트별-연결}

| file | host | What to do |
| --- | --- | --- |
| `mcp/server.mjs` | all | 16 tools and 2 prompts. stdio default, `--http --port` for Streamable HTTP of 127.0.0.1 (`/mcp`), Host inspection, `--allow-host` for tunnel (`FRAMEFORGE_MCP_TOKEN` required) |
| `mcpServers` of `.claude-plugin/plugin.json` | Claude Code | `node ${CLAUDE_PLUGIN_ROOT}/bin/frameforge.mjs mcp`, default project is `CLAUDE_PROJECT_DIR`. Do not place root `.mcp.json` (the session that opened this repository will read it as the project MCP) |
| `commands/make.md`, `check.md`, `studio.md` | Claude Code | `/frameforge:make`, `/frameforge:check`, `/frameforge:studio` |
| `agents/frameforge-maker.md` | Claude Code | A subagent who completes a work using only MCP tools. |
| `mcpb/manifest.json`, `mcpb/server/index.mjs` | Claude Desktop | `npm run pack:mcpb` → `dist/frameforge.mcpb`. Setting values are engine folder (required), project folder, and Chrome path. |
| `.codex-plugin/mcp.json` | Codex | `node ./bin/frameforge.mjs mcp`, `tool_timeout_sec` 900 in plugin folder |
| `mcp.json` | agent-plugins.org portable host | `type: stdio`, `${PLUGIN_ROOT}` |
| `examples/agents/openai-agents.py` | OpenAI Agents SDK | Start a server with stdio and use the prompt as a directive to create a work. The key is only the environment variable `OPENAI_API_KEY` |

List of tools, installation and verification by host, tunnel warnings (claude.ai, ChatGPT developer mode, Responses API requires public URL, no authentication on server) is in [install.md의 7번](install.md#7-mcp-서버).

## use {#사용}

`/frameforge:frameforge-create 20초 제품 소개 모션그래픽` (Claude) or `$frameforge-create ...` (Codex) in a new session. The work is created in `examples/samples/<slug>/` of the plugin repository, and the studio is launched in `frameforge-studio`.

Motion graphics plans the before and after information, maintenance elements, attention targets, and reading time of each event in `frameforge-motion`. Claude's `/frameforge:make` reviews actual renders and briefs and returns any substantiated defects back to the creator for correction and review. Report separately whether a separate reviewer was used and whether the song was actually played or listened to. Freeze frames or audio waveforms are not a substitute for normal speed playback and listening, and evaluations that are not possible will remain unverified. The `make_motion_film` prompt in MCP and the same skill in Codex also follow this planning/review path. If the technical check points out an intended read section, it reports a conflict with the actual state and does not make any cosmetic moves to clear the warning.

If you specify a frame number included in the output as `idempotent_frames: [0, 30, 59]` in MCP `render`, each frame is captured twice and compared. In case of success, the actual number checked appears in return `summary.idempotentFrames`. If omitted, repeat testing is not performed as before. This check only covers selected frames and does not guarantee determinism of the entire frame.

`frame_range` in MCP `render` is two zero or greater integers `[시작, 끝]` including both ends, and the start cannot be greater than the end. If omitted, the entire image is rendered.

Automatic sound generation for `score`, `voice` and normal renders in external projects temporarily fails to avoid overwriting engine paths shared with other projects. It also blocks the path to read commonly generated sounds. The generation function for each project has not been implemented, and the common path for generated images and 3D is a separate unresolved issue. Automatic creation is not performed in partial renders that use specified snapshots.

In partial render in a POSIX environment, the user-selected project relative path WAV and version 1 manifest (composition, fps, durationInFrames, sha256) can be specified together as `audio_snapshot`, `audio_snapshot_manifest`. Both arguments are required together with part `frame_range` and cannot be combined with silence or sheet output. Do not automatically select the latest snapshot. Reports the actual sound source and range of the returned summary. The use of a snapshot alone does not verify correspondence to the current source, actual listening, complete offline execution, or out-of-range bytes not being accessed.

`audio_snapshot_prepare` reads the entire WAV of the specified project relative path and creates a new manifest with the specified composition·fps·duration and SHA-256. Existing files are not overwritten. The match between the metadata provided by the caller, the WAV source, and the current source is not verified.

New works are created with `film_new`, and modifications to existing works are carried out by first reading the original brief, plan, source and designated save results. If there is a reference video, compare the scenes before, during, and after the same incident, the actual state, and the object of interest on the screen within the accessible range, and check the modified section again. Do not copy the factual errors in the standard. Comparisons that are not accessed or observed are recorded as NOT VERIFIED.

Fact status verification example: If the user input is team A's 1game 2–0 win and 2game A 3goal·B 2goal, the total based on A is 5–2C. 2When displaying the first score in the order B–A, it is 2–3, and when displaying the total in the order A–B, it is 5–2. Check the team order and cumulative status before and after scoring. In real work, the user's facts and intentions take precedence over this example. It is not written that the standards and results that were not accessible were compared, and it is not written that playback and listening were confirmed with only sample frames or waveforms.

If you specify a section in MCP `render`, the requested composition frame range is included in `requestedFrameRange` of the result. The number of `video_frames` starts from 0 inside the saved MP4. For example, if `[300, 359]` is rendered, saved image number 0 is composition number 300. If you don't know the scope, don't guess. Videos with different fps are matched by events or times rather than frame numbers.

MCP `video_frames` extracts up to 8 frames from the existing MP4 in the project with numbers starting from 0. Duplicate numbers are removed and returned in ascending order. The original path/SHA-256 and the actual presentation timestamp (`null` if unknown) of each frame are returned along with the image. `still` and `contact_sheet` re-render the current code, so use `video_frames` when checking the already saved video before modifying the code. The extract is not for normal speed playback or listening. Symbolic links between the source and path are not permitted. Python 3, FFmpeg, ffprobe and POSIX `openat` and `/dev/fd` are required, and Windows is not supported.

The project root and inode of the file are checked when opening and immediately before returning the results. Since there is no guarantee that the path changed between two tests and was restored or remained unchanged after return, SHA-256 is used as the identifier of the file actually observed. If the path contains a `..` component, it is rejected without normalization.

`pass` in MCP `check` is `true` only if all test rows are PASS. `noFailures` indicates whether the command ended without FAIL, so it can be `true` even if there is WARN or SKIP. For example, if the seam inspection is intentionally skipped with `Cuts: none`, it is `noFailures: true`, `pass: false` and does not mean a quality failure. WARN·SKIP is a normal tool response, and actual FAIL is returned as a tool error. Check each row and observation range together.

## Not yet {#아직-아닌-것}

- npm deployment: The engine has not yet been uploaded to the npm registry. Projects outside the repository can be created with `bin/frameforge.mjs` (`frameforge init/new/studio/render/score/art/lint/check`), and uploaded to the PATH with `npm link` (`docs/reference/cli.md`, installation is `docs/install.md`). It remains to place a path and product in the project that can be called without installation, like `npx frameforge`.
- The Codex plugin was verified through the local marketplace and was not registered in the ChatGPT directory.
- The MCP server was verified using stdio (test and actual render sessions) and HTTP (curl). I did not check the actual installation of .mcpb on Claude Desktop, Tunnel connection of ChatGPT developer mode/Responses API, and execution of Agents SDK example (key required).
- There is no authentication in HTTP mode. The tunnel only opens when in use.

### Scope of review of inspection orders {#검사-명령의-검토-범위}

`/frameforge:check` first reads the `frameforge-check` skill and reviews the presentation and information delivery of the saved video separately from the numerical test results. Even if all the numbers are PASS, don't skip this review. Stills recreated from current sources will not be replaced as evidence of existing MP4s, and inaccessible videos/briefs/playbacks/listenings will remain NOT VERIFIED. Requesting inspection alone does not constitute authorization to create new assets or re-render them. Existing user quality rejections will not be cleared by numerical PASS or self-review.
