# Asset Rules {#에셋-규칙}

This document describes how to create and record the sounds, icons, fonts, product screen captures, and colors used by Spot. Instructions for writing motions are in `docs/guides/motion-graphics.md`. The facts read from the file were written down as is, and the estimates were marked as “estimates.”

## 1. Audio {#1-오디오}

### Each work creates its own sound. {#작품마다-자기-소리를-만든다}

There is no public music library (`docs/samples/rules.md`). The reason is the user rule that the sound must be created according to the motion of the piece. This rule has been moved from the work order for which this document was requested. In the repository document, there is only one line, `rules.md`, “There are no public music sources.” If two sides share the same 30-second track, the hit will not match either side's events.

`scripts/assets/` includes a music/sound effect generator `score.py`, a sound effect source solver `sfx.py`, a measurement tool `score-report.py`, and a picture asset solver `art.py`. The sample code all points to `/audio/generated/<slug>/`.

### specification file {#사양-파일}

A work with sound has one specification JSON. The standard document for the format is `docs/audio-score.md`.

| work | Specification Location | slug |
| --- | --- | --- |
| sample | `examples/samples/<slug>/audio.json` | folder name |
| work without sound | There are no specifications | None |

If `slug` is different from the position, the generator produces an error. The main fields are as follows.

| field | value |
| --- | --- |
| `durationSeconds` | Same as the video length. `music.wav` is the length of the sample count. |
| `bpm` | 60–180 |
| `key` | Tonic and rhythm like `A minor` |
| `mood` | upbeat, calm, dramatic, minimal, tech, warm, corporate, lofi, house, hiphop, cinematic, ambient, chiptune 중 하나. 악기 구성을 고른다 |
| `sections` | From 0 seconds to the end, without a gap. Each interval `energy` 0–1 |
| `hits` | Seconds (number) or `{"at", "weight", "style"}` object. Roll, riser, kick, serve drop, and crash occur in proportion to weight (`docs/audio-score.md` hit) |
| `sfx` | `name` and `intent` (one sentence to understand what it means), one incident is `length`. One `<name>.wav` for each name. If you only write `preset`, it is a composite fallback. |
| `seed` | Same specification, same seed, same byte |
| `loudness` | `{"I": -24, "TP": -2}` |

### Select sections and strikes from the scene table {#장면표에서-구간과-타격을-뽑는다}

The specifications are a translation of the scene table. The order is as follows:

1. Change the scene boundary to seconds and use it as the boundary of `sections`. Divide the frames by 30.
2. Hook low, main point high `energy`gives. The last 2 seconds should be set to 0.15 or less (`docs/samples/rules.md`).
3. Write major events on the screen (collision, name appearance, end of count) in seconds at `hits`.
4. Set small events (entering the board, clicking, checking) as sound effects, and write sentences `intent` and `length` in `sfx`.

cafe-morning is an example. The scene table boundaries of 150 and 375 frames became the specifications of 5 and 12.5 seconds. The name section starts at 17.5 seconds (525 frames) in line with the 2.5 second bar line of 96 BPM. The name of the screen comes first at frame 480. 5.0 seconds of `hits` is the 150 frame when the set of cards comes in, and 12.5 seconds is the 375 frame where the promise scene begins. The energies are 0.3, 0.75, 0.6, 0.1 (`examples/samples/cafe-morning/audio.json`, `examples/samples/cafe-morning/prompt.md`).

### Sound effect presets and placement {#효과음-프리셋과-배치}

The sound effect source is recorded in Openverse CC0 as `intent` sentence → is determined in the order of synthesis preset below (`scripts/assets/sfx.py`, `docs/audio-score.md` sound effect section). The presets are fallbacks and the full table (including variants) is in `docs/audio-score.md`.

