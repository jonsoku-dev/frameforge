# Beat grid, layout audit, silence detection {#박자-격자-레이아웃-감사-무음-검출}

This is a reference for the three tools. Output formats (webm, mov, gif, PNG sequence, alpha, scale) are in [rendering.md](rendering.md), `frameforge check` and tables are in [cli.md](cli.md).

## Beat grid (`beatGrid`, `beatsFromSpec`, `loadBeats`) {#박자-격자-beatgrid-beatsfromspec-loadbeats}

Taken from `src/packages/beats.ts`, `frameforge`. The frame values ​​are exact real numbers (one beat at 110 BPM is 16.36 frames). Rounds where whole numbers are required, such as cuts.

```ts
import {beatsFromSpec, useCurrentFrame, useVideoConfig} from 'frameforge';
import spec from './audio.json';

const grid = beatsFromSpec(spec, 30);           // 모듈 수준에서 한 번
const cuts = grid.bars(0, 599).map(Math.round);  // 마디선에 컷
export function Spot() {
  const frame = useCurrentFrame();
  const kick = grid.pulse(frame, 8);             // 박마다 1에서 8프레임에 걸쳐 0으로
  const bar = grid.barAt(frame);                 // 몇 번째 마디인가
  return <div style={{transform: `scale(${1 + 0.04 * kick})`}}>…</div>;
}
```

| function | meaning |
| --- | --- |
| `beatGrid({bpm, fps, offsetFrames = 0, beatsPerBar = 4})` | Rule grid. `framesPerBeat = fps × 60 / bpm` |
| `beatAt(frame)` / `nextBeat(frame)` | Frames of the previous (including the same frame) and next beats |
| `beatIndex(frame)` / `barAt(frame)` | The number of the previous beat (0 for the first beat, negative numbers before that) and the number of the measure containing that beat |
| `phase(frame)` | Position inside the foil 0..1 |
| `pulse(frame, decayFrames)` | In a straight line from 1 to 0 after `decayFrames` |
| `onBeat(frame, toleranceFrames = 0)` | Is it not an acceptable frame in Park? |
| `bars(fromFrame, toFrame)` | List of node lines frames within a section |
| `beatsFromSpec(audioSpec, fps, beatsPerBar = 4)` | Create a grid with `bpm` of the `audio.json` object. If `offsetMs` is present, it is the phase. If not, it is the “node line phase” below. |
| `loadBeats(json, fps, beatsPerBar = 4)` | `{bpm, offsetMs, beats: ms[]}` written by `beats.py`. Write the beat list as is (it can be irregular) and increase the intervals before and after to average intervals. If there is no list, the rules grid |

Nodal line topology. `scripts/assets/score.py` changes the arrangement (which instrument plays) only at the bar line, and the phase of the bar line is chosen so that `hits` (weight 2) and the beginning of the section (weight 1) are closest to the bar line. `beatsFromSpec` calculates phase using the same rules (`barPhaseSeconds`), so Spot's `bars()` falls on the same frame as the music orchestration change. For example, for `hits: [2.5, 12.5]` at 120 BPM, the bar line starts at 0.5 seconds, and for `bars(0, 120)` at 30 fps, it is `[15, 75]`. kit-launch(`hits: [3, 14]`) is phase 0, so it is `[0, 60, 120, …]`. If you write `offsetMs` of `audio.json`, that value wins.

Relationship with `hits`. `hits` is the time in seconds of the music striking itself and is written in `audio.json`. The strike itself is not pulled to the joint line, but rather comes from the spot where it is written. So, the big entrance is placed in the frame of `hits` (`Math.round(hit × fps)`), and the sound effect is emptied in the frame of `MotionSound` and `quiet` half a second before and after it ([audio-score.md](../audio-score.md)). If you set small movements that repeat each beat (slightly louder, brighter, shaking) to `pulse` and scene transitions to `bars()`, the cut will come with a change in the music arrangement. For music with changing tempos or external sound sources, the beat is detected as `npm run beats -- <파일> --out beats.json` and read as `loadBeats`.

