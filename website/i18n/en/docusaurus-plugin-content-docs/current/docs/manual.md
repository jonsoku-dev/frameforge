# Follow from the beginning {#처음부터-따라-하기}

This document is a step-by-step guide for people to create and delete their first video on a computer with nothing installed. I've attached the expected output for each step. The output is a reduced version of the run on macOS (Apple Silicon) on 2026-10-20. The path and time will vary from computer to computer.

To leave it to the agent, see [agent-install.md](agent-install.md), and for details of each installation path and environment variables, see [install.md](install.md).

## 1. Install necessary programs {#1-필요한-프로그램-설치}

Requires Node.js 24 or higher, Git, FFmpeg (including ffprobe), Python 3 and numpy, and Chrome.

### macOS (Homebrew) {#macos-homebrew}

```sh
brew install node@24 git ffmpeg python numpy
brew install --cask google-chrome
```

`node@24` is keg-only, so it may not be added to the PATH immediately. At the end of the installation, run the line `echo 'export PATH=...' >> ~/.zshrc` that Homebrew tells you to do. If you already use a version manager such as nvm, replace it with `nvm install 24`.

### Ubuntu (apt) {#ubuntu-apt}

Node in the Ubuntu default repository is older than 24, so get it from the NodeSource repository.

```sh
curl -fsSL https://deb.nodesource.com/setup_24.x | sudo -E bash -
sudo apt install -y nodejs git ffmpeg python3 python3-numpy chromium-browser
```

To use Chrome, install Google's `.deb`. At this time, if the executable file is not in the renderer's default list (`/usr/bin/chromium`, `/usr/bin/chromium-browser`, `/usr/bin/google-chrome`), specify it as `export CHROME_PATH=$(command -v google-chrome-stable)`. The Ubuntu procedures have not been run at the time of writing this document.

### Windows (winget) {#windows-winget}

```powershell
winget install OpenJS.NodeJS.LTS Git.Git Gyan.FFmpeg Python.Python.3.13 Google.Chrome
py -m pip install numpy
```

I haven't checked on Windows. There are three known differences. There is no Windows path in the default Chrome list of renderers, so `CHROME_PATH` is required (`$env:CHROME_PATH = "C:\Program Files\Google\Chrome\Application\chrome.exe"`). The npm script calls `python3`, so Python should be run with that name. `npm run skill:install` creates a symbolic link, so you will need developer mode or administrator privileges. If you get stuck, it's safer to follow the Ubuntu procedure above in Ubuntu on WSL2.

### OK {#확인}

```sh
node -v
ffmpeg -version | head -1
ffprobe -version | head -1
python3 -c "import numpy; print(numpy.__version__)"
```

Expected output:

```text
v24.20.0
ffmpeg version 7.1.1 Copyright (c) 2000-2025 the FFmpeg developers
ffprobe version 7.1.1 Copyright (c) 2007-2025 the FFmpeg developers
2.4.4
```

If Node is lower than v24, the renderer will not stick to Chrome.

## 2. Clone and Install {#2-클론과-설치}

```sh
git clone https://github.com/jonsoku-dev/frameforge.git
cd frameforge
npm ci
npm test
```

Expected output (last part):

```text
ℹ pass 144
ℹ fail 0
```

The number of tests varies by version. `fail 0` is sufficient.

## 3. First render {#3-첫-렌더}

Render the first 3 seconds of sample `cafe-morning`.

```sh
npm run render -- examples/samples/cafe-morning/entry.tsx CafeMorning renders/cafe-morning.mp4 --frame-range 0-89
```

Expected output (reduced):

```text
{"slug": "cafe-morning", "files": ["music.wav", ...]}
30/90 frames
60/90 frames
90/90 frames
{
  "outputLocation": ".../renders/cafe-morning.mp4",
  "composition": {"id": "CafeMorning", "width": 1920, "height": 1080, "fps": 30, "durationInFrames": 600},
  "frames": 90,
  ...
  "seconds": 11.0
}
```

