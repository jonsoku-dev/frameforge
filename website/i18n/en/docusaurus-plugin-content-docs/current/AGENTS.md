# AGENTS.md {#agentsmd}

This file is instructions for coding agents (Codex, Cursor, Grok Build, Claude Code, etc.) that work on this repository. The human-readable installation documents are [docs/manual.md](docs/manual.md) and [docs/install.md](docs/install.md).

## this repository {#이-저장소}

- Frameforge is an MIT engine that creates videos using React. This is an independent implementation not affiliated with Remotion.
- The package name is `frameforge-local` and the repository is <https://github.com/jonsoku-dev/frameforge>.
- The work is located in `examples/samples/<slug>/`. New work starts from `examples/samples/_template/`.
- When creating a work, follow `skills/frameforge-create/SKILL.md`, and when inspecting, follow `skills/frameforge-check/SKILL.md`. The overall rule is `skills/frameforge-best-practices/SKILL.md`.
- Do not open or move Remotion implementation files. The rule is an "independent implementation rule" of [CONTRIBUTING.md](CONTRIBUTING.md).

## From clones to first renders and studios {#클론부터-첫-렌더와-스튜디오까지}

Execute in order. Check the “success” conditions for each step and then proceed to the next step. If you fail, look at the "When You Fail" table below.

### 1. Check the programs you need {#1-필요한-프로그램-확인}

```sh
node -v                                   # 성공: v24 이상
ffmpeg -version | head -1                 # 성공: ffmpeg version ...
ffprobe -version | head -1                # 성공: ffprobe version ...
python3 -c "import numpy; print(numpy.__version__)"   # 성공: 버전 숫자
```

Find the Chrome path. The renderer looks at the paths below in order and, if not found, requests `CHROME_PATH`.

```sh
# macOS
ls "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" "/Applications/Chromium.app/Contents/MacOS/Chromium" 2>/dev/null
# Linux
ls /usr/bin/chromium /usr/bin/chromium-browser /usr/bin/google-chrome 2>/dev/null
```

If none appear, find the path to the installed Chrome executable and specify it as `export CHROME_PATH=<경로>`. For example, `google-chrome-stable` on Linux or `chrome.exe` on Windows are not in the default list.

### 2. Clones and dependencies {#2-클론과-의존성}

```sh
git clone https://github.com/jonsoku-dev/frameforge.git
cd frameforge
npm install
```

Success: produces `node_modules/` and completes without errors. `git clone` and `cd` are skipped if they are already in the clone.

### 3. Smoke test {#3-스모크-테스트}

```sh
npm test
```

Success: The last summary contains `fail 0`.

### 4. First render {#4-첫-렌더}

```sh
npm run render -- examples/samples/cafe-morning/entry.tsx CafeMorning renders/samples/first.mp4 --frame-range 0-89
```

Success: At the end, JSON is output with `"frames": 90` and `"seconds"`, resulting in `renders/samples/first.mp4`. This command creates music and sound effects first in `public/audio/generated/cafe-morning/`. If the same file already exists, the renderer stops at `Output already exists`, so either use a different name or delete the existing file.

Confirm.

```sh
ffprobe -v error -show_entries stream=codec_name,width,height,nb_frames -of csv=p=0 renders/samples/first.mp4
```

Success: lines `h264,1920,1080,90` and `aac` appear.

### 5. Check screen configuration {#5-화면-구성-검사}

```sh
npm run frame-check -- renders/samples/first.mp4
```

`frame-check` measures a finished video. It excludes the final one-second hold (30 frames at 30 fps, adjustable with `--hold`). Timing is based on the video’s frame rate and expressed in seconds. A three-second excerpt is expected to show `FAIL: thin share ...` because its opening contains blank frames. This step succeeds when the tool prints the `coverage`, `empty`, `static`, `motion share`, `huddled share`, and `thin` lines.

To see the entire piece, render `kit-launch` all the way through (this took about 46 seconds). kit-launch was created before the frozen section standard (1 second) was created, so now it comes out as `FAIL: frozen ...`. If you just look at the old standard stop indicator, it passes (`docs/research/benchmark-loop.md`).