`scripts/assets/beats.py <파일> [--out beats.json]`. Only numpy is used (file decoding is ffmpeg). Obtain the log spectral flux from an STFT of 1024 windows/256 hops, pick peaks that deviate from the mean in a 1-second window as their onset (50 ms intervals), and pick a period between 60–200 BPM on autocorrelation (lightly weighted towards 120 BPM, faster if there is \>80% evidence of a half-cycle, parabolic interpolation). The first beat phase is a comb-shaped filter that collects the most onset energy, and each beat is attached if there is an onset detected within 1/8 of the beat. The output is `{"bpm", "offsetMs", "beats": [ms], "onsets": [ms]}`. `--self-check` synthesizes 120·93·150 BPM click tracks and checks within 1 BPM, within 25 ms of offset, and within 30 ms of beat. Limitations: Fixed 4/4, swing and tempo changes only follow onset snaps.

## Layout Audit (`findLayoutFaults`) {#레이아웃-감사-findlayoutfaults}

`src/studio/audit.ts`. The render calls `window.__FRAMEFORGE__.audit()` for each frame, truncates the character (`Clipped text`, that frame fails immediately), collects the seven below, and prints a line at the end of the render as `{"audit": [...]}` (removing duplicates with `code`+`text`, first frame `frame` and number of frames seen `frames`). In video renders, any indications that appear for less than 0.3 seconds (9 frames at 30 fps) are considered motion (incoming text, dissolve) and are discarded. `text_outside_safe` only counts if it stays out for more than 0.3 seconds at a time (it's not intelligent to have a letter cut across the margin and then pass again later). The contact sheet reports every frame. If you give `--strict-audit`, the render will fail if there is even one indication. A static copy of `<CameraMotionBlur>` overlapping with `plus-lighter` only looks at the top one (if you count the rest, you'll see that every letter overlaps itself). Copies with the same letters overlapping due to chromatic aberration or afterimage will be excluded from audit if you add `aria-hidden="true"` or `data-fx="ghost"`, and two boxes with the same letters even without a mark will not be counted as overlap. Letters drawn on canvas and WebGL are not DOM letters and the audit does not see them. Check the letter size, margins, and contrast using the contact sheet.

| code | condition | How to fix it |
| --- | --- | --- |
| `text_outside_safe` | The box of visible text (opacity exceeding 0.05, `visibility` visible, inside the screen) is outside the 5% horizontal and vertical safe area. | Move it inside, or intentionally add `data-clip="allow"` to the overflowing band. |
| `text_overlap` | The overlap of two letter boxes exceeds 20% of the width of the smaller side. | Set aside time or space |
| `contrast_low` | The WCAG contrast between font color and background is 3:1 above 38px, and less than 4.5:1 below. The background is the first opaque element encountered in elements painted below the center of the text box (`elementsFromPoint`, including sibling layers such as wipes or cards). `background-color`, if not present, is the page background. Elements that have disappeared with an opacity of 0.05 or less or `visibility: hidden` are skipped as they will not be painted (so that cards in an opaque state are not captured in the background). Gradient, image, and translucent background are unknown and skipped. | Lighten or darken text or background |
| `text_too_small` | The font size on the screen is less than 3.5% of the short side (38px at 1080). Since the CSS size is multiplied by the scale of the ancestor transform, a 30px character enlarged by the camera by 1.3 times passes as 39px. | Raise it, or add `data-size="allow"` on the same line as the legal notice. |
| `element_cropped` | `data-subject` An element (main character, object on which a process takes place) is outside the frame by more than 2% of its box while visible. If you're completely outside, you can't see it, so skip it. | Recompose or reduce the composition. If you intentionally enter from outside the frame, `data-clip="allow"` |
| `subject_overlaps_text` | The box of the `data-subject` element covers more than 20% of the text box width. Text within that element (tick marks, labels attached to objects) is not counted. | Move letters or objects. The object's label is placed inside its element. |
| `corner_hud` | Small text (less than 6% of the short side) is within 8% of the two sides (edges) of the frame. Since it is counted by edges (`top-right`, etc.) rather than letters, the timecode that changes every frame is also pointed out, and it is reported only when more than half of the rendered frame is visible. | Clear corner figures (timecode, frame counter, scene number, BPM, REC). If the concept is really a camera or broadcast, add `data-hud="allow"` for the ancestor and write the reason for `prompt.md` |

