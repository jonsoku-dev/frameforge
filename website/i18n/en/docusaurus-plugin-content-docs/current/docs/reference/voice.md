# Narration and subtitles {#내레이션과-자막}

For works with words, write **Speak your lines first**. The lines are read, the length is measured, and the scene comes from that length. The order is dialogue → voice → timing → scene. Subtitles are an overlay placed on top of a scene, and if the scene changes in the middle of the dialogue, the prosecutor blocks it.

## file {#파일}

| file | role | commit |
| --- | --- | --- |
| `examples/samples/<slug>/narration.json` | Ambassador specifications | do |
| `examples/samples/<slug>/narration.timing.json` | The result measured by `npm run voice`. Spot reads as `import timing from './narration.timing.json'` | do (small) |
| `public/audio/generated/<slug>/voice.wav` | A voice connected. 48 kHz stereo, −16 LUFS | I don't do it |
| `public/audio/generated/<slug>/voice/<hash>.wav`, `manifest.json` | Line-level cache and generation history | I don't do it |

## Specification `narration.json` {#사양-narrationjson}

```json
{
  "slug": "narrated-explainer",
  "language": "ko",
  "voice": {"provider": "auto", "name": "Yuna"},
  "rate": 1.0,
  "leadMs": 600,
  "gapMs": 420,
  "lines": [
    {"id": "hook", "text": "하루에 쓰는 시간을 숫자 하나로 볼 수 있을까요?", "emphasis": ["숫자 하나로"]},
    {"id": "define", "text": "예시 지수는 집중한 시간을 전체 시간으로 나눈 값입니다.", "embed": "집중", "pauseMs": 700}
  ]
}
```

| field | meaning |
| --- | --- |
| `slug` | Must be the same as the folder name |
| `language` | `ko`, `en`, `ja`. Set default voice and silence estimation speed |
| `voice.provider` | `auto` (default), `kokoro`, `say`, `silent`. `auto` is written first in the following order. If you specify one, write only that, and if it doesn't work, give a reason and stop. |
| `voice.name` | Select. `say`'s voice name, kokoro's voice id |
| `rate` | Select. Speed ​​multiplier 0.5–2. `say` is 180 words per minute × rate, kokoro is `speed` |
| `leadMs` | Select. Silence before first line (default 0) |
| `gapMs` | Select. Default pause between lines (default 400) |
| `lines[].id` | Lowercase slug. It is called `at('hook')` in Spot. |
| `lines[].text` | Read the sentence as it is. It appears in the subtitles as well. |
| `lines[].pauseMs` | Select. Pause after this line (instead of `gapMs`) |
| `lines[].emphasis` | Select. Phrases to be emphasized with accent and underlines in subtitles (must be in the text) |
| `lines[].embed` | Select. One word to place loudly behind the subject. One in each row, not in adjacent rows. |

## Generator `npm run voice -- examples/samples/<slug>/narration.json` {#생성기-npm-run-voice----examplessamplesslugnarrationjson}

`scripts/assets/voice.py`. Choose one generator per run.

| order | generator | condition | Remarks |
| --- | --- | --- | --- |
| 1 | `kokoro` | `pip install kokoro-onnx` and model files (`KOKORO_MODEL`, `KOKORO_VOICES`, default `~/.cache/frameforge/kokoro/`) | English and Japanese only. Skip Korean. |
| 2 | `say` | macOS | `say -v <voice> -o line.wav --data-format=LEF32@48000`. Default voices en Yuna, ja Kyoko, en Samantha. The list is `say -v '?'` |
| 3 | `silent` | always | Silence measured by the length of the text. Korean 5 syllables/sec, English 2.5 words/sec, Japanese 6 characters/sec. Timing `estimated: true` |

For each line, cache `voice/<hash>.wav` with a hash of `(생성기, 목소리, 언어, rate, 본문)`. Unchanged lines are not reread. `--force` reads everything again. The string is cut with silence before and after -45 dB, leaving 60 ms each, and the length is measured with ffprobe. Concatenate in the order of `leadMs`, line, and pause to set the peak to −3 dBFS, then set it to −16 LUFS (TP −3) with ffmpeg loudnorm, and fix the number of samples at `totalMs`. The results of the silence generator are not normalized.

On this Mac, `say` produced the same byte twice in the same sentence. Since several ms may vary in different macOS versions, check the change in `narration.timing.json` after `--force`.

`--self-check` runs the temporary specification with a silent generator to check if the start, end, and sum are correct, if the length of `voice.wav` is `totalMs`, if the second execution is both a cache hit, and if `--force` recreates it.

## Result `narration.timing.json` {#결과-narrationtimingjson}

```json
{"slug": "narrated-explainer", "provider": "say", "voice": "Yuna", "totalMs": 26299,
 "lines": [{"id": "hook", "text": "…", "startMs": 600, "endMs": 3615, "estimated": false, "emphasis": ["숫자 하나로"]}]}
```

