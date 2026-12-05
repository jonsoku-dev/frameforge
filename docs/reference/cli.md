# 저장소 밖 프로젝트 CLI

`bin/frameforge.mjs` 레퍼런스입니다. 설치는 [../install.md](../install.md), 지우는 법은 [../uninstall.md](../uninstall.md)에 있습니다. 전체 명령은 `frameforge help`로 봅니다.

기존 전체 믹스를 부분 렌더에 쓰는 스냅샷의 준비 조건과 제한은 [rendering.md](rendering.md#기존-전체-믹스로-부분-렌더하기)를 참고하세요.

## 저장소 밖 프로젝트에서 쓰기

`bin/frameforge.mjs`가 엔진 저장소 밖 폴더에서 영상을 만들게 해 준다. 엔진 저장소에서 `npm link`를 한 번 하면 `frameforge`가 PATH에 올라가고, 아니면 `node <엔진>/bin/frameforge.mjs`로 부른다.

```sh
frameforge init ~/my-films && cd ~/my-films     # films/_template, films/index.tsx, frameforge.json, package.json, README.md
frameforge new demo-spot                         # films/demo-spot, 컴포지션 id DemoSpot, films/index.tsx에 등록
frameforge new night-harbor --style glow-sketch # 키트와 스타일의 기본 길이로 시작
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

## 스타일 카탈로그

```sh
frameforge style list
frameforge style get glow-sketch
frameforge style get 2
frameforge style search 고래
```

`list`는 번호순 목록을, `get`은 스타일 가이드, 키트 조각의 이름·인자·기본값과 샘플 경로를 JSON으로 출력합니다. `search`는 ID, 팩, 스프링을 포함한 카탈로그 값에서 검색어를 찾습니다. JSON 키 이름은 검색에서 제외합니다. `new --style`은 ID나 번호를 받아 키트와 기본 길이를 적용합니다. 스타일에 맞는 `audio.json`과 음악 재생 코드도 만듭니다.

## 렌더 검사

`render --frames`는 접촉 시트를 단일 `.png`로 저장합니다. 폴더에 프레임을 저장할 때는 `--frame-range`와 `folder/`를 사용합니다.

`check <video> [--fps 30] [--film <slug|폴더>] [--prompt prompt.md] [--json]`은 frame-check, flash-check, seam-check, narration-check와 예상 오디오 스트림을 차례로 확인하고 `검사  PASS|INFO|FAIL|SKIP  한 줄 요약` 표를 찍습니다. FAIL이 하나라도 있으면 종료 코드 1이며 INFO과 SKIP은 종료 코드 1로 바꾸지 않습니다. frame-check와 flash-check는 항상 돕니다. seam-check는 스크립트와 `<video>.motion.json`이 있을 때 `--prompt`(없으면 `--film` 폴더의 prompt.md)와 함께 실행하고, narration-check는 스크립트와 `--film` 폴더의 `narration.timing.json`이 있을 때 실행합니다. 이때 명시한 `--fps`와 `--prompt`(없으면 작품 폴더의 `prompt.md`)를 전달하여 나레이션 도중의 장면 전환과 작품 길이를 같은 기준으로 검사합니다. 장면표가 없으면 장면 경계 검사는 수행되지 않으며, 실제 청취와 품질 검토는 저장된 결과로 수행합니다. 필요한 파일이 없으면 SKIP과 이유를 적습니다. seam-check가 경계의 모션을 측정하지 못했거나 일부 경계가 렌더 범위 밖이면 INFO과 원래 finding 코드를 표시합니다. 컷을 `Cuts: none`으로 명시했거나 모든 경계가 렌더 범위 밖이면 SKIP, 컷을 찾지 못했으나 컷 없음이 명시되지 않았으면 INFO입니다. 측정한 경계가 모두 문제없을 때만 PASS입니다. `--json`은 `[{check, status, detail}]`이며 개별 frame-check 명령은 기존 판정을 유지합니다.

CLI는 엔진을 자기 파일 위치에서, 프로젝트를 현재 폴더에서 위로 올라가며 찾은 `frameforge.json`(`{"engine", "films"}`)에서 찾는다. 엔진 저장소 안(`frameforge.json` 없음)에서는 slug가 `examples/samples/<slug>`를 뜻하고 나머지는 npm 스크립트와 같다. 프로젝트 모드에서는 `FRAMEFORGE_PROJECT`가 Vite의 `server.fs.allow`, 스튜디오 API(`/api/project`, 파일 열기), 생성 오디오·에셋 경계를 프로젝트로 돌린다. 외부 프로젝트의 `score`·`voice`와 일반 렌더 자동 생성은 `<프로젝트>/public/audio/generated/<slug>/`에, `art`·`blender`·`models`·`geo`와 일반 렌더의 `assets.json` 자동 해결은 `<프로젝트>/public/assets/generated/<slug>/`에 저장된다. 스튜디오와 렌더는 두 종류 모두 해당 프로젝트에서 읽고, `narration-check`는 해당 프로젝트의 생성 음성을 읽는다. 외부 실행에서는 엔진의 공용 생성 오디오(`public/audio/generated/`) 전체를 읽거나 덮어쓰는 경로를 차단한다. 생성기는 다른 프로젝트에 쓰거나 심볼릭 링크를 통해 허용된 쓰기 경계를 벗어날 수 없다. 외부 실행의 `/assets/generated/<slug>/...`는 해당 프로젝트의 파일로만 풀리며, 엔진의 작품별 생성 에셋은 경로 별칭이나 심볼릭 링크로도 읽을 수 없다. 공용 CC0 스캔 캐시는 엔진의 `.cache/frameforge-scans/`에서 공유한다. 프로젝트 `public/`에 직접 준비한 비생성 오디오·이미지도 사용할 수 있다. 공용 캐시(`.cache`)는 엔진에서 공유한다. 스튜디오 렌더 결과는 프로젝트의 `renders/studio/`에 쓴다.