| preset | length | sound | matching event |
| --- | --- | --- | --- |
| `click` | 0.20 seconds | 2.2 kHz short click | callout, button |
| `pop` | 0.25 seconds | Pop bending upward | spring landing |
| `whoosh` | 0.60 seconds | Bandwidth noise passing from left to right | board entry, screen slipping |
| `impact` | 0.90 seconds | Serve / Metal / Paper Strike (variant) | crash, name slam |
| `riser` | 2.00 seconds | Rising noise and tone | 2 seconds before the big event |
| `ding` | 0.80 seconds | bell sound | complete, check |
| `tick` | 0.05 seconds | very short tick | count |
| `swell` | 1.00 seconds | Growing chords and opening noise | Scene opens |
| `stinger` | 1.20 seconds | Short superso chord hits, kicks, short crashes. | logo |
| `shimmer` | 1.50 seconds | High-pass noise sweep | sparkles |

The timing and density of sound effects are chosen according to the event and mix. The current renderer's `sfxFault` checks for sound effects closer than 0.5 seconds and overdensity within 4 seconds, and refuses to render if they are violated. Listen to the final mix if possible, as passing the test does not guarantee sound quality or perceptual synchronization.

The "Matching Events" column is a collection of examples from the sample. It is not a rule set by the generator. If you write the same preset under two names, you will get different takes.

Placement is based on movement. If you report the movement values ​​as `useMotionSound`/`<MotionProbe>` and declare the file as `<MotionSound src role families quiet />`, the engine will place sounds on start, landing, and appearance events (sounds from `docs/audio-score.md` movements). The work code can also place events directly. Place `<Audio src="/audio/generated/<slug>/<name>.wav" volume={0.8} />` within `<Sequence from={n} durationInFrames={30} layout="none">` in the same frame as the incident. Music is one with the root `volume={0.9}`. Repetitive events are spread out in an array to create a list of frames with the same picture and sound. So if you fix the timing, the two move together.

### Volume Policy {#음량-정책}

The goal for music is −24 LKFS, −2 dBTP true peak. This is the standard for domestic TV transmission. Delivery judgment is −24 ±2 LKFS based on final mix. All ten samples fell between −24.68 and −25.16 (`docs/samples/README.md`).

The generator is set to ffmpeg `loudnorm` 2-pass. If the original LRA is greater than the target, the loudnorm turns into a compressor that suppresses the intentionally low lead-in. So we raise the LRA target to the measured value (7–50 LU) so that the second pass ends with one linear gain. If there is no room for true peak, tanh soft limit is applied step by step. The sound effect has a sample peak of −18 dBFS (`docs/audio-score.md`).

There are caveats to the LRA. The LRA is large due to the quiet hook and disappearing tail. If the transmitter requests the LRA upper limit, it must be recreated by increasing the energy of the lead and tail. The sound effect is shorter than 1 second, so the integrated sound alone is only a reference value. Measure the mix again.

### When created {#생성-시점}

Below is the sample creation path within the engine. The result is `public/audio/generated/<slug>/` of the engine and is at `.gitignore`. Automatic score/voice generation of external projects and reading of publicly generated audio are temporarily blocked to prevent conflicts. External projects use project local sound sources or explicit full mix snapshots that you prepare yourself.

1. Development server. If the `scoreOnDemand` middleware in `vite.config.ts` does not find a file in the `/audio/generated/<slug>/<file>` request, it finds the specification and runs the generator synchronously. `[score] <slug>: ...` remains in the server log.
2. Render. Before `npm run render` launches Vite, `audio.json` is created in the entry file folder. The default entry is `examples/samples/index.tsx` and since there is no `audio.json` in that folder, nothing is created (`scripts/render.mjs`). Specifications are placed only at `examples/samples/<slug>/audio.json`.
3. Run directly.

```sh
npm run score -- examples/samples/<slug>/audio.json
npm run score -- --force examples/samples/<slug>/audio.json
npm run score
```

If there are no arguments, all specifications are processed. The generator writes the hash of the original specification and the constant `GENERATION` into `.spec.sha256`, and if the hashes are the same and both files exist, they are skipped. If you only modified the generator code, recreate it with `--force`. All you need is Python 3, numpy, and ffmpeg in your PATH.

### Limitations and Replacement Paths {#한계와-교체-경로}

