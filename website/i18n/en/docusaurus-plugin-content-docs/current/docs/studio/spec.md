# Frameforge Studio 2.0 Specifications {#frameforge-스튜디오-20-사양}

Created 2026-10-20. The target is the development server middleware of `src/studio/` and `vite.config.ts`. This document is a specification. Implementation is in `src/studio/` and `vite.config.ts`, and items that have not yet been implemented are indicated as 2.1, later, or not implemented in the text.

## 0. What the studio couldn't do before 2.0 {#0-20-이전에-스튜디오가-못-하던-것}

Before 2.0, `src/studio/main.tsx` had a scene list, playback, time slider, text truncation indicator, and a single "Save Video" button. Now, `main.tsx` only handles booting and render mode, and `App.tsx` draws the screen. What the user actually does happens somewhere else. The planning is in `prompt.md`, the sound is in `audio.json`, the review is in the review file, the revision history is scattered in `docs/samples/README.md`'s "What the review found/fixed", the inspection results are in `renders/samples/results.json`, and the sheets are scattered in `renders/samples/*-sheet.png`. The old studio didn't show any of this. The scene name and model notation were handwritten on the `SCENE_TITLES` table within `main.tsx`. To change a single value, I had to open `Spot.tsx`, and the render would just show "Saving" for tens of seconds with no progress.

2.0 gathers these scattered records into one composition folder and turns the studio into that folder's workbench. It remains a local tool. Turn on the server with `npm run dev` and open `http://127.0.0.1:4317`.

The terms are fixed as follows.

| terminology | meaning |
| --- | --- |
| composition | `<Composition id="...">` one. Yes `KitLaunch` |
| folder | The original folder for the composition. Yes `examples/samples/kit-launch/` |
| plan | `prompt.md` in folder |
| Run | A record of one of the following: Created, Reviewed, Edited, Rendered, Inspected, Captured, Requested. Accumulates at `process.json` |
| version | `author` or `fix` State created by execution. Call it like v1, v2 |
| variable | Adjustable values declared by the composition |
| overwrite | A value used instead of the default value of a variable. `overrides.json` in folder |
| output | Files left behind by execution. Sheets, MP4, stills, review documents, logs |

## 1. Users and workflow {#1-사용자와-작업-흐름}

Three people can be one person. The reason for dividing it into roles is because each role has different things the studio looks for first.

### 1.1 Promoter {#11-기획자}

Write the purpose of the video, scene table, colors, fonts, and sounds as `prompt.md` and `audio.json` and leave it to the agent. The reason for opening a studio is to see “Did my plan come out as written?” and “How far did the agent go?”

| work | frequency | action in the studio |
| --- | --- | --- |
| Check agent job status | several times a day | Select a composition in Rails and read recent runs in the Course tab |
| Comparison between the scene table in the plan and the actual screen | 2–3 times per piece | Click on the timeline scene strip to jump to that scene and view the planning tab and stage side by side. |
| Leave a change request | 3–10 times per piece | In the problem frame, write C, request statement and press ⌘Enter |
| Compare which models did what | Once a week | Read who runs and summaries in the Course tab |
| Start a new work | 1–2 times a week | Create folders and plans outside the studio. Studio shows the folder as empty. |

### 1.2 Inspector {#12-검수자}

View still images frame by frame. Before 2.0, you would open the sheet PNG and manually match the number of frames of the tile to the “inspection frame” list in the plan. This is because there are no frame numbers on the sheet tiles (there are no numbers on the tiles for ten sheets, and there are 16 inspection frames in the plan, so you cannot tell which frame is just by looking at the sheet).

| work | frequency | action in the studio |
| --- | --- | --- |
| Go to Sheet Tiles as Frames | 10–20 times per piece | Click on the sheet grid in the timeline process lane to jump to that frame |
| View one frame at a time | Hundreds of times for each work | ←/→, Shift+←/→ |
| Character truncation, check safe area | Every scene | Safe area marked with G, cut chip on stage |
| Check whether the review comments and corrections are correct | per review | In the Course tab, open the note in the review run and go to the fix run that addressed it. |
| leave a comment | 5–10 times per piece | Request change to C. Starting from 2.1, frame sections are pointed out. |

### 1.3 Finishing Responsible {#13-마무리-담당}

Adjust variables, render, pass inspection, and export.

| work | frequency | action in the studio |
| --- | --- | --- |
| Fine-tune text, color, timing, and volume | 10–30 times per piece | Change values in the adjustment tab, check them immediately on stage, and save with ⌘S |
| Quickly check with sheet render | For each bundle of adjustments | Create a sheet in the Output tab. The plan inspection frame is pre-filled |
| MP4 render and inspection | 2–5 times per piece | Output tab Create MP4, view progress, check five lines of inspection in result card |
| Fixing a Failed Test | Every failure | Go to the appropriate frame or variable in the failure line of the results card |
| open source | several times a day | "Open in Editor" in the stage header |

### 1.4 Core flow {#14-핵심-흐름}

```
기획자                 에이전트                     스튜디오                       마무리 담당
prompt.md, audio.json ─▶ author 실행 (v1) ─────────▶ 과정 탭에 v1, 시트 눈금 ─────▶
                         review 실행 (지적 n개) ───▶ 지적 목록
                         fix 실행 (v2, 해결 목록) ─▶ "바뀐 것" 문장
검수자 ◀──────────────────────────────────────────── 시트 눈금 ↔ 무대 프레임
검수자 C (요청) ─────────▶ request 실행 ──▶ 에이전트가 읽고 fix 실행으로 해결
                                                     조정 탭 → overrides.json ◀──── 값 조정, ⌘S
                                                     출력 탭 → render, check 실행 ◀ MP4 렌더
```

## 2. Information structure and screen {#2-정보-구조와-화면}

### 2.1 Workspace arrangement {#21-작업-공간-배치}

The screen has five areas. Top bar, left project rail, center stage, right inspector, bottom timeline.

Based on a 1920 px monitor (approximately 1920×960 inside the window).

```
┌──────────────────────────────────────────────────────────────────────────────────────────────┐
│ ▣ frameforge   examples/samples/index.tsx          ● 연결됨        렌더 412/900 ▮▮▮▯▯   ?    │ 44
├───────────────┬──────────────────────────────────────────────────────┬───────────────────────┤
│ 컴포지션  44  │ kit-launch       1920×1080 · 30fps · 30초  v3       │ 기획  과정  조정  출력 │ 36
│ ┌───────────┐ │ 410 / 899  0:13:20   [안전 영역 G] [잘림 0] [에디터 ▾] ├───────────────────────┤
│ │▓ kit-launch│ │┌────────────────────────────────────────────────────┐│                       │
│ │  16:9 30초│ ││                                                    ││   (선택한 탭 내용)     │
│ │  opus  v3 ●││                                                    ││                       │
│ └───────────┘ ││                 컴포지션 무대                       ││                       │
│  키네틱 타이포 ││                 1195×672 (16:9)                    ││                       │
│  9:16 15초 ● ││                                                    ││                       │
│  데이터 스토리 ││                                                    ││                       │
│  ...          │└────────────────────────────────────────────────────┘│                       │
│               │                                                      │                       │
├───────────────┴──────────────────────────────────────────────────────┴───────────────────────┤
│ ▶  |◀ ◀ ▶ ▶|   410  0:13:20 / 0:30:00   음량 ━━━━○                                             │ 36
│ 0s        5s         10s        15s        20s        25s        30s                         │ 20
│ 장면 ▕ 0–150 할 일 줄 ▕150 Pin one▕248 Board ▕388 Focus ▕524 Review ▕660 Finish ▕806 이름▕ hold│ 24
│ 소리 ▁▁▁▁▁▁▁▁▁◆▃▃▃▃▃▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅◆▃▃▃▃▃▃▃▃▃▃▃▁▁▁▁                                │ 24
│ 검사 ░░░░░░░░░░░░░░░░░░░░░░░░██░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░             │ 24
│ 과정 ·  ·   ·  ·     ·   ·    ·   ·  ·     ·  ·   ·  ·  ·        ◆요청                        │ 24
│                                    │ 재생 헤드                                                │
└──────────────────────────────────────────────────────────────────────────────────────────────┘
 레일 248            무대 1272                                               검사기 400
```

Based on a 1280 px laptop (approximately 1280×700 inside the window). The rail collapses into a column of 64 px icons.

```
┌──────────────────────────────────────────────────────────────────────────┐
│ ▣ frameforge  examples/samples/index.tsx      ● 연결됨  렌더 412/900   ?  │ 44
├────┬─────────────────────────────────────────────┬───────────────────────┤
│ ▓● │ kit-launch       · v3   410/899  [G][잘림0][▾]│ 기획 과정 조정 출력    │ 36
│ ▓● │┌───────────────────────────────────────────┐ │                       │
│ ▓○ ││                                           │ │                       │
│ ▓● ││          무대 789×444 (16:9)               │ │     검사기 360        │
│ ▓● ││                                           │ │                       │
│ ...│└───────────────────────────────────────────┘ │                       │
├────┴─────────────────────────────────────────────┴───────────────────────┤
│ ▶ |◀ ◀ ▶ ▶|  410  0:13:20/0:30:00                                       │ 32
│ 장면 ▕0–150▕150▕248 Board▕388 Focus▕524▕660▕806▕                         │ 20
│ 소리 / 검사 / 과정 레인 각 20 px                                          │ 60
└──────────────────────────────────────────────────────────────────────────┘
```

### 2.2 Size rules {#22-크기-규칙}

| window width | rail | checker | timeline height | lane height |
| --- | --- | --- | --- | --- |
| 1600 px or larger | 248 px, expanded | 400 px | 208 px | 24 px |
| 1280–1599 px | 64 px, collapsed. `\` Use the unfold button on the key or rail head to overlap and unfold on the stage. | 360 px | 176 px | 20 px |
| 1024–1279 px | folded | Drawer on the right side of the stage, opens and closes with `I` | 176 px | 20 px |
| Less than 1024 px | Not supported. Only the stage and timeline are visible, and “All panels are visible above 1024 px” appears in the top bar. | | | |

The stage is all the remaining space. The composition is aligned in proportions and centered. Calculation example. In a 1280×700 window, the stage area is 1280 − 64 − 360 = 856 px wide and 700 − 44 − 36 − 176 = 444 px high. A 16:9 composition is 789×444 px in height first. In a 1920×960 window, the width is 1272 and the height is 960 − 44 − 36 − 208 = 672 px, so it is 1195×672 px. 9:16 The composition is small at 250×444 px in a 1280 window. So I put a "Custom / 100%" toggle on the stage header, and at 100% the stage scrolls. The entire page does not scroll horizontally at any width.

### 2.3 Top bar {#23-위-막대}

| element | content |
| --- | --- |
| logo | `Clapperboard` icon and "frameforge" |
| entry file | Now `VIDEO_ENTRY`. Monospace font 12 px, press to copy path |
| connection status | “Connected” (green dot), “Reconnecting” (yellow), “Server off” (red). The Vite HMR socket status is used as is. If the socket is disconnected it is "Reconnecting" and if it does not return within 10 seconds it is "Server off". |
| Show render | “Render 412/900” and a thin progress bar if there is any work in progress. Click on the Output tab for that composition. |
| help | `?` button. Open the shortcut key table |

### 2.4 Project Rails {#24-프로젝트-레일}

One line per composition. This is the order registered in the entry file from top to bottom.

| element | Expand (248 px) | Collapsed (64 px) |
| --- | --- | --- |
| Thumbnail | Cut the first tile of the most recent sheet to 48×27 (horizontal) or 27×48 (vertical) | Same as |
| title | The first `#` title of `prompt.md`. Composition ID if not present | tooltip |
| format | "16:9 · 30 seconds" or "9:16 · 15 seconds" | None |
| Author and version | The actor and current version of the first `author` run. Example "opus v3" | None |
| checkpoint | Green if all the latest tests pass, red if even one fails, gray border if the results are older than the current version, empty circle if there are no results. | Same as |
| number of open requests | Number of outstanding `request` runs. If 0, it is hidden. | number next to the dot |
| Not saved | If you have unsaved changes in the Adjustments tab, a small dot will appear next to the title. | Thumbnail corner point |
| Rendering | 2 px progress bar below line | Same as |

