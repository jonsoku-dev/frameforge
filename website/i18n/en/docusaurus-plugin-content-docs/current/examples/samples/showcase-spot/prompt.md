# Harugyeol · Showcase Spot (ShowcaseSpot) {#하루결--쇼케이스-스팟-showcasespot}

Purpose: A 24-second product spot showing how Frameforge's new lever fits together in one piece. Virtual brand “Harugyeol” (an app that collects schedules, memos, and to-dos in one place). All numbers are examples.

- Format: 1920×1080, 30fps, 720 frames. Last 2.3 seconds pause.
- 색: ink `#121A2B`, paper `#F4F1EA`, accent `#2F5BFF`, soft `#CFD6E6`.
- Font: Gothic A1 900 (display), Noto Sans KR 500/600 (UI).
- Narration: `narration.json` line 7, macOS `say` Yuna. The scene changes only at the beginning of line `narration.timing.json` (`useNarration`).
- Sound: `audio.json` 120bpm (2 second bars), music descends below the voice (renderer ducking). The sound effect is from movement (`MotionSound` move/land).

## lever {#레버}

| lever | where |
| --- | --- |
| block catalog | `GlyphRise` (all titles), `LowerThird mask-reveal` (name), `NotificationCard`×3 (product), `Donut`+`StatCard` (data), `ProcessSteps` (step), `LogoOutro` (finish) |
| seam | One direction (left) `cutTheCurve` 3 places, `zoomThrough` with name, `inverseZoom` with big promise, and last `rackFocus` |
| narration | `Voiceover`, rail `Subtitles`, embed one word (day after day) |
| 3D | Torus turntable 150 frames (EEVEE, transparent) of `3d.json` to name/product scene as `ImageSequence` |
| Creation background/effect | `aurora` on the hook, `flowField` on the promise, `lightLeakEffect` on the cta seam, and `vignetteEffect`+`grainEffect` on the last card. |
| tin | `Encircle` of hook, `Highlight` of promise |

## Scene table (absolute frame, derived from narration timing) {#장면표-절대-프레임-나레이션-타이밍에서-파생}

| frame | line | filling the screen |
| --- | --- | --- |
| 0–132 | hook | Two lines of title above Aurora, original annotation on the second line. |
| 133–174 | name | Taurus Hero (width 62%) and embed “Harugyeol”, Lower Third |
| 175–274 | product | Title + toast three cards come in from the right, hero stays on the right |
| 275–403 | data | 80% donuts and 8 stat cards |
| 404–524 | steps | three step process |
| 525–589 | promise | Two lines above flow field, second line highlighted |
| 590–720 | cta | Logo outro, vignette and grain, stills |

## inspection frame {#검사-프레임}

30, 100, 150, 200, 250, 320, 380, 450, 500, 560, 620, 700

## What I didn't check {#확인하지-못한-것}

Before full render at the time of writing prompt.md. The results are written in `docs/samples/README.md` and `verification.json`.
