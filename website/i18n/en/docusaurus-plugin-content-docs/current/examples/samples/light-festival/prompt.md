# Moonlight City 2026 (Virtual Festival) 60 Second Motion Graphic Spot {#달빛도시-2026-가상-축제-60초-모션-그래픽-스팟}

Purpose: To make the viewer remember that “the Moonlight City will be lit at Galaxy Plaza starting October 24th.”

Fictional: “Moonlight City 2026”, “Galaxy Plaza”, date 10.24 – 11.02, ticket 10,000 won, all six teams’ artist names are made up. It has nothing to do with actual events, locations, companies, products, or logos. Add “example” or “sample data” to the date, price, and location on the screen.

## format {#형식}

- 1920×1080, 30 fps, 1800 frames (60 seconds). Composition id `LightFestival`, scene ID `LightFestivalSpot`.
- Sound: One piece of music (`audio.json`, mood `house`, 120 BPM, A minor). There are two types of sound effects, whoosh and pop, eight times.
- Port 4472. Does not do full rendering.

## color {#색}

- Ink `#0B0B14` (background)
- Paper `#F4F1EA` (background, text)
- Highlight `#FF4D6D` (highlight, shape, card)

Only three colors are used. There are up to four rules. Brief accent2 `#4DE1FF` and soft `#FFD166` are not used. If you use it, the color becomes five, breaking the rule.

## font {#글꼴}

- Headline: Black Han Sans 400 (`googleFont('Black Han Sans', {weights: [400]})`).
- UI와 라벨: Noto Sans KR 700 (`googleFont('Noto Sans KR', {weights: [700]})`).
- Both families have Hangul glyphs. All letters are in Korean.

## icon {#아이콘}

- Do not use the icon library (`lucide-react` prohibited, modifier rule change). Area icons, admission tickets, and maps are SVG drawn directly in `assets.tsx`.
- Common rules: 400-unit viewBox, 8px grid, line width `STROKE` 16px (16px on screen at any size, 1.5% of short side), corner radius `RADIUS` 24px, rounded ends and rounded corners, four to six shapes, drawn in `pathLength={1}` to `strokeDashoffset`, filling is done after most of the lines are drawn. come in
- Assets: `Sparkle` (large star outline, small filled star, dot, small ring), `Music` (two eighth notes connected by a beam), `Camera` (body, upper hump, lens ring, lens dot, flash dot), `Ticket` (three upper and lower grooves and perforation dots, two print lines), `FestivalMap` (ring connecting seven rectangles) There are three paths that cross the road, entering one by one at `lines`·`dots`).
- Size: Area icons and tickets 240px (22% of short edge), map 860px. It exceeds the minimum of 65px.

## Configuration minimum {#구성-최소치}

- Headline 230px, 170–220px paragraph text 200px, section titles 150px, labels 40–48px (38px or larger). Icon 65px or larger.
- Safe area: 96px wide, 54px tall. The letters are inside here. During camera push, you do not push the entire screen, but only the map and one card.

## Scene table (absolute frame) {#장면표-절대-프레임}

| frame | seconds | filling the screen | movement | letters |
| --- | --- | --- | --- | --- |
| 0–120 | 0–4 | Center 720px ring (emphasis ring over ink background) | A dot (0–12) grows into a ring (12–60), which grows and shrinks slightly as if breathing. | “Night” (54), “City” (78), “Turn on” (100) lettering, paper color |
| 120–300 | 4–10 | Paper color plate behind highlight circle wipe (front) | Circle wipe per line (0–12) → paper scaleX wipe (12–24). Lines are spaced 60 frames apart | “The light never stops” (120), “The city awakens” (180), “Let’s turn on the night together” (240), black 200px. The last line goes out as the paper circle shrinks (300–312). |
| 300–540 | 10–18 | Right map (860px circle, circle and line) | Line drawn (306–), circle pops out, map turns slowly (0.12 degrees/frame), 1 camera push (420–480, map only 1.06) | “Example date” (374), date number roll “10.24 → 11.02” (360–408), “Example location”, “Galaxy Square” 150px (420), “Sample data” |
| 540–660 | 18–22 | Paper color zone card "Garden of Light" | Paper diagonal wipe (540–564, starts on black. Starting frame is music hit), icon drawn (546–570), underlined scaleX (552–572) | “Garden of Light” 150px, “Example Area 1” |
| 660–780 | 22–26 | Accent color zone card “Sound Square” | Diagonal wipe (660–684, sound effect whoosh) | “Sound Square”, “Example Zone 2” |
| 780–900 | 26–30 | Ink-colored area card “Memory Alley” | Diagonal wipe (780–804, sound effect whoosh), icon drawn | “Memory Alley”, “Example Area 3” |
| 900–1200 | 30–40 | One word (ink background, paper letters 340–460px), highlight bar or ring or block reacts to same beat | Ten words, 30 frames per word. Bar scaleX, ring popping out, block popping out in that order. | night, light, dance, city, turn on, turn on, la, now, together, let's go |
| 1200–1440 | 40–48 | Six-cell grid on paper background (3 columns, 2 rows, 520×280 cells) | Paper wipe from left (1200–1212), grid raised 120px (1200–1260), cells pop out one after another (4 frame intervals, one sound effect 1260), camera push only “Moonlight River” in top center cell 1.06 (1320–1350) | “Lineup” 150px, “Six example artist teams”, six artist names 88px |
| 1440–1620 | 48–54 | Accent color front (comes in one wipe, 1440–1470) | Raise text (1460–), draw ticket icon (1530–1554), fade in price line (1530) | "Night turns on the city" 180px, admission ticket "Example 10,000 won · sample data" |
| 1620–1800 | 54–60 | Center ring (720px, return of the ring from scene 1), ink background | Ink Won Wife (1620–1650), Ling Jaram (1620–1668), and Letter Up (1668–1700). After 1740 everything freezes (last 60 frames freeze) | “Moonlight City” 300px paper color, “2026” 220px accent color, “10.24 – 11.02 (example)”, “Galaxy Plaza (example)” |