The rail head has a number of compositions and a collapse button. The filter input is 2.1.

Delete the `SCENE_TITLES` mark. The title comes from the plan and the model comes from the process records.

### 2.5 stage {#25-무대}

It is divided into the stage header (36 px) and the stage main body.

To the left of the stage header are the title, format, and current version badge. In the middle is the current frame "410 / 899" and the time "0:13:20" (time format at the end of section 2.9). On the right are the following controls:

- Toggle safe area (G). See Chapter 5.
- Letter truncation chip. “Truncation 0” is gray, “Truncation 2” is red. When you press it, a list of cut letters, directions, and pixels will appear.
- Custom / 100% conversion.
- Open in Editor Split button. The basic movement is `Spot.tsx`, when expanded, `prompt.md`, `audio.json`, `process.json`, `overrides.json`.
- Reflection time. Milliseconds before the stage is redrawn after changing a value in the Adjustments tab. Have them visually check the 100 ms rule in Chapter 4, such as “Reflection 37 ms.” It is only visible for 3 seconds after the last change.

The stage body draws the composition to a custom size. The background is neutral gray (6 sheets `--stage`) with a 1 px border around the edge of the frame. This is to ensure that the ends of the frame are visible regardless of whether the composition background is black or white. The current `Stage` component, truncated text red border, and `Boundary` error display will be used as is.

### 2.6 Checker {#26-검사기}

Tab net. Change to number keys 1–4.

| tab | Use | main user |
| --- | --- | --- |
| planning | Read `prompt.md` and `audio.json` | planner, inspector |
| course | Run history, versions, point out reviews, write change requests | planner, inspector |
| adjustment | Adjust variable value, overwrite and save | in charge of finishing |
| output | MP4 and sheet renders, progress, results and inspection | in charge of finishing |

Do not place test results in a separate tab. Results are attached to the render output so they are on the results card in the Output tab, and failures are also visible in the rail points, stage chips, and timeline inspection lanes simultaneously.

#### planning tab {#기획-탭}

```
┌ 기획 ──────────────────────────────┐
│ prompt.md            [에디터에서 ↗] │
│ ─────────────────────────────────  │
│ # kit-launch                        │
│ **목적.** 할 일에 묻힌 사람에게 ...  │
│ ## 장면표                           │
│ | 프레임 | 화면을 채우는 것 | ...    │
│   (원문 그대로, 줄바꿈 유지)         │
│ ─────────────────────────────────  │
│ 소리  audio.json     [에디터에서 ↗] │
│ upbeat · 120 bpm · C major · seed 10│
│ 구간 problem 0–5s 0.25              │
│      pin 5–8.3s 0.5 ...             │
│ 히트 5s, 22s                        │
│ 음량 목표 −24 LKFS, TP −2 dBTP      │
│ 효과음 whoosh, click                │
└────────────────────────────────────┘
```

2.0 displays `prompt.md` in its original text (maintain line breaks, UI font 13 px). Markdown rendering is 2.1. The connection diagram is 2.1, where when you hover the mouse over a scene table row, the corresponding scene band becomes brighter in the timeline. `audio.json` is interpreted and summarized as above. The hit is a number or a `{at, weight, style}` object, but the `src/studio/model.ts` object reads only `at` and shows it as a second, so `weight` and `style` are not visible. The sound effect lists only the name of the item `sfx` and the remaining fields such as `preset` are not visible.

#### Course Tab {#과정-탭}

```
┌ 과정 ──────────────────────────────┐
│ 버전 v3 · 실행 9 · 열린 요청 1       │
│ ─────────────────────────────────  │
│ ◆ 요청  사람 · 3분 전   프레임 668   │
│   "Finish what matters 밑줄이 너무   │
│    늦게 그어진다"           열림     │
│ ─────────────────────────────────  │
│ ✓ 검사  script · 12분 전             │
│   플래시 통과 · 화면 구성 실패 ·     │
│   음량 통과 · 색 태그 통과           │
│ ▶ 렌더  script · 13분 전  v3        │
│   MP4 77초 · 900프레임   [재생] [↗]  │
│ ✎ 수정  사람 · 15분 전    v3        │
│   바뀐 것                            │
│   · 강조색 #FF5A36 → #F0532F         │
│   · 핀 낙하 126 → 120               │
│ ✎ 수정  claude opus · 10-19   v2    │
│   바뀐 것                            │
│   · 보이는 줄 9개, 줄 높이 77px      │
│   · 이름 등장 810 → 822             │
│   해결한 지적 5개 (리뷰 sonnet)       │
│   [시트 ▦ 16장]  [프롬프트 보기]      │
│ ⚑ 리뷰  claude sonnet · 10-19       │
│   지적 5개  [리뷰 파일 ↗]          │
│   1. 0–150 할 일 줄 글자 17.6px  ✓v2 │
│   2. 0–60 훅 ...                ✓v2 │
│ ✦ 작성  claude opus · 10-18   v1    │
│   [프롬프트 보기] [시트 ▦ 12장]      │
│ ─────────────────────────────────  │
│ 변경 요청            프레임 410 ▾    │
│ ┌────────────────────────────────┐ │
│ │ 무엇을 바꾸면 좋을지 적어 주세요  │ │
│ └────────────────────────────────┘ │
│ 0 / 2000자            [요청 ⌘Enter] │
└────────────────────────────────────┘
```

The most recent list is at the top. What appears on a single execution card is defined in Section 3.4. The change request writer is pinned below the tab. Section 4.4.

#### Adjustment Tab {#조정-탭}

```
┌ 조정 ──────────────────────────────┐
│ 변수 9 · 기본값과 다름 2             │
│ ─────────────────────────────────  │
│ 문구                                │
│ 헤드라인 1행    [Too many        ] ↺│
│ 헤드라인 2행    [tasks.          ]  │
│ 고정할 할 일     [Ship the launch ] │
│ 색                                  │
│ 강조색  ■ [#F0532F]                ↺●│
│ 타이밍                              │
│ 핀 낙하 이동    ━━━○━━━  −6 프레임  ↺●│
│ 이름 등장 이동  ━━━━○━━   0 프레임   │
│ 소리                                │
│ 음악 음량       ━━━━━━○━ 0.90 −0.9dB│
│ 효과음 음량     ━━━━━○━━ 0.80 −1.9dB│
│ 기타                                │
│ 태그라인 보이기  [✓]                │
│ ─────────────────────────────────  │
│ 저장 안 된 변경 2   [되돌리기] [저장 ⌘S]│
└────────────────────────────────────┘
```

↺ returns the variable to its default value. ● indicates that it is different from the default value. There is a contract in Chapter 4.

#### Output tab {#출력-탭}

```
┌ 출력 ──────────────────────────────┐
│ MP4                                 │
│ 1920×1080 · 900프레임 · 지난번 77초  │
│ [MP4 만들기]                        │
│ ─────────────────────────────────  │
│ 콘택트 시트                         │
│ 프레임 [20][40][120][146][200]... + │
│ (기획서 "검사 프레임"에서 채움)      │
│ [현재 프레임 추가] [시트 만들기]      │
│ ─────────────────────────────────  │
│ ┌ 진행 중 ─────────────────────── ┐ │
│ │ 진행 중 · MP4 · 프레임 그리기    │ │
│ │ 프레임 412 / 900   ▮▮▮▮▯▯▯▯ 46% │ │
│ │ 경과 42초 · 남은 시간 약 40초    │ │
│ │ ▸ 로그                           │ │
│ └──────────────────────────────── ┘ │
│ ┌ 결과 · 12분 전 · v3 ─────────── ┐ │
│ │ [▶ 영상 미리보기 ]               │ │
│ │ renders/studio/kit-launch/        │ │
│ │   20261020-142233-v3.mp4  [복사] │ │
│ │ ✓ 글자 잘림  렌더 중 0곳         │ │
│ │ ✓ 플래시     최악 1초 2회 / 허용 6│ │
│ │ ✗ 화면 구성  정지 610–731 (122f) │ │
│ │              [610으로 이동]       │ │
│ │ ✓ 음량  −24.9 LKFS · TP −9.2     │ │
│ │ ✓ 색 태그    bt709               │ │
│ └──────────────────────────────── ┘ │
│ 이전 결과 3개 ▸                     │
└────────────────────────────────────┘
```

### 2.7 Timeline {#27-타임라인}

| line | content |
| --- | --- |
| transmission line | Play/Pause, beginning, 1 frame later, 1 frame before, end. Frame number input box (enter number and press Enter), time display, preview mute and volume. Repeat section in 2.1 |
| ruler | Second scale. If the length is less than 12 seconds, label it at 1 second intervals, if it is less than 40 seconds, label it at 5 second intervals, and if it is longer than that, label it at 10 second intervals. |
| scene lane | A section band created from the scene table in the plan. Section 5.5 |
| sound lane | `audio.json` interval energy bar and hit diamond. Section 5.6 |
| inspection lane | Blank and frozen sections of frame checks, the worst one-second window of failed flashes, and text truncation frames that stopped rendering. Section 5.2 |
| course lane | Sheet frame ticks for selected runs, frame diamonds for requested runs. Section 2.1 pointed out in the review. Section 3.5 |
| play head | Vertical lines across all lanes. Click anywhere in the lane to move to that frame, and drag to scrub. |

### 2.8 Status {#28-상태}

