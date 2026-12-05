# sample work {#샘플-작품}

Here are seventeen works that follow the rule (`rules.md`) and a starting template. All brands are fictitious and numbers are shown as examples. Music and sound effects are generated from `audio.json` specifications for each work (`docs/audio-score.md`). A new work begins by copying `examples/samples/_template/`.

## work {#작품}

| slug | composition | format | what does it show |
| --- | --- | --- | --- |
| [cafe-morning](../../examples/samples/cafe-morning/) | `CafeMorning` | 1920×1080, 20 seconds | A local cafe spot. One piece of music, three sound effects, and sound effects from movement |
| [kit-launch](../../examples/samples/kit-launch/) | `KitLaunch` | 1920×1080, 20 seconds | Voice lighting launch spot. All pictures are motif kit (`@/assets`) |
| [light-festival](../../examples/samples/light-festival/) | `LightFestival` | 1920×1080, 60 seconds | Virtual Light Festival Spot. Hand-drawn assets (`assets.tsx`) |
| [transitions-reel](../../examples/samples/transitions-reel/) | `TransitionsReel` | 1920×1080, 20 seconds | Your city reel. Different `TransitionSeries` transitions for each cut |
| [shape-noise](../../examples/samples/shape-noise/) | `ShapeNoise` | 1920×1080, 20 seconds | Hexagons growing from stars, noise fields, path morphing, `Trail` motion blur |
| [caption-explainer](../../examples/samples/caption-explainer/) | `CaptionExplainer` | 1920×1080, 25 seconds | App description using only subtitles. SRT parsing, short packed subtitles, `fitText` |
| [video-collage](../../examples/samples/video-collage/) | `VideoCollage` | 1920×1080, 20 seconds | Club season recap. `Video` two clips and `AnimatedImage` GIF |
| [route-story](../../examples/samples/route-story/) | `RouteStory` | 1920×1080, 20 seconds | One order long. Point and tangent on the path, `interpolateColors` |
| [three-spin](../../examples/samples/three-spin/) | `ThreeSpin` | 1920×1080, 10 seconds | Ident. Check if `ThreeCanvas` is deterministic in the renderer. |
| [blocks-reel](../../examples/samples/blocks-reel/) | `BlocksReel` | 1920×1080, 30 seconds | Block Catalog 1: Letter 6, lower third 6 variants, card 6 on one reel |
| [data-reel](../../examples/samples/data-reel/) | `DataReel` | 1920×1080, 30 seconds | Block Catalog 2: Chart 6, Code Block 4Mode, Diagram 4 |
| [seam-reel](../../examples/samples/seam-reel/) | `SeamReel` | 1920×1080, 30 seconds | Seam five techniques, carrier, nudge, `seam-check` passed |
| [morph-ui](../../examples/samples/morph-ui/) | `MorphUi` | 1920×1080, 60fps, 16 seconds | Continuous morphing: A shape becomes a button, loader, toggle, slider, tab, chart, toast, or name without a cut. Camera composition, `springTrack`, `CameraMotionBlur`, six-space planning example |
| [narrated-explainer](../../examples/samples/narrated-explainer/) | `NarratedExplainer` | 1920×1080, 29 seconds | Narration first: `say` 7 lines of voice, scene with measured time, rail·embed subtitles, KaTeX formula |
| [turntable-spot](../../examples/samples/turntable-spot/) | `TurntableSpot` | 1920×1080, 24 seconds | Headless Blender Turntable·Dolly Shot (`ImageSequence`), Poly Haven Model (`Model`) |
| [generative-ident](../../examples/samples/generative-ident/) | `GenerativeIdent` | 1920×1080, 18 seconds | Aurora/flow field background, light leak seam, grain/vignette, hand-drawn annotation, studio variables |
| [map-story](../../examples/samples/map-story/) | `MapStory` | 1920×1080, 20 seconds | Map block: world outline, Korea zoom, Seoul → Busan → Jeju route, example markers |
| [showcase-spot](../../examples/samples/showcase-spot/) | `ShowcaseSpot` | 1920×1080, 24 seconds | All of the above levers on one side: Narration, Blocks, 6 Seams, Blender Hero, and Created Backgrounds/Effects. |

[_template](../../examples/samples/_template/) is the starting point containing `SIZES` table, `span`, `pop`, `push`, `Glyphs`, `Screen`, `Callout` and scene table format. We do not register for sample bundles.

## result table {#결과표}

Full render history on 2026-10-20 (`renders/samples/results.json`, render results are not committed). The renders are all bt709 tagged, 30 fps, AAC 48 kHz stereo. Flash is the number of worst-case transitions in a 1-second window (allowed 6), thin in frame inspection is the frame rate without headline elements (less than 0.08), and huddled is the frame rate centered (less than 0.25).

