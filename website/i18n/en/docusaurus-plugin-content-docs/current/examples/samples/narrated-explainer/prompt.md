# Example index explanation video (narrated-explainer) {#예시-지수-설명-영상-narrated-explainer}

Objective: Describe a hypothetical “example index” (time focused ÷ total time × 100) verbally in 29 seconds. This work is sample **Narration first**. The lines (`narration.json`) are written first, read as `npm run voice` to measure the length (`narration.timing.json`), and then the scene comes out at that length as `useNarration`.

- Format: 1920×1080, 30fps, 870 frames (29 seconds). The last line ends at frame 789 and stops for 2.7 seconds.
- Brand: “Example Index” is a virtual service. All numbers are examples (“Examples” written on screen).
- 색: ink `#14213D`, paper `#F3EFE6`, accent `#F08A24`, soft `#D9D4C7`.
- Font: Gothic A1 900 (display), Noto Sans KR 500/600 (UI, subtitles).
- A line thickness of 16px and a corner radius of 18px.
- Voice: macOS `say` Yuna(ko). Music should be set to `audio.json` (warm, 96bpm) with an energy level of 0.45 or less and `<Audio volume={0.45}>`.

## Scene table (absolute frame, changes only at dialogue boundaries) {#장면표-절대-프레임-대사-경계에서만-바뀐다}

| scene | start | ambassador | filling the screen | motion |
| --- | --- | --- | --- | --- |
| hook | 0 | hook (18–108) | Clock (Kit Clock, 491px) drawn, two-line headline text posted | shape draw, glyph rise |
| define | 121 | define (121–241) | Paper circle spreads out of view, after embed "focus", ring (567px) is filled proportionally | wipe, ring draw |
| formula | 253 | formula (253–363) | KaTeX formula `I = t_f / t_a × 100` drawn from the left, highlighting "×100" | card rise, draw |
| example | 375 | example (375–484) | Two bars (8 hours total, 5 hours intensive) Grow in spring | spring plates |
| result | 496 | result (496–558) | Large number 0→62.5, rings filled in equal proportions, camera pushes 1 | count, ring |
| trend | 579 | trend (579–679) | LineChart (kit, 605px) drawn, headline | shape draw, glyph rise |
| close | 692 | close (692–789) | ink wipe, name "example index", underline bar, camera push 2 | wipe, glyph rise |
| hold | 790–869 | None | close screen freeze | None |

## subtitles {#자막}

- Rail: All lines as is, in the middle of the bottom 10% (title safe 80% box), exposure of each word, accent for emphasized words. Because it is an overlay, the scene remains in the center of the frame.
- Embed: Just one "focus" on the define line. Do not place it in a neighboring ambassador.

## sound {#소리}

- `voice.wav` is created from `narration.json`, `music.wav`/`whoosh.wav`/`pop.wav` is created from `audio.json`. The hit is soft at 4.0 seconds (embedding appears) and 16.5 seconds (number starts).
- 효과음은 MotionProbe(clock, field, formula, bar-total, bar-focus, chart, close-wipe)에서 엔진이 받는다. quiet: 121, 496.

## inspection frame {#검사-프레임}

30, 150, 300, 420, 540, 620, 760, 850

## inspection {#검사}

- `npm run voice -- examples/samples/narrated-explainer/narration.json` → totalMs 26299, provider say/Yuna.
- `npm run narration-check -- examples/samples/narrated-explainer --prompt prompt.md` → PASS.
- What we don't measure: frame-check and flash-check of the entire render (run by the integrator). Ducking, which automatically reduces the music below the voice, is not yet available in the renderer, so I lowered the music volume to 0.45.