| status | where | what does it show |
| --- | --- | --- |
| Loading for the first time | all | 5 gray lines on rails, "loading scenes" on stage. Spinner is not used |
| Entry file error | all | Error card on stage spot. Message, file path, “Retry” button. There is no "Open in Editor" link yet (not implemented). Vite reloads after changing files |
| Composition drawing error | stage | Added frame number and "Open in Editor" to the existing `Boundary` error card. The timeline keeps moving. |
| No API response | checker | Playback and navigation remain the same. Checker displays "Failed to read server information" on each tab and tries again. The studio should be able to be used as a player without an API |
| no folder | checker | If the entry file does not have a folder structure like `src/demo-entry.tsx`, "This composition does not have a folder, so planning, process, and coordination cannot be used. It will be output." |
| No plan | planning tab | "`prompt.md` does not exist" and the path to create |
| No course records | Course Tab | "There are no records yet. If an agent leaves a run on `process.json`, it will appear here." The request writer can be used as is, the first request creates a file. |
| `process.json` Analysis failed | Course Tab | Error location (line, column) and "Open in Editor". Other tabs are normal |
| no variables | Adjustment Tab | "This composition has not declared any adjustment variables." How to declare one paragraph and the `Spot.tsx` Open button |
| Unknown key for overwriting | Adjustment Tab | The yellow line above "`oldKey` in `overrides.json` is ignored as it is not declared." |
| Unsaved changes | Adjustment tab, rail | Bottom bar "Unsaved changes N", rail dot. Even if you go to a different composition, you won't be asked. Drafts remain in your browser |
| No render results | Output tab, rail | “There are no renders yet.” A composition (e.g. `ThreeSpin`) with no execution of `render` in `process.json` and no entry in `renders/samples/results.json` is in this state. Compositions that do not have `process.json` and have items in local `results.json` (e.g. `CafeMorning`) will see the “Results Imported” card instead |
| Results are out of date | Output tab, rail | If there are overwrites or modifications saved after the result is created, a gray badge will appear at the head of the result card: "V2 result. Now v3" |
| Character truncation warning | stage, output | The stage chip is red, and the cut letters have a red border. In the Output tab, above the Render button, you'll see "Text will be cut off at this frame. MP4 render will stop at this frame." |
| Wait for Render | Output tab | “It will start when the previous task is finished (1st on standby)” |
| Render in progress | upper bar, rail, output | 2.6 Output tab progress card. When I change a value in the Adjustment tab, I get the following line: "Render in progress will be set to the starting value." |
| render failed | Output tab | red card. Collapse Korean causes and original text errors. If the text is stopped due to truncation, you will see a line saying "Stopping because the text was cut at frame 412" and "Frame 412", and movement to that frame will be indicated by the red tick in the timeline inspection lane. |
| Job disappears after server restart | Output tab | "Rendering was interrupted because the server restarted" |
| refuses to play sound | transmission line | When browser autoplay is blocked, click "Press to turn on sound" on the mute icon. |

### 2.9 Shortcut keys {#29-단축키}

When an input field, text area, or selection box has focus, global shortcuts are turned off. The exceptions are ⌘S, ⌘Enter, and Esc. The `typing` check of `App.tsx` prevents this. The targets are input boxes, text areas, selection boxes, `contenteditable`, and `role="slider"`.

| key | action |
| --- | --- |
| Space | Play, pause. If you press from the end, it starts from the beginning. |
| ← / → | 1 frame |
| Shift + ← / → | 10 frames |
| Home / End | first and last frame |
| [ / ] | Start previous, next scene (based on scene lane) |
| , / . | Previous and next sheet frames of selected run |
| ↑ / ↓ (focus on rail) | Previous, next composition |
| 1 / 2 / 3 / 4 | Inspector Tab Planning, Process, Coordination, Output |
| I | Open and close inspector (drawer below 1280 px) |
| \ | Folding and unfolding rails |
| G | Show safe area |
| F | Customization and 100% conversion |
| C | Focus on change request writer with current frame |
| E | Open `Spot.tsx` in editor |
| R | Go to the Output tab and focus on the Create MP4 button (do not start right away) |
| ⌘S | Save Overwrite Adjustments |
| ⌘Enter | Send change request |
| Esc | Popover, close drawer. Remove focus from input box |
| ? | Shortcut key table |