Music is synthesized with numpy. It is made with superso, PWM, subtraction synthesis through state variable filter, FM, Car Plus-Strong Pluck, synthesized drum, and reverb/delay/master chain (`docs/audio-score.md`). It does not replace the recorded instrument or composer. During the production of ten samples, no one heard the sound (`docs/samples/README.md`). It is not considered completed music for broadcast.

There are two replacement paths.

1. A song for which a license has been secured. The method decided by `docs/audio-score.md` is to change `<Audio src>` of the work to that file and delete the specifications. Do not use the method of overwriting `public/audio/generated/<slug>/music.wav` with the same name. That folder is not committed, and is covered again with the composite if there are any `--force`, specification modifications, or `GENERATION` changes. “Insert with the same file name” in the old document was before this structure.
2. Music creation service. Pass `sections` and `hits` in the specification as is to make the same interval table. Connect the results as in number 1.

After inserting either one, measure the integrated volume and true peak of the final MP4 again. Write the license and source in `assets.md` of the work.

## 2. Visual assets and icons {#2-시각-에셋과-아이콘}

The main character, character, and icon are chosen from hand-drawn vectors, licensed raster/3D kits, or asset solvers according to the purpose and rights of the scene. One format or number of strokes does not guarantee completeness.

1. **Motif kit (optional).** `import {Cup, Phone, Pin} from '@/assets'`. All 46 types of `src/assets/` have 400 viewBox, 8px grid, front view and receive `{size, ink, accent, soft, paper, stroke, radius, draw, parts, style}`. The tags for matching the list and intent are `CATALOG` of `src/assets/catalog.ts`, and the sheets are `AssetSheet` of `src/assets/Sheet.tsx` (24 per side).
2. `npm run art -- examples/samples/<slug>/assets.json`(`scripts/assets/art.py`) solves `assets.json`(`{slug, palette: {ink, accent, soft, paper}, assets: [{name, intent, source, recolor, file}]}`) in the **Asset resolver (optional).** work folder. If `source` is `auto` (default), try this order, and if a value is given, only that source is used.
   - `host`: The `file` of the file or item that the host agent created with the self-image tool and placed in `public/assets/generated/<slug>/<name>.svg|.png|.webp`. SVG is organized leaving the original in `<slug>/.host/`. PNG/WebP uses raster as is (no color change).
   - `image-command`: Environment variable `FRAMEFORGE_IMAGE_COMMAND` (shell template with `{prompt}` and optional `{out}`). The first PNG is `{out}` or the first item of JSON `paths` output by the command. If vtracer exists, it is traced as SVG. If not, it is left as PNG.
   - `library`: CC0 SVG from Openverse image search (no key, preferred Wikimedia Commons).
   - `kit`: Select a kit component with the tag `CATALOG`. The file is not written. For SVG, delete all script, `foreignObject`, external references, and event properties and attach a viewBox. If `recolor` is true, the color is moved to the palette slot (ink, accent, soft, paper) by brightness and saturation. The result is `public/assets/generated/<slug>/` (no commit) and a manifest `assets.json` with the selection fixed as a hash, or `CREDITS.md` when there are sources that require notation. A source that fails is moved to the next source and the reason is left in the manifest. The development server resolves SVG requests that do not exist at the time, and `npm run render` resolves them before rendering if `assets.json` is in the entry folder. Automatic resolution may affect external access and public creation paths, so check scope and permissions first. In the work, it is drawn as `<Art src="/assets/generated/<slug>/<name>.svg" size draw ink accent soft paper />` (import `frameforge`).
3. **Draw it yourself.** If it suits the concept, you can choose it before other sources. `assets.tsx` vectors, scene codes, and permitted raster/3D can be used. cafe-morning's cup is only an example of implementation using `pathLength={1}` and `strokeDashoffset` and is not a standard for visual style or complexity.

The icon library (`lucide-react`, ISC, installed) can be used when it suits the visual language and usage rights of the work. The code below is an example implementation.

