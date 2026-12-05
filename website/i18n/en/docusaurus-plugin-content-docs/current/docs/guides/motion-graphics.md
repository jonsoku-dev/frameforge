# How to Create a Motion Graphics Spot {#모션-그래픽-스팟-작성법}

This article describes the entire process of creating a 15–30 second spot with the Frameforge engine. The basis is `docs/samples/rules.md`, samples `examples/samples/cafe-morning/` and `examples/samples/_template/`, sample cross-review (`docs/samples/README.md`), and actual code. I wrote down the facts I read from the file. The estimate was marked “estimate.” Assets (sounds, icons, fonts, screen captures, colors) are located separately in `docs/guides/assets.md`.

## 1. Purpose One sentence and five sections {#1-목적-한-문장과-다섯-구간}

Planning starts with one sentence. Write down what the viewer should remember when the video ends. The purpose of cafe-morning is to make the viewer remember “morning is nearby” when the 20 seconds are over (Purpose of `examples/samples/cafe-morning/prompt.md`). Remove scenes that do not contribute to this sentence.

The structure has five sections: hook, promise, change, evidence, and brand. 15 seconds heat is the standard. The 20-second and 30-second columns are the values ​​obtained by this guide by setting the hook at 2–2.5 seconds and increasing the rest of the time. It is based on 30fps.

| section | to do | 15 seconds | 20 seconds | 30 seconds |
| --- | --- | --- | --- | --- |
| hook | First incident. Letters and large shapes are visible immediately | 0–60 | 0–60 | 0–75 |
| promise | One line about what you're giving | 60–150 | 60–180 | 75–240 |
| change | Before and after. One object becomes another object | 150–270 | 180–360 | 240–540 |
| evidence | Functions, numbers (example notation), screen | 270–390 | 360–480 | 540–780 |
| brand | Name and one line. Last 60 frames are frozen | 390–450 | 480–600 | 780–900 |

The hook ends in 2 seconds. In the cross-review, several samples with late hooks emerged. The draft, which had no text for 3.8 seconds, was judged to be a rework.

The cafe-morning 20 seconds are divided slightly differently from this table. Hook 0–150, card 150–375, promise 350–480, name 480–600, and 540–599 are stops (scene table of `examples/samples/cafe-morning/prompt.md`). The overlapping frame is the time when the next scene enters the wipe. Section boundaries can be moved to fit the story. All you have to do is have all five things in place and the hook and stop are in place.

## 2. Write the plan before the code {#2-기획서는-코드보다-먼저-쓴다}

The plan consists of two files. `prompt.md` contains intention and rules, and `shots.md` contains a scene table. The samples were combined into `examples/samples/<slug>/prompt.md` one file. Work longer than the sample can be divided into three files: `prompt.md`, `shots.md`, and `assets.md` in the work folder. There is no example of such division in the repository yet.

The items that go into `prompt.md` are as follows (`docs/samples/rules.md`, `examples/samples/_template/prompt.md`).

1. One sentence of purpose.
2. Format. Size, fps, length, total frames, scene ID, picture file path, presence of sound.
3. screen. 3–4 colors and hex value, 2 font families and weight, minimum headline size, safe area pixels.
4. Motion language. Three family members, camera push position, and flash position.
5. story. What becomes what in seconds.
6. References and reasons.
7. Sound. Music section, hitting point, sound effect frame, volume.
8. Prohibited list.
9. 6 or more inspection frames.

The scene table of `shots.md` is written as an absolute frame. The ten are scene, time, frame, screen, movement, and letters. Write it down as a number that can be directly transferred to the code, such as "plate entry 66/72/78 frames, rotateY 20→0, spring 14 frames." Relative time (“1 second after the hook”) is not used. This is because reviewers point out defects using frame numbers, and modifiers fix them using the same number. Cross-review pointed out that the frame was read from the scene table and `Spot.tsx`.

References are written with reasons. Do not end with “referenced.” cafe-morning's `prompt.md` wrote a line about what was taken from each reference in the "References and why" section. For example, from `examples/samples/explainer-patterns/Spot.tsx`, `pop`, `push`, `span` helpers and `SIZES` minimum are taken. First analyze the references, report what is being brought in and why, and then create a timeline sheet.