The reason the rail fold is `\` and not `[` is because `[` and `]` are used to move the scene.

The time display is `분:초:프레임`. At 30 fps, frame 410 is 13 seconds and 20 frames, so `0:13:20`. Because it is a tool that works in frames, it displays frames instead of fractional seconds.

### 2.10 URL and refresh {#210-url과-새로고침}

Place the selected composition and frame into the hash of the address. Yes `#/KitLaunch@410`. When the agent fixes `Spot.tsx`, Vite reloads the page, but thanks to the hash, it returns to the same frame with the same composition. The inspection tab and rail folding status are set to `localStorage`. When you first open the tab, it's a process. The editor's choice is placed at `frameforge:editor`, and the draft is placed at `frameforge:draft:<컴포지션 ID>`.

## 3. Process visibility {#3-프로세스-가시성}

### 3.1 File Location {#31-파일-위치}

One `process.json` for each composition folder. Yes `examples/samples/kit-launch/process.json`. It is a commit target. This is because it cannot be recreated like created audio.

### 3.2 Contract {#32-계약}

It is based on the shape determined by the user, and the following is added. Run `id`, `request` in `kind`, `frames` in output, select fields `frame`, `changes`, `findings`, `resolves`. The reason for the addition is in the description of each field. The example below shows what the record looks like. There are currently no samples with `process.json`. Of the five points pointed out in the review, only two were written down.

```json
{
  "brief": "prompt.md",
  "audio": "audio.json",
  "runs": [
    {
      "id": "r01",
      "at": "2026-10-18T09:12:00+09:00",
      "actor": "claude opus",
      "kind": "author",
      "prompt": {"path": ".scratch/samples/brief-kit-launch.md"},
      "summary": "kit-launch 20초 런치 스팟 첫 작성.",
      "artifacts": [
        {"kind": "sheet", "path": "renders/samples/kit-launch-sheet.png"}
      ]
    },
    {
      "id": "r02",
      "at": "2026-10-19T10:00:00+09:00",
      "actor": "claude sonnet",
      "kind": "review",
      "summary": "지적 5개. 줄 글자 17.6px, 훅 느림, 이름 뒤 비침, 빈 accent, 포커스 카드 잘림.",
      "findings": [
        {"id": "r02-1", "from": 0, "to": 150, "text": "할 일 줄 글자 17.6px. 보이는 줄 9개, 글자 34px로"},
        {"id": "r02-3", "from": 806, "to": 834, "text": "이름 글자가 줄어드는 원 뒤에서 비침. 시작을 822로"}
      ]
    },
    {
      "id": "r03",
      "at": "2026-10-19T14:30:00+09:00",
      "actor": "claude opus",
      "kind": "fix",
      "summary": "sonnet 리뷰 5개 반영.",
      "changes": ["보이는 줄 9개, 줄 높이 77px, 글자 34px 고정", "이름 등장 810 → 822"],
      "resolves": ["r02-1", "r02-3"],
      "artifacts": [{"kind": "sheet", "path": "renders/studio/kit-launch/20261019-1430-v2.png", "frames": [20, 40, 120]}]
    },
    {
      "id": "r04",
      "at": "2026-10-20T14:22:33+09:00",
      "actor": "script",
      "kind": "render",
      "summary": "MP4 900프레임, 77초",
      "artifacts": [{"kind": "mp4", "path": "renders/studio/kit-launch/20261020-142233-v2.mp4"}],
      "metrics": {"seconds": 77, "frames": 900, "overrides": {}}
    },
    {
      "id": "r05",
      "at": "2026-10-20T14:23:40+09:00",
      "actor": "script",
      "kind": "check",
      "summary": "flash 통과, frame 통과, 음량 통과, bt709",
      "artifacts": [{"kind": "log", "path": "renders/studio/kit-launch/20261020-142233-v2.checks.json"}],
      "metrics": {
        "of": "r04",
        "flash": {"pass": true, "worstSecondStartFrame": 404, "worstSecondTransitions": 2},
        "frame": {"pass": true, "emptyRanges": [], "staticRuns": [], "huddledShare": 0.04, "fails": []},
        "loudness": {"pass": true, "I": -24.94, "TP": -9.22, "LRA": 10.4, "target": {"I": -24, "TP": -2}},
        "colorSpace": {"pass": true, "value": "bt709"}
      }
    },
    {
      "id": "r06",
      "at": "2026-10-20T14:30:02+09:00",
      "actor": "human",
      "kind": "request",
      "frame": 668,
      "prompt": {"text": "Finish what matters 밑줄이 너무 늦게 그어진다. 헤드라인과 같이 끝나게."},
      "summary": "Finish what matters 밑줄이 너무 늦게 그어진다.",
      "artifacts": []
    }
  ]
}
```

| field | format | rules |
| --- | --- | --- |
| `brief` | string | Relative path relative to the folder. Normal `prompt.md` |
| `audio` | string or none | Relative path relative to the folder. Omit works without sound. |
| `runs` | arrangement | Just adding. The order is the order of time. Do not modify existing runs |
| `id` | string | Unique within the file. The append tool uses `r` + a serial number of two or more digits. Other executions point to this value |
| `at` | ISO 8601 time, including time zone | Time when execution ended |
| `actor` | string | Example `claude opus`, `claude sonnet`, `claude haiku`, `claude fable`, `codex gpt-6-luna`, `codex gpt-5.6-terra`, `human`, `script`. Do not block with enumeration. The sample record already contains names outside of this list. For the UI, choose three icons: `human`, `script`, and other (agent) |
| `kind` | `author`, `review`, `fix`, `render`, `check`, `capture`, `request` | `request` was added due to a change request in Section 4.4. |
| `prompt` | `{path?, text?}` or none | Instructions for carrying out this action. `path` is based on the project root. If both are present, `text` will be displayed first, and `path` will be the link. |
| `summary` | string | One or two sentences, 300 characters or less. It appears as is in the list |
| `artifacts` | arrangement | Each `{kind, path, frames?}`. `kind` becomes `sheet`, `mp4`, `still`, `review`, `log`. `path` is based on the project root |
| `artifacts[].frames` | array of integers | Frame number in tile order. The sheets the studio creates are always filled. The agent must also fill in newly created `sheet` and `still`, but `validateRun` of `scripts/process.mjs` is not mandatory (`render.mjs` does not use `process.json`). Sheet PNGs are not numbered, so you cannot place a tile on the timeline without this value. Imported deliverables with unknown frames are omitted, such as existing sample sheets, and the studio displays the sheets without numbers and does not tick process lanes. |
| `metrics` | object or none | Figures by type. `render` is `seconds`, `frames`, and `overrides` written in the render. `check` is `of` (the inspected render execution ID) and the result for each inspection, as in the example above. |
| `frame` | integer or none | Frames pointed to by `request` and `capture`. `request` is omitted if it is “no frame” |
| `changes` | array of strings or none | The “what changed” line in `fix`. Human-reading sentences, not code differences |
| `findings` | array or none | Cadastral list at `review`. Each `{id, from?, to?, text}`. If `id` is subtracted, `append` is added starting from `<실행 id>-1`. If there is `from`, click on it to go to that frame. Placing points in sections on the timeline is 2.1 (not implemented) |
| `resolves` | array of strings or none | The intellectual ID or request execution ID solved by `fix` |

Required fields for each `kind` are as follows.

| kind | required | usually together |
| --- | --- | --- |
| author | summary | prompt, sheet output |
| review | summary | review output, findings |
| fix | summary | changes, resolves, sheet 산출물 |
| render | summary, mp4 or sheet output | metrics.seconds, metrics.overrides |
| check | summary, metrics.of | log output |
| capture | summary, still output | frame |
| request | summary, prompt.text | frame, still output (2.1) |

### version 3.3 {#33-버전}

The version number is calculated without being stored. Read `runs` from the beginning and increase by 1 each time you encounter `author` or `fix`. The first `author` is v1. Other runs belong to the version at that point in time. If the render execution belongs to v3, the result is a "v3 result". The reason for not saving it is because if you put the numbers in two places, they will eventually become misaligned.

Saving in the adjustment tab also creates `fix` execution (actor `human`). So, just changing the value increases the version.

The “changed” thing you see in each version is the `changes` arrangement. If not, use `summary`. Code differences are not shown. This project is not a git repository, and running it does not leave a source snapshot. So 2.0 cannot be reverted to an older version. Older versions of sheets and MP4s remain as output and can be viewed. The revert is after the "snapshot" feature, which leaves `Spot.tsx` and `overrides.json` copies of the execution (later).

The reason the render output remains for each version is because `renderMedia` is not written to an already existing output path and causes an error. Studio renders are always written to the new path `renders/studio/<slug>/<YYYYMMDD-HHMMSS>-v<N>.<mp4|png>`. Since there is no overwriting, the previous results are recorded as is.

### 3.4 Execution Card {#34-실행-카드}

| kind | icon (lucide) | hairline | body | action |
| --- | --- | --- | --- | --- |
| author | `PenLine` | actor · date · version badge | summary | Show prompt, open sheet |
| review | `Flag` | actor · date · "N points of knowledge" | summary, cadastral list. Next to each point is a resolved version (“✓ v2”) or “unresolved.” | Open the review document and press the point to move to the start frame of that section. |
| fix | `Wrench` | actor · date · version badge | “What has changed” line, “N points resolved (review actor)” | Show prompt, open sheet |
| render | `Film` or `LayoutGrid` | script · date · affiliation version | "MP4 77 seconds · 900 frames" or "16 sheets" | Play, open sheet, copy path |
| check | `ShieldCheck` / `ShieldAlert` | script date | Four inspection passes, failures, and no records in one line | Go to Output tab Results card |
| capture | `Camera` | actor·date·frame | summary, still thumbnail | go to that frame |
| request | `MessageSquarePlus` | actor·date·frame·"open"/"resolved v4" | request sentence | go to that frame |

Common rules.

- The date is "3 minutes ago" if it is today, and "10-19 14:30" otherwise. Hover your mouse over the entire ISO view.
- “View Prompt” expands `prompt.text` into the card or opens the file `prompt.path` in the reading drawer above the Inspector (`GET /api/file`).
- The sheet output is one line of thumbnails (4 tiles) and "▦ 16 sheets". Click to view sheet (Section 3.6).
- MP4 is played with `<video>` in the drawer above the scanner with “Play” (`GET /api/media`).
- Review documents open in their original form in the reading drawer.
- Calculate whether the request is "open" or "resolved". If the request id is found in `resolves` of any `fix` that follows, it is resolved. The point is the same. Do not rewrite the status field in the request. This is because records only append.
- Clicking on the execution card will make it "Selected execution". The timeline process lane shows the output frames of the selected run. If nothing is selected, the default is to run with the most recent sheet.

### 3.5 Place a still image on the timeline {#35-정지-화면을-타임라인에-놓기}

Mark `frames` on the sheet and steel output vertically in the process lane. If you hover your mouse over the grid, the tile will be cropped and displayed as a 160 px wide preview, and if you press it, it will move to that frame. Go back and forth between scales `,` and `.`.

Tile positions come from the FFmpeg filter of `scripts/render.mjs`. It is `scale=480:-1,tile=<열>x<행>:padding=4:color=white` and the number of columns is `min(4, 프레임 수)`. So the ith tile (starting from 0) is in the next position.

| value | ceremony |
| --- | --- |
| tile width | 480 |
| tile height | `round(480 × 높이 / 폭)`. 270 for 1920×1080, 853 for 1080×1920 |
| heat | `i mod 열 수` |
| row | `floor(i / 열 수)` |
| x | `열 × (480 + 4)` |
| y | `행 × (타일 높이 + 4)` |

The ten sheets are 1932×818 px, 4 columns and 3 rows. 4 × 480 + 3 × 4 = 1932, 3 × 270 + 2 × 4 = 818, so it matches this equation. There is no outer margin, only 4 px between tiles. If the renderer changes this expression, Studio's cut must also change, so in 2.1, `render.mjs` writes `<시트>.json`(`frames`, `columns`, `tileWidth`, `tileHeight`, `padding`) next to the sheet, and Studio reads that file if it exists. This sidecar file has not been implemented yet, and the studio now cuts it as above.

### 3.6 Sheet view {#36-시트-보기}

When you open the sheet output, it floats in the drawer above the inspector and overlays a frame number badge on the top left of each tile (since it's not in the PNG). When you press the tile, the drawer closes and the stage goes to that frame. In 2.1, there is a “comparison”. Display old stills and current live frames in half on the stage, and drag the center handle to move the border. This is a function that allows the inspector to judge whether something has been fixed on one screen.

### 3.7 Who records it? {#37-누가-기록하나}

| record | writing side | 2.0 | 2.1 |
| --- | --- | --- | --- |
| render, check | Render jobs on studio servers | Yes | CLI `render.mjs` is also recorded if there is `process.json` in the folder |
| fix(person, overwrite save) | studio server | Yes | |
| request | studio server | Yes | |
| author, review, fix(에이전트), capture | agent | With the append helper's CLI | Same as |

There is only one writing rule. All writes go through the append function of `scripts/process.mjs`. The server also uses this function, and the agent calls the CLI of the same file. Yes `node scripts/process.mjs append examples/samples/kit-launch '{"actor":"claude opus","kind":"fix","summary":"...","changes":["..."],"resolves":["r06"]}'`. The remaining commands are `init <폴더>` and `validate <폴더>`. There is no flag format such as `--actor`, `--kind`, and execution is received as a single chunk of JSON. This function does the following:

1. Makes `process.json.lock` exclusive. If it already exists, it waits for up to 2 seconds at 50 ms intervals and then fails. Lock files older than 10 seconds are considered dead and deleted.
2. Read the file and check it using the rules in Section 3.2. If there is no file, it starts with `{brief: 'prompt.md', audio: 폴더에 audio.json이 있으면 'audio.json', runs: []}`.
3. Add a new `id` (current time if there is no `at`, `<실행 id>-<번호>` if there is no `id` of `findings`), check execution, and add it.
4. It writes to a temporary file in the same folder and atomically replaces it by renaming it.
5. Clear the lock file.

The reason I don't let the agent edit the JSON by hand is because a single comma breaks the entire course tab.

### 3.8 Agent Agreement {#38-에이전트-규약}

Include the following paragraph in the brief you give to your agent (e.g. `.scratch/samples/brief-common.md`):

> Before starting work, read `process.json` in the folder. Execution where `kind` is `request` and is not contained in `resolves` of any `fix` is an open request. Once the open request has been processed, we leave execution with `node scripts/process.mjs append <폴더> '<실행 JSON>'`, `kind` and `fix` and fill in `changes` (human-readable sentence) and `resolves` (processed request id). Once you have stamped the sheet, add `{"kind":"sheet","path":"...","frames":[...]}` to `artifacts`. The value of `overrides.json` is determined by the user. Overrides are not cleared unless a request is made to replace the source default with that value.

## 4. Detailed improvements (tuning) {#4-세부-개선튜닝}

### 4.1 Variable declaration contract {#41-변수-선언-계약}

Export the array as `export const variables` next to `Spot.tsx` in the composition folder. The fields for each item are as follows.

| field | format | all types | Description |
| --- | --- | --- | --- |
| `key` | String, English camelCase | required | The prop name that the component receives. Unique in the composition |
| `type` | `string`, `color`, `number`, `enum`, `boolean`, `audioVolume` | required | |
| `label` | string | required | Korean names visible in the Adjustments tab |
| `default` | value matching the type | required | Default for source. If there is no override, this value |
| `group` | string | selection | Bundle title in the Coordination tab. Examples “Phrase”, “Color”, “Timing”, “Sound” |
| `preview` | integer | selection | When focus is placed on this variable input field, the stage moves to this frame. If it is a headline variable, the frame where the headline is visible |
| `help` | string | selection | One line description below the input field |

| type | Additional fields | value | control |
| --- | --- | --- | --- |
| `string` | `maxLength?` (default 120), `multiline?` | string | Single line input field, if `multiline`, text area |
| `color` | None | `#RRGGBB` Capital letter | Color swatch (native color picker) and hexadecimal input field |
| `number` | `min`, `max`, `step` required. `unit?` is one of `frames`, `px`, `%`, `x` | numbers | Slider and number input field. If `unit` is `frames`, seconds are also displayed as "−6 frames (−0.20 seconds)" |
| `enum` | `options: [{value, label}]` 2 or more (up to 6 recommended) | One of `value` | Split button if there are less than 3, select box if there are more than 3 |
| `boolean` | None | True, false | check box |
| `audioVolume` | None. Range 0–1, fixed at steps 0.05 | 0–1 numbers | Slider and dB display (`20·log10(v)`, 0 is “silent”) |

Yes. Variable declaration (written in JSON format).

```json
[
  {"key": "headline1", "type": "string", "label": "헤드라인 1행", "default": "Too many", "group": "문구", "preview": 40, "maxLength": 16},
  {"key": "headline2", "type": "string", "label": "헤드라인 2행", "default": "tasks.", "group": "문구", "preview": 40, "maxLength": 16},
  {"key": "pinnedTask", "type": "string", "label": "고정할 할 일", "default": "Ship the launch page", "group": "문구", "preview": 200},
  {"key": "accent", "type": "color", "label": "강조색", "default": "#FF5A36", "group": "색", "preview": 668},
  {"key": "pinShift", "type": "number", "label": "핀 낙하 이동", "default": 0, "min": -12, "max": 12, "step": 1, "unit": "frames", "group": "타이밍", "preview": 138},
  {"key": "nameShift", "type": "number", "label": "이름 등장 이동", "default": 0, "min": -8, "max": 8, "step": 1, "unit": "frames", "group": "타이밍", "preview": 830},
  {"key": "musicVolume", "type": "audioVolume", "label": "음악 음량", "default": 0.9, "group": "소리"},
  {"key": "sfxVolume", "type": "audioVolume", "label": "효과음 음량", "default": 0.8, "group": "소리"},
  {"key": "showTagline", "type": "boolean", "label": "태그라인 보이기", "default": true, "group": "기타", "preview": 870}
]
```

There are currently no samples declaring variables.

Rules for using composition variables.

- `Spot` receives the variable value as props. Change the value that was set as a constant to reading props. `Spot` is combined into `{...변수 기본값, ...getInputProps(), ...props}`. Preview passes the value as props and render passes `overrides.json` as input value (`getInputProps()`), so both paths receive the same value. Do not use `calculateMetadata`.
- The registration side passes the declaration to `<Composition ... variables={variables} />`. Core's `Composition` just keeps the `variables` prop in its definition (`CompositionDefinition.variables`). Since `defaultProps` is not created, `Spot` is responsible for combining the default values. It is a frameforge extension. The studio reads `ResolvedComposition.variables` as `parseVariables`. There is no need for the server to interpret TSX.
- Declaration checking is done by the studio's `parseVariables`, not the core. `key` duplicate, `default` does not fit the type, `min`/`max`/`step` are not present in `number`, and `enum` items with less than 2 choices are quietly dropped from the list without generating an error. The range check (`valueFits`) only applies to stored `overrides.json` values.
- The timing variable is not an absolute frame, but a movement amount added to the plan scene table value. `Spot` sets the range so that the scene order is not reversed. The sound effect at that moment `<Sequence from>` also uses the same amount of movement. That way, the sound follows the screen.
- Phrase variables are subject to character truncation checks. If you enter a long phrase, the stage will immediately notify you with a red border and a chip. This is why wording adjustments are safe.

### 4.2 Save and apply overwrite {#42-덮어쓰기-저장과-적용}

`overrides.json` is in a folder and is a flat object that contains only values that differ from the default.

```json
{"accent": "#F0532F", "pinShift": -6}
```

- Values that are the same as the default are not saved. If you return all values ​​to default and save, use `{}`.
- Undeclared keys are ignored rather than deleted and notified with a yellow line in the adjustment tab. This is to allow humans to make judgments when variable names are changed.
- Values that do not match the type (e.g. `"pinShift": "a"`) are ignored and notified with the same yellow line.

There are two application paths.

| path | method | reason |
| --- | --- | --- |
| Studio Preview | The overwrite and draft of the composition are combined with `props` of the composition selected by `Scene` on stage and passed directly to the component. Do not search again with `setInputProps` | There is only one input value of the core in the entire root (`setInputProps`, `props = {...defaultProps, ...input}`). The studio entry file (`examples/samples/index.tsx`) registers 44 compositions, so if you pass it as an input value, it will also be included in other compositions that use the same key. |
| render | The server transfers `overrides.json` of that folder to `inputProps` of `renderMedia` | Each render job draws only one composition, so they don't mix. |

Limitations. Compositions whose length or size changes with `calculateMetadata` props will not reflect the overwrite in the preview (since they will not be re-scanned). There is no such composition in the current sample. If so, only that composition will be changed in 2.1 to be re-searched when the value changes.

Starting from 2.1, CLI render (`npm run render -- examples/samples/kit-launch/entry.tsx ...`) uses `overrides.json` in the entry file folder and uses that file as input if there is no fourth argument (not implemented. Currently, CLI uses only the JSON of the fourth argument as input). In this way, the studio render and CLI render create the same video.

### 4.3 Live Preview Rules {#43-실시간-미리보기-규칙}

- If you change a value (press a key, move a slider, select a color), the stage will redraw the current frame with the new value within 100 ms. Measurement is from the input event time to the next `requestAnimationFrame` after the stage commit. The “Reflection N ms” in the stage header is this value.
- There is no delay (no debounce). Drawing one frame of a composition is within this budget because it is a synchronous React render. If it exceeds 100 ms, “Reflection 140 ms” turns yellow. There is no response yet to change string input to 80 ms debounce (not implemented). The slider continues to draw while being dragged.
- If you change the value during playback, playback does not stop.
- When focus goes to the variable with `preview`, the stage goes to that frame. When focus is lost, it does not return to the original frame. This is because there is a high possibility that the user will watch that scene again.
- The `audioVolume` variable is also reflected in the preview volume. Since `syncAudio` now uses `clip.volume`, there is nothing to do if `<Audio volume>` reads this variable.
- Drafts (unsaved values) are placed at `localStorage` for each composition. It does not disappear when you refresh, reload Vite, or move to a different composition.
- The character truncation check runs again every time the value changes (now the layout effect of `Stage`).

Save (⌘S) writes the file to `POST /api/overrides` and appends execution to `fix` within the same request. The studio creates `changes` as a variable label, and the server uses `summary` as “N number of value adjustments.” Examples "Accent color #FF5A36 → #F0532F", "Pin drop movement 0 → −6 frames", "Headline line 1 'Too many' → 'So many'". Revert discards the draft and returns to the saved values.

### 4.4 Change Request Writer {#44-변경-요청-작성기}

It's a builder pinned under the course tab. The C key opens the Course tab from any tab and gives it focus.

| element | rules |
| --- | --- |
| frame | The default is now the stage frame. Press “Frame 410 ▾” on the right to change it to a number or select “No Frame” |
| body | Text area, up to 2000 characters. Empty text cannot be sent |
| attach value now | If you have unsaved drafts, the "Include 2 unsaved values" checkbox will appear turned on. When turned on, a list of “Current values” will be added to the end of the text. This is to allow the agent to reproduce the screen the user was viewing. |
| steel attachment | 2.1. If checked, the server renders a single frame sheet and attaches it as `still` output. Currently, the renderer's sheet path sets the tile to a width of 480 px, so if you create it in 2.0, it will be 480 px. In 2.1, add the tile width option to `render.mjs` to make it the original size. |
| send | ⌘Enter or button. `POST /api/request`. If successful, the text will be blank, a "Request/Open" card will appear at the top of the list, and the timeline process lane will be marked with a diamond. |
| failure | One red line below without deleting the text |

Requests do not require the studio to run an agent. Just record it. The agent reads and processes according to the regulations in Section 3.8. It is later that the studio directly hires an agent.

### 4.5 Open in editor {#45-에디터에서-열기}

2.0 only uses links. The server provides the absolute project path in `GET /api/project`, and the studio creates `vscode://file/<절대 경로>:<줄>:<열>` and `cursor://file/<절대 경로>:<줄>:<열>`. Decide which editor to use by selecting "VS Code / Cursor" under the "Open in Editor" drop-down menu and place it in `localStorage`. If you don't know the line number, it is `:1:1`.

2.1 adds `POST /api/open-in-editor`. The server runs `code -g` or `cursor -g` on a computer that does not have a protocol handler registered. Opening in a variable goes to the `key` declaration line of that variable (the server returns the number to find `Spot.tsx` through `key: 'pinShift'`).

### 4.6 Render Control {#46-렌더-컨트롤}

| control | rules |
| --- | --- |
| Create MP4 | Render with the now saved override. If you have an unsaved draft, there is a "2 unsaved changes will not be included in the render \[Save and Render\]" above the button. |
| seat frame | Chip list. The first value is the inspection frame of the plan. There are three formats for sample plans. The first line under the title `## 검사 프레임` or `## Check frames`, and the line starting with `Check frames:` or `Check frames (contact sheet):`. In the line, only integers up to the first `. ` are extracted, and values ​​exceeding the length of the video are discarded (text such as “TODO” in `_template` is discarded because it is not an integer). If you can't find it, divide the length into 12 frames. “Add current frame”, subtract by × of the chip, add by entering numbers. Automatically sorts and removes duplicates. Chapters 1–40 |
| Create a sheet | Render with the same rules |
| queue | The server renders one at a time. Even if I press render on another composition, it goes into the queue. |
| progress card | Type, step name, "frame 412 / 900", progress bar, elapsed time, time remaining (estimated as time per frame of last render, if there is no past record, then at current speed. Visible only during frame drawing phase), 20 lines of collapsed log tail, completed inspection line. The version is not visible on the card. `BorderBeam` is used only on the card border, and if the motion reduction setting is set, `motion-reduce` and `style.css` of `border-beam.tsx` stop the animation. |
| result card | Preview (`<video controls>` for MP4, Section 3.6 for sheets), path and copy, five inspection lines (Section 5.1. For sheets, one line with truncated characters), and move button for the failure line. Previous result is a collapsed list |
| Cancel | 2.1. Since there is no stop signal at `renderMedia`, we need to add check `AbortSignal` to the frame loop. |

The MP4 render in the folder with `audio.json` first creates the sound with `python3 scripts/assets/score.py <audio.json>` (step "Create sound"). For progress steps, only write what `renderMedia` indicates. `onProgress` comes every frame. Since the encoding stage is not separately disclosed, the period from the end of the last frame until `renderMedia` returns is indicated as “encoding.” Next is “inspection.”

## 5. Quality indication {#5-품질-표시}

### 5.1 Five tests and standards {#51-검사-다섯과-기준}

| inspection | when | Source | passing criteria | failure sign |
| --- | --- | --- | --- | --- |
| letters cut off | Preview every time the frame changes. Render every frame | `src/studio/textGuard.ts`, `settle()` in render | No text is truncated by more than 0.5 px | Stage chips and red border. The render will stop at that frame and a failure card will show the frame number and a go button. |
| flash | Behind the MP4 render | `node scripts/flash-check.mjs <mp4> <fps>` | `pass` (at worst 3 or fewer window flashes per second) | Result card red line "8 worst 1 second / 6 acceptable" (6 transitions flashes 3 times) and \[Go to 404\] button, red band in that 1 second window in inspection lane |
| Screen composition | Behind the MP4 render | `node scripts/frame-check.mjs <mp4> --fps <fps> --json` | `pass` (No blank sections longer than 1 second, no pauses longer than 4 seconds, centering ratios over 0.25, and frame rates without headline-level elements over `thin` 0.08. Excluding the last `hold` 2 seconds. 30·120·60 frames at 30fps, and if fps is not given, it is read from the video.) | `fails` sentences per line. In the inspection lane, `emptyRanges` gray hatch and `staticRuns` yellow band (red border when exceeding 60 frames. The tester's failure standard is 120 frames, so the border may be visible first) |
| volume | After the MP4 render, when there is sound | Summary of `ffmpeg -i <mp4> -af ebur128=peak=true -f null -` | I is within `loudness.I` ±2 LU of `audio.json`, and TP is below `loudness.TP`. Without `audio.json`, −24 ±2, −2 | “−27.3 LKFS · TP −9.2” Red line and \[Music volume adjustment\] button. Click to go to the adjustment tab |
| color tag | Behind the MP4 render | `ffprobe -select_streams v:0 -show_entries stream=color_space` | `bt709` | "No color tag. When decoded, the color becomes dark" (case `#06C755` from README) |

The checks are run in order after the server renders and the results are collected into one `metrics` run of `check`. The original output is left as `<mp4 이름>.checks.json` log output. After the sheet render, only character truncation applies (sheet render also goes through `settle()`).

The existing sample has a test result of `renders/samples/results.json`. If there is no execution of `check` in `process.json`, the server shows the corresponding entry in this file as the “imported result”. There are no screen configuration checks in this file, so the line is "no record". This file is a local file under `renders/`, so it is not in the repository, and only works rendered on that machine have entries. A composition with no items (e.g. `ThreeSpin`) is “no result”.

### 5.2 Where failures are revealed {#52-실패를-드러내는-곳}

A failure can be seen in four places at once. This is to ensure that even people who only look at one place do not miss out.

1. The checkpoint on the rail is red.
2. Output tab Red line and Go button on the results card.
3. Timeline Displays sections of inspection lanes. When pressed, it moves to the beginning of that section.
4. A render failure will result in a red "Render Failed" render indicator in the top bar with 5 seconds remaining.

Failure does not prevent rendering or saving. Inform them and take them to the place where the cause is. If your results are older than your current version, change them to a gray border instead of red and write "v2 results." This is so that the red color does not remain even after repair and confuse people.

### 5.3 Safe Area Overlay {#53-안전-영역-오버레이}

Turn on and off with G. These are lines that overlap on the stage and are not included in the render.

| line | location | shape |
| --- | --- | --- |
| action safe | Left and right are 3.5% of the width, top and bottom are 3.5% of the height (SMPTE 93%) | Dashed line, white 40% |
| title safe | 5% inside each side. `docs/samples/rules.md` “5% horizontal, 5% vertical margin” | Solid line, yellow 70% |
| center | Horizontal, vertical and center cross 24 px | White 40% |

At 1920×1080, the title safe is x 96–1824, y 54–1026. At 1080×1920 it is x 54–1026, y 96–1824. If there is text ink outside the lines, add a "1 place outside of safe" chip next to the cut chip in 2.1 (since the letter cut check already measures the ink range, it is judged to be the same value).

### 5.4 Location of character truncation warnings {#54-글자-잘림-경고의-위치}

Draw a 3 px red border around the cropped element as shown now. “Letter cut at N places: ...”, which was written as a sentence in the bar below, is moved to a chip on the stage header, and when you click on the chip, it looks like “Puzzle · 8.3 px above” in the list popover. When you hover your mouse over a list item, the border of that element becomes thicker. In 2.1, there is a "Check all frames" button. The stage is framed from start to finish, collecting cuts and putting red marks on the inspection lanes. This is a method of finding truncation before rendering.

### 5.5 scene strip {#55-장면-띠}

Find the first ticket in the plan. It is a Markdown table with the first heading “Frame” or “Frames.” Read the first cell of each line as `시작–끝`. It accepts `–`, `-`, and `—` as separators. Write the name of the belt in the second space and cut it at 24 characters. After the third column, there is a tooltip.

- If the sections overlap (there are 0–150 and 126–150 in the test plan for `tests/fixtures/`), place the overlapping band on the second line. There are a maximum of two scene lanes, and a third overlap overwrites the second line.
- If you cannot find the table, write "Could not find the scene table in the plan" in gray in the scene lane.
- Pressing the strip goes to the starting frame. `[`, `]` go back and forth between the beginning of the Chinese zodiac sign.

### 5.6 Sound display {#56-소리-표시}

Draw at `audio.json`.

- The interval is drawn as a bar by converting `from`–`to` (seconds) into frames. Height is proportional to `energy`, label is `label`.
- Hit is a diamond. When you hover the mouse, it says "Hit 5.0 seconds (frame 150)", and when you press it, it goes to that frame. Even if the hit of `audio.json` is an object `{at, weight, style}`, only `at` is read and drawn as the same diamond. `weight` and `style` are only used for sound generation (`scripts/assets/score.py`) and are not visible in the lane.
- If the energy in the last 2 seconds exceeds 0.15, a yellow dot is placed at the end of the sound lane and a sign saying "Rule violation possible. Last 2 seconds energy 0.5" is added (sound rule of `rules.md`).
- The actual location of the sound effect is not at `audio.json`, but at `<Sequence from>` of `Spot.tsx`. Sound lane does not draw sound effects (not implemented). The studio already draws every frame statically to collect motion-derived sound effects (below), but then discards the resulting `collectAudio()`. You can draw a sound effect scale by collecting these results or leaving the audio section collected by the render in `metrics` of the `render` run (later).

The preview and render sounds come from the same clip list. The `<Audio>` and `<Video>` clips of the frame drawn by the stage are basic, and `<Video>` reflects `playbackRate` (0.25–4). The original https video is downloaded once in `.cache/remote/` the first time you use it. Here, sound effects derived from movement are added. Whenever the composition changes, the studio divides all frames into 60 frames, draws them without DOM, collects movement (`App.tsx`), and creates clips with `mapSoundEvents(deriveSoundEvents(...))` only in compositions that declare sound effect maps (`collectSoundMaps()`). Derived sound effects are played only within a 3-second window from the starting frame, and the left and right positions (`pan`) are applied to `StereoPanner`. While the sound effect is playing, music clips with a starting frame of 0 are lowered by 0.6 times. This value imitates ducking, the render side chain. Render (`scripts/render.mjs`) collects the same derived sound effect from all frames, discards anything that overlaps within 0.5 seconds of the directly added sound effect, and adds the rest to the mix. If the directly inserted sound effect is closer than 0.5 seconds or more than 4 within 4 seconds, the MP4 render stops with an error (does not apply to sheet render).

## 6. Visual design {#6-시각-디자인}

### 6.1 Direction {#61-방향}

The dark theme is the default, and there is no light theme in 2.0. The colors in the studio are almost achromatic. Colors are used only for status (pass, warning, failure), selection, and focus. The reason is that the composition must be the most colored one on the screen. When Chrome uses color, it obscures the color judgment of the composition.

### 6.2 Color Tokens {#62-색-토큰}

Keep the existing `.studio` token name (`--background`, `--card`, `--muted-foreground`, etc.) and add the value and a few more.

| token | value | Use |
| --- | --- | --- |
| `--background` | `oklch(0.16 0 0)` | app background |
| `--panel` | `oklch(0.195 0 0)` | Rails, Inspector, Timeline |
| `--card` | `oklch(0.23 0 0)` | action card, result card |
| `--raised` | `oklch(0.27 0 0)` | Mouse hover, input field background |
| `--stage` | `oklch(0.25 0 0)` | Stage background. Medium gray with visible edges on both black and white frames |
| `--stage-edge` | `oklch(1 0 0 / 14%)` | frame 1 px border |
| `--border` | `oklch(1 0 0 / 9%)` | dividing line |
| `--foreground` | `oklch(0.96 0 0)` | body |
| `--muted-foreground` | `oklch(0.74 0 0)` | Supplementary letters. `--panel` Approximately 7:1 compared to above |
| `--subtle-foreground` | `oklch(0.66 0 0)` | Third letter (time, path). `--panel` Approximately 5:1 above. Don't write darker than this |
| `--primary` | `oklch(0.72 0.13 250)` | Select, main button, playhead, focus ring |
| `--primary-foreground` | `oklch(0.18 0.02 250)` | main button text |
| `--pass` | `oklch(0.76 0.14 155)` | passed |
| `--warn` | `oklch(0.82 0.14 85)` | Warning. Possible rule violations, slow reflection, unknown overwrite keys |
| `--fail` | `oklch(0.70 0.19 22)` | Failure, letters truncated (previously `--destructive`) |
| `--safe-title` | `oklch(0.88 0.16 95 / 70%)` | title safe line |

Status colors are not used alone. It is always accompanied by an icon (`Check`, `TriangleAlert`, `X`) or text. People who cannot distinguish between colors receive the same information.

### 6.3 Fonts and sizes {#63-글꼴과-크기}

The studio font is LINE Seed of `public/fonts/line-seed`. Now, use `@font-face` of `style.css` and the font order (`"LINE Seed Sans", "LINE Seed Sans KR", "LINE Seed JP", sans-serif`) as is. For thickness, only 400 and 700 are used. The number (frame, time, number) is `font-variant-numeric: tabular-nums`. The path and JSON value are `ui-monospace` 12 px.

| step | Size / Line Height | Thickness | Where to write |
| --- | --- | --- | --- |
| caption | 11 / 16 | 400 | Lane labels, badges, visuals |
| small text | 12 / 18 | 400 | Supplementary text, path, help |
| body | 13 / 20 | 400 | Basic. Input box, list, card body |
| highlight text | 13 / 20 | 700 | Card head, variable label |
| panel title | 14 / 20 | 700 | Tab, bundle title |
| screen title | 16 / 24 | 700 | stage header title |

### 6.4 Spacing, Edges, and Density {#64-간격-모서리-밀도}

The spacing is in 4 px units. Use only 4, 8, 12, 16, 24, and 32. 12 margins inside panels, 12 inside cards, 8 between cards, 16 between bundles.

For the corners, lower `--radius` to 6 px. 4 small elements (badges, chips), 6 input boxes and buttons, 8 cards, 12 drawers. The previous 10 px were round for dense tools.

The default density is “close”. Button and input box height 28 px, main button 32 px, list line 32 px, panel head 36 px, top bar 44 px. The click target is at least 24×24 px (minimum WCAG 2.2 target size), and even if the timeline lane item is 20 px high, the click area is expanded 2 px up and down.

### 6.5 UI movement {#65-ui의-움직임}

Movement is only used to signal that the state has changed.

| target | time | curve |
| --- | --- | --- |
| Mouse hover, press color | 80 ms | ease-out |
| switch tabs | None. The content changes immediately | |
| Drawer, popover open | 140 ms, 8 px slip + transparency | ease-out |
| Spread (overlap) rails | None. It expands immediately and only the hover color of the bar takes 80 ms. | |
| A new execution card appears | Background from `--raised` to `--card` in 600 ms. location does not move | linear |
| progress bar | 120 ms for value change | linear |
| active render card | `BorderBeam` border | |

There is no UI movement around the stage or composition. This is because it is a place to judge the movement of the composition. `prefers-reduced-motion: reduce` sets all transitions to 0 ms, turns off `BorderBeam` and leaves only the progress bar. Do not use `MagicCard`.

### 6.6 Accessibility {#66-접근성}

- Contrast. The main text and supplementary text should have a ratio of 4.5:1 or higher compared to the background, and large letters and icons should have a ratio of 3:1 or higher. 6.2 The value in the table exceeds the standard. Do not create letters darker than `--subtle-foreground`.
- Focus. Ring 2 px into `--primary` at `:focus-visible`, drop 2 px. It is not visible to mouse clicks. The stage body can also receive focus (`tabIndex=0`), and ←/→ works when there is focus.
- Tabs have `role="tablist"`, `tab`, `tabpanel` and ←/→ movements. The timeline is `role="slider"` and `aria-valuetext="프레임 410, 13.2초, 장면 Focus"`.
- The render progress and save results are read as `role="status"`, and failure is read as `role="alert"`.
- Lane markings (scenes, sounds, tests) put the same information in text on the tester. Even people who cannot see the timeline can read the test failure sections in the output tab.
- `aria-label` on all icon buttons. Shortcut keys are written in the button tooltip.

## 7. Server API {#7-서버-api}

There is `studioApi`(`src/studio/server/studioApi.ts`) in the plugin list of `vite.config.ts`, and this middleware takes charge under `/api`. There is no old `studioSave` and `/api/save`. The answers are all `application/json; charset=utf-8` and the error is `{fault: 한국어 문장, detail?: 원문}`. `readBody` accepts up to 10 KB (10000 bytes) of text. The 2000 characters of the request body, overwrite, and 40 frames go into this.

### 7.1 Common security rules {#71-공통-보안-규칙}

| rules | content |
| --- | --- |
| loop bag | The server is only tied to `127.0.0.1` as it is now. The middleware 403 if `req.socket.remoteAddress` is not `127.0.0.1`, `::1`, or `::ffff:127.0.0.1`. The `Host` head only receives loopback names (`127.0.0.1`, `localhost`, `[::1]`) like `ownOrigin` in `paths.ts` (prevents DNS rebinding). |
| Block requests from other sites | You can send a POST to `127.0.0.1:4317` from any web page on the same computer. So, for every POST, the head `Origin` must be the same as the server's own origin, and the head `content-type` must be `application/json`. Otherwise, 403. Check whether all `GET` (including SSE) are also equal if `Origin` exists. `GET` without `Origin` passes |
| route restrictions | After solving the received path based on the project root and getting the actual path with `realpath`, the path must start with `realpath(프로젝트 루트) + 경로 구분자`. `realpath` is required because a symbolic link can be escaped just by comparing the first part of the string. Absolute path input, NUL characters, `node_modules/`, `.git/`, files starting with a dot (`.env`, etc.) are rejected. The exception is `.scratch/`, which allows reading (the agent prompt and log are there). |
| no shell | Execute external programs only with `spawn(명령, 인자 배열)` and do not use `shell: true`. User input enters only one element of the argument array. |
| Composition ID | It must be an ID known to `^[A-Za-z][A-Za-z0-9-]*$` (`COMPOSITION_ID` of `paths.ts`) and `GET /api/project`. The route is created by the server from ID. Client does not determine output path |

### 7.2 Endpoint {#72-엔드포인트}

| Methods and Paths | request | response | error |
| --- | --- | --- | --- |
| `GET /api/project` | None | 7.3 below | 500 Failed to read entry file |
| `GET /api/file?path=` | `path` Based on project root | `{path, text, mtime}` | 400 Path Format, 403 Off-Root or Forbidden Path, 404 None, 413 Exceeding 1 MB, 415 Extension Not Allowed |
| `GET /api/media?path=` | Same as | File byte, `Range` supported (206) | Same as above. 416 if the range is wrong |
| `POST /api/overrides` | `{compositionId, values, changes}` | `{overrides, run}` | 400 ID format error, unknown composition, value is not a flat object (value is string, finite number, boolean), 404 no folder. |
| `POST /api/request` | `{compositionId, text, frame}` | `{run}` | 400 Empty body, over 2000 characters, outside frame bounds |
| `POST /api/render` | `{compositionId, kind: 'mp4' 또는 'sheet', frames?}` | `{jobId, position}` (starts immediately if `position` 0) | 400 `sheet` but not 1–40 frames or an integer out of range |
| `GET /api/render` | None | `{jobs}` (same shape as `jobs` in 7.3) | |
| `GET /api/render/:id/events` | None | SSE. 7.4 | 404 Unknown task |
| `POST /api/open-in-editor` (2.1) | `{path, line?, editor: 'vscode' 또는 'cursor'}` | `{ok: true}` | 404 No file found, 500 No `code` or `cursor` command |

`GET /api/file` Allowed extensions are `.md`, `.json`, `.tsx`, `.ts`, `.mjs`, `.txt`, `.log`. `GET /api/media` Allowed extensions and formats are `.png` `image/png`, `.mp4` `video/mp4`, `.wav` `audio/wav`.

`POST /api/overrides` is written by the server to a temporary file, renamed, and `overrides.json` is written atomically (there is no lock on this file). Next, add `fix` execution (actor `human`) to `append` of `scripts/process.mjs`. The lock is only in `append`, so if the server stops between two writes, the value will be saved and the execution history may be lost. At this time, the response is 200 plus `fault`. Since the server does not know variable declarations, the type check is done by the studio, and the server only looks at the shape (flat object, raw value, key format `^[a-zA-Z][a-zA-Z0-9]*$`, 64 keys or less). If nothing has changed (if it is the same as the saved value), it is returned as is without using the file or executing it. Even if you send the same request twice, the result is the same.

The output path of `POST /api/render` is determined by the server. `renders/studio/<폴더 경로의 마지막 이름 또는 소문자 ID>/<YYYYMMDD-HHMMSS>-v<N>.<mp4|png>`. A composition without a folder can also be rendered, and in this case it is not recorded in `process.json`. For each task, one more Vite, `hmr: false`, is placed in `127.0.0.1:4318`, calling `renderMedia` of `scripts/render.mjs`, and transferring `overrides.json` of that folder to `inputProps`. If the CLI render is using the same port, the render will fail with "Render port 4318 is being used by another render."

### 7.3 `GET /api/project` response {#73-get-apiproject-응답}

```json
{
  "root": "/path/to/frameforge",
  "entry": "examples/samples/index.tsx",
  "compositions": [
    {
      "id": "KitLaunch",
      "folder": "examples/samples/kit-launch",
      "title": "kit-launch",
      "files": {"spot": "examples/samples/kit-launch/Spot.tsx", "brief": "examples/samples/kit-launch/prompt.md", "audio": "examples/samples/kit-launch/audio.json", "process": null, "overrides": null},
      "brief": "# kit-launch\n...",
      "audio": {"value": {"slug": "kit-launch", "bpm": 120}},
      "process": {"value": null},
      "overrides": {"value": {}},
      "importedResults": {"flash": {"pass": true, "worstSecondTransitions": 2}, "loudness": {"I": -24.94, "TP": -9.22, "LRA": 10.4}, "colorSpace": "bt709"}
    }
  ],
  "jobs": []
}
```

- `jobs` is the list of render tasks in server memory. Studio is used to reattach work in progress after refreshing.
- The connection between the composition and the folder is not written anywhere in the entry file. The server makes it. It scans the subfolders of the folder containing the entry file, reads `<하위 폴더>/entry.tsx`, and extracts `id`, `fps`, and `durationInFrames` from the `<Composition>` and `<Still>` tags using regular expressions (`fps` and length are used for request frame range checking and the total number of render frames). The selected ID is the composition of that subfolder. If the entry file itself is `entry.tsx` in the folder, it is that folder. The unconnected ID is `folder: null` (e.g. the composition of `src/demo-entry.tsx`).
- The composition list, order, length, and size use values that the studio has already found in the browser. Server responses are combined by ID. Therefore, folders that are not registered in the entry file (e.g. `examples/samples/_template/`) do not appear in the list.
- Even if one file is broken, the entire response does not fail. JSON files come in `{value}` or `{error: "3번째 줄 14열: ..."}`.
- `importedResults` is searched for and inserted as a slug in `renders/samples/results.json` only when there is no execution of `check` in `process.json`.

### 7.4 Render Event (SSE) {#74-렌더-이벤트sse}

`text/event-stream`. When connecting, the server first sends the current status to `snapshot`. If the work has already been completed, send `done` or `failed` one more time after `snapshot`. So even if you reconnect, the same screen appears.

| event | data | when |
| --- | --- | --- |
| `snapshot` | `{state, kind, compositionId, position, rendered, total, stage, startedAt, log}` (`log` is the last 20 lines) | Immediately after connection, when operation begins |
| `queued` | `{position}` | When queue order changes |
| `stage` | `{stage}`. One of `audio`, `frames`, `encoding`, `checks` | When the stages change. `audio` only when sound production is needed |
| `progress` | `{rendered, total}` | Every frame. The server sends data at a maximum of 10 times per second. |
| `check` | `{name, pass, summary}` | When one test is finished |
| `done` | `{artifact: {kind, path, frames?}, runId, checkRunId?}` | end |
| `failed` | `{fault, detail, frame?}` | Failure. If the character is truncated, fill in `frame` |
| `log` | `{line}` | Standard output from renderer and inspection, one line of error output |

The task resides only in server memory. When you turn the server back on, any work in progress will disappear and the event connection will receive a 404. The studio shows this as "Job lost on server restart" in section 2.8. Finished tasks respond to event reconnections for 10 minutes and then are discarded. The record remains at `process.json`.

### 7.5 File change notification {#75-파일-변경-알림}

If the agent changes `process.json`, `overrides.json`, `prompt.md`, `audio.json`, the studio needs to know. Instead of creating a new connection, Vite uses what it already has. The server sees the change in these four names in `server.watcher` and sends `server.ws.send({type: 'custom', event: 'frameforge:project', data: {folder}})`. The studio rereads `import.meta.hot.on('frameforge:project')` to `GET /api/project`. `Spot.tsx` Changes are handled by Vite as now, and the hash from section 2.10 preserves the location.

## 8. Acceptance criteria {#8-수용-기준}

### 8.1 List to check in browser {#81-브라우저에서-확인하는-목록}

Ready. `VIDEO_ENTRY=examples/samples/index.tsx npm run dev` then `http://127.0.0.1:4317` in Chrome. Of the nine compositions in the entry file, there are currently none that declare variables and have `process.json`. The process and adjustment items can be viewed after creating `process.json` with `node scripts/process.mjs init <폴더>` or creating a work declaring variables first.

placement

- [ ] Window 1920×1080. Rails 248 px, Inspector 400 px, Timeline 208 px. The KitLaunch stage is around 1195×672 px (±4 px) and has no horizontal scrolling.
- [ ] Window 1280×800 (about 1280×700 inside browser). The rails collapse to 64 px, the 16:9 stage width is over 780 px, and there is no horizontal scrolling.
- [ ] Window 1100 px. The tester becomes a drawer and opens and closes with I.
- [ ] The title on the rail appears to be `prompt.md` as the first title. There is no `SCENE_TITLES` in `main.tsx`.

Navigation and Shortcuts

- [ ] Space, ←, →, Shift+→(10 frames), Home, and End operate. At frame 410, the time appears to be `0:13:20`(13 × 30 + 20 = 410).
- [ ] Space does not start playing while typing in the input field. In the input field, press ⌘S to save.
- [ ] The tab changes to 1–4. To tab, enter with the Tab key, move with ←/→, and you will see a focus ring.
- [ ] The address becomes `#/KitLaunch@410`, and when you refresh, frame 410 of the same composition opens.

course

- [ ] The Progress tab for a work with `process.json` will have Created, Reviewed, and Edited Runs in the most recent order, and the Edits card will have a "Changes" line and a version badge. The version number is the same as the number of author and fix runs.
- [ ] When you click a run with a sheet, the timeline process lanes are ticked according to the number of sheet frames. The preview tile that you hover over the grid is the same scene as the stage screen for that frame (check the expressions in Section 3.5).
- [ ] In the sheet view, there is a frame number at the top left of each tile, and when you click on the tile, the stage goes to that frame.
- [ ] The resolved version can be seen next to the point in the review run.
- [ ] At frame 668, C, enter sentence, ⌘Enter. At the top of the list is "Request · Open · Frame 668", and at the end of the folder `process.json` there are `kind: "request"` and `frame: 668` executions. There is a diamond in course lane 668.
- [ ] If you run `node scripts/process.mjs append examples/samples/kit-launch '{"actor":"claude opus","kind":"fix","summary":"밑줄 시점 조정","resolves":["<요청 id>"]}'` in the terminal, a new fix card will appear in the Courses tab within 2 seconds without a refresh and the request will change to "Solve v<N>".

adjustment

- [ ] The variables declared in the adjustment tab of the work in which the variables are declared are grouped (9 in the example above).
- [ ] If you focus on the “Headline 1 row” input field, the stage moves to frame 40. If you change the letters, the "Reflection N ms" in the stage header appears to be less than 100. Change it 10 times and all 10 times are 100 or less.
- [ ] If you put "Too many unfinished" in the first line of your headline, the truncated chip will become red and the letters will have a red border (or if untrimmed, the chip will remain gray; either way, the chip and border will match).
- [ ] Change the highlight color and press ⌘S. There is only a key different from the default in `overrides.json`, and in the process tab, a modification card for actor "person" appears with "highlight color #FF5A36 → ...". Even if you press ⌘S again with the same value, execution does not increase.
- [ ] If you go to another composition and return without saving, the draft remains, and you can see that it is not saved in the rail.
- [ ] The KineticTypo adjustment tab is empty with “No variables declared”.
- [ ] If you set `음악 음량` to 0 and play, you will not hear music, but you will hear sound effects.

Output and inspection

- [ ] The sheet frame chip in the KitLaunch output tab is filled with the number of plan inspection frames. When you click Create Sheet, a progress card counts the number of frames, and when finished, you will see a sheet with numbers overlaid on the result card. The file will be created with a new name under `renders/studio/kit-launch/`, and the existing `renders/samples/kit-launch-sheet.png` will remain the same.
- [ ] Create MP4. The frame rate on the progress card goes up several times per second, and after the last frame you see "Encoding" and then "Inspection". The result card has five inspection lines (character truncation, flash, screen composition, volume, color tag) and `<video>` is played. The I value of the volume string is the same as `ffmpeg -af ebur128` turned by hand.
- [ ] If you refresh the page during a render, the progress card will return to the same progress rate.
- [ ] If you press MP4 in two compositions in succession, the second one appears as “waiting first” and starts when the first one ends.
- [ ] After a result is created, if you change the highlight color and save it, the result card head and rail dots will change to "old result" (gray).
- [ ] The output tab for a composition (e.g. ThreeSpin) that has no records in neither `process.json` nor `results.json` will show "No renders yet" and the rail points will be empty circles. CafeMorning, which has an entry in local `results.json`, shows the "Results Imported" card and the rail dot is green.
- [ ] Pressing G will display a title safe line in a 1920×1080 composition at positions x 96, 1824 and y 54, 1026 (measured at 100% view).

Security (Terminal)

- [ ] `curl -s -o /dev/null -w '%{http_code}' 'http://127.0.0.1:4317/api/file?path=../../etc/hosts'` is 403.
- [ ] After creating `ln -s /etc/hosts .scratch/hosts-link` in the project, `?path=.scratch/hosts-link` returns 403.
- [ ] `?path=.env` and `?path=node_modules/react/package.json` are 403.
- [ ] `curl -X POST -H 'content-type: application/json' -H 'Origin: http://evil.example' -d '{"compositionId":"KitLaunch","kind":"sheet","frames":[1]}' http://127.0.0.1:4317/api/render` is 403. Sent to `content-type: text/plain` without `Origin` is also 403.
- [ ] `{"compositionId":"../x","kind":"mp4"}` sent with `Origin: http://127.0.0.1:4317` and `content-type: application/json` is 400 (if sent without `Origin`, it is 403) and no file is created.

regression

- [ ] `npm run build`, `npm test` passed.
- [ ] `npm run render -- examples/samples/kit-launch/entry.tsx KitLaunch /tmp/x.png --frames 30,120` creates a sheet as before. The render mode legs (`configure`, `renderFrame`, `audit`, `audio` of `window.__FRAMEFORGE__`) did not change.

### 8.2 Crop range {#82-범위-자르기}

| bundle | content |
| --- | --- |
| 2.0 Must | Five-zone placement and size rules in Section 2.2. Rails (title, format, version, checkpoints, number of open requests). Stage headline, safe area, truncation chip, reflection time, editor link. Timeline transfer lines, scene lanes, sound lanes (sections, hits), inspection lanes, process lanes (sheet grids, request diamonds). Planning tab (sic). Course tab (read, version calculation, request builder, without stills). Overlapping sheet views and numbers. Adjustment tabs (6 types, Preview, Draft, Save). Output tab (MP4, Sheet, Queue, SSE Progress, Result Card, Inspection Net). API `project`, `file`, `media`, `overrides`, `request`, `render`, `events` and Section 7.1 Security. File change notification. Hash location. Append function and CLI in `scripts/process.mjs`. `variables` of core `Composition`. Section 2.9 Shortcut Keys. |
| 2.1 Must | Reviews point out the course lane section. Still and live comparison. Connecting plan markdown render and scene table row. `POST /api/open-in-editor` and the variable declaration line number. Cancel render (`AbortSignal`). `render.mjs` tile width options with steel attachments on request. `.json` placement information next to the sheet. CLI `render.mjs` records `process.json` and uses `overrides.json`. “Inspect every frame”. “Safe out” chip. Section repeat. Rail filter. Variable declarations for the remaining 42 compositions. “Request to reflect in source” (makes a request to replace the overwrite with the source default in one go) |
| later | Snapshots and reverting old versions. Play both versions side by side. Sound effect position scale. Waveform. Run agents directly in the studio. Bright theme. Switch multiple entry files |

If it doesn't end in one day, cut it as planned. Excluding the post-render inspection executor, the result card only shows the imported results of `results.json`. The next thing to cut is the sound lane. The Adjustments tab, Process tab, and Render Progress are not cut. This is because it is the center of three things requested by users.

## 9. Implementation instructions {#9-구현-지시}

### 9.1 What to keep first {#91-먼저-지킬-것}

It does not change the render mode bridge that `render.mjs` relies on. `?render` query, `window.__FRAMEFORGE_INPUT__`, `window.__FRAMEFORGE_ERROR__`, `window.__FRAMEFORGE__` of `compositions`, `configure`, `renderFrame`, `audit`, `audio`, `video`, `artifacts`, `soundClips`, and `settle()` waiting order and character truncation failure. In the first commit that divides the module, this part is only moved and not modified. After that commit, we run the sheet render from Section 8.1 Recursion.

### 9.2 File placement {#92-파일-배치}

```
src/studio/
  main.tsx            부팅. 진입 import, 탐색, 렌더 모드면 다리 설치, 아니면 App 마운트
  runtime.tsx         예전 main.tsx에 있던 discover, definitions, Boundary, Scene, settle, withTimeout
  textGuard.ts        그대로
  entry.d.ts          `@video-entry`와 `__VIDEO_ENTRY__` 선언
  model.ts            Project, CompositionEntry, Run, RunKind, Artifact, Variable, Overrides 타입과
                      경계 파서(서버 응답, process.json, 변수 선언을 검사해 타입으로 바꿈), 버전 계산,
                      요청과 지적의 해결 여부 계산
  brief.ts            장면표와 검사 프레임 줄 읽기
  state.ts            reduceDesk 리듀서. 선택, 프레임, 재생, 초안, 선택한 실행, 작업
  api.ts              fetch 래퍼와 SSE 구독. 응답은 model.ts 파서를 거친다
  App.tsx             다섯 영역 그리드, 크기 규칙, 전역 단축키, 해시 동기화, HMR 이벤트 구독
  Rail.tsx
  StageView.tsx       무대 머리줄, 지금의 Stage, 안전 영역 오버레이, 잘림 칩
  Timeline.tsx        전송 줄, 눈금자, 레인 넷, 재생 헤드
  inspector/
    Inspector.tsx     탭 목록과 서랍
    BriefTab.tsx
    ProcessTab.tsx    실행 카드, 시트 보기 서랍
    RequestComposer.tsx
    TuneTab.tsx       변수 타입별 컨트롤
    OutputTab.tsx     렌더 컨트롤, 진행 카드, 결과 카드
  server/
    studioApi.ts      Vite 플러그인. 7장 엔드포인트, 파일 변경 알림
    paths.ts          루프백, Origin, realpath 경로 검사
    jobs.ts           렌더 대기열, SSE 방송, 출력 경로
    checks.ts         flash, frame, 음량, 색 태그 실행과 결과 해석
  style.css           6장 토큰
scripts/
  process.mjs         process.json 덧붙이기(잠금, 검사, 원자적 쓰기)와 CLI. 서버도 가져다 쓴다
src/core/index.tsx    Composition의 variables prop 보관(검사는 스튜디오의 parseVariables, 기본값 합치기는 Spot)
```

`vite.config.ts` registers `studioApi` instead of `studioSave`. Move `faultInKorean` to `server/jobs.ts` and add a letter truncation sentence (“The letter was cut off and stopped at frame N”).

### 9.3 Reusable parts {#93-다시-쓰는-부품}

| parts | Where to write |
| --- | --- |
| `ui/button` | All buttons. Set size `sm` to 28 px by default. |
| `ui/slider` | `number`, `audioVolume` in the Adjustments tab. The timeline scrubs with the playhead on the lane, so no sliders are used. |
| `ui/badge` | Version, status, scan results, number of open requests |
| `ui/scroll-area` | Rails, Inspector tab body, sheet view |
| `ui/separator` | Bundle classification |
| `ui/textarea` | Request builder, `multiline` string variable |
| `magicui/border-beam` | Active render card border only. Turn it off to reduce motion. |
| lucide-react | All icons. Section 3.4 Table |

Missing parts are created as native elements without new dependencies. The tab handles the ARIA role and arrow keys in the `button` list. The input box is `input` and has the same height and border as the button. The selection box is `select`. `checkbox` instead of switch. Tooltips have the `title` attribute in 2.0. Do not add new Radix tabs or popovers.

### 9.4 Order {#94-순서}

The implementation of the 2.0 scope has been completed, and the order of implementation is listed below. `tests/studio.test.tsx` tests scene table, check frame, version and resolution calculation, overwrite, `sfxFault`, `playbackBlocker`. Among the two-stage locking, simultaneous append and broken JSON tests are not yet implemented (not implemented).

Each step ends with a confirmation. Only if the verification passes will you proceed to the next step.

1. Subtract. `SCENE_TITLES`, `/api/save`, `studioSave`, delete the “Save Video” button in the upper bar and the truncated sentence in the lower bar. Remove `runtime.tsx` from `main.tsx`. check. `npm test`, sheet render regression, studio now plays.
2. Models and records. `model.ts` type and parser, version calculation, `scripts/process.mjs`. check. Check whether two simultaneous appends while locking in one test file remain, or whether appending to broken JSON fails and does not touch the file.
3. Server read. `project`, `file`, `media` and `paths.ts` of `studioApi`. check. Section 8.1 Five secure curls.
4. Placement. Transfer lines and rulers for `App`, `Rail`, `StageView`, `Timeline`, size rules, hashes, shortcuts. check. Section 8.1 Placement and navigation items.
5. Planning and Lane. `brief.ts`, Planning tab, Scene lane, Sound lane. check. The overlapping scene bands appear as two lines and the `0-150` format is also read.
6. process. Course Tab, Sheet View, Course Lane, Request Builder, `POST /api/request`, File Change Notification. check. Section 8.1 Course Items.
7. Adjustment. Core `variables`, converting a work that uses variables into props, adjustment tab, `POST /api/overrides`. check. Section 8.1 Adjustment Items, and the default value sheet for that work is the same screen as the sheet before the change (since the default value must be the same as the original constant).
8. output. `jobs.ts`, `checks.ts`, SSE, Output tab, Test lanes, Results card. check. Section 8.1 Output Items.
9. Trim. Section 2.8 Let’s create a state table line by line. Reduce motion, focus ring, contrast. check. Entire section 8.1.

If it exceeds one day, follow the trimming order at the end of Section 8.2.