The main assets evaluate silhouette, shape, expression, pose, material and lighting, viewpoint, color contrast, and occlusion with text based on the scene's original size and expected delivery size. Models are not fixedly assigned to assets and animations. If the user requests an advanced production model, use a model that can be planned, directed, implemented, and modified in a permitted execution environment, and if the actual settings cannot be confirmed, it is reported as unknown.
- Silhouettes are tested when they are useful in distinguishing meaning. Information that cannot be known from silhouettes, such as the color and lighting of faces, jewelry, and materials, is also observed in real scenes.
- Line thickness, edges, and contrast are designed according to the material and concept. A 400 viewBox or 8px grid are design examples in the kit and are not a rule for all assets.
- Look at perspective and proportion in multiple poses and sizes, and check whether the lighting and style of assets placed together on one screen are as intended.
- The same viewpoint or detail density can help with consistency, but the viewpoint and material may be different depending on the intent of the scene.
- Appearance, transformation, and facial expressions are designed according to the role of the event and music. SVG's `draw`/`parts` is an interface of choice, not the only animation method.
- Check the terms of use of copyrights, trademarks, and paid tools. Bitmaps, gradients, blurs, icons, and text can be used if they suit the purpose and right, but completeness is not claimed just by adding effects or assets.
- Before animation, representative scenes are composed with actual materials, lighting, and typography, and the original and delivery size are checked using permitted means. Record the points to be corrected and review the saved results for the same section. If capture or actual playback is not possible, the judgment is reported as unverified.

Example: If only a small flat shape of a virtual game reward is visible, the relationship between the material and the reward may be ambiguous. Place the character's pose, compensation type, light source, and conditions together in the scene, and compare whether the expression and conditions can actually be read in the reduced frame. This is one modification hypothesis, and increasing effects or details is not itself proof of quality.

```tsx
import {Check} from 'lucide-react';
<Check size={96} strokeWidth={2.5} color={ink} />
```

| item | Examples and Checkpoints |
| --- | --- |
| size | 65px of 1080px is a sample example. Verify that it is distinct from the actual delivery size |
| line thickness | Samples used 2.4–2.5. Adjust to the style and size of the picture. |
| color | Check the contrast with the background and the color system of the work. |
| letters inside | Put it in if necessary and check if it is read in the delivery size. |
| Where to write | Choose according to purpose and license |

The main character of the scene can be created directly or appropriate assets can be used to suit the usage rights and expressive purposes. If modifications are required, select the layer or rigging structure where possible.

Turn **A drawn appearance.** `strokeDasharray` and `strokeDashoffset` into frame functions. The lucide component passes this property to SVG.

```tsx
<Icon size={88} strokeWidth={2.5} color={ink} strokeDasharray={220} strokeDashoffset={220 * (1 - draw)} />
```

220 is a value longer than the longest path in the viewBox by 24 units (estimated. Since the path length is different for each icon, new icons are identified with keyframes). Another way is to increase the scale to `pop`.

**License.** Record the source of the set/material used and the license for the scope of distribution in `prompt.md`. Real brands and paid materials confirm rights and cost approval.

| set | license | allow |
| --- | --- | --- |
| Lucide | ISC | Yes. Default, installed |
| Heroicons | MIT | yes |
| Phosphor | MIT | yes |
| Tabler | MIT | yes |
| Material Symbols | Apache-2.0 | yes |
| paid set | commercial | Confirm usage rights and separate cost approval |
| Real brand logo icon | brand | Check permissions and context |

## 3. Font {#3-글꼴}

**Load runtime.** `googleFont('Family', {weights: [...]})` creates a Google Fonts CSS2 address, adds `<link>`, and preloads each thickness as a `Ag가` sample (`src/core/fonts.ts`). The return value is a font-family string in the form `"Family", fallback`. The renderer captures the frame after the font has finished loading. If the style sheet fails to load, it passes silently and draws with an alternate font.

```tsx
const display = googleFont('Do Hyeon', {weights: [400], fallback: 'sans-serif'});
const ui = googleFont('Noto Sans KR', {weights: [500], fallback: 'sans-serif'});
```