## 3. Screen {#3-화면}

**color.** Set to 3–4. The upper limit is two backgrounds, one highlight, and one character (`docs/samples/rules.md`). cafe-morning has four ink `#1C1917`, paper `#FAF7F2`, emphasis `#D97706`, and light yellow `#FDE68A`. If depth is needed, only use transparency of the same color. Gradients are allowed only up to one part of the background. The cafe-morning briefs banned gradients altogether.

**Font.** Google Fonts uses up to two families. One display, one UI. If there is Hangul on the screen, both families must have Hangul glyphs. Four samples used fonts without Hangul (Manrope, Roboto Mono, DM Serif Display, DM Sans) and then fell back to the system font (`docs/samples/README.md`). The Hangul-capable families used in the sample are as follows. All six families were confirmed to have Hangul `unicode-range` in Google Fonts CSS on 2026-10-20 (Section `docs/guides/assets.md` 3 for inspection method).

| family | personality | Where it was written |
| --- | --- | --- |
| Noto Sans KR | UI basics. 400–900 | Most sample UI |
| Black Han Sans | bold display | cafe-morning, light-festival |
| Do Hyeon | round display | kit-launch, shape-noise, three-spin |
| Jua | smooth display | route-story, video-collage |
| Gowun Batang | Myeongjo Display | transitions-reel |
| IBM Plex Sans KR | numbers and data | kit-launch, shape-noise, three-spin |

**Safe area.** The letters are placed within 5% horizontally and 5% vertically. At 1920×1080, it is 96px left and right and 54px top and bottom.

**Minimum size.** The standard for this guide is the value below compared to the short side. `docs/samples/rules.md` is looser, with 8% headlines and 4% icons. This guide raised the bar because reviews repeatedly found the "web page size" flaw. The review's lower limit of 2.5% for secondary text is the lowest line that captures 17px line letters (1.6%). The text below that is not readable on TV.

| element | Short side contrast | 1080 standard |
| --- | --- | --- |
| headline | 10% | 108px |
| Labels, secondary text | 3.5% | 38px |
| icon | 6% | 65px |
| Scene protagonist shape (circle, plate, shield) | 35% | 378px |

cafe-morning's headline is 120–360px, the card title is 52px, the cup on the hook is approximately 560px, and the card is 520×640px (`examples/samples/cafe-morning/prompt.md`).

## 4. Motion language {#4-모션-언어}

**A family of three.** The number of motions used in one episode is up to three families (`docs/samples/rules.md`).

1. spring plate. The face, stick, and circle enter `spring({durationInFrames})` and sit briefly. cafe-morning's card is `pop(frame, 150 + i * 6, 16, true)`, which rises below 300px and sits without overflow.
2. Wife. The color covers the color with a circle or inset of `clip-path`, or `scaleX`/`scaleY`. It does not appear as a transparency fade.
3. Post a letter. One by one, letters emerge from beneath the mask. `Glyphs` in verse 6 does this.

**Camera push.** The camera is not a family, it is an emphasis. Write up to two times per page. Place them only at the peak of the story, such as conflicts, key features, or name appearances. The magnitude is 1.04–1.06, it pushes sinusoidally and returns. cafe-morning pushes only the card bundle to 1.05 at frames 180–210. kit-launch pushes once to 1.04 at frames 150–190 (`examples/samples/cafe-morning/Spot.tsx`, `examples/samples/kit-launch/Spot.tsx`). Elements must not go out of the frame during push. If cut off, only the card is pushed instead of the entire screen. light-festival pushes only one head card to 1.06 at frame 1320 (`examples/samples/light-festival/Spot.tsx`).

**Continuity.** A scene is born from an object in the previous scene. The circle becomes larger and becomes the background, and the line becomes the underline. Give two examples from the sample.

1. cafe-morning, based on a cup. At frames 96–150, a light yellow circle grows from the hook's cup position (960, 400) to `clipPath: circle()` with a radius of 1600px, covering the screen. That yellow is the background of the card scene. In frames 350–372, the accent color comes from the left with the `inset` wipe, and in frames 390–420, the paper cup is drawn again on top of it (`examples/samples/cafe-morning/Spot.tsx`).
2. kit-launch, based on light bulb. At frames 90–130, a light-colored circle grows from the center of Hook's bulb (960, 370) to `clipPath: circle()` with a radius of 1400px, covering the screen. That color is the background for the next scene (`examples/samples/kit-launch/Spot.tsx`).