The text box is the `Range` rectangle (union of each element) of the text node, which is where the transformation has been applied. In transparent renders (`--transparent`), the page background is unknown, so the contrast of text without a background is not checked. Pure functions `contrastRatio`, `parseCssColor` (`#hex`, `rgb()`/`rgba()`, `transparent` only), `effectiveBackground` (ancestor-only version), `paintedBackground`, `rectsOverlap`, `insideSafeArea`, `outsideShare`, `coveredShare`, `over` are exported and `tests/render-outputs.test.tsx` is inspected. The Translucent composition of `tests/fixtures/tooling/` intentionally has seven of them one by one (note that corner letters allowed by `data-hud="allow"` may not be counted) (see also that labels inside objects may not be counted due to occlusion) to see if you can appreciate it with just one render.

## Silence detection (`scripts/silence-detect.mjs`) {#무음-검출-scriptssilence-detectmjs}

```sh
node scripts/silence-detect.mjs <media> [--min 0.5] [--fps 30] [--json]
```

It passes twice. First, measure the input's gate threshold `input_thresh` (approximately 10 LU below the integrated loudness) as `loudnorm=print_format=json`, then write that value as `silencedetect` and the noise floor `n` to find silence lasting more than `--min` seconds. So the room tone or musical tail under the voice is played with sound. The output is a leading silence (seconds and start frame), a trailing silence (seconds and end frame), a list of intervals (seconds and frame range), and a `--frame-range` suggestion that leaves only the sound part. Since the boundary of `silencedetect` deviates from the actual cut by several ms, leave 10 ms in frame conversion. `--json` produces the same content as `{duration, loudness: {integrated, truePeak}, noiseFloorDb, leading, trailing, segments, trim}`. If there is total silence, the floor is -60 dB.

Measured 2026-10-24. 1 second of silence + 2 seconds of 440 Hz + 1 second of silence (4 seconds) In file, floor -32.57 dB, silence ahead 1 s (frame 30), silence behind 1 s (end frame 89), interval `0-1 s (frames 0-29), 3-4 s (frames 90-119)`, suggestion `--frame-range 30-89`.

## Audio subtitles (`scripts/transcribe.mjs`) {#음성-자막-scriptstranscribemjs}

```sh
npm run transcribe -- <media> [--model base|small] [--language ko|en|ja|auto] [--out captions.srt] [--json]
node scripts/transcribe.mjs --self-check
```

Convert speech sounds into subtitles with whisper.cpp. If `WHISPER_CLI` exists, use that path. If not, use `whisper-cli` or `whisper-cpp` in PATH (macOS: `brew install whisper-cpp`). If the model is in `.cache/whisper/ggml-<model>.bin`, use it as is, and if not, receive it once in `https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-<model>.bin` (base approx. 148 MB, small approx. 488 MB, receive it as `.part` and rename it only when the size matches). The medium is a 16 kHz mono wav with ffmpeg, and whisper outputs full JSON (`-ojf`) containing the time for each token.

- A token starting with a space opens a new word, and the remaining tokens (postpositions, punctuation) are attached to the previous word. Special tokens such as `[_BEG_]` are discarded. The result is the engine's `Caption`(`{text, startMs, endMs, timestampMs, confidence}`), where `text` preserves leading whitespace and `confidence` is the minimum probability of a token within a word. `pageBreakAfter` is added to the last word of the whisper section.
- SRT is one cue per whisper section and is read back as `parseSrt`. If there is no `--out`, write `<이름>.srt` next to the medium. `--json` prints the word `Caption[]` to standard output.
- If the binary or model is missing, the model/language name is incorrect, or ffmpeg cannot read the medium, it will end with an error containing the installation method or allowable values. `--self-check` checks for conversion to `tests/fixtures/transcribe/yuna.json` (actual whisper output).

Results of execution on 2026-10-24. This is the SRT of `--language ko` (base model) behind `say -v Yuna -o /tmp/t.aiff "하루결은 하루를 한 결로 모읍니다"`.

```
1
00:00:00,050 --> 00:00:02,000
하루결은 하루를 한 결로 모읍니다.
```