**Check whether Korean is included.** Check before writing Hangul strings in that font. In Google Fonts CSS, if there is `unicode-range` in the Hangul syllable area (U+AC00–D7A3), there is Hangul. Check with the command below only if external access is allowed. This command ran on 2026-10-20 and produced 51 for Noto Sans KR, Gothic A1, Black Han Sans, Do Hyeon, Gowun Batang, Nanum Myeongjo, IBM Plex Sans KR, 50 for Jua, and 0 for Manrope and DM Sans. If it is 0, there is no Hangul. If you do not provide a browser User-Agent, Google may return CSS in a different format.

```sh
curl -s -A "Mozilla/5.0 (Macintosh) AppleWebKit/537.36 Chrome/120 Safari/537.36" \
  "https://fonts.googleapis.com/css2?family=Manrope" | grep -ci "U+ac\|U+d5\|U+b[0-9a-f]"
```

Latin-specific display fonts (Anton, Bebas Neue) are used only for English letters and numbers, and Korean letters are left to the UI family. Two families should not be mixed within one word. In the draft, “30 hours” was drawn with “30” and “hours” in different fonts.

**Mask allowance for each font.** The extent to which ink exceeds the line box varies depending on the font. When using a new font, it starts at the Gothic A1 value (0.1em above, 0.06em left and right). When a guard reports truncation, it increases its margin and repositions it with a negative margin of the same size. Sample readings are in the table in Section `docs/guides/motion-graphics.md` 6. Gowun Batang needed up to 0.16em above and 0.26em below.

The **Reproducibility risk.** font file is not in the repository, but is received from `fonts.googleapis.com` for each render. The danger is twofold.

1. If you are offline or Google Fonts is blocked, fallback fonts will be rendered. As the character width changes, the placement and mask are misaligned, and the guard results also change.
2. If Google updates the file, the results may change with the same code.

There is no automatic fallback plan for **Offline precautions.** `googleFont`. Before the final render, where reproducibility is important, it is recommended to place the file of the thickness used in `public/fonts/<family>/` and connect it directly to `loadFont({family, url, weight})` (import `frameforge`, hold the render until the load is finished) or `@font-face`. Place the license file as well. The precedent is `public/fonts/line-seed/` (SIL OFL 1.1, `NOTICE.txt`). This method has not yet been tested on Spot in this repository. Most of Google Fonts' Hangul family is SIL OFL 1.1, so it can be used in advertising videos. For each family member, check the license on the Google Fonts page and write it down in `assets.md`.

## 4. Product screen capture {#4-제품-화면-캡처}

When showing the actual product, the screen is not redrawn from the imagination. Visit the site, capture it, and leave a list. Do not create numbers, buttons, or sentences that are not on the screen.

**Capture method.** Captures are taken and prepared by the user. There is no capture script in the repository. Write a Playwright or CDP script that follows the five steps below. Details are in verses `docs/guides/product-explainer.md`2.

1. Launch headless Chrome with a temporary profile. You are not logged in.
2. Set CDP `Emulation.setDeviceMetricsOverride` to 1920×1080, the same size as the video, with a magnification of 1. Give `--hide-scrollbars`, `--lang=ko-KR`.
3. Open the page, wait, and clear the consent pop-up and dialog box from the DOM.
4. Save the PNG as `Page.captureScreenshot`.
5. On the same page, measure the x, y, width, and height of the element to be called out as `getBoundingClientRect()` and save it in `rects.json`.

If you capture an image with the same pixels as the video size, the screen coordinates become composition coordinates. These coordinates determine the callout rectangle and the camera center. If the element has not been drawn, 0 is returned. At that time, the value measured from the image is used again. For the measurement value, draw a rectangle on the keyframe and check if it fits within 6px.

**Personal information.** The rules below are not automatically done by the capture script. The person taking the picture protects it.

- Do not take pictures while logged in. Personal feeds, recommendations, and records are included.
- If other people's avatars and names are visible, hide them.
- I do not write a comment list.
- Write the capture date, address, and the fact that it is an unmodified original in `prompt.md`.