| slug | authoring model | flash | Integrated loudness LKFS/TP dBTP | frame inspection | render |
| --- | --- | --- | --- | --- | --- |
| cafe-morning | claude haiku | 1/6 passed | -24.83 / -12 | 실패 (thin 0.07, huddled 0.07) | 51s |
| kit-launch | claude haiku | 2/6 passed | -24.69 / -12.66 | 통과 (thin 0.01, huddled 0.05) | 102s |
| light-festival | claude haiku | 2/6 passed | -25.01 / -11.28 | 통과 (thin 0.04, huddled 0.12) | 144s |
| transitions-reel | claude haiku | 1/6 passed | -25.01 / -12.57 | 통과 (thin 0.06, huddled 0.16) | 74s |
| shape-noise | claude haiku | 1/6 passed | -25.23 / -13.17 | 통과 (thin 0.06, huddled 0.04) | 54s |
| caption-explainer | claude haiku | 1/6 passed | -24.83 / -12.45 | 통과 (thin 0.01, huddled 0.02) | 60s |
| video-collage | claude haiku | 2/6 passed | -25.8 / -12.66 | 통과 (thin 0.04, huddled 0.07) | 123s |
| route-story | claude haiku | 1/6 passed | -24.77 / -13.68 | 통과 (thin 0.03, huddled 0.02) | 53s |
| three-spin | no record | no record | no record | no record | no record |

The eight recorded episodes passed the truncation guard for all frames (if they fail, no encoding is possible), passed the flash check, and had an integrated loudness within −24 ±2 LKFS. cafe-morning fails the frame check because the 4-second hook starting with a single cup line is caught as thin. The standard is the floor, not a quality judgment. three-spin does not have a full render history.


### 2026-10-24 Additional works {#2026-10-24-추가-작품}

This is a record fully rendered on 2026-10-24 and inspected with `node bin/frameforge.mjs check <mp4> --film <slug>`. The `audit` (Safe Area, Overlap, Contrast, Size) lines in the render log are all empty. seam only counts cuts with the camera vector reported by `<Seam>`, and passes through works without it with a warning.

| slug | frame | frame inspection | Flash (at best 1 second) | seam-check | narration-check | render |
| --- | --- | --- | --- | --- | --- | --- |
| blocks-reel | 900 | 통과(thin 0.04, huddled 0.09) | 1 | Pass (measurement 0) | Not applicable | 51s |
| data-reel | 900 | 통과(thin 0, huddled 0.00) | 0 | Pass (measurement 0) | Not applicable | 54s |
| seam-reel | 900 | passed | 0 | Pass (5 locations, flow x−) | Not applicable | 51s |
| morph-ui | 960 (60fps) | 통과(thin 0, huddled 0.00) | 0 | Pass (`Cuts: none`, measurement 0) | Not applicable | 50s |
| narrated-explainer | 870 | passed | 0 | Pass (measurement 0) | Pass (line 7) | 65s |
| turntable-spot | 720 | passed | 0 | Pass (measurement 0) | Not applicable | 101s |
| generative-ident | 540 | passed | 0 | Pass (measurement 0) | Not applicable | 112s |
| map-story | 600 | passed | 0 | Pass (measurement 0) | Not applicable | 40s |
| showcase-spot | 720 | passed | 0 | Pass (6 locations, flow x−) | Pass (line 7) | 72s |

In the first full render, five out of seven were missing (124 frames in still section, text truncation, thin 0.093, safe area, overlap). Since it was not visible with only a contact sheet and a 150-frame partial render, a full render and `frameforge check` are required for each work.

After passing the inspection, another model (sonnet) cross-reviewed the seven sheets and pointed out about 30 issues (basic primitive 3D hero, colors outside the palette, small elements and blank screens, subtitle board mismatch, overlapping letters, and uncolored borders at seams). All points were reflected (3D subject palette color and ground shadow, `colors` of `lightLeakEffect`, fixed Aurora palette, subtitle plate unification and accent underline emphasis, background bleed of `<Seam>`, default block size), and the table above is the result of re-rendering after reflection. In the second cross-review (sonnet), blocks-reel and narrated-explainer were judged to pass as is, data-reel and seam-reel were judged to pass after intermediate revision, and the remaining comments from turntable-spot·showcase-spot·generative-ident (basic shape hero, hook contrast, light leak, aurora boundary) were reflected and re-rendered. The third review was not passed around.

## Where are you out of the rules now? {#지금-규칙에서-벗어난-곳}

- light-festival hand-set eight sound effects to `<Sequence><Audio>`. The rules are the sound effects received from movement (`MotionProbe`, `MotionSound`), and the only ones released by hand are events without movement.
- The Courses tab in the studio is empty because there are no works with `process.json`. Variables are declared as generative-ident only.

## View from the studio {#스튜디오에서-보기}

```sh
npm run dev
```

The default entry point `examples/samples/index.tsx` registers the seventeen pieces above. You can preview it with sound by pressing the play button. If you want to see just one work, use `VIDEO_ENTRY=examples/samples/<slug>/entry.tsx npm run dev`.

## limit {#한계}

- The agent cannot hear the sound. Music is synthesized from work-specific specifications and is checked only numerically (loudness, LRA, continuity, arrangement jumps) (`docs/audio-score.md`).
- Flash inspections are an approximation of Ofcom guidelines and not Harding certification.
- Fonts are obtained at runtime from Google Fonts. If offline, it will be rendered as a fallback font and the guard results may be different.
