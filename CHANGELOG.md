# 변경 이력

이 프로젝트는 [Semantic Versioning](https://semver.org/lang/ko/)을 따릅니다. 형식은 [Keep a Changelog](https://keepachangelog.com/ko/1.1.0/)를 따릅니다.

## [Unreleased]

## [0.5.0] - 2026-12-06

### 추가

- 호스트의 이미지 생성으로 배경, 인물, 소품과 질감을 만들고 Frameforge에서 움직임, 글자, 오디오를 합성하는 제작 지침을 추가했습니다.
- `frameforge raster-sheet`는 투명 PNG를 조각으로 나누고 프로젝트 안에 피벗 목록, 미리보기와 닮은 포즈 정보를 저장합니다. `Sprite`, `SpriteJoint`, `SpritePoses`로 조각을 조립하고 프레임별 포즈를 재생합니다. 페이퍼 컷아웃의 `paperRaster`는 이미지의 투명도를 따라 단면과 그림자를 그립니다.
- 엔진과 스타일 샘플을 끝까지 렌더하는 `scripts/check-samples.mjs`를 추가했습니다. 이 스크립트는 `check`를 실행하고 잘림 감사 기록도 확인합니다.

### 달라진 동작

- 글자 잘림이 영상과 스틸 렌더를 멈추지 않습니다. 렌더 감사와 CLI·MCP `check`는 화면에 그려진 위치에서 발견한 잘림을 프레임 구간과 마지막 프레임 상태와 함께 보고합니다. 표시 없는 잘림은 FAIL이며 최대 잘림 거리와 수정 힌트를 표시합니다. `data-clip="allow"` 표시가 있으면 INFO를, 감사 기록이 없으면 SKIP을 표시합니다. 내장 텍스트 블록은 이동하는 글자가 자기 마스크의 아래쪽에서 잘리는 경우만 허용하며 정착 위치의 잘림은 계속 보고합니다.
- 일반 렌더의 최종 믹스 목표를 −16 LUFS에서 −14 LUFS로 바꿨습니다. 실제 피크 천장(−1 dBTP), AAC·Opus 인코딩 여유(2 dB), 리미터 이득 감소 한도(6 dB)는 유지합니다. 인코딩한 믹스가 목표에서 1 LU 넘게 벗어나면 최종 측정값과 이유를 보고합니다.
- 페이퍼 컷아웃의 `StyleCanvas`는 기본으로 흐린 하늘을 그립니다. 해와 달은 광원을 지정할 때 그립니다. `skyColors`와 `CloudBank`의 색으로 하늘과 구름을 맞출 수 있습니다.
- 캡처용 Chrome은 GPU 래스터화를 끄고 문서 전체를 기록한 뒤 컴포지션 영역만 PNG로 저장합니다. SVG 필터와 회전 래스터가 있는 검증 장면에서도 같은 프레임을 다시 찾았을 때 캡처가 일치했습니다. 지연 로딩 이미지는 캡처 전에 디코딩합니다. macOS에서 `CafeMorning` 450프레임을 동시 실행 4로 한 번씩 측정한 시간은 기존 뷰포트 캡처 23.43초, 전체 기록 캡처 21.83초였습니다.
- 스타일 가이드는 소재, 빛, 색, 형태의 규칙과 요청에 맞는 소품·제목을 설계하는 방법을 설명합니다. 새 스타일 작품은 재질을 보여 주는 짧은 예제로 시작합니다. 벤토와 글로우 스케치의 시작 장면은 8초 전체에 걸쳐 움직입니다.
- 스타일 조회는 조각마다 호출 예제, 인자 형태와 반환 타입을 제공합니다. 벤토는 카드 팔레트, 고리 트랙 색, 차트 글자 크기와 범례 간격을 조정할 수 있습니다. 글로우 스케치는 발광 글자, 선의 중심색과 손그림처럼 떨리는 선을 지원합니다.
- 통합 캡처에서 확인한 픽셀 차이를 반영해 벤토 대시보드, 글로우 스케치, 페이퍼 컷아웃의 샘플 포스터를 다시 렌더했습니다.

### 수정

- 외부 프로젝트의 로컬 오디오는 프로젝트의 `public/`에서 찾습니다. 파일이 없거나 엔진의 절대 경로 및 파일시스템 URL을 넘기면 프로젝트 공개 URL을 안내하거나 경로를 거부합니다. 엔진의 호스트 에셋은 외부 프로젝트에서 읽을 수 없으며 호스트 래스터는 자기 프로젝트 안에 있어야 합니다.
- `raster-sheet`는 자르기 경계가 반투명 가장자리를 가로지르면 조각 이름과 조정할 옵션을 알려 줍니다. 잘못된 격자나 손상된 PNG, `art`의 호스트 래스터 경계 오류는 읽을 수 있는 메시지로 보고합니다.
- `Sprite`는 양의 유한한 이미지 크기를 요구하며, `SpritePoses`는 빈 포즈 목록의 오류를 설명합니다. 심볼릭 링크로 표기한 프로젝트 절대 오디오 경로도 공개 URL 사용을 안내합니다.
- 스타일 키트는 잘못된 색, 크기, 간격 값이 들어오면 지원하는 형식을 안내합니다. 공개한 조각의 호출 예제는 실제 키트의 타입과 Chrome 렌더로 확인합니다.
- 엔진 샘플에서 화면 전환에 필요한 의도적 잘림을 표시했습니다. MorphUi는 화면 안에 들어온 슬라이더 글자를 페이드인하고 완전히 투명한 엔딩 글자를 숨깁니다.

- GitHub Pages의 영어·한국어·일본어 시작 안내를 현재 CLI에 맞췄습니다. 변경된 레퍼런스는 번역이 갱신될 때까지 최신 원문을 표시합니다.
- MCP 서버의 잠금 파일과 무의존성 번들에서 `hono`, `@hono/node-server`, `cross-spawn`을 보안 수정 버전으로 갱신했습니다.

## [0.4.0] - 2026-12-06

### 제거

- 음악·효과음 합성기와 Openverse 효과음 검색, `score` CLI·MCP 도구, `audio.json` 생성 사양과 캐시, 박자 추출 CLI, 움직임 기반 자동 효과음 배치를 제거했습니다.
- Blender·Three 기반 3D 샷, 모델·HDRI 다운로드, 3D 샘플과 스킬을 제거했습니다.
- 음성 생성, 내레이션 검사, 전사와 관련 샘플을 제거했습니다.
- 지도 블록, 지리 데이터 생성과 지도 샘플을 제거했습니다.
- Studio 화면, 서버 API, 실행 명령과 관련 도구를 제거했습니다. 렌더러는 전용 브라우저 진입점을 사용합니다.

### 달라진 동작

- 렌더 페이지는 Tailwind의 `theme`과 `utilities` CSS 레이어를 불러오지 않습니다. 해당 레이어에 의존하는 작품은 렌더 결과가 달라질 수 있습니다.
- 새 작품은 음악과 효과음 없이 시작합니다. 제작자가 준비한 프로젝트 WAV를 `<Audio>`에 연결하면 렌더가 믹스와 음량을 처리합니다. 필수 제작 경로 여섯 진입점은 합계 8,000자 이내입니다.
- 제작 서브에이전트 `frameforge-maker`에 `Write`와 `Bash`를 추가했습니다. 메이커는 합성 스크립트를 작성하고 실행해 작품용 WAV를 직접 만들 수 있습니다. `frameforge-reviewer`는 읽기 전용입니다.
- 엔진 밖 프로젝트의 렌더, 스틸 생성과 개발 서버는 엔진의 `public/audio/` 접근을 차단합니다. 외부 프로젝트의 작품용 로컬 오디오는 해당 프로젝트의 `public/audio/<slug>/`에 두고 `/audio/<slug>/` 아래 경로로 참조하세요.
- `brief-check` 명령과 MCP `brief_check` 도구를 제거했습니다. 브리프에는 요청 원문과 정리할 빈틈을 남기고 제작 지침에 따라 검토합니다.
- 렌더의 `--strict-audit` 옵션과 직접 배치한 효과음의 밀도 제한을 제거했습니다.
- CLI와 MCP의 `check`에서 정지, 구도, 이음새 같은 연출 관련 지적을 INFO로 표시합니다. 디코딩 오류, 모든 프레임이 단색인 영상, 검사 실행 오류는 FAIL입니다. MCP `check`의 `pass`는 모든 행이 PASS일 때만 참이고 `noFailures`는 FAIL이 없을 때 참입니다.
- POSIX의 MCP `check`는 `media_info`와 같은 방식으로 경로를 검사하며 `python3`가 필요합니다. 프로젝트 루트까지 심볼릭 링크를 거치는 절대 경로도 프로젝트 안의 MP4를 가리키면 허용합니다. macOS의 `/var/...`와 `/tmp/...` 경로가 이에 해당합니다. 프로젝트 내부에서 심볼릭 링크를 거치는 경로, `..` 구성 요소가 있는 경로, `.webm`과 `.mov` 등 MP4 이외의 파일은 거부합니다. Windows의 경로 판정은 0.3.0과 같습니다.
- 일반 렌더는 더킹과 합산을 마친 믹스의 통합 음량을 −16 LUFS로 맞추기 위해 고정 이득을 적용합니다. 리미터의 천장은 −1 dBTP이며, AAC와 Opus에는 인코딩 여유 2 dB를 둡니다. 필요한 피크 감소량이 6 dB를 넘을 것으로 측정되면 이득을 낮추고 `PEAK_LIMITED`를 반환합니다.
- 표시가 없는 글자는 원래 위치에서 잘리면 렌더 오류가 납니다. 글자와 마스크 사이의 CSS `transform` 때문에 생긴 잘림만으로는 오류나 INFO가 나오지 않습니다. 의도적으로 잘리는 글자와 래퍼에 `data-clip="allow"`를 붙이면 화면에 그려진 위치에서 잰 잘림을 INFO로 기록합니다. 렌더와 CLI·MCP `check`는 지적마다 처음 다섯 구간을 보여 주고, 구간이 더 있으면 전체 구간 수를 표시합니다. 컴포지션의 마지막 프레임에서의 잘림 여부도 표시합니다.

### 추가

- MCP `media_info`가 저장된 MP4 오디오의 통합 음량(`integratedLufs`)과 실제 피크(`truePeakDbtp`)를 반환합니다.
- CLI `frameforge style list|get|search`, MCP `style_list`·`style_get`과 `frameforge-styles` 스킬을 추가했습니다. 스킬은 9개, MCP 도구는 18개입니다. 검색은 ID, 번호, 팩, 스프링 등 카탈로그 값을 포함합니다. 스타일 조회는 각 키트 조각의 설명, 타입, 기본값, 열거형 입력과 샘플 경로를 반환합니다.
- `springTokens`에 `gentle`, `quick`, `bouncy`, `slow`를 추가했습니다. `slow`의 최고 오버슈트는 0.08%로 문서화했습니다.
- `/frameforge:make [style] <subject>`와 MCP 제작 프롬프트에서 스타일을 지정할 수 있습니다. CLI `frameforge new <slug> --style <id|number>`와 MCP `film_new`는 카탈로그의 기본 길이와 시작 장면을 생성합니다. 벤토 대시보드는 카드와 막대 차트, 글로우 스케치는 네온 궤적, 페이퍼 컷아웃은 시차가 있는 색지 지형으로 시작합니다.
- 페이퍼 컷아웃, 글로우 스케치, 벤토 대시보드에 키트, 포스터와 8초 기준 장면을 제공합니다. 페이퍼 컷아웃은 겹친 지형·구름·유영과 도착 구도, 글로우 스케치는 그려지는 선·이동·색 조명·도착 반사, 벤토 대시보드는 중심 지표·막대·비중 차트의 순차 공개를 보여 줍니다.
- 페이퍼 컷아웃의 하늘 팔레트 네 가지와 세로 시차, 글로우 스케치의 배경 그라디언트, 벤토 막대 차트의 뷰박스와 글자 크기를 조절할 수 있습니다.

### 변경

- 새 작품의 `brief.md`를 요청 원문과 빈틈을 기록하는 양식으로 줄였습니다. 일반 템플릿은 번들 LINE Seed Sans KR을 사용합니다. `frameforge-reviewer`는 `film_list`의 폴더 경로와 Read로 브리프·기획을 확인하고, 저장 MP4를 읽기 전용으로 검토합니다.
- 저장 MP4를 전달 해상도에서 확인할 수 있도록 `video_frames`의 최대 변을 원본 해상도까지 넓혔습니다. PNG 출력 한도를 넘으면 크기나 프레임 수를 줄이도록 안내합니다.

### 고침

- 분수 프레임률에서도 영상 프레임 수에 맞춰 오디오 믹스를 샘플 단위로 자릅니다. MP4와 MOV의 오디오 타임스탬프도 48 kHz 샘플 시간축을 사용합니다.
- 스타일 키트의 잘못된 열거형 인자는 허용값을 알려 줍니다. `NeonTrace.intensity`의 기본값을 1로 표시합니다. 번들 MCP 테스트에 키트 시그니처 생성 입력을 포함하고, 스타일 조회가 카탈로그 경로의 심볼릭 링크를 따라가지 않는지 확인합니다.
- `render --frames`에 PNG 시퀀스 경로를 주면 단일 PNG가 필요하다고 안내합니다. 스틸이나 프레임 PNG가 이미 있으면 새 경로로 재시도하는 방법을 표시합니다. 모션 메타데이터가 없으면 `check`가 이음새와 예상 오디오를 SKIP으로 표시합니다.

## [0.3.0] - 2026-12-05

### 추가

- **읽기 전용 MCP 도구 `media_info`** 프로젝트 안의 기존 MP4에 대해 스트림 정보(비디오·오디오 코덱, 해상도, 프레임 수, 길이, 오디오 채널·샘플레이트)와 오디오 음량·무음 구간 측정(`volumedetect`, `silencedetect`), 원본 SHA-256을 반환합니다(총 23개 도구). `video_frames`와 같은 POSIX 경로 보호(`openat`, `O_NOFOLLOW`, 프로젝트 밖 경로·`..`·심볼릭 링크·검사 중 파일/루트 변경 거부) 코드를 공유하며, 소리 유무와 크기만 알려 주고 음악의 분위기·리듬·동기화나 청취는 판정하지 않습니다. `frameforge-reviewer`와 `frameforge-maker` 도구 목록에 추가했습니다.
- **리뷰어 전용 참조 문서 `frameforge-check/review`** `frameforge-check`와 `commands/check.md`에 이미 있던 저장 MP4 관찰 기준, 프레임 번호 대응, 근거/비근거 경계, `MET`/`UNMET`/`NOT VERIFIED` 판정 표기를 한 곳에 모았습니다. `agents/frameforge-reviewer.md`가 제작자용 긴 지침 대신 이 문서를 읽도록 바꾸고, `brief.md`·`prompt.md`의 결과 주장은 근거가 아니라 저장된 MP4로 확인할 대상으로 다루며, 음향 조건은 `media_info`로 트랙 존재와 음량까지만 판정하도록 명시했습니다.
- **`read_skill`의 엔진 참고 문서 지원과 지침 무결성 테스트** 스킬이 가리키는 저장소 문서(`docs/audio-score`, `docs/samples-rules`, `docs/three-d` 등 13종)와 블록 하위 문서(`frameforge-blocks/data`, `frameforge-blocks/maps`)를 내용 중복 없이 `read_skill`로 직접 읽을 수 있게 했습니다. 스킬·참조·프롬프트·에이전트·명령 안의 모든 참조가 `read_skill`로 풀리는지, MCP 도구 이름이 모두 `tools/list`에 있는지, 클론 전용 CLI 명령에 표시가 있는지 검증하는 테스트를 추가했습니다.

### 바뀜

- **MCP 전용 호스트용 스킬·프롬프트 정렬** 스킬과 참조 문서의 상대 파일 경로(`../...`, `docs/...md`)를 `read_skill` 이름으로 바꾸고, 대응 MCP 도구가 있는 CLI 명령에는 도구 이름을 함께 적었으며, `npx tsc --noEmit`·`npm test`·`score-report.py` 등 MCP 도구가 없는 단계는 저장소 클론 전용(`repository-clone-only`)으로 표시해 MCP 호스트에서 건너뛰고 보고하도록 정리했습니다.
- **폰트 규칙 단일화** `frameforge-best-practices/bespoke`(Fonts)에 허가된 로컬 글꼴(`loadFont`) 우선, 네트워크 승인 시 모듈 최상단 `googleFont`, 시스템 대체 글꼴 차이 보고 규칙을 한 곳으로 정리하고, `kinetic-type`·`frameforge-create`·`frameforge-blocks`가 그곳을 가리키도록 통일했습니다.
- **나레이션 없는 작품의 `check` SKIP 안내** `pass`와 `noFailures`의 의미는 그대로 유지하면서, `check` 도구 설명·MCP 프롬프트·스킬에 나레이션이 없는 작품의 `narration-check` SKIP은 해당 없음이므로 `noFailures`와 각 행을 보라고 명시했습니다.
- **외부 프로젝트별 생성 이미지·벡터·3D·지도 격리** 외부 프로젝트에서 `art`, `blender`(`blender_scene.py`, `blender_studio.py` 포함), `models`, `geo`와 일반 렌더의 `assets.json` 자동 해결이 엔진 공용 경로 대신 `<project>/public/assets/generated/<slug>/`에 쓰고(잠금 파일 `models.lock.json`, `geo.lock.json`은 사양 옆 유지), 스튜디오와 렌더의 `/assets/generated/<slug>/...` 주소도 그 프로젝트 경로에서만 읽도록 고칩니다. 음향과 같은 공통 가드(`scripts/assets/audio_guard.py`, `scripts/audio-guard.mjs`)로 소유자와 쓰기 대상을 검증하고 생성물 쓰기에서 위험한 심볼릭 링크와 하드 링크를 거부합니다. 외부 실행의 스튜디오와 렌더는 실제 디렉터리를 확인해 엔진의 작품별 생성 에셋 읽기도 차단합니다. 생성물에 필요한 형식(정리된 SVG, glTF/GLB와 부속 파일, HDR/EXR, GeoJSON, 매니페스트 JSON)은 `assets/generated/` 아래에 한해 허용하며 프로젝트 `public/` 일반 경로의 임의 HTML·스크립트·SVG 제한은 유지합니다. 공용 CC0 스캔 흉상 캐시(`frameforge-scans`)는 엔진의 gitignore된 `.cache/frameforge-scans/`에 저장하고 `blender.py` 실행이 추적 파일 `scripts/assets/scans/models.lock.json`을 덮어쓰지 않도록 분리했습니다(엔진에서 `models.py scripts/assets/scans/models.json`을 직접 실행하는 잠금 갱신 흐름은 유지).

### 고침

- **새 작품 템플릿 정리와 치환 정합화** `examples/samples/_template/`의 `prompt.md`·`brief.md`·`Spot.tsx`에서 외부 프로젝트에서 실행할 수 없는 저장소 내부 복사·명령 안내(`Copy this folder`, `examples/samples/`, `renders/samples/`, `node bin/frameforge.mjs`, `npm run brief-check` 등)를 제거하고, `bin/frameforge.mjs`의 `renameTemplate`이 `TODO-slug` 자리표시자를 모든 파일에서 새 `slug`로 바꾸도록 정리했습니다. `film_new`/`frameforge new`가 `change ./audio.json to ./audio.json` 같은 무의미한 자기 치환 문장이나 `_template`·`template.audio.json` 흔적을 남기지 않음을 회귀 테스트로 검증합니다.
- **`seam-check`의 `Cuts:` 줄 파서 엄격화** `scripts/seam-check.mjs`의 `parseScenes`가 `Cuts:` 줄의 모든 정수를 무차별 추출하던 문제를 고쳤습니다. 이제 `Cuts: none`(선택적 괄호 설명 포함) 또는 쉼표로 구분한 0 이상 정수 프레임과 선택적 균형 괄호 설명(`Cuts: 120, 240`, `Cuts: 120 (zoomThrough, duration={24}), 240 (direction={-1})`)만 허용하며 괄호 안 숫자는 컷 프레임으로 읽지 않습니다. 빈 `Cuts:` 줄, 괄호 밖 설명, 짝이 맞지 않는 괄호 등 형식을 벗어난 줄은 조용히 오독하지 않고 무엇이 틀렸는지 오류를 내며 실패합니다. `skills/frameforge-best-practices/references/seams.md`와 `docs/reference/seams.md`에 형식을 문서화했습니다.
- **`<Shader palette>` 필수 키 검증과 문서화** `src/packages/shader.tsx`에 `SHADER_PALETTE_KEYS`·`ShaderPaletteKey`·`validateShaderPalette`를 추가해 `palette` prop에 필수 4키(`ink`, `paper`, `accent`, `soft`, `#rgb`/`#rrggbb`)가 빠지거나 형식이 틀리면 `TypeError: value is not iterable` 대신 필요한 키와 누락된 키, 대안(`uniforms` 직접 전달)을 안내하는 오류를 즉시 냅니다. `uniformValue`도 비배열 값에 대해 명확한 오류를 냅니다. `skills/frameforge-generative/SKILL.md`, `skills/frameforge-best-practices/references/bespoke.md`, `skills/frameforge-best-practices/references/utilities.md`, `docs/reference/generative.md`, `examples/samples/_template/Spot.tsx`에 이 계약을 문서화했습니다.
- **외부 생성기의 엔진 에셋 입력 차단** 외부 프로젝트의 사양으로 실행된 `art`·`blender`·`models`·`geo`는 실제 파일 위치를 검사해 엔진의 `public/assets/generated/<slug>/`에 있는 작품별 생성물을 입력으로 거부합니다.

## [0.2.0] - 2026-12-05

### 추가

- **무의존성 MCP 서버 번들과 `doctor`·`setup` 도구** `mcp/server.mjs`와 `@modelcontextprotocol/sdk`·`zod`를 `npm run build:mcp`(`scripts/build-mcp.mjs`)로 단일 파일 `mcp/server.bundle.mjs`와 자동 생성 제3자 고지 `mcp/server.bundle.THIRD_PARTY_NOTICES.txt`로 커밋하고, `mcp/entry.mjs`가 의존성이 설치된 체크아웃에서는 원본 `mcp/server.mjs`를, 의존성이 없거나 `node_modules` 모듈을 찾지 못할 때는 `mcp/server.bundle.mjs`를 싣도록 통일했습니다. 읽기 전용 진단 도구 `doctor`(엔진 `node_modules`와 `package-lock.json` 대조, Node 24+, 실행 가능한 Chrome 파일 확인 — 실행하지 않음, `ffmpeg`/`ffprobe`/`python3`/Blender 버전 명령 실행 확인, `executionChecked`·`verification` 필드 구분, `python3 -B`/numpy, 선택 요건 `vtracer`/`kokoro`, 현재 기본 프로젝트 구분)와 명시 호출 시에만 엔진 폴더에서 `npm ci`를 실행하는 `setup`(이미 잠금 파일과 일치해 온전하면 무동작, 활성 스튜디오·렌더 중 거부, 취소 시 프로세스 그룹 정리, `destructiveHint: true`·`openWorldHint: true`)을 추가해 총 22개 도구를 제공합니다. 엔진 `node_modules`가 없거나 불완전할 때 의존성이 필요한 도구(`render`, `still`, `contact_sheet`, `studio_start`, `art`)는 스택 트레이스 대신 `doctor`/`setup`을 안내하는 한 줄 오류를 반환합니다. `scripts/assets/art.py`의 자동 `pip install vtracer`를 제거하고, `vtracer`가 없으면 설치 명령 안내와 함께 PNG를 래스터로 유지합니다.
- **읽기 전용 검토 서브에이전트 `frameforge-reviewer`** 저장된 MP4를 사용자 요청 원문과 브리프에 비추어 독립 검토하는 `agents/frameforge-reviewer.md`를 추가했습니다. 도구 권한을 `Read`와 `readOnlyHint: true`인 MCP 도구(`film_list`, `brief_check`, `lint`, `video_frames`, `check`, `read_skill`)로 제한하며, 읽기 전용 규칙이 검토 스킬의 쓰기·셸·렌더 단계보다 우선하고 수행 불가 단계나 미제공 입력(`audit`, `motionSounds` 등)에 걸린 판단은 `NOT VERIFIED`로 보고합니다. MCP `film_list`의 각 작품 항목에 기존 필드를 유지한 채 작품 폴더 절대 경로(`folder`)를 추가해 `Read` 경로를 추측 없이 얻을 수 있게 했습니다. `/frameforge:make`가 저장 MP4 검토와 수정 구간·최종 렌더 재검토를 `frameforge-reviewer`에 맡기도록 연결하고(미지원 호스트의 기존 대체 경로 유지), 정적·라이브 MCP 도구 권한·경로 테스트를 추가했습니다.
- **MCP 제작 도구 4종과 `film_files` 파일 삭제** MCP 서버(`mcp/server.mjs`)에 CLI 제작 명령을 감싸는 `art`, `voice`, `blender`(선택 인자 `frames: "a-b"` 지원), `models` 도구를 추가했습니다. `film_files`에 단일 파일 `delete` 동작을 추가했으며 폴더 밖 경로, `..`, 심볼릭 링크, 디렉터리 삭제는 거부합니다. `agents/frameforge-maker.md`, `mcpb/manifest.json`, `README.md`, `docs/install.md`, `docs/plugin.md`의 도구 목록과 스킬 개수(17개)를 실제 저장소에 맞췄습니다. `art`·`blender`·`models`의 생성물은 아직 엔진 공용 `public/assets/generated/`에 기록됩니다.
- **검사 명령의 품질 검토 연결** `/frameforge:check`가 수치 FAIL 여부와 무관하게 기존 검토 스킬을 먼저 읽고 저장 영상·브리프·이전 거절 사유를 확인합니다. 실제 관찰 범위와 재생·청취 공백을 남기며 수치 PASS를 창작 품질 수락으로 취급하지 않습니다. 정적 회귀 검사는 이 지침 연결만 검증하며 실제 영상 품질이나 호스트 실행을 증명하지 않습니다.
- **새 작품 템플릿 정합화** 실제 `film_new`가 복사하는 브리프·기획·코드 주석에서 4색 제한, Google Fonts 강제, 정지 금지와 매번 사용자 확인 요구를 제거합니다. 현재 제작 스킬과 같이 허가된 글꼴·매체, 의도된 읽기 정지, 대표 장면 비평을 사용하며 진단 PASS와 사용자 품질 수락을 구분합니다. 템플릿 회귀 검사로 새 프로젝트에 이전 지침이 되살아나지 않도록 확인합니다.
- **통합 나레이션 검사 입력 연결** `check`가 작품 장면표와 명시한 프레임률을 `narration-check`에 전달합니다. 개별 검사에서 발견한 나레이션 중 장면 전환이나 프레임률에 따른 길이 초과가 통합 검사에서 누락되던 문제를 수정합니다.
- **3D 장면 확장 점검** 검증한 카메라를 넓히거나 낮출 때 드러나는 바닥·배경 경계와, 세분화한 천 안으로 파고드는 표식의 진단을 제작 지침에 추가합니다. 의도된 세트 표현은 보존하고, 표식은 인쇄·자수·돌출 배지의 의도에 맞춰 실제 변형 표면에서 확인합니다.
- **검증 장면에서 전체 편집으로 연결** 제작 에이전트·make·MCP 지침이 짧은 장면 검증을 중간 단계로 구분하고, 원본 프레임과 전체 시간축 매핑, 장면 사이 물체·보상 상태, 전체 음악의 효과음 위치와 실제 소스 해상도를 확인하도록 안내합니다. 짧은 검증본의 성공을 전체 영상 완성으로 보고하지 않습니다.
- **부분 렌더 오디오 스냅샷** POSIX에서 이미 준비한 프로젝트 내 PCM WAV 전체 믹스와 명시적 매니페스트로 부분 렌더의 음향을 잘라 쓸 수 있습니다. 추가적인 범위 밖 React 프레임 평가와 자동 생성 preflight를 실행하지 않으며, 선택된 WAV 전체는 해시 검증을 위해 읽습니다. 스냅샷과 현재 소스의 의미적 일치, 지각적 음향 품질과 완전한 오프라인 실행은 보장하지 않습니다.
- **저장 영상 프레임 관찰** MCP `video_frames`가 프로젝트의 MP4에서 선택 프레임과 실제 타임스탬프·파일 SHA-256을 반환합니다. POSIX 전용이며 정지 프레임 관찰은 정상 속도 재생이나 청취가 아닙니다. `render.frame_range` 스키마도 두 정수 배열로 호환성을 개선합니다.
- **전환 프레임 반복 검사** 전체 영상 렌더에 `--check-idempotent --idempotent-frames 0,30,120`을 지정하면 선택한 프레임을 두 번 캡처해 비교하고 결과에 실제 검사 목록을 기록합니다. MCP `render`에서는 `idempotent_frames`로 지정합니다. 기본 첫·중간·끝 세 프레임 검사는 그대로입니다. 검사하지 않은 프레임과 영상의 미적 품질은 이 검사로 검증되지 않습니다.
- **모션그래픽 상태와 피드백 설계** 제작 스킬과 에이전트·MCP 프롬프트가 사건 전후의 정보, 시선, 읽기 시간과 구체적 결함의 수정·재검토를 다룹니다. 의도된 정지와 미검증 재생·청취를 구분하며, 비교 근거는 `docs/research/motion-comparison-2026-10.md`에 기록합니다.
- **MCP 서버와 Claude·OpenAI 연결** `frameforge mcp`(`mcp/server.mjs`, stdio 기본, `--http`는 127.0.0.1 Streamable HTTP와 Host 검사): 도구 `project_init`, `film_new`, `film_list`, `film_files`(작품 폴더 밖 경로·심볼릭 링크 거부), `brief_check`, `lint`, `score`, `render`(진행 알림, 시간 제한), `contact_sheet`·`still`(PNG를 이미지로), `check`, `studio_start`/`studio_stop`, `read_skill`, 프롬프트 `make_motion_film`, `make_explainer`. Claude Code 플러그인의 `mcpServers`, `commands/`(make, check, studio), `agents/frameforge-maker.md`, Claude Desktop 확장 `mcpb/manifest.json`과 `npm run pack:mcpb`, Codex 플러그인의 `.codex-plugin/mcp.json`, 포터블 `mcp.json`, `examples/agents/openai-agents.py`. 의존성 `@modelcontextprotocol/sdk` 1.32.1, `zod` 4.6.6.
- **직접 만들기가 먼저** 모션 그래픽 작품(쇼릴, 아이덴트, 런칭, 프로모)은 자기 렌더링 코드를 쓴다. 런타임 `<Canvas2D draw>`(글꼴을 기다린 뒤 그림), `<ThreeCanvas>` 안의 `<Bloom>`, `rng(seed)` 난수열, 참고 `references/bespoke.md`. 블록, 키트, 프리셋은 부록 `references/utilities.md`. `references/showreel.md`는 기준과 자기 점검만 남겼다. 템플릿은 셰이더·캔버스·DOM 세 층의 시작점이고, 예전 설명 영상 패턴은 `examples/samples/explainer-patterns/`. 감사는 `aria-hidden`·`data-fx="ghost"` 복제 글자와 똑같은 글자 겹침을 세지 않고, 지적 기준이 0.3초(여백 밖 글자는 한 번에 이어서 0.3초)다.
- **Blender 3D 스킬과 스튜디오** 스킬 `frameforge-3d-modeling`, `-3d-materials`, `-3d-lighting`, `-3d-animation`, `-3d-review`. `3d.json`에 절차적 소프트박스 스튜디오, 속이 빈 병과 `subject.liquid`, 유리 `absorption`·`density`·`frost`, `view`(standard·agx·neutral), 리그 `three-point`·`product`·`rim`과 `light.ratio`, `subject.ops`, `subject.keys`, `motionBlur`, `scatter`, `denoise`, `radius`를 빼면 잘리지 않는 자동 프레이밍. 기본 `head`는 CC0 스캔 흉상(노멀 맵 유지, 오프라인이면 조각 흉상). `npm run blender -- <3d.json> --inspect`와 `--review`(여섯 방향 시트). Cycles PNG의 렌더 시간 텍스트 청크를 지워 같은 그림이 같은 바이트가 된다.
- **주인공 셰이더 프리셋** `shaders.planet`, `sun`, `sliced`(SDF 흉상·토러스 매듭·덩어리, 광택·주사선·와이어프레임, `u_orbit`, `u_mix`), `orbits`. 에셋 없이 빛을 받는 3D 주인공.
- **키네틱 글자 블록** `WordBeat`, `Thread`, `TextField`, `WhipPan`, `BauhausMosaic`, `Toggle`(`src/blocks/kinetic.tsx`)과 참고 `references/kinetic-type.md`.
- **검사** 감사 코드 `corner_hud`(영상 절반 넘게 모서리에 남는 작은 글자, `data-hud="allow"`로 허락). frame-check의 `featureless`(평평하거나 흐린 프레임 3연속)와 `end hold`(마지막 2초 motion share 0.5 미만).
- **컨셉 먼저** 만들기 규칙: Structure 앞에 `Concept:` 문단. `references/showreel.md`를 정해진 장면 목록에서 계열별 메뉴, 이름 붙인 팔레트 여덟, 계열 둘 이하 규칙으로 바꿨다.
- **셰이더** `<Shader frag width height uniforms palette seed>`(`src/packages/shader.tsx`)와 프리셋 `shaders.iris`, `tunnel`, `liquid`, `grainField`, `gradientMesh`, `streaks`, `cubeField`. WebGL2, 정수 해시, 컴파일 오류는 그 프레임의 오류.
- **후처리 이펙트** `<Glow>`, `<ChromaticShift>`, `<Scanlines>`, `<VhsGlitch>`, `<Extrude>`(`src/packages/post.tsx`).
- **키트 소품** `Bottle`(라벨, `tilt`, `bottleNeck`)과 `Glass`(`fill`, `liquid`, `ice`, `glassLevel`).
- **점수 자체 검사** `python3 scripts/assets/score.py --self-check`. 타격마다 트랜지언트와 앞뒤 덕킹, 생성 때 타격의 강조를 잰다.
- **보조 움직임과 흐름** `drift`, `breathe`(`src/packages/ambient.ts`), `<Stream>`/`streamPath`(`src/packages/stream.tsx`), 모두 `frameforge`에서 가져옵니다.
- **감사** `element_cropped`(`data-subject` 요소가 프레임 밖으로 2% 넘게 나감), `subject_overlaps_text`(주인공이 글자를 20% 넘게 가림).
- **블록 카탈로그** `src/blocks/`(`@/blocks`): 글자 6, 로어서드 6변형, 카드 6, 차트 6, 코드 블록(4모드), 다이어그램 4. 공통 prop 계약, 모션 프로브, `CATALOG`. 샘플 `blocks-reel`, `data-reel`. 스킬 `frameforge-blocks`.
- **이음새** `src/packages/seams.tsx`(`cutTheCurve`, `zoomThrough`, `inverseZoom`, `rackFocus`, `waterfallCut`, `waterfallEntry`, `nudge`, `<Seam>`)와 `scripts/seam-check.mjs`(렌더가 쓰는 `<out>.motion.json`에서 이음새 벡터를 재어 `seam_mirrored_vector`, `seam_axis_swap`, `seam_dead_beat`, `seam_speed_mismatch`, `seam_pingpong`). 독트린 `references/seams.md`. 샘플 `seam-reel`.
- **나레이션** `scripts/assets/voice.py`(kokoro-onnx, macOS `say`, 길이 추정 무음 순, 줄별 해시 캐시, `narration.timing.json`), `useNarration`, `<Voiceover>`, `<Subtitles>`(rail/embed), `<Formula>`(KaTeX), `scripts/narration-check.mjs`. 렌더러와 개발 서버가 `narration.json`이 있으면 음성을 만들고, 믹스에서 음악이 음성 아래로 내려갑니다. 자막 독트린 `references/captions.md`. 샘플 `narrated-explainer`. 스킬 `frameforge-voice`.
- **3D** `scripts/assets/blender.py`와 `blender_scene.py`(`3d.json` 샷을 헤드리스 Blender로 결정적 PNG 시퀀스 렌더), `scripts/assets/models.py`(Poly Haven CC0 모델·HDRI, `models.lock.json`), `<ImageSequence>`, `<Model>`, `<Turntable>`, `<StudioLights>`. 샘플 `turntable-spot`. 스킬 `frameforge-3d`.
- **생성 배경과 효과** `<Generative>`와 시스템 9종, 효과 `colorCorrectionEffect`, `lutEffect`(.cube), `lightLeakEffect`, `vignetteEffect`, `grainEffect`, 손그림 주석 `Highlight`, `Encircle`, `Underline`, `StrikeThrough`, `Box`, `Bracket`. 샘플 `generative-ident`. 스킬 `frameforge-generative`.
- **렌더러 출력** `.webm`(VP9, 알파), `.mov`(ProRes 4444, 알파), `.gif`, PNG 시퀀스, `--transparent`, `--scale`, `--crf`, `--codec`, `--audio-codec`, `--muted`, `--strict-audit`. 렌더마다 `<out>.motion.json`(움직임 기록)을 남깁니다.
- **감사와 도구** 스튜디오 `audit()`가 `text_outside_safe`, `text_overlap`, `contrast_low`, `text_too_small`을 보고하고 렌더 로그에 `audit` 줄로 찍힙니다. `beatGrid`/`beatsFromSpec`/`loadBeats`와 `scripts/assets/beats.py`, `scripts/silence-detect.mjs`, `frameforge check`의 다섯 검사 표(frame, flash, seam, narration, brief).
- **지도 블록** `MapOutline`, `RouteMap`, `Markers`(`src/blocks/maps.tsx`)와 `scripts/assets/geo.py`(Natural Earth 공개 데이터, 필터, 단순화, `geo.lock.json`). 샘플 `map-story`.
- **HLS 출력** `.m3u8`(h264/aac, 4초 조각). **음성 전사** `scripts/transcribe.mjs`(whisper.cpp, 한국어 포함, SRT와 Caption JSON). **외부 애니메이션 어댑터** `<Seekable>`, `useSeekable`(Web Animations나 seek 어댑터를 프레임으로 구동).
- 조사 기록 `docs/research/motion-tools-absorption.md`(에이전트용 영상 도구 다섯 가지의 REA 증거와 흡수 방식). 의존성 `katex`(devDependencies).

### 바뀜

- **행위와 연속성 구분** 물체의 경로가 연속이라는 사실과 캐릭터가 실제로 운반·삽입했다는 증거를 구분합니다. 손의 지지·밀기·해제와 최종 카메라에서의 반응 대상을 실제 저장 구간으로 확인하도록 제작 지침을 보강했습니다.
- **3D 제작 지침 정렬** builtin 우선순위·일률적 크롭 금지·고정 끝 정지·수정 횟수 종료 기준을 실제 장면 목적과 관찰 근거에 맞게 정리했습니다. 직접 제작한 자산과 로컬 장면을 허용하고, 실제 타이포·환경을 합친 대표 화면과 짧은 동작을 먼저 평가합니다. 3D 사용이나 기술 수치만으로 시각 품질을 통과시키지 않습니다.
- **동작 연속성과 글자 진단** 제작 경로가 접촉·물체 소유·몸의 반응·완료 상태를 실제 시퀀스로 대조하도록 구체화됐습니다. `text_overlap` 메시지는 실제 잉크 가림이 아닌 DOM 경계 상자 겹침임을 명시하며, 검사 기준과 진단 상태는 유지합니다.
- **대표 장면부터 제작** 모션 스킬·MCP 프롬프트·maker·make 명령이 실제 자산·타이포·조명이 있는 대표 장면과 핵심 동작을 먼저 관찰하고 수정하도록 연결됩니다. 일률적인 도형·색상 수, 매체 제한과 진단 통과용 움직임 지침을 정리했습니다. 이는 제작 절차 개선이며 전문 품질이나 사용자 수락을 보장하지 않습니다.
- **엔터테인먼트 제작 검토** 모션 스킬이 보상의 목표·조건·작은 화면 정보 계층과 음악 장면의 박자·시각적 연결을 브리프에 맞게 검토하도록 안내합니다. 게임·뮤직 로컬 실험과 실제 관찰 한계는 `docs/research/entertainment-validation-2026-11.md`에 기록합니다.
- **작품 수정과 결과 비평** MCP 제작 프롬프트와 스킬이 기존 작품의 브리프·이력·음향을 읽고 최신 명시 지시를 반영해 필요한 파일만 수정하도록 안내합니다. 기준과 후보의 대응 사건을 실제 저장 영상에서 비교하고, 구체적 차이를 수정한 뒤 같은 구간을 재검토합니다. 부분 MCP 렌더는 요청한 구성 프레임 범위를 반환하며, 정지 이미지 렌더의 사전 생성과 네트워크 부작용은 프레임 선택만으로 제한되지 않습니다. 새 세션 에이전트의 자율 결과나 창작 품질 동등성은 이 지침만으로 보장하지 않습니다.
- **부분 오디오 문맥과 MCP 취소** 스냅샷 없는 부분 렌더의 범위 밖 오디오 문맥은 `NOT_VERIFIED`로 표시합니다. POSIX MCP 취소는 요청별 프로세스 그룹에 신호를 보내며, CLI 렌더러는 SIGTERM을 받으면 자신이 추적 중인 Chrome의 종료를 시도합니다. 렌더러 강제 종료·별도 세션 자손·Chrome 보조 프로세스와 Windows의 완전한 정리는 보장하지 않습니다.
- **모션 효과음 길이** 렌더러가 `FFPROBE_PATH`를 따르며 길이를 확인하지 못할 때 임의로 1초로 대체하지 않고 오류를 보고합니다. 명시적 전체 믹스 스냅샷이 없는 부분 렌더에서는 시작 전의 모션 효과음 꼬리가 빠질 수 있습니다.
- **긴 모션 음향 시퀀스** 많은 모션 표본의 최솟값·최댓값을 순회로 계산해 JavaScript 함수 인자 한도로 실패하는 문제를 고쳤습니다. 실제 장시간 영상 전체 렌더의 성능을 보증하는 것은 아닙니다.
- **프레임 검사 무결성** 잘못된 FPS나 비교할 프레임을 두 장 미만 남기는 명시적 hold, FFmpeg가 감지한 디코딩 오류를 통과로 보고하지 않습니다. 기본 hold가 영상보다 긴 짧은 영상은 전체 프레임을 분석합니다.
- **경계 검사 상태** `frameforge check`는 측정되지 않은 경계를 PASS로 묶지 않고 WARN 또는 SKIP과 이유를 표시합니다. 실제 측정 오류는 FAIL이며 기존 frame-check 기준은 바꾸지 않습니다. MCP `check`의 `pass`는 모든 행이 PASS일 때만 true이고, 오류가 없는 WARN·SKIP을 포함한 실행은 `noFailures: true`로 구분합니다.
- **frame-check** 기본 끝 정지가 2초에서 1초로 줄었습니다(`--hold`). 0.5초 전 프레임과 비교해 얼어붙은 구간이 1초를 넘으면 실패하고, `motion share`를 출력합니다. 옛 정지 지표(앞 프레임과 비교, 4초 기준 실패)는 출력만 합니다. 예전 규칙으로 만든 샘플 렌더는 이 기준에서 실패합니다(`docs/research/benchmark-loop.md`).
- **글자 블록** `GlyphRise` 기본이 단어 단위(`by="word"`, `stagger` 1, `rise` 8), `Typewriter` 기본이 단어 단위(`by="word"`, `speed` 4)입니다. 글자 단위는 `by="glyph"`.
- **규칙 정렬** 의도된 읽기 홀드와 과정의 인과를 유지하고, 보조 움직임·타이포 등장·질감은 장면의 목적과 실제 관찰에 따라 선택합니다. 기술 진단 결과는 창작 판단과 별도로 보고합니다.
- 스튜디오와 `npm run render`, `__VIDEO_ENTRY__`의 기본 진입점이 `examples/samples/index.tsx`입니다. 렌더러의 기본 컴포지션은 `KitLaunch`입니다.
- `art.py`가 모티프 키트 목록을 `src/assets/catalog.ts`에서만 읽습니다. 읽지 못하면(엔진에 `npm install`이 없을 때) 고정 목록으로 대신하지 않고 실패합니다.
- 효과음 밀도 검사(0.5초 간격, 4초에 셋까지)는 MP4 렌더에서 늘 켜져 있습니다.
- `verification.json`과 `docs/reference/verification.md`는 지금 저장소 상태만 적습니다.

### 고침

- 수식 렌더러 KaTeX를 0.18.10으로 올려 기존 프로토타입 오염이 신뢰 설정에 영향을 줄 수 있는 의존성 취약점(GHSA-238p-pmpm-9mq7)을 수정합니다. `<Formula>`의 기존 신뢰 설정은 바뀌지 않습니다.
- Blender 자식의 Mesa llvmpipe worker 기본값을 하나로 제한해 시각 효과를 끄지 않고 소프트웨어 GL의 EEVEE 재렌더 픽셀 변동을 방지합니다. 명시적인 `LP_NUM_THREADS`는 유지하고 유효 값을 렌더 캐시 해시에 포함합니다.
- Blender 재렌더 바이트 비교 실패 시 모든 비교 PNG와 해시·런타임·실행 기록을 무시 대상 진단 폴더에 보존합니다. 기존 엄격한 assertion은 유지하며, 성공 시 파일을 만들지 않습니다. 이는 미해결 결정성 문제의 진단을 위한 변경입니다.
- MCP `studio_start`가 사용 중인 포트의 다른 서버나 다른 프로젝트의 스튜디오를 요청한 스튜디오로 잘못 보고하지 않습니다. 시작 요청을 취소하거나 `studio_stop`을 호출하면 시작 중인 스튜디오도 중지합니다.
- 렌더 종료 뒤 Chromium 임시 프로필 삭제가 간헐적으로 ENOTEMPTY로 실패할 때, 브라우저 종료를 기다린 후 해당 렌더의 임시 디렉터리에만 제한된 재시도를 적용합니다. 비일시적 오류와 재시도 소진은 계속 실패로 보고합니다.
- Blender 4.2–4.3의 장면 컴포지터와 기존 Glare 속성, 4.4+ 소켓 및 최신 컴포지터 그룹을 구분하여 bloom 설정 오류를 수정합니다. 기존 버전은 원본에 강도 조절한 Bloom을 더하고 알파를 보존하며, 크기 양자화·버전 간 밝기 차이는 3D 문서에 명시합니다.
- paths 오라클의 검증된 Linux x64 / Node 24.22.1 런타임 차이 3건에 독립 참조 실행값을 추가합니다. 원래 fixture와 비교 강도는 보존하고, Node·V8·플랫폼·수학 함수 지문이 모두 일치할 때만 정확한 보충값을 선택합니다. 다른 환경의 성공을 주장하지 않습니다.
- Node 24의 설치된 `tsx` 로더로 테스트·벤치마크·아트 카탈로그를 직접 실행하여 CLI 래퍼의 불필요한 IPC 소켓 의존성을 제거합니다. 검사 항목이나 판정 기준은 변경하지 않습니다.
- OpenVDB Python 바인딩의 `openvdb`/`pyopenvdb` 이름을 모두 지원하고, 의존성·ABI 오류는 그대로 전달합니다.
- Blender 4.2–4.x EEVEE 식별자 및 재질·월드 노드 초기화 호환 처리. Python 실행 오류를 0 종료/프레임 없음으로 숨기지 않고 실패 코드와 stderr로 전달합니다.
- **외부 프로젝트별 생성 음향 격리** 외부 프로젝트에서 `score`, `voice`와 일반 렌더 자동 생성이 엔진 공용 경로 대신 `<project>/public/audio/generated/<slug>/`에 쓰고, 스튜디오·렌더·`narration-check`가 그 프로젝트 경로에서 읽도록 고칩니다. 엔진 공용 생성 음향(`public/audio/generated/`)에 대한 실경로 기반 HTTP 차단(`//`, `/public/...`, `/%2e%2e/...`, 심볼릭 링크 별칭 포함), 다른 프로젝트 경로 차단, 생성 폴더 내 파일 단위 심볼릭 링크(유효·깨진 링크 포함) 및 `--out` 탈출 차단을 유지·강화합니다. 명시적으로 준비한 프로젝트 `public/`의 비생성 미디어도 사용 가능하며 동명 엔진 미디어보다 우선합니다. 생성 이미지·3D(`public/assets/generated`)의 공용 경로와 임의 사용자 코드·운영체제 전체 격리는 이 범위 밖입니다.
- **프로젝트 이미지 경로** 외부 프로젝트 `public/`의 PNG·JPEG·WebP·AVIF URL이 엔진 디렉터리로 빠져 이미지 로딩에 실패하던 문제를 수정합니다. 기존 프로젝트 경로·심볼릭 링크 검사와 공용 생성 오디오 보호는 유지합니다.
- 타격이 들리지 않음: 곡과 타격이 리미터 하나를 함께 지나 둘 다 같은 천장에 눌렸다(첨두 기준 0 dB). 곡은 천장에서, 타격 층은 그 위 4 dB까지 제한한다. 촘촘한 타격의 무게는 0.4 아래로 내려가지 않는다. 생성 때 타격이 앞 200ms보다 4 dB 이상 커야 한다. `GENERATION` v4.
- 템플릿의 장면 첫 등장이 컷보다 몇 프레임 먼저 시작해 컷 프레임이 비지 않는다.
- `blockMask`가 아래 0.4em, 좌우 0.3em 여유를 둔다(Bodoni Moda 이탤릭 j가 왼쪽으로 잘림). `Clipped text` 오류가 블록 이름과 고칠 방법을 말한다.
- score.py가 90 bpm, 18.667초에서 패드 꼬리가 자동화 곡선보다 길어 numpy 모양 오류로 멈추던 것.
- 렌더 감사가 3D에서 불투명 카드 뒤에 가려진 글자를 `text_overlap`으로 세던 것.
- 두 차례 교차 리뷰 뒤 손본 것: Blender 스크립트 피사체(머그, 타일), 오로라 곡선 경계, 자막 한 판, `<Seam>` 배경 bleed.

### 제거

- 유료·키가 필요한 외부 서비스: ElevenLabs(효과음 생성, 음성), Recraft(벡터 그림), Suno(음악 스텁)와 환경 변수 `ELEVENLABS_API_KEY`, `RECRAFT_API_KEY`, `SUNO_API_KEY`. 효과음은 Openverse CC0 → 합성, 그림은 호스트 파일 → `FRAMEFORGE_IMAGE_COMMAND` → Openverse CC0 SVG → 키트, 음성은 kokoro → say → 무음 순입니다. 무료 서비스(Openverse, Google Fonts, Poly Haven, Natural Earth, whisper 모델)는 그대로입니다.
- 처음 데모 진입점 `examples/index.tsx`와 `examples/Opening.tsx`, 쓰지 않던 `tests/fixtures/entry.tsx`.
- 제3자 호환 데모 `examples/community/`와 `community-compatibility.json`, `THIRD_PARTY_NOTICES.md`의 해당 절.
- 외부 글 요약 `docs/references/opus-5-5/`.
- 비교 실험 작품 `cmp-motion-*` 아홉 편과 플러그인 시험 작품 `plugin-smoke-claude`, `plugin-smoke-codex`, 그리고 `docs/samples/compare.md`, `plan.md`, `reviews/`, `docs/studio/process-log.md`. 비교 결과는 `docs/guides/model-playbook.md`에 두 문장으로 남겼습니다.
- 지금 규칙 이전에 만든 작품 열네 편(saas-launch, kinetic-typo, data-story, event-teaser, app-onboarding, logo-reveal, podcast-promo, education-explainer, countdown-hype, product-feature, recipe-steps, fitness-timer, travel-poster, weather-brief). 스튜디오 테스트가 읽던 기획서는 `tests/fixtures/`로 옮겼습니다.
- `FRAMEFORGE_SFX_GUARD=off` 탈출구, `examples/<slug>.audio.json` 사양 위치, `GENERATION` 이관 메모, 쓰지 않던 `src/components/magicui/magic-card.tsx`.
- 커밋돼 있던 `scripts/assets/__pycache__/`. `.gitignore`에 `__pycache__/`와 `*.pyc`를 넣었습니다.

## [0.1.0] - 2026-10-20

첫 공개 버전입니다. 부분 호환 프로토타입입니다. 아래 수치는 저장소 루트 `verification.json`의 기록입니다.

### 추가

- **코어 API.** `Composition`, `Folder`, `Still`, `Sequence`(`playbackRate`, `trimBefore`, `freeze`), `Series`, `Loop`, `Freeze`, `AbsoluteFill`, `Img`, `staticFile`, `interpolate`, `interpolateColors`, `spring`, `measureSpring`, `Easing`, `random`, `delayRender` 계열, `calculateMetadata`, `getInputProps`, `googleFont`. 수학 함수는 기준 패키지 4.0.537 실행값과 `1e-6` 안에서 맞습니다(`compatibility-benchmark.json`).
- **미디어.** `Audio`, `Video`, `OffthreadVideo`(FFmpeg 프레임 추출), `AnimatedImage`(`ImageDecoder`), `Solid`, `CanvasImage`, `HtmlInCanvas`, `createEffect`, `Artifact`, `Track`, `Interactive`, `IFrame`.
- **패키지.** 전환(`TransitionSeries`, fade, slide, wipe, flip, clockWipe, iris), 플레이어(`Player`, `Thumbnail`), 경로, 도형, 노이즈, 모션 블러, 변형과 스타일 보간, 자막(SRT, VTT, TikTok식 묶기), 레이아웃 측정, 오디오·영상 유틸, 글꼴 로드, zod 스키마 도우미, 미리 불러오기, `ThreeCanvas`, `Lottie`. 패키지 오라클 1만 3천여 건과 비교합니다.
- **렌더러.** `scripts/render.mjs`. Node 내장 `WebSocket`으로 Chrome DevTools Protocol에 붙어 PNG를 찍고 FFmpeg로 H.264(bt709 태그)와 AAC 48 kHz를 만듭니다. `--frames` 컨택트 시트, `--frame-range`, `--concurrency`(병렬 청크), `--pipe`, `--check-idempotent`.
- **스튜디오 2.0.** 컴포지션 레일, 안전 영역 오버레이, 기획·과정·조정·출력 탭, 장면·소리·검사·과정 타임라인, 렌더 큐와 결과 카드. 서버 API는 loopback 전용입니다.
- **소리.** 작품별 `audio.json`에서 음악을 합성(`score.py`), 효과음 해결(ElevenLabs 생성, Openverse CC0, 합성 순), 움직임에서 효과음 시점 뽑기(`useMotionSound`, `MotionProbe`, `MotionSound`), 사이드체인 덕킹, 효과음 밀도 가드.
- **에셋.** 44종 파라미터 모티프 키트(`src/assets/`), `assets.json` 해결기(`art.py`: 호스트 파일, 이미지 명령, Recraft, Openverse CC0 SVG, 키트), SVG 정리와 팔레트 재채색, `<Art>`.
- **검사.** 글자 잘림 가드(렌더 실패, 스튜디오 표시), 결정성 린트(`npm run lint:video`), `frame-check`(빈 화면, 정지, 몰림, 작은 요소), `flash-check`(방송 플래시 지침 근사), `snapshot-diff`(PSNR), `score-report.py`(음량).
- **CLI.** `bin/frameforge.mjs`(`init`, `new`, `studio`, `render`, `score`, `art`, `lint`, `check`)로 저장소 밖 프로젝트에서 작품을 만듭니다.
- **에이전트 플러그인.** 스킬 7개와 Claude Code, Codex 매니페스트, 마켓플레이스 파일. `npm run skill:install`, `npm run skill:uninstall`.
- **문서.** 설치, 제거, 에이전트 설치 프롬프트, 수동 설치, API·스튜디오·렌더링·검사 레퍼런스, 기여 안내, 보안 정책, 제3자 고지.

### 알려진 한계

- 기존 Remotion 프로젝트를 수정 없이 실행하거나 픽셀 단위로 같은 출력을 낸다는 검증은 하지 않았습니다.
- 음악 생성 공급자 `elevenlabs`, `suno`는 스텁입니다.
- 생성된 음악, 에셋, 캐시는 밖 프로젝트에서도 엔진 저장소에 쌓입니다.
- npm 레지스트리에는 배포하지 않았습니다.