**Trademark.** The actual product screen and logo are trademarks of the company. In the explanation video, show it for identification purposes only and note that fact. In `prompt.md`, write a sentence such as “\<product\> and its logo are trademarks of \<owner\>, shown for identification in an explainer.” There is a difference between displaying a trademark as is and copying or imitating a logo. The latter is prohibited.

**File location.** Place the captures used in the work in the desired folder under `public/`. For example, `public/<capture-dir>/<product>/<page>.png`. Add that folder to `.gitignore`. This is because you may not have the right to redistribute actual site screens. Capture script and measurements are placed in `.scratch/<product>/`. In the code, the original size is loaded and the enclosed box is converted.

```tsx
<Img src={staticFile('/<capture-dir>/<product>/<page>.png')} style={{width: 1920, height: 1080}} />
```

## 5. Color {#5-색}

**palette.** Select the color according to the concept and material, and check the contrast of emphasis, information, and background in the delivery size. 3–4 colors is a way to use simple graphics and is not a necessary limit for the entire work.

**Flat colors and gradients.** Select according to material and lighting. Gradation/texture bands or compression loss are checked in the stored video, and completeness is not judged solely by the use of the technique.

**bt709 pipeline.** Frame PNG is sRGB. `scripts/render.mjs` is converted to a bt709 matrix and TV range, and encoded by adding color tags (primaries, transfer, matrix, range).

```text
scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv
```

If there is no tag, the 1080p player will guess the color space and the colors will be distorted. The bt709 tag is maintained even when re-exported to another encoder.

**Decryption verification.** Decode the rendered MP4 again and measure the palette color. Below are the measurements of the first piece pulled from the repository using an actual brand. There is no video, but the effect of the tag is the same.

| color | goal | Has tag | no tags |
| --- | --- | --- | --- |
| Green `#06C755` | [6,199,85] | [4,198,82] | [0,172,81] |
| Paper `#f4f4f1` | [244,244,241] | [242,242,239] | no record |
| Black `#111111` | [17,17,17] | [16,16,16] | no record |

If there is a tag, each channel fits within 3. If there is no tag, the G of the green is lowered by 27. The accent color for the new palette is measured once in the same way.

## 6. Asset specification form for each work {#6-작품별-에셋-명세-양식}

For the sample, write the asset specification briefly in `prompt.md`. For works longer than the sample, place `assets.md` in the work folder and use the form below. There are no such separate examples in the repository yet.

```markdown
# <작품> 에셋 목록

이 문서는 `<코드 경로>`가 쓰는 모든 에셋의 출처, 라이선스, 재생성 방법을 적는다.
신 구성은 `shots.md`, 브리프는 `prompt.md`에 있다.

## 오디오

사양 `<사양 경로>`, slug `<slug>`. 생성 `npm run score -- <사양 경로>`.

| 파일 | 길이 | 쓰는 프레임 | 볼륨 |
| --- | --- | --- | --- |
| `/audio/generated/<slug>/music.wav` | <초> | 0부터 | 0.9 |
| `/audio/generated/<slug>/<name>.wav` | <초> | <프레임 목록> | 0.8 |

구간표(장면 경계 = 사양 sections), 타격(초와 프레임), 최종 MP4의 통합 음량, LRA, 트루 피크.
교체한 음원이 있으면 곡명, 권리자, 라이선스, 계약 범위.

## 아이콘

| 아이콘 | 세트 | 라이선스 | 크기 | 쓰는 곳 |

## 글꼴

| 가족 | 굵기 | 출처 | 라이선스 | 한글 확인 날짜 | 마스크 여유 |

로드 방식(Google Fonts 런타임 또는 `public/fonts/` 고정)과 재현성 위험.

## 화면 캡처

| 파일 | 원본 주소 | 캡처 날짜 | 크기 | 로그인 여부 | 가린 것 |

상표 표기 문장.

## 색

| 이름 | 값 | 쓰임 | 복호 측정값 |
```

Instead of erasing empty clauses, write “none.” Reviewers can distinguish between what is missing and what is missing.