The first line is the result of creating music and sound effects. The first time you run it, creation will take a few more seconds. Check the file.

```sh
ffprobe -v error -show_entries stream=codec_name,width,height,nb_frames -of csv=p=0 renders/cafe-morning.mp4
```

```text
h264,1920,1080,90
aac,142
```

If `Set CHROME_PATH to your installed Chrome/Chromium executable.` appears, specify the Chrome path as `CHROME_PATH` and run it again. When you see `Output already exists`, rename the output file.

## 4. Open the studio {#4-스튜디오-열기}

```sh
VIDEO_ENTRY=examples/samples/index.tsx npm run dev
```

Open <http://127.0.0.1:4317> in your browser. Select a work from the list on the left and play it. The tabs on the right are Planning, Process, Coordination, and Output. If you request a render from the Output tab, you will get results in `renders/studio/<slug>/`. To drag, press Ctrl+C in the terminal.

If `Port 4317 is already in use` appears, another studio is already floating. Open that window or launch it with `npm run dev -- --port 4330` and open <http://127.0.0.1:4330>.

Descriptions for each tab are in [reference/studio.md](reference/studio.md).

## 5. Create your work with templates {#5-템플릿으로-작품-만들기}

Create the project in an external folder to avoid touching the engine repository.

```sh
npm link                      # 엔진 저장소에서 한 번
frameforge init ~/my-films
cd ~/my-films
frameforge new demo-spot
```

Expected output:

```text
/Users/you/my-films 를 만들었습니다. cd /Users/you/my-films && frameforge new <slug>
/Users/you/my-films/films/demo-spot 를 만들고 /Users/you/my-films/films/index.tsx 에 DemoSpot 를 등록했습니다.
```

Five files will be created in `films/demo-spot/`.

| file | What to fix |
| --- | --- |
| `prompt.md` | Planning. Write first. One sentence of purpose, four colors, two fonts, scene table |
| `Spot.tsx` | frame function. screen and movement |
| `assets.tsx` | Self-drawn picture (when necessary) |
| `audio.json` | Music atmosphere, tempo, section, sound effects |
| `entry.tsx` | Entry file that only registers this work |

The rules are in [samples/rules.md](samples/rules.md) and the writing method is in [guides/motion-graphics.md](guides/motion-graphics.md). View into the studio while you fix it.

```sh
frameforge score demo-spot
frameforge studio
```

## 6. Render and inspection {#6-렌더와-검사}

```sh
frameforge lint demo-spot
frameforge render demo-spot DemoSpot out.mp4
frameforge check out.mp4
```

`lint` means `"findings": []` is a pass. Rendering the template as is took about 52 seconds for 600 frames. Expected output of `check` (shortened):

```text
out.mp4 1920x1080 600f (hold 60)
  coverage min ... median ...
  ...
  PASS
{
  ...
  "pass": true
}
```

The first part is `frame-check` (blank screen, still, centered, small element), the second part is `flash-check` (blinking). `FAIL: static ...` means a section that is paused for more than 4 seconds, and `FAIL: thin share ...` means there are many frames without headline-level elements. The standard is a configuration minimum of [samples/rules.md](samples/rules.md). `frame-check` is a tool that measures the entire video, so short sections may fail.

The inspection tool description is in [reference/quality-checks.md](reference/quality-checks.md).

## 7. Clear {#7-지우기}

The full sequence and confirmation instructions are in [uninstall.md](uninstall.md). If you installed it according to this document, it will end up as below.

```sh
npm unlink -g frameforge-local        # 엔진 저장소에서
rm -rf ~/my-films                     # 남길 작품은 먼저 옮깁니다
cd .. && rm -rf frameforge            # 생성된 소리, 그림, 캐시도 함께 지워집니다
which frameforge                      # 아무것도 출력하지 않으면 끝
```