A typical example of a break in continuity is a blank screen. All of the drafts had mostly blank sections of 30–66 frames. The cause was that the next letter started late after the previous object disappeared. The next letter begins before the last object in the previous scene disappears.

**Hard cut rhythm.** The location and frequency of cuts are tailored to the event, music, and reading time. You can match the beat or intentionally deviate from it, and changes in brightness are confirmed by flash inspection of the actual saved video. A specific background color order in the sample is not enforced on all works.

**Based on broadcast flash.** Full frame flash has 2 frames, up to twice per side. After rendering, check with `node scripts/flash-check.mjs <video.mp4> [fps]`. This script counts as one transition when the brightness changes by more than 10% of full range on more than 25% of the screen. Two opposite turns are one flash. If there are more than three flashes in any one second window, it will fail. It is an approximation of Ofcom guidelines and is not Harding certified.

**Read and end stop.** Stops and auxiliary movements are tailored to the purpose of the scene. Do not add drift to pass diagnostics. The fact that the basic frame-check excludes the last second is a tool standard, not a directing rule that limits the stopping time of the work. Conflicts between actual inspection results and intended holds are reported as is, and the required read time is checked in the saved video.

## 5. Definitiveness and Prohibition List {#5-결정성과-금지-목록}

All values are a function of frame number. If you draw the same frame twice, the same screen should appear. This is because the renderer captures each frame separately (`scripts/render.mjs`). Below are the prohibited items and reasons.

| prohibited | reason |
| --- | --- |
| `Math.random` | The value is different for each render. Write `random('seed')` |
| `Date`, `performance.now` | Wall clock time has nothing to do with frames |
| React state, effect | Depends on playback history. If you capture by skipping a frame, the value is incorrect. |
| CSS transition, animation | Moves to the browser clock and varies at each capture time |
| Icon Webfont/Icon Library | The loading point is indeterminate or the line does not match the drawn main character. Use a motif kit (`@/assets`), an SVG drawn with `<Art>` by resolving `assets.json` into `npm run art`, or an inline SVG drawn directly. The only exception is `lucide-react`, which is used as a callout marker in the actual screen description video. |
| Glow, dust particles, lens flare | “AI-looking” default list (`docs/samples/rules.md`) |
| Frame borders, fake phone bezels, faces, gems | Same reason. `rules.md` Prohibited items |
| Bounce of all elements | Overshoot is only allowed for small headline text. |
| Appears only with a fade | Continuity rule violation. Use wipes or springs |
| Real companies, products, logos, figures | The sample brands are fictitious. Add “example” or “sample data” to numbers. |

An exception is an explanation video that shows the actual product. The actual screen is intentionally used. Instead, the rule is to “show only what is on the captured screen and not create anything” (`docs/guides/product-explainer.md`, `assets.md` 4).

## 6. Character masks and truncation guards {#6-글자-마스크와-잘림-가드}

**Why Gothic A1 was cut.** Gothic A1 900's ink rises to 0.87em above the baseline. The box labeled `lineHeight: 1` holds only 0.8em above. So the `overflow: hidden` mask cut off the top of the letters (comment `Glyphs` in `examples/samples/explainer-patterns/Spot.tsx`).

**A mask with room to spare.** Increase the mask, but leave the text position the same. Increases the inner margin and returns it to the same size negative outer margin. Gothic A1 is 0.1em above and 0.06em on the left and right.

```tsx
<span style={{display: 'inline-block', overflow: 'hidden', height: '1.15em',
  paddingTop: '0.1em', marginTop: '-0.1em', paddingInline: '0.06em', marginInline: '-0.06em'}}>
```

The ink height is different for each font, so the margin is also different. This is the value read from the sample code.

