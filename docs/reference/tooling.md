# 박자 격자, 레이아웃 감사, 무음 검출

세 도구의 레퍼런스입니다. 출력 형식(webm, mov, gif, PNG 시퀀스, 알파, 배율)은 [rendering.md](rendering.md), `frameforge check` 표는 [cli.md](cli.md)에 있습니다.

## 박자 격자 (`beatGrid`, `loadBeats`)

작품이 정한 박자에 맞춰 화면을 움직일 때 `beatGrid({bpm, fps, offsetFrames, beatsPerBar})`로 일정한 격자를 만듭니다. 직접 준비한 밀리초 단위 시점은 `loadBeats({bpm, offsetMs, beats}, fps, beatsPerBar)`로 읽습니다. 결과의 `beatAt`, `nextBeat`, `barAt`, `phase`, `pulse`, `onBeat`, `bars`는 프레임 기준으로 동작합니다.

## 레이아웃 감사 (`findLayoutFaults`)

`src/render/audit.ts`. 렌더는 프레임마다 `window.__FRAMEFORGE__.audit()`를 불러 표시 여부와 관계없이 글자 잘림과 아래 일곱 가지를 모으고, 렌더 끝에 한 줄 `{"audit": [...]}`로 찍습니다. 각 지적에 첫 프레임 `frame`과 본 프레임 수 `frames`를 표시합니다. 허용된 글자 잘림은 길이와 관계없이 INFO로 기록합니다. 글자 잘림의 오류 판정은 [품질 검사](quality-checks.md)를 참고합니다. 영상 렌더에서는 0.3초(30 fps에서 9프레임) 미만으로 보인 구도 지적은 움직임(글자가 들어오는 중, 디졸브)으로 보고 버립니다. `text_outside_safe`는 한 번에 이어서 0.3초 넘게 밖에 있을 때만 셉니다(글자가 여백을 가로질러 꽂혔다가 나중에 또 지나가는 것은 지적이 아닙니다). 컨택트 시트는 모든 프레임을 보고합니다. 아래 감사 항목은 INFO입니다. `<CameraMotionBlur>`가 `plus-lighter`로 겹쳐 놓은 정지 복사본은 맨 위 한 장만 봅니다(나머지를 세면 모든 글자가 자기 자신과 겹친다고 나옵니다). 색수차나 잔상으로 같은 글자를 겹쳐 놓은 복사본은 `aria-hidden="true"`나 `data-fx="ghost"`를 달면 감사에서 빠지고, 표시가 없어도 글자가 똑같은 두 상자는 겹침으로 세지 않습니다. 캔버스와 WebGL에 그린 글자는 DOM 글자가 아니라 감사가 보지 못합니다. 그 글자의 크기, 여백, 대비는 컨택트 시트로 확인합니다.

