# Windgyeol FC season recap (video-collage) {#바람결-fc-시즌-리캡-video-collage}

**Purpose.** Virtual club season recap 20 seconds. It shows a mix of actual video frames and motion graphics.

**Format.** 1920×1080, 30fps, 600 frames. Composition `VideoCollage`. The brand “Baramgyeol FC” is fictitious and has nothing to do with any real organization. All figures are expressed as “example/sample data.”

**color.** Ink `#052E16`, Paper `#F0FDF4`, Highlight `#22C55E`, Light `#BBF7D0`. Ban: `#06C755`.

**Font.** Headline Jua (400), UI Gowun Dodum (400). Prohibited: Gothic A1. I chose the font for this piece myself.

**Asset.** Three videos and one GIF are test videos created with ffmpeg. `public/footage/club-a.mp4`(testsrc2, 330 Hz sound), `public/footage/club-b.mp4`(mandelbrot, 440 Hz sound), `public/footage/badge.gif`(testsrc 240px, 2 seconds). The original file is not the actual recording.

## Scene table (absolute frame) {#장면표-절대-프레임}

| frame | seconds | filling the screen | movement | letters |
|---|---|---|---|---|
| 0–90 | 0–3 | ink background | Post headline text | “Wind Gyeol FC”, “Season Recap · Virtual Club” |
| 90–270 | 3–9 | Video A on the accent color plate | The plate springs up and snaps into place (music hits 3 s). | “Sample video” label, “First match highlights” |
| 270–450 | 9–15 | Image B on the left, light panel on the right. | Opens with a swipe from the left | “Example score · sample data”, score 0 → 3, “score record” |
| 450–540 | 15–18 | Badge GIF after the light circle grows outward | Circle enlarges, badge rotates and emerges on spring (music hits 15 s), underline wipes | "Windgyeol FC" |
| 540–600 | 18–20 | light background | None (stop) | “Baramgyeol FC”, “At the same spot next season” |

## sound {#소리}

- Music: `audio.json`, 120 BPM, upbeat, hits 3 s and 15 s. The intervals are 0–3, 3–9, 9–15, 15–18, 18–20. The energy of the last 2 s is 0.1.
- The sound of videos A and B is placed below the music at a volume of 0.4.
- The three sound effects (pop, whoosh, ding) are drawn from the movement by `MotionSound`. Hitting frames 90 and 450 were empty as `quiet`.
- There is no `<Sequence><Audio/>` placed by hand. The end of the score count was a motionless event, so no sound effect was added.

## prohibited {#금지}

- No direct black and white cuts between scenes. The title goes from ink to ink.
- No fake bezel, no frame border, no glow, no grain. The accent color plate only serves as a shadow behind the image.
- No real logos, no real figures, no real organization name.
- Last 2 s (after 540) no movement. The badge GIF disappears at frame 540.

## inspection frame {#검사-프레임}

15, 45, 100, 170, 280, 400, 470, 540, 585