```sh
npm run render -- examples/samples/kit-launch/entry.tsx KitLaunch renders/samples/kit-launch-check.mp4
npm run frame-check -- renders/samples/kit-launch-check.mp4     # 성공: frozen 외의 실패 없음
```

### 6. Studio {#6-스튜디오}

```sh
VIDEO_ENTRY=examples/samples/cafe-morning/entry.tsx npm run dev
```

Success: <http://127.0.0.1:4317> responds. Confirmation is that `curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:4317/` outputs `200`. Point the user to this URL. The server only opens on 127.0.0.1. If you float `npm run dev` without `VIDEO_ENTRY`, the entire sample (`examples/samples/index.tsx`) will open. The server will continue to run, so leave it in the background and turn it off when you're done.

### 7. Install plugin or skill (optional) {#7-플러그인이나-스킬-설치선택}

We only do it when the user wants us to. Choose the one that matches the host you are currently running.

| host | command | OK |
| --- | --- | --- |
| Claude Code | `claude plugin marketplace add jonsoku-dev/frameforge` Next `claude plugin install frameforge@frameforge` | `claude plugin list` to `frameforge@frameforge`, `Status: ✔ enabled` |
| Codex | `codex plugin marketplace add jonsoku-dev/frameforge` Next `codex plugin add frameforge@frameforge` | There is no `not installed` in the `frameforge@frameforge` line of `codex plugin list` |
| Cursor | Restart after `git clone https://github.com/jonsoku-dev/frameforge.git ~/.cursor/plugins/local/frameforge` | `ls ~/.cursor/plugins/local/frameforge/skills` |
| Grok Build, a host that only reads skill folders | In this clone `npm run skill:install` | `ls -l ~/.grok/skills | grep frameforge` |

To use a local clone as a marketplace, provide the clone path instead of `jonsoku-dev/frameforge`. Installed skills will be visible in new sessions. See [docs/install.md](docs/install.md) for more details.

## When you fail {#실패했을-때}

| symptoms | cause | to do |
| --- | --- | --- |
| `Set CHROME_PATH to your installed Chrome/Chromium executable.` | Chrome is not in the default path | Find the Chrome executable path and run it again with `CHROME_PATH=<경로> npm run render -- ...` |
| Rendering `Port 4318 is already in use` | Other render or studio output tabs use 4318 | Run on a different port like `FRAMEFORGE_PORT=4319 npm run render -- ...` |
| In the studio `Port 4317 is already in use` | Another studio is running | Use that server or enter `npm run dev -- --port 4330` and tell the URL. |
| `ModuleNotFoundError: No module named 'numpy'` | No numpy in Python | `python3 -m pip install --user numpy` and run again. If Homebrew Python blocks this `brew install numpy` |
| Can't find `ffmpeg` or `ffprobe` | Not in PATH | Install or specify `FFMPEG_PATH`, `FFPROBE_PATH` |
| `EPERM`, `EBUSY` in file operations | Another process (studio, editor, sync tool) is holding the file | Wait a few seconds and run the same command again. Notifies the user of the process writing the file if it continues |
| `Output already exists: ...` | Output file already exists | Write a different output name or delete the existing file |
| `Clipped text: ...` | Text is cut out of the mask | Increased mask space for the work. `docs/reference/quality-checks.md` Note |
| `Sound effects ... apart` or `Four sound effects within 4 s` | The sound effect is too dense | Fixed the sound effect interval of `audio.json` to be more than 0.5 seconds and less than three every 4 seconds. |

## work rules {#작업-규칙}

- Confirmation command. Type is `npx tsc --noEmit`, test is `npm test`, and work determinacy is `npm run lint:video -- <entry.tsx>`.
- Render results are stacked at `renders/`, generated sounds and pictures are stacked at `public/audio/generated/`, `public/assets/generated/`. All targets gitignore and no commits.
- Secret values (token, password) are not written to the file. The list of environment variables is [docs/install.md](docs/install.md#환경-변수).
- Removal follows the order [docs/uninstall.md](docs/uninstall.md).