| font | mask height | above | below | left and right | file |
| --- | --- | --- | --- | --- | --- |
| Gothic A1 900 | 1.15em | 0.1em | 0 | 0.06em | `examples/samples/explainer-patterns/Spot.tsx` |
| Black Han Sans | 1.3em | 0.15em | 0 | 0.08em | `examples/samples/cafe-morning/Spot.tsx` |
| Do Hyeon | 1.3em | 0.15em | 0 | 0.08em | `examples/samples/kit-launch/Spot.tsx` |
| Jua | 1.4em | 0.3em | 0 | 0.12em | `examples/samples/route-story/Spot.tsx` |
| Gowun Batang | 1.3em | 0.15em | 0 | 0.08em | `examples/samples/transitions-reel/Spot.tsx` |
| Black Han Sans | 1.2em | 0.1em | 0.1em | 0.06em | `examples/samples/light-festival/Spot.tsx` |

The parentheses in Noto Sans KR go down the 1.15em box. If the parentheses are cut off, leave 0.1em below.

`findClippedText` of **What guards do.** `src/studio/textGuard.ts` is checked. The order is as follows:

1. Finds the closest truncated ancestor of every text node. `overflow` is not visible, is an element with `clip-path`, or is a composition root.
2. Measure the actual ink range of the letter with canvas `measureText`.
3. If the ink extends beyond the ancestor box by more than 0.5px, it reports whether it is above, below, left, or right and the number of pixels.

The translation between letters and masks is calculated by subtracting from the appearance animation. In other words, it is checked at the position where the letters rest. Magnification and rotation are checked as is.

**Reporting style.** Render checks each frame, and if even one is caught, it fails that frame with a `Clipped text: "퍼즐" top 8.3px` error (`src/studio/runtime.tsx`). If even one frame fails, it stops without encoding. The studio draws a 3px red border around the cut out text and places `글자 잘림 N곳` in the bar below. If the web font changes, the ink size also changes, so check once more after `document.fonts.ready`.

**`data-clip="allow"`.** Intentionally attach only to the strip that runs outside the frame. Currently, none of the samples in the repository use this property. The guard skips the text inside this attribute. Attaching this attribute to regular characters caught by the guard does not turn off the error. Fix it by increasing the mask margin (this is a common brief rule for the first round of samples; the file is only on local `.scratch/`, not in the repository).

## 7. Code pattern {#7-코드-패턴}

All patterns are in `examples/samples/explainer-patterns/Spot.tsx`, and samples such as cafe-morning and kit-launch are copied in the same shape. The decision not to remove the helpers as a common module is a choice so that each work can be read as a single file (supposedly, as the sample brief says, "No abstraction outside the helpers of the referenced movie").

The **`useCurrentFrame()` once in the root.** scene component receives `frame` as props. All scenes see the same frame value, and the time standard does not deviate when scenes are overlapped.

```tsx
export function CafeMorning() {
  const frame = useCurrentFrame();
  ...
  {frame >= 480 ? <Name frame={frame} /> : null}
```

It is an ease-out value that goes from 0 to 1 during frames from **`span`.** `from` to `dur`. Used for wiping, folding, and moving.

```tsx
function span(frame: number, from: number, dur: number): number {
  return interpolate(frame, [from, from + dur], [0, 1], {...clamp, easing: ease});
}
```

It is a spring starting from **`pop`.** `at`. If `settle` is true, it sits without overshoot. Pan and circle turn `settle` on, headline landing turns it off.

```tsx
function pop(frame: number, at: number, dur: number, settle = false): number {
  return spring({frame, fps: 30, delay: at, durationInFrames: dur, config: {overshootClamping: settle}});
}
```

**`push`.** One camera push. In the middle, go to `1 + amount` and come back. To write it twice, multiply it like `_template`.

```tsx
function push(frame: number, at: number, dur: number, amount: number): number {
  const t = interpolate(frame, [at, at + dur], [0, 1], clamp);
  return 1 + amount * Math.sin(t * Math.PI);
}
const camera = push(frame, AT.beat2 + 36, 30, 0.04) * push(frame, AT.name, 30, 0.04);
<AbsoluteFill style={{transform: `scale(${camera})`}}>...장면들...</AbsoluteFill>
```

The camera that pushes the screen capture must also move the center of magnification. Calculations for moving to the center of the object and cutting the center to close the edge gap are in Section `docs/guides/product-explainer.md` 5.

