# installation {#설치}

This document covers all paths to installing Frameforge. Each step has a command to check if it has been installed. The way to erase is in [uninstall.md](uninstall.md).

Check [Requirements](#요구-사항) before installation. Installation instructions for each operating system are in [Follow from the beginning](manual.md#1-필요한-프로그램-설치).

| path | When to use it |
| --- | --- |
| [1. Get the repository](#1-저장소-받기) | Always. All other paths use this clone. |
| [2. Global `frameforge` command](#2-전역-frameforge-명령) | When creating a video in a folder outside the storage |
| [3. Claude Code plugin](#3-claude-code-플러그인) | When used as a skill in Claude Code |
| [4. Codex plugin](#4-codex-플러그인) | When using Codex CLI or ChatGPT desktop |
| [5. Cursor](#5-cursor) | When using Cursor |
| [6. Host that reads only the skill folder](#6-스킬-폴더만-읽는-호스트) | A host that reads skills folders without plugins, like Grok Build |
| [7. MCP Server](#7-mcp-서버) | When calling an engine with an MCP tool instead of a skill, such as Claude Desktop, claude.ai, ChatGPT, and OpenAI Responses·Agents SDK. The Claude Code and Codex plugins also launch this server. |

## Requirements {#요구-사항}

| item | If necessary | content |
| --- | --- | --- |
| Node.js | always | 24 or more. The renderer is attached to Chrome as a built-in Node `WebSocket`. There is no field `engines` in `package.json`. Checked on Node 24.20.0, npm 11.19.0. |
| Chrome 또는 Chromium | render | Find these paths in turn. `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`, `/Applications/Chromium.app/Contents/MacOS/Chromium`, `/usr/bin/chromium`, `/usr/bin/chromium-browser`, `/usr/bin/google-chrome`. If it's somewhere else, specify `CHROME_PATH`. Confirmed in Chrome 155. |
| FFmpeg, ffprobe | Render, inspect, `<Video>` | It is in `PATH` or is specified as `FFMPEG_PATH`, `FFPROBE_PATH`. Checked with FFmpeg 7.1.1. |
| Python 3, numpy | Works with sound, asset resolution | `scripts/assets/score.py` synthesizes music and sound effects with numpy. Checked in Python 3.14.4, numpy 2.4.4. |
| vtracer | selection | It is only used when converting PNG created with `FRAMEFORGE_IMAGE_COMMAND` to SVG. If not, `art.py` tries `pip install --user vtracer==0.6.15` once, and if it fails, PNG is used as is. |
| network | selection | `googleFont()` gets its fonts from Google Fonts. Openverse searches and https media downloads also use the network. |

A complete list of environment variables and their default values are in [environment variables](#환경-변수).

## 1. Get the repository {#1-저장소-받기}

1. Clone the repository.

   ```sh
   git clone https://github.com/jonsoku-dev/frameforge.git
   cd frameforge
   ```

2. Install dependencies. If you want to get the version fixed at `package-lock.json`, use `npm ci`.

   ```sh
   npm ci
   ```

3. Make sure the tool is visible.

   ```sh
   node --version        # v24 이상
   ffmpeg -version | head -1
   ffprobe -version | head -1
   python3 -c "import numpy; print(numpy.__version__)"
   ```

4. Check if the engine is running.

   ```sh
   npx tsc --noEmit
   npm test
   npm run dev           # http://127.0.0.1:4317 에서 스튜디오가 열리면 성공. Ctrl+C로 끕니다.
   ```

5. Check if it renders. If Chrome is not found, an error `Set CHROME_PATH to your installed Chrome/Chromium executable.` will appear.

   ```sh
   npm run render -- examples/samples/cafe-morning/entry.tsx CafeMorning renders/cafe-morning.mp4 --frame-range 0-89
   ffprobe -v error -show_entries stream=codec_name,width,height -of csv=p=0 renders/cafe-morning.mp4
   ```

   If the lines `h264,1920,1080` and `aac` appear, it is successful.

## 2. Global `frameforge` command {#2-전역-frameforge-명령}

`bin/frameforge.mjs` is a CLI that creates videos in folders outside the engine storage. Upload `npm link` to `PATH`.

1. Link from the engine repository. The global package name is `frameforge-local` and the command name is `frameforge`.

   ```sh
   npm link
   ```

2. Confirm.

   ```sh
   which frameforge
   npm ls -g --depth=0 | grep frameforge-local
   frameforge help
   ```

   If `frameforge-local@0.1.0 -> <엔진 경로>` is visible and `frameforge help` outputs the command list, it is successful.

3. Create a project.

   ```sh
   frameforge init ~/my-films
   cd ~/my-films
   frameforge new demo-spot
   frameforge lint demo-spot
   ```

   `init` creates `films/_template/`, `films/index.tsx`, `frameforge.json`, `package.json`, `README.md`. `new demo-spot` creates `films/demo-spot/` and registers `DemoSpot` with `films/index.tsx`. If `lint` outputs JSON containing `"findings": []`, it is successful.

If you do not want to use `npm link`, call all commands as `node <엔진 경로>/bin/frameforge.mjs <명령>`. How the CLI finds your engine and project is in [reference/cli.md](reference/cli.md).

## 3. Claude Code plugin {#3-claude-code-플러그인}

`.claude-plugin/marketplace.json` in the repository root declares a marketplace called `frameforge`, which has a plugin called `frameforge`.

1. Add a marketplace. Provide GitHub `owner/repo` or local clone path.

   ```sh
   claude plugin marketplace add jonsoku-dev/frameforge
   # 또는 로컬 클론
   claude plugin marketplace add /path/to/frameforge
   ```

2. Install the plugin.

   ```sh
   claude plugin install frameforge@frameforge
   ```

   To install interactively, open `/plugin` in a Claude Code session and select `frameforge` from the Marketplace.

3. Confirm.

   ```sh
   claude plugin marketplace list     # frameforge, 로컬 클론이면 Source: Folder (<경로>)
   claude plugin list                 # frameforge@frameforge, Status: enabled
   claude plugin validate /path/to/frameforge   # 로컬 클론이 있을 때
   ```

   In a new session, type `/frameforge:frameforge-create 20초 제품 소개 모션그래픽` to see if the skill pops up.

During development, it cannot be installed and can only be loaded in one session.

```sh
claude --plugin-dir /path/to/frameforge
```

## 4. Codex plugin {#4-codex-플러그인}

`.agents/plugins/marketplace.json` in the repository root is the `frameforge` marketplace for Codex, and `.codex-plugin/plugin.json` is the plugin manifest.

1. Add a marketplace. `owner/repo[@ref]`, Git URL, takes local path.

   ```sh
   codex plugin marketplace add jonsoku-dev/frameforge
   # 또는 로컬 클론
   codex plugin marketplace add /path/to/frameforge
   ```

2. Install the plugin. Write one of the two.

   ```sh
   codex plugin add frameforge@frameforge
   ```

   Alternatively, open `/plugins` in session `codex` and install `frameforge`.

3. Confirm.

   ```sh
   codex plugin marketplace list       # frameforge  <경로>
   codex plugin list | grep frameforge # frameforge@frameforge 줄의 상태가 not installed가 아님
   grep -n frameforge ~/.codex/config.toml
   ```

   A block `[marketplaces.frameforge]` is created in `~/.codex/config.toml`. In a new session, call the skill with `$frameforge-create 20초 제품 소개 모션그래픽`.

### Check installed code and preserve cache {#설치된-코드-확인과-캐시-보존}

If you renew your Marketplace source, do not assume that the MCP server or installation cache is already running the same code. Check the source path in `codex plugin marketplace list`, and also check the version folder in the installation cache. Example with version `0.1.0` in the default Codex home:

```sh
ls ~/.codex/plugins/cache/frameforge/frameforge/
frameforge_cache=~/.codex/plugins/cache/frameforge/frameforge/0.1.0
if [ -e "$frameforge_cache/.git" ]; then
  git -C "$frameforge_cache" status --short --branch
  git -C "$frameforge_cache" rev-parse HEAD
fi
```

If the versions are different, change the path to match the actual folder. Without Git information, this command cannot check the source revision. `git status` does not show ignored generated files, so files to be kept are checked separately.

`codex plugin remove` also removes the installation cache. If there are changed files or creations in the cache that need to be preserved, keep them separately first, and remove them only after confirming what needs to be deleted. `codex plugin marketplace upgrade` is a command that updates the Git marketplace snapshot; it does not update the work tree in the local marketplace. After installation or update, check again the actual behavior of the required tools in a new session.

## 5. Cursor {#5-cursor}

Cursor works by cloning the repository into a local plugin folder and restarting it.

```sh
git clone https://github.com/jonsoku-dev/frameforge.git ~/.cursor/plugins/local/frameforge
cd ~/.cursor/plugins/local/frameforge
npm ci
```

Restart Cursor and check.

```sh
ls ~/.cursor/plugins/local/frameforge/skills    # frameforge-* 폴더 11개
```

This route is a transfer of the guidance from `docs/plugin.md`. At the time of writing this article, I did not check whether the plugin was actually loaded by Cursor. If the cursor reads the skill folder (`~/.cursor/skills`), method 6 also works.

## 6. Host that reads only the skill folder {#6-스킬-폴더만-읽는-호스트}

Symbolically link the skill to hosts that read the skill folder without a plugin manifest, such as Grok Build.

```sh
npm run skill:install
```

This command links `skills/frameforge-*` 11 folders only to existing folders: `~/.claude/skills`, `~/.codex/skills`, `~/.cursor/skills`, and `~/.grok/skills`. Folders that do not exist are skipped to `skip <경로> (no such folder)`. If the same name already exists in the destination, it will be deleted and linked again, so if there is a manually created folder with the same name, move it first.

Confirm.

```sh
ls -l ~/.grok/skills | grep frameforge     # frameforge-* -> <엔진 경로>/skills/frameforge-*
npm run skill:uninstall -- --dry-run       # 지울 링크 목록만 출력, 아무것도 지우지 않음
```

## 7. MCP Server {#7-mcp-서버}

`frameforge mcp` is the server that issues CLI commands to the MCP tool (`mcp/server.mjs`). There is no engine logic, and `bin/frameforge.mjs` is executed without a shell with arguments determined for each tool. The engine runs locally and doesn't require a key. OpenAI or Anthropic model calls are made by your host.

| tools | What to do |
| --- | --- |
| `project_init` | Create a project folder and make it the default project for future calls |
| `film_new`, `film_list` | Create works from templates, list works and composition IDs |
| `film_files` | List of files in `films/<slug>/`, read, write. Absolute paths, `..`, and symbolic links are rejected |
| `brief_check`, `lint` | Brief inspection, crystalline lint |
| `score` | Create music and sound effects with `audio.json` |
| `audio_snapshot_prepare` | Reads the entire WAV of the specified project and creates a new manifest as specified (POSIX only, matching the source with the current source is not verified) |
| `render` | Convert the entire or frame section to `<프로젝트>/renders/` MP4. Returns a path and renderer JSON summary and sends progress notifications. Stops after 60 minutes by default |
| `contact_sheet`, `still` | Multiple frame sheets, returning one frame (default 0.5 times) as a PNG image |
| `video_frames` | Returns frames and original SHA/timestamps from saved MP4s in your project (POSIX only, not play/listen) |
| `check` | Table of `frameforge check --json` |
| `studio_start`, `studio_stop` | Launch the studio on 127.0.0.1 and return the URL, even turning it off during startup. Canceling a start request turns off the starting studio. Fail if the port is in use or there is already a studio for another project/port |
| `read_skill` | Read skills or reference documents (`frameforge-motion`, `frameforge-best-practices/bespoke`, etc.) by name. List if called without name |

Prompts `make_motion_film` and `make_explainer` receive the original request and give the order of brief → concept → handwritten code as `film_files` → `score` → `contact_sheet` → second trimming → `render` → `check` to the model.

A common provision is [1. Get the repository](#1-저장소-받기) (`npm ci` also installs the MCP SDK). The project is set in the following order: `--project <폴더>`, environment variable `FRAMEFORGE_PROJECT_DIR`, and current folder. If `frameforge.json` is not present, engine's `examples/samples` is used. You can also change it to the `project` (absolute path) argument for each tool.

```sh
node bin/frameforge.mjs mcp --help          # 이 클론에서. npm run mcp, npx frameforge mcp도 같음
frameforge mcp --project ~/my-films         # npm link 뒤 어디서나(stdio)
frameforge mcp --http --port 4319           # http://127.0.0.1:4319/mcp
```

`npx frameforge-local mcp` calls the clone uploaded globally as `npm link` because there is no package in the npm registry. If the linked clone is older than this version, `모르는 명령: mcp` appears, so update or relink the clone.

HTTP mode only opens on 127.0.0.1 and blocks with 403 if the `Host` header is not `127.0.0.1:<포트>` or `localhost:<포트>` (DNS rebinding defense). If you use a tunnel, you must add `--allow-host <터널 호스트>` and put a random string of at least 16 characters in the environment variable `FRAMEFORGE_MCP_TOKEN` (without it, the server will not start). All requests send the `Authorization: Bearer <토큰>` header, or for hosts that cannot send headers, the `/mcp/<토큰>` route is used. Don't write the token to a file, only open the tunnel when written and close it when finished.

### Claude Code {#claude-code}

If you install [3. Claude Code plugin](#3-claude-code-플러그인), `mcpServers` of `.claude-plugin/plugin.json` will float `node ${CLAUDE_PLUGIN_ROOT}/bin/frameforge.mjs mcp`. The default project is the session's project folder (`CLAUDE_PROJECT_DIR`). The server requires `node_modules` of the plugin folder, so I recommend adding a local clone to the marketplace (`claude plugin marketplace add /path/to/frameforge`, `npm ci` from the clone). If you installed from GitHub, run `npm ci` once from the installation path indicated by `claude plugin list`.

What the plugin ships with:

- `/frameforge:make <요청>` Complete one work and return the report (leave it to subagent `frameforge-maker`)
- `/frameforge:check <video.mp4> [slug]` Inspection table and corrections for each failure
- `/frameforge:studio [port|stop]` Studio URL

Confirm.

```sh
claude plugin validate /path/to/frameforge     # Validation passed (CLAUDE.md 경고 하나는 기존 그대로)
claude --plugin-dir /path/to/frameforge mcp list   # plugin:frameforge:frameforge: node .../bin/frameforge.mjs mcp - ✔ Connected
```

Long renders may cause the tool to timeout. Increase to milliseconds like `MCP_TOOL_TIMEOUT=1800000 claude`.

To attach only the server without a plugin, use `claude mcp add frameforge -- node /path/to/frameforge/bin/frameforge.mjs mcp --project ~/my-films`.

### Claude Desktop (.mcpb 확장) {#claude-desktop-mcpb-확장}

1. Create an extension. Packer (`@anthropic-ai/mcpb` 2.1.2) is received by `npx`.

   ```sh
   npm run pack:mcpb        # dist/frameforge.mcpb (약 2 kB)
   ```

2. In Claude Desktop, open `dist/frameforge.mcpb` in Settings → Extensions, or drag it into the window.
3. Enter the setting value. `Frameforge engine folder` (required) is the clone you finished with `npm ci`, `Project folder` is the folder you created with `frameforge init` (if empty, it's `examples/samples` in the engine), and `Chrome executable` is only put in if Chrome isn't in the default location.

An extension contains only a manifest and an entry file. Engines (Node dependencies, Chrome, ffmpeg, Python and numpy) cannot be included in the extension, so they load `mcp/server.mjs` of the clone set by the entry file. When you update a clone, you do not need to recreate the extension.

### claude.ai (웹) {#claudeai-웹}

claude.ai's custom connector requires a public HTTPS address because Anthropic servers connect to the MCP URL. This server is local only, requiring local Chrome and files to render. To write, insert `https://<터널 호스트>/mcp` into the connector with `frameforge mcp --http --port 4319 --allow-host <터널 호스트>` and the tunnel you launched (e.g. `cloudflared tunnel --url http://127.0.0.1:4319`). The no authentication warning above still applies. Additionally, this repository has a top-level `bin/` folder, so it is not subject to plugin installation by claude.ai and Cowork. Locally, I use the Claude Desktop extension.

### Codex {#codex}

If you install [4. Codex plugin](#4-codex-플러그인), `mcpServers` (`.codex-plugin/mcp.json`) of `.codex-plugin/plugin.json` will populate `node ./bin/frameforge.mjs mcp` in the plugins folder and set the tool timeout to 900 seconds. Since the plugin folder is the working folder, the project is given as the `FRAMEFORGE_PROJECT_DIR` (Codex is passed from the environment) or `project` argument to the tool. Skills are loaded together as is.

If no project is specified and `frameforge.json` is not found in the plugin folder and its parent folder, the engine's `examples/samples` is the default target. For installed plugins, this path may be the installation cache rather than the user's working folder. Check the paths `film_list` to `project` before creating or changing files. If this is not the project you want, write `project_init` in a new empty folder, or specify the absolute path to the project with `frameforge.json` as the `project` argument to the tool.

Just attach a server without a plugin.

```sh
codex mcp add frameforge -- npx frameforge-local mcp --project ~/my-films   # npm link 뒤
# 또는
codex mcp add frameforge -- node /path/to/frameforge/bin/frameforge.mjs mcp --project ~/my-films
codex mcp list                                                              # frameforge 줄이 보이면 성공
```

A long render adds `tool_timeout_sec = 1800` to `[mcp_servers.frameforge]` of `~/.codex/config.toml`.

### ChatGPT Developer Mode {#chatgpt-개발자-모드}

ChatGPT also requires a tunnel like claude.ai because the OpenAI server connects to the URL.

1. `FRAMEFORGE_MCP_TOKEN=<임의 문자열> frameforge mcp --http --port 4319 --allow-host <터널 호스트>` and launch a tunnel.
2. Turn on developer mode in ChatGPT Settings → Apps & Connectors → Advanced Settings, and select URL `https://<터널 호스트>/mcp/<토큰>`, No Authentication in Create Connector (the token is in the path).
3. Turn on that connector in the conversation and make requests in the order `make_motion_film`.

Tools are marked with `readOnlyHint`, `destructiveHint`, `idempotentHint`, `openWorldHint` so that ChatGPT only asks for confirmation for writing tools (`film_files`, `render`, etc.). There are no widgets (output templates). The image reverts to MCP image content.

### OpenAI Responses API {#openai-responses-api}

The `mcp` tool of the Responses API is also accessed from the OpenAI side, so a public URL (tunnel) is required.

```python
import os
from openai import OpenAI
client = OpenAI()   # OPENAI_API_KEY는 환경 변수에서
response = client.responses.create(
    model="<모델>",
    tools=[{"type": "mcp", "server_label": "frameforge", "server_url": "https://<터널 호스트>/mcp",
            "headers": {"Authorization": f"Bearer {os.environ['FRAMEFORGE_MCP_TOKEN']}"}}],
    input="read_skill로 frameforge-motion을 읽고 8초 아이덴트를 만들어 줘",
)
```

If `require_approval` is not specified, approval is prompted for each tool invocation. If you set it to `"never"`, the writing tool will be run without asking, so it will be used as the default at first.

### OpenAI Agents SDK {#openai-agents-sdk}

The Agents SDK launches the server as a local process, so there is no need for a tunnel. `examples/agents/openai-agents.py` starts the server using stdio, receives the appropriate prompt (`make_motion_film` or `make_explainer`) as an instruction, and completes the work.

```sh
python3 -m pip install openai-agents
export OPENAI_API_KEY=...        # 셸에서만. 파일에 적지 않습니다
python3 examples/agents/openai-agents.py ~/my-films "12초 제품 런칭 모션그래픽, 마지막에 이름"
```

## environment variables {#환경-변수}

It's all optional. If there is no value, the default value is used.

| variable | default | Where to read | meaning |
| --- | --- | --- | --- |
| `FRAMEFORGE_PORT` | `4318` | `scripts/render.mjs` | Vite server port floated by `npm run render`. Change when running multiple renders at the same time. The Studio Port (4317) and Render Port (fixed to 4318) in the Studio Output tab will not be changed. |
| `FRAMEFORGE_MCP_TOKEN` | None | `mcp/server.mjs` | Access token of the HTTP MCP server (at least 16 characters). Required when using `--allow-host` (tunnel). Send the request to path `Authorization: Bearer <토큰>` or `/mcp/<토큰>`. I don't write it in the file. |
| `FRAMEFORGE_PROJECT` | None | `vite.config.ts` | Project root outside the repository. There should be `frameforge.json` in that folder. `frameforge` Automatically inserted when CLI is run within the project. |
| `FRAMEFORGE_PROJECT_DIR` | current folder | `mcp/server.mjs` | The default project on the MCP server (folder with `frameforge.json`). `--project` comes first. If it is not a project, use `examples/samples` of the engine. |
| `FRAMEFORGE_ENGINE` | Folder above `mcp/` | `mcp/server.mjs`, `mcpb/server/index.mjs` | Engine clone used by the MCP server. The Desktop extension puts this in as a setting value. |
| `VIDEO_ENTRY` | `examples/samples/index.tsx` | `vite.config.ts` | Entry file read by Studio and Render. `npm run render` sets this value as the first argument. |
| `CHROME_PATH` | The first one in the list below | `scripts/render.mjs` | Chrome executable. The default list is Google Chrome on macOS, the Chromium app, and `/usr/bin/chromium`, `/usr/bin/chromium-browser`, and `/usr/bin/google-chrome`. |
| `FFMPEG_PATH` | `ffmpeg` | Renderer, studio inspection, inspection script, `score.py`, `art.py` | FFmpeg executable |
| `FFMPEG` | `ffmpeg` | `score.py`, `score-report.py` | Old name only seen without `FFMPEG_PATH` |
| `FFPROBE_PATH` | `ffprobe` | Vite middleware, studio inspection, `art.py`, `frame-check.mjs`, `snapshot-diff.mjs`, motion sound length inspection in renderer | ffprobe executable file. If `frame-check.mjs` and `snapshot-diff.mjs` do not have values, the path where `ffmpeg` of `FFMPEG_PATH` is changed to `ffprobe` is used. |
| `FRAMEFORGE_SFX_LICENSES` | `cc0` | `scripts/assets/sfx.py` | Permissive license for Openverse sound effects (comma list). If you allow CC BY with `cc0,by`, you get `CREDITS.md`. |
| `FRAMEFORGE_IMAGE_COMMAND` | None | `scripts/assets/art.py` | A shell command template that calls the host's image creation tool. Enter `{prompt}` and optionally `{out}`. Runs as a shell. |
| `OPENVERSE_URL` | `sfx.py`: `https://api.openverse.org/v1/audio/`, `art.py`: `https://api.openverse.org/v1/images/` | `sfx.py`, `art.py` | Openverse search endpoint. Two scripts use the same name with different meanings. If you set it to one, the other will call the wrong endpoint, so when setting it, attach it only to the command that runs the script. |

Secret values, such as tokens, that you put in the image command are placed before the shell profile or run command. There are not many files in the repository. When recording an image command, `art.py` masks the values ​​of environment variables whose names include `KEY`, `TOKEN`, `SECRET`, and `PASSWORD` with `<redacted>`.