Creation time is not included. Same specifications produce the same files. `emphasis` and `embed` are copied from the specification so that the subtitles can be read.

## Write from Spot (take from `frameforge`) {#spot에서-쓰기-frameforge에서-가져온다}

```tsx
import timing from './narration.timing.json';
const n = useNarration(timing);
const at = {define: n.at('define'), formula: n.at('formula')};
<Voiceover src="/audio/generated/<slug>/voice.wav" />
<Subtitles timing={timing} fonts={{display, ui}} palette={{ink, paper, accent}} radius={18} />
```

| name | What to do |
| --- | --- |
| `NarrationTiming`, `NarrationLine` | timing.json의 형 |
| `narrationFrames(timing, fps)` | Each line `startFrame`, `endFrame`, `durationInFrames` and `total` |
| `useNarration(timing)` | `useVideoConfig` fps and `useCurrentFrame` to `{lines, total, current, index, progress, at(id), line(id)}`. `at` is the starting frame, `line` is the entire line. Missing id is an error |
| `<Voiceover src volume />` | `<Audio>` of `voice.wav`. one at the root |
| `<Subtitles timing style="rail"｜"embed" position maxChars fonts palette size radius />` | `rail` (default): The dialogue is as is, in the bottom center of the 80% title safe box, words appear one after another for the first 60% of the line (the board surrounds only the exposed words and is centered), `emphasis` is an accent underline on the paper letters, the board is an opaque color that mixes ink and paper in an 82:18 ratio, and the corners are `radius`. If it exceeds `maxChars` (default 24), two lines with a space near the center. There is still 0.5 seconds left before the next line comes, and the last line disappears along with the voice. `embed`: One word `embed` of the current line is placed very large (46% of the default short side) in the center, coming in at 10 frames and going out at 8 frames. Mount on subject **below** |
| `<SubtitleLine line reveal fonts palette size radius maxChars />` | One row of rails without a position. When placed directly |
| `captionsFromTiming(timing)` | One `Caption` per line. .srt with `serializeSrt({lines: captions.map(c => [c])})` |

Subtitles are overlays. The scene is left in the center of the frame and is not uploaded to make room for subtitles. Only small letters (labels) are subtracted from the subtitle strip below (from 76% vertically for two lines). The principle is `skills/frameforge-best-practices/references/captions.md`.

## Formula `<Formula>` {#수식-formula}

`<Formula tex display size color draw highlight highlightColor />` is drawn in KaTeX. `draw` 0–1 is revealed from the left (`clip-path`), and for `highlight`, the substring inside `tex` is wrapped with `\htmlClass` and painted as `highlightColor`. A parsing error is thrown as `Formula could not parse "<tex>": …` and the render stops. The browser reads the KaTeX stylesheet once and frames with `delayRender` until all KaTeX fonts are loaded. JSX attribute strings do not interpret escapes, so they are written with a single backslash, such as `tex="\frac{a}{b}"`.

## Inspection `npm run narration-check -- examples/samples/<slug> [--scenes 0,121,253 | --prompt prompt.md] [--fps 30] [--rate-ko 8] [--json]` {#검사-npm-run-narration-check----examplessamplesslug---scenes-0121253----prompt-promptmd---fps-30---rate-ko-8---json}

If `narration.timing.json` is read and fails, exit code 1. Language is read from `narration.json`, length is read from `durationInFrames={…}` of `entry.tsx`. `--prompt` reads the first integer of each row in the table of `prompt.md` (120 in `120` or `120–240`) as the start of the scene.

| code | condition | fix |
| --- | --- | --- |
| `line_overlap` | The next line starts before the previous line ends | Turn `npm run voice` back or raise `gapMs` |
| `line_too_fast` | Reading speed exceeded. Korean 8 syllables/sec, English 4 words/sec, Japanese 7 characters/sec (`--rate-<lang>`) | Split a line or move `rate` down by 1 |
| `line_past_end` | Line ends after composition length | `durationInFrames` ends + 60 or more |
| `scene_inside_line` | The scene starts in the middle of the line rather than the beginning | Starts at `at(id)` or continues until next line |
| `embed_adjacent` | Both adjacent lines are `embed` | subtract one |
| `voice_missing` | Timing is a measured value, but there is no `voice.wav` | `npm run voice` before render |
| `line_empty` | the end is before the beginning | Fill in the body and recreate it |

## Something that isn't there yet {#아직-없는-것}

- The renderer (`scripts/render.mjs`) and development server automatically generate only `audio.json`. `voice.wav` must be made into `npm run voice` before render and studio.
- The renderer bundles all clips starting at frame 0 with music and ducks them under the sound effects. There is no ducking that reduces the music below the voice yet, so the samples are lowered to music `<Audio volume={0.45}>`.