For each letter **`Glyphs`.**, find the value `rise` that goes from 0 to 1 with `span`. Raise the inner span to `translateY((1 - rise) * 120%)`. As long as `rise` is 0, it is `visibility: hidden`. The outer span is the mask of verse 6. `stagger` is the letter spacing (frame). If you need to exit, just subtract `rise` from the `out` frame.

**`Sequence` and `Audio`.** Music is `Audio` one in the root. Sound effects come from movement. If you add `<MotionProbe>` to a moving element and map the sound file to `<MotionSound>` in the root, the engine places the sound at the start, landing, and entrance frame of the movement (`examples/samples/explainer-patterns/Spot.tsx`). For events without movement, place `Audio` by hand within `Sequence` of the same frame as the event. Since it is `layout="none"`, it does not affect the screen layout. The renderer rejects sound effects that are closer than 0.5 seconds or that have more than 3 sounds in 4 seconds. Below is a hand-placed frame at the end of the count.

```tsx
<Audio src="/audio/generated/<slug>/music.wav" volume={0.9} />
<Sequence from={COUNT_END} durationInFrames={30} layout="none">
  <Audio src="/audio/generated/<slug>/ding.wav" volume={0.6} />
</Sequence>
```

Scenes overlap with conditional renders. Like `{frame >= 480 ? <Name frame={frame} /> : null}`, the next scene appears as a wipe over the previous scene. So there is no need for transparency crossfade. `entry.tsx` registers only one composition with `registerRoot` (`examples/samples/cafe-morning/entry.tsx`).

## 8. Self-check loop {#8-자기-검사-루프}

Fix it as a freeze screen before the entire render. The order is as follows. Look at one page for each beat, write down the three worst problems with frame numbers, and fix only those sections.

1. **Keyframe capture.** Launch the development server on your own port and take at least one picture, at least 6 pictures, for each scene using the CDP script. In the sample round, local `.scratch/samples/shoot.mjs` (`.scratch/` is not in the repository because it is gitignore) was used. If you only received the repository, the `--frames` contact sheet below does the same thing. The default port of the development server is 4317, and the renderer runs its Vite on default port 4318. When multiple people are rendering simultaneously, divide the ports into `FRAMEFORGE_PORT`.

```sh
VIDEO_ENTRY=examples/samples/<slug>/entry.tsx npx vite --host 127.0.0.1 --port <PORT>
```

2. If you give `--frames` to the **Contact sheet.** renderer, it will draw only that frame and tile it as a single PNG (4 columns, 480px width). The character truncation guard also operates at this time.

```sh
npm run render -- examples/samples/cafe-morning/entry.tsx CafeMorning renders/samples/cafe-morning-sheet.png --frames 20,60,120,180,240,300,360,420,480,540,599
```

The frame in the middle of raising a letter looks like a defect on the sheet, with "a small letter hanging below it." The inspection frame selects the point at which text posting is finished.

3. **15 frame strip.** One sheet is taken every 15 frames from the encoded MP4 and pasted into one sheet. The sample was left as `renders/samples/<slug>-strip.png`. There are no strip-specific scripts in this repository. The command below creates a 40-space strip in a 600-frame piece.

```sh
ffmpeg -i renders/samples/<slug>.mp4 -vf "select='not(mod(n\,15))',scale=320:-1,tile=8x5" -frames:v 1 renders/samples/<slug>-strip.png
```

The strip shows empty sections and long stops that the sheet missed. `node scripts/frame-check.mjs <video.mp4>` measures the same thing in numbers. Look for almost empty frames, sections that are stopped for more than 45 frames, and compositions that are centered.

4. **Cross review.** Models that have not been written are evaluated by looking at the sheet and code. The standard is six (`docs/samples/README.md`).

| standard | seeing |
| --- | --- |
| hook | Are there any letters or key events in 2 seconds? |
| TV readability | Does the supporting text exceed the minimum of 3 sections? |
| continuity | Is the scene born from the preceding object? |
| Slow pace and blank screen | Are there almost empty sections over 30 frames? |
| Virtual Brand Compliance | Are there no actual names, logos, or figures and are there only examples? |
| safe area | Are the letters within the 5% margin? |

The review produces five correction rankings with a verdict (fix or rework) and a frame number. Modifications are applied to the entire list by a new agent in the original authoring model.

Collected from **Repeated defects in the sample.** cross-review and `docs/samples/README.md`.