| code | 조건 | 고치는 법 |
| --- | --- | --- |
| `text_outside_safe` | 보이는 글자(불투명도 0.05 초과, `visibility` visible, 화면 안)의 상자가 가로세로 5% 세이프 영역을 벗어남 | 안으로 옮기거나, 일부러 넘치는 띠에 `data-clip="allow"` |
| `text_overlap` | 두 글자 상자의 겹침이 작은 쪽 넓이의 20%를 넘음 | 시간이나 자리를 띄운다 |
| `contrast_low` | 글자색과 배경의 WCAG 대비가 38px 이상에서 3:1, 그 아래에서 4.5:1 미만. 배경은 글자 상자 중심 아래에 칠해진 요소들(`elementsFromPoint`, 와이프나 카드 같은 형제 레이어 포함)에서 처음 만나는 불투명 `background-color`, 없으면 페이지 배경. 불투명도 0.05 이하로 사라졌거나 `visibility: hidden`인 요소는 칠해지지 않으므로 건너뜀(퇴장한 상태의 카드가 배경으로 잡히지 않게). 그라데이션·이미지·반투명 배경은 알 수 없어 건너뜀 | 글자나 배경을 밝히거나 어둡힌다 |
| `text_too_small` | 화면에서의 글자 크기가 짧은 변의 3.5% 미만(1080 기준 38px). CSS 크기에 조상 transform의 배율을 곱해 재므로, 카메라가 1.3배로 확대한 30px 글자는 39px로 통과 | 키우거나, 법적 고지 같은 줄에 `data-size="allow"` |
| `element_cropped` | `data-subject` 요소(주인공, 과정이 일어나는 물체)가 보이는 동안 자기 상자의 2% 넘게 프레임 밖에 있음. 완전히 밖에 있으면 보이지 않으므로 건너뜀 | 구도를 다시 잡거나 줄인다. 일부러 프레임 밖에서 들어오면 `data-clip="allow"` |
| `subject_overlaps_text` | `data-subject` 요소의 상자가 글자 상자 넓이의 20% 넘게 덮음. 그 요소 안의 글자(물체에 붙은 눈금, 라벨)는 세지 않음 | 글자나 물체를 옮긴다. 물체의 라벨은 그 요소 안에 둔다 |
| `corner_hud` | 작은 글자(짧은 변의 6% 미만)가 프레임의 두 변에서 8% 안(모서리)에 있음. 글자가 아니라 모서리(`top-right` 등)로 묶어 세므로 매 프레임 바뀌는 타임코드도 한 지적이 되고, 렌더한 프레임의 절반을 넘게 보일 때만 보고함 | 모서리 수치(타임코드, 프레임 카운터, 장면 번호, BPM, REC)를 지운다. 컨셉이 정말 카메라나 방송이면 조상에 `data-hud="allow"`를 달고 `prompt.md`에 이유를 쓴다 |

글자 상자는 텍스트 노드의 `Range` 사각형(요소마다 합집합)이라 변환(transform)이 적용된 자리입니다. 투명 렌더(`--transparent`)에서는 페이지 배경을 알 수 없어 배경 없는 글자의 대비는 검사하지 않습니다. 순수 함수 `contrastRatio`, `parseCssColor`(`#hex`, `rgb()`/`rgba()`, `transparent`만), `effectiveBackground`(조상만 보는 판), `paintedBackground`, `rectsOverlap`, `insideSafeArea`, `outsideShare`, `coveredShare`, `over`를 내보내고 `tests/render-outputs.test.tsx`가 검사합니다. `tests/fixtures/tooling/`의 Translucent 컴포지션은 일곱 가지를 하나씩 일부러 갖고 있어(`data-hud="allow"`로 허락한 모서리 글자는 세지 않는지도 본다)(물체 안 라벨은 가림으로 세지 않는지도 본다) 렌더 한 번으로 감사가 도는지 봅니다.

## 무음 검출 (`scripts/silence-detect.mjs`)

```sh
node scripts/silence-detect.mjs <media> [--min 0.5] [--fps 30] [--json]
```

두 번 지나갑니다. 먼저 `loudnorm=print_format=json`으로 입력의 게이트 문턱 `input_thresh`(통합 음량보다 약 10 LU 아래)를 재고, 그 값을 `silencedetect`의 잡음 바닥 `n`으로 써서 `--min`초 이상 이어지는 무음을 찾습니다. 그래서 음성 밑의 룸톤이나 음악 꼬리는 소리로 칩니다. 출력은 앞 무음(초와 시작 프레임), 뒤 무음(초와 끝 프레임), 구간 목록(초와 프레임 범위), 그리고 소리 나는 부분만 남기는 `--frame-range` 제안입니다. `silencedetect`의 경계는 실제 컷에서 몇 ms 어긋나므로 프레임 환산에 10 ms 여유를 둡니다. `--json`은 같은 내용을 `{duration, loudness: {integrated, truePeak}, noiseFloorDb, leading, trailing, segments, trim}`으로 냅니다. 전체가 무음이면 바닥은 -60 dB입니다.

2026-10-24 측정. 1초 무음 + 2초 440 Hz + 1초 무음(4초) 파일에서 바닥 -32.57 dB, 앞 무음 1 s(프레임 30), 뒤 무음 1 s(끝 프레임 89), 구간 `0-1 s (frames 0-29), 3-4 s (frames 90-119)`, 제안 `--frame-range 30-89`.