## motion {#모션}

- Three families: spring panes (pop, icons and circles, grid cells), wipes (circle clipPath, diagonal clipPath, scaleX), and glyphs. Do not exceed three.
- Camera push: twice. Map (420–480), top center, by artist Kahn (1320–1350). There is no push to push the entire screen.
- A scene is born from the objects of the previous scene. One Wife leaves the ring in Scene 1. The ring returns in the final scene. There is no element that appears solely as a fade.
- Headlines are read over 36 frames before the next transition. Even when the map (420–480) is spinning, the letters do not move.
- There are no hard cuts. Black and white are always attached with an accent color wipe or circle wipe in between. There is no full frame flash either.
- There is only one frame stop at 1740–1800. Before that, the ring, map, or bar continues to move.

## sound {#소리}

- Music: `audio.json`. There are 9 sections (0–4, 4–10, 10–18, 18–30, 30–40, 40–48, 48–54, 54–58, 58–60). Last 2 seconds energy 0.1.
- Hits: 4, 18, 40, 48 seconds. The music plays these four times.
- Sound effects (all 0.6, only for one main event in the scene):
  - whoosh 6 seconds (180): second line wipe
  - whoosh 8 seconds (240): third row wipe
  - pop 12 seconds (360): Date roll begins.
  - whoosh 22 seconds (660): second zone diagonal wipe
  - whoosh 26 seconds (780): Third zone diagonal wipe.
  - pop 42 seconds (1260): Grid cells are in place
  - pop 50 seconds (1500): Ticket icon drawn
  - whoosh 55 seconds (1650): The ring is back.
- The sound effects are spaced more than 0.5 seconds apart, and there are no more than three in any 4 seconds. Do not place within one beat (0.5 seconds) of the musical stroke. Eight is below the upper limit of twelve.

## Reference Reference {#참고-레퍼런스}

- `examples/samples/cafe-morning/Spot.tsx`: Glyphs letter mask, circle wipe (`clipPath: circle`), scaleX wipe, camera `push`, `Audio` and `Sequence` sound effect wiring. I imported the pattern from this file as is.
- A scene table with frame constants (`AT`), a small component per scene, and a grid on a paper background.
- `docs/guides/motion-graphics.md`: Scene continuity (circle background and ring return rules), mask margin, safe area rules.
- `docs/samples/rules.md`: Color, font, sound, icon rules. The icon was drawn directly according to the change in modifier.

## Where this planning deviates from the rules {#이-기획이-규칙에서-벗어나는-곳}

- 60 seconds long. The rule is 10–30 seconds. The brief called for 60 seconds.
- The "O" in scene 1 does not exist in Korean. The ring is replaced by placing it after the first word, “Bam.”
- The music section is divided at 58 seconds instead of 57.5 seconds. Section boundaries are set to even seconds (measures). The last interval 58–60 has an energy of 0.1.
- `Spot.tsx` is about 226 lines. It is within the brief's upper limit of 400 lines and slightly exceeds the common brief's target of 220 lines. The asset was moved to `assets.tsx`.

## prohibited {#금지}

- Glow, dust, frame borders, bezels, faces, gems, real logos, real figures, real event names.
- Icon library (including `lucide-react`) and icon webfont.
- Math.random, Date, state, effect, CSS animation (random number is `random('seed')`).
- Turn off character truncation guard with `data-clip="allow"`.
- More than five colors, more than three fonts, more than three camera pushes, more than twelve sound effects.

## sound measurement {#소리-측정}

The values are measured as `npm run score -- examples/samples/light-festival/audio.json` and `python3 scripts/assets/score-report.py public/audio/generated/light-festival/music.wav --spec examples/samples/light-festival/audio.json` (60.0 seconds, measurement record is `.scratch/samples/light-festival/score-report.txt`).

- I: -24.0 LUFS (target -24 ±2)
- LRA: 2.4
- continuity.steps\_over\_5db: 7 (Seven large steps between 10.5–14.75 seconds. Presumption: The formation change in section 3 occurs outside the node line. Not confirmed and not fixed)
- arrangement.jumps\_over\_2x: 1 (58.0 seconds, the point where the last section energy drops to 0.1. Presumption: This is an intended fade)
- TP: -11.44 dBTP. It falls short of the TP -2 target of the spec. The generator did not push the peak further. The test items for this sample are I and LRA.

## inspection frame {#검사-프레임}
30, 120, 240, 360, 480, 600, 720, 840, 960, 1080, 1200, 1320, 1440, 1560, 1680, 1725, 1799. 1725 is a still scene of 57.5 seconds and 1799 is the last shot. It's a frame.