| defect | yes | How to fix it |
| --- | --- | --- |
| Secondary text is web sized | Row 17.6px, dock label 16px, subtitle effective 16.5px | Row 34px, dock multiplier 0.27→0.42, subtitle 29px. The letters in the reduced block are measured at their size after reduction. |
| empty section | One 48px dot at 122–188, 258–350, 458–540 | Pull the start of the next letter and overlap the transition. Symbol interval 10 → 5 frames |
| Font without Hangul | Manrope, Roboto Mono, DM Serif Display, DM Sans | Noto Sans KR, Gowun Batang, IBM Plex Sans KR로 교체 |
| late hook | First letter completed in 3.8 seconds, name completed in 4.7 seconds | Pull the first letter start and shorten the stagger. Quote 1 line 114→48 |
| Element is small compared to frame | List width 1/3, waveform width 50% | Main character form above 35%, list to end of frame |
| Last 2 second movement (old rule) | Stop 1.4 seconds | The current rule is that the end stop is less than 1 second, followed by auxiliary movement. |

Any remaining exceptions are also logged. This is the case when the first 2 seconds are a single line or when only one letter on black is visible for 2 seconds.

## 9. Checklist {#9-체크리스트}

Each item is answered yes or no. If even one thing is wrong, fix it.

**planning**
- [ ] There is a purpose sentence in `prompt.md`.
- [ ] The scene table is written in absolute frames.
- [ ] For each reference, there is a line explaining what it was taken from and why.
- [ ] More than 6 inspection frames are written.

**screen**
- [ ] There are 4 or fewer colors and are written in hex.
- [ ] The font is from 2 families or less and the font of the Hangul character string has Hangul glyphs.
- [ ] The headline is more than 10% of the short side.
- [ ] Labels and auxiliary text are more than 3.5% even after reduction.
- [ ] More than 6% are icons, and more than 35% are scene characters. Both were drawn by hand and the line thickness and edges are the same.
- [ ] All letters are within the safe area (5%).

**motion**
- [ ] The motion family is three or less.
- [ ] There are no more than two camera pushes and no elements are cut off during the pushes.
- [ ] Every scene is born from the previous object. There are no elements that appear solely as a fade.
- [ ] There are almost no blank sections over 30 frames.
- [ ] There are letters or key events in the first 60 frames.
- [ ] Headlines are read more than 36 frames before the next major transition.
- [ ] The hardcut interval is more than 30 frames, and black and white do not stick together immediately.
- [ ] Full frame flash has less than two frames each.
- [ ] The text does not move in the last 60 frames.

**code**
- [ ] `useCurrentFrame()` occurs only once in this route.
- [ ] There is no `Math.random`, `Date`, state, effect, or CSS animation.
- [ ] `data-clip="allow"` is only found in flowing bands on purpose.
- [ ] The sound effect comes from the motion probe and `MotionSound`. The only things that were placed by hand are motionless events, and the frames in render log `motionSounds` match the screen events.

**inspection**
- [ ] `--frames` The contact sheet came out without any guard errors and I looked at all the spaces.
- [ ] I saw a 15 frame strip.
- [ ] `node scripts/flash-check.mjs` passed.
- [ ] The integrated loudness is within −24 ±2 LKFS.
- [ ] `npm run build` and `npm test` passed.
- [ ] A model that was not written was reviewed using the six criteria and all of the lists were applied.

## Contact and motion results {#접촉과-동작-결과}

Scenes where an object is caught, placed, and landed record the approach, preliminary actions, contact/release frames, reaction, recovery, and residual results. Determine whether an object's location belongs to the world, camera, or character, and when it changes ownership to the hand or bag. When changing parents or coordinate systems, maintain the world position, rotation, size, and appearance such as inherited lines and fonts before starting the next path and checking the frames just before and after the change. After the foot touches down, the body must press down and recover while maintaining the point of contact to reveal the weight. There is no rule to make all videos use the same motion formula.

Compare each stage and immediately before and after contact in the saved video. Look, body tilt, arm/leg and following movements are checked even at small transmission sizes. Don’t judge success just by looking at effects or changes in numbers. The meaning of status phrases and sound effects is compared with the point when stowage or landing is actually completed, and any steps that cannot be observed are recorded as unverified.
