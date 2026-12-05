# Out-of-repository project CLI {#저장소-밖-프로젝트-cli}

`bin/frameforge.mjs` This is a reference. Installation is in [../install.md](../install.md), and uninstallation is in [../uninstall.md](../uninstall.md). The entire command is viewed as `frameforge help`.

Please refer to [rendering.md](rendering.md#기존-전체-믹스로-부분-렌더하기) for preparation conditions and limitations of snapshots that use an existing full mix for partial renders.

## Writing from a project outside of the repository {#저장소-밖-프로젝트에서-쓰기}

`bin/frameforge.mjs` allows you to create a video in a folder outside of the engine storage. If you call `npm link` once in the engine repository, `frameforge` will be added to your PATH, otherwise call it `node <엔진>/bin/frameforge.mjs`.

```sh
frameforge init ~/my-films && cd ~/my-films     # films/_template, films/index.tsx, frameforge.json, package.json, README.md
frameforge new demo-spot                         # films/demo-spot, 컴포지션 id DemoSpot, films/index.tsx에 등록
frameforge score demo-spot                       # 음악과 효과음
frameforge studio --port 4330                    # 스튜디오, 파일 열기 링크는 이 프로젝트 경로를 가리킨다
frameforge render demo-spot DemoSpot out.mp4 --frame-range 0-59
frameforge audio-snapshot-prepare snapshots/full.wav DemoSpot 30 300 --output snapshots/full.json
frameforge render demo-spot DemoSpot part.mov --frame-range 30-59 --audio-snapshot snapshots/full.wav --audio-snapshot-manifest snapshots/full.json
frameforge render demo-spot DemoSpot checked.mp4 --check-idempotent --idempotent-frames 0,30,59 # 지정한 전환 프레임 반복 캡처
frameforge render demo-spot DemoSpot out.webm --transparent     # .webm/.mov/.gif/폴더/ 는 rendering.md "출력 형식"
frameforge check out.mp4 --film demo-spot        # frame-check, flash-check, seam-check, narration-check를 한 표로
frameforge art demo-spot / frameforge lint demo-spot
frameforge voice demo-spot                       # narration.json → 음성 파일과 narration.timing.json (voice.md)
frameforge blender demo-spot --frames 0-1        # 3d.json의 샷을 헤드리스 Blender로 (three-d.md)
frameforge models demo-spot                      # models.json의 CC0 모델·HDRI
frameforge seam-check out.mp4.motion.json --prompt films/demo-spot/prompt.md
frameforge narration-check demo-spot --prompt films/demo-spot/prompt.md
frameforge mcp --project ~/my-films             # MCP 서버(stdio). --http --port 4319는 http://127.0.0.1:4319/mcp, --allow-host는 터널 호스트 허용
```

`check <video> [--fps 30] [--film <slug|폴더>] [--prompt prompt.md] [--json]` checks frame-check, flash-check, seam-check, narration-check, and brief in order and marks `검사  PASS|WARN|FAIL|SKIP  한 줄 요약`. Any FAIL results in an exit code of 1; WARN and SKIP do not result in an exit code of 1. frame-check and flash-check always run. seam-check runs with the script and `--prompt` (if not, prompt.md in the `--film` folder) when there is a script and `<video>.motion.json`, and narration-check runs when there is a script and `narration.timing.json` in the `--film` folder. At this time, the specified `--fps` and `--prompt` (if not available, `prompt.md` in the work folder) are transmitted to check scene transitions during narration and the length of the work based on the same standard. Without scene tables, no scene boundary checks are performed, and numerical rolls do not imply actual listening or acceptance of creative quality. If the required file is not found, write SKIP and the reason. If seam-check fails to measure the motion of a boundary or some boundary is outside the render bounds, it will display a WARN and the original finding code. SKIP if a cut is specified as `Cuts: none` or all boundaries are outside the render range, WARN if no cut is found but no cut is specified. It is PASS only when all measured boundaries are fine. `--json` is `[{check, status, detail}]`, and the existing judgment criteria for frame inspection remain the same.

CLI looks for the engine in its file location and the project in `frameforge.json` (`{"engine", "films"}`), found by going up in the current folder. In the engine repository (no `frameforge.json`), slug means `examples/samples/<slug>` and the rest is the same as the npm script. In project mode, `FRAMEFORGE_PROJECT` runs Vite's `server.fs.allow` and Studio API (`/api/project`, open file) as a project. To prevent conflicts in the common path of generated audio, reading `score`·`voice` of external projects and public generated audio is temporarily blocked. Non-generated audio prepared directly in Project `public/` can be used. Generated assets (`public/assets/generated/<slug>`) and cache (`.cache`) are still shared across engines, so watch out for slug conflicts. Studio render results are written in `renders/studio/` of the project.
