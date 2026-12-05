# Block Catalog: Letters, Lower Thirds, Cards {#블록-카탈로그-글자-로어서드-카드}

This is a block reference for the letter `src/blocks/` (`text.tsx`), lower third (`lower-thirds.tsx`), and card (`cards.tsx`). The chart·code·diagram block is in [blocks-data.md](blocks-data.md). Which block to choose is `skills/frameforge-blocks/SKILL.md`, and the full usage example is `examples/samples/blocks-reel/Spot.tsx`.

```tsx
import {LowerThird, GlyphRise, StatCard} from '@/blocks';
```

## common contract {#공통-계약}

Every block is a frame function. The scene passes the received `frame` as `useCurrentFrame()`, and the block only draws the screen for that frame. There are no states, effects or CSS animations.

| prop | meaning |
| --- | --- |
| `frame` | Current frame. The scene turns. |
| `at` | The absolute frame from which the appearance begins. Before that, hide it with `visibility: hidden` (do not unmount it) |
| `out` / `duration` | The absolute frame at which exit begins, or the length from `at`. If neither is available, stay till the end. Exit goes in reverse on the same axis as entrance. |
| `fps` | Basic 30. Used in spring calculations |
| `palette` | `{ink, paper, accent, soft}`. In dark scenes, change it to `{...palette, ink: paper, paper: ink}` |
| `fonts` | `{display, ui}`. Font-family string returned by `googleFont()` |
| `size` | The main font size of the block (px). The caller decides on the short side. Supplementary characters are 0.7× (0.8× for toast text/time and speech bubble initials), so blocks with auxiliary characters should occupy at least 5% of the short side, and headline blocks should occupy at least 10% of the short side. |
| `x`, `y` | px position. If not, center it vertically within the safe area (5% left and right) with `align`(`left`·`center`·`right`). The base lower third and ticker are below 8%. |
| `id` | Motion probe key. Default `<블록>-<at>`. If you place two identical blocks in the same frame, they will be given differently. |

All movements are made only with `interpolate`·`spring`·`Easing`. One `<MotionProbe>` per block reports movement, so declaring `<MotionSound role families />` in the scene root produces a sound effect (`text` for letter blocks, and `card` families for lower thirds and cards). The character mask is the template's `Glyphs` pattern (0.1em on top, 0.06em on the left and right), so it passes the character truncation check, and the space is set to `' '`.

You can also use the auxiliary function exported by `text.tsx`. `blockRise(frame, from, dur, easing?)` is 0..1 easing, `blockSettle(frame, at, dur, fps, settle)` is a spring, `blockPhase(props, enter, exit)` is a combination of entry and exit, `{p, leave, end, hidden}`, `blockPlace(props, hidden)` is a placement style, and `blockMask` is a letter mask style.

## Letter block (`text.tsx`) {#글자-블록-texttsx}

### GlyphRise {#glyphrise}

The words come out of the mask. In the default (`by="word"`), the letters of one word are placed together, so the word is visible on one baseline no matter which frame you stop at. General form of template `Glyphs`. The exit goes down in the same order.

| prop | basic | meaning |
| --- | --- | --- |
| `text` | | one line |
| `stagger` | 1 | Frames between words (or letters) |
| `rise` | 8 | Frame with one unit raised |
| `by` | `'word'` | `'glyph'` appears alternately in each letter. In the middle frame, the letters appear broken due to different heights, so only short words are used. |
| `color` | `palette.ink` | font color |
| `weight` | 900 | Thickness |

```tsx
<GlyphRise frame={frame} at={10} size={S * 0.125} palette={palette} fonts={fonts} color={palette.paper} text="하루를 잇는" x={W * 0.05} y={H * 0.33} />
```

### WordCascade {#wordcascade}

Several lines of words cascade in from below. Words with more letters (heavier ones) come later and more slowly.

| prop | basic | meaning |
| --- | --- | --- |
| `lines` | | Line arrangement. Separate words with spaces |
| `stagger` | 4 | default spacing between words |
| `color`, `weight` | | Same as above |

```tsx
<WordCascade frame={frame} at={92} out={172} size={S * 0.11} palette={palette} fonts={fonts} lines={['가볍게 시작하고', '단단하게 이어집니다']} />
```

### ZoomSwap {#zoomswap}

Translate the word to the Z axis. Outgoing words grow 1 → 1.2, blur until 10px and disappear, hard swap at the moment when they are most blurry, and incoming words come into focus at 0.75 → 1. Only one word is mounted per frame, so they are never read simultaneously. Easing is power-4 in/out symmetrical.

| prop | basic | meaning |
| --- | --- | --- |
| `words` | | words to show in order |
| `hold` | 36 | A frame where one word clearly stays |
| `swap` | 16 | Frames used to change (half going out, half coming in) |

```tsx
<ZoomSwap frame={frame} at={176} out={284} align="center" size={S * 0.175} palette={palette} fonts={fonts} words={['출근길에', '점심시간에', '잠들기 전에']} hold={26} swap={14} />
```

### Typewriter {#typewriter}

The default (`by="word"`) means that words appear as a whole, one in every `speed` frame, so there are no frames where half the word is visible (`by="glyph"` is one letter at a time). Block caret turns on and off every `blink` frames (frame function, not CSS animation). Expulsion is erased backwards. The entire sentence is laid out so that it is not visible, so the letters are not pushed out even when aligned in the center.

| prop | basic | meaning |
| --- | --- | --- |
| `text` | | sentence |
| `speed` | 4 | Frames per step (word or letter) |
| `by` | `'word'` | `'glyph'` is one letter each |
| `blink` | 15 | Caret flashing cycle |
| `weight` | 500 | Use UI fonts |

### HighlightSweep {#highlightsweep}

An accent color band sweeps from the left behind a word in a sentence, and when the band is full, the word changes to paper color.

| prop | basic | meaning |
| --- | --- | --- |
| `before`, `word`, `after` | | Front text, emphasized word, back text |
| `delay` | 12 | From the moment the sentence appears to the beginning of the zodiac sign |
| `sweep` | 14 | frame with belt |

```tsx
<HighlightSweep frame={frame} at={366} align="center" size={S * 0.11} palette={palette} fonts={fonts} before="작은 기록이 " word="큰 흐름" after="이 됩니다" />
```

### Counter {#counter}

Count the numbers from `from` to `to`. Since it is a cubic ease-out, tabular number, the width does not fluctuate, and the value is rounded only once, so the number of digits is the same in any frame. Thousands comma. `formatNumber(value, decimals)` is also exported.

| prop | basic | meaning |
| --- | --- | --- |
| `to` | | end value |
| `from` | 0 | starting value |
| `decimals` | 0 | decimal place |
| `prefix`, `unit` | '' | Letters attached before and after (unit: 0.5×) |
| `count` | 40 | counting frame |
| `example` | false | Sample data tag (0.35×, so size is 108 or more). If `true`, select `lang` or Sample, サンプル, example as the character system of the letter, and if it is a string, write that letter. |
| `lang` | None | `'en' \| 'ja' \| 'ko'`. Language of tag text |

```tsx
<Counter frame={frame} at={446} align="center" size={S * 0.26} palette={palette} fonts={fonts} color={palette.paper} to={1284} unit="일" example />
```

## Lower Third (`lower-thirds.tsx`) {#로어서드-lower-thirdstsx}

### LowerThird {#lowerthird}

Name and role in the bottom corner of the safe area (default left, `side="right"`Place it on the right side. `size`is the name size, the role is 0.7×, so it exceeds more than 5% of the short side. All transformations come in from your side (masks, bars, blocks first, letters next) and exits go back the same way.

| `variant` | shape |
| --- | --- |
| `clean-bar` | A vertical highlight bar grows from the bottom, and the name and role rise from the mask. |
| `bold-block` | The ink block unfolds from the side and the name of the paper color inside pops up. The role is an accent color band. |
| `kicker-name` | The role is an accent-colored kicker, with the name coming first above the name and the name coming from below (the only variation where the name is not first, as the kicker means). |
| `soft-pill` | A soft colored pill unfolds and your name appears. Role slides from below |
| `mask-reveal` | The name and role are displayed on the side as a clip-path, with an emphasis and underline growing between them. |
| `side-rule` | The horizontal emphasis rule grows from above, the name comes up, and the role follows the rule. |

| prop | basic | meaning |
| --- | --- | --- |
| `name`, `role` | | name, role |
| `side` | `left` | Incoming side and location |
| `enter`, `exit` | 16, 12 | Entry/exit frame |

```tsx
<LowerThird frame={frame} at={102} out={160} size={S * 0.06} palette={palette} fonts={fonts} variant="clean-bar" name="김온결" role="제품 디자이너 · 가상 인물" />
```

In dark scenes, set it to `palette={{...palette, ink: palette.paper, paper: palette.ink}}`, in accent-colored scenes, set it to `palette={{...palette, accent: palette.ink}}`.

## card (`cards.tsx`) {#카드-cardstsx}

### StatCard {#statcard}

A large counter and a paper card with a label. Like the template `Screen`, the ink offset block is at the back and is raised from below by a spring. `size` is the label size, the number is 2.4×, and the `예시` tag (0.7×) is not a number but is attached to the side of the label and does not meet the edge of the card.

| prop | basic | meaning |
| --- | --- | --- |
| `value`, `label` | | numbers, labels |
| `unit`, `prefix`, `decimals` | | As it is on the counter |
| `example` | true | Sample data tags (`true`, `false`, letters). Turn it on only once in the work |
| `lang` | None | `'en' \| 'ja' \| 'ko'`. Language of tag text |
| `width`, `height` | size×10, size×5.2 | card size |

```tsx
<StatCard frame={frame} at={504} out={582} x={W * 0.1} y={H * 0.3} size={S * 0.06} palette={palette} fonts={fonts} value={1284} unit="일" label="이어진 날" />
```

### NotificationCard {#notificationcard}

OS neutral toast. Receive the kit asset component in place of the icon (`import {Bell} from '@/assets'`), draw it into the soft slot, and place the title, body, and time (0.8×). A natural width of 60% of the screen (`width={W * 0.6}`). Slide in from the top or right, stay there and exit the same way. `duration` sets the length of stay.

| prop | basic | meaning |
| --- | --- | --- |
| `icon` | | `(props: ArtProps) => JSX` Kit components |
| `title`, `body`, `time` | | writing |
| `from` | `top` | `top` or `right` |
| `width` | size×11 | card width |

```tsx
<NotificationCard frame={frame} at={588} duration={54} x={W * 0.05} y={H * 0.12} size={S * 0.052} palette={palette} fonts={fonts} icon={Bell} title="온결" body="오늘의 기록이 저장됐어요" time="지금" />
```

### MessageThread {#messagethread}

Speech bubbles appear one after another every `step` frame, and three dots in front of the reply move for `typing` frames (sin function of the frame). The avatar is a circle containing the first letter of the name. On the left is a paper circle with an ink border, and on the right is a circle with an accent color, so it is visible on any background of ink or paper.

| prop | basic | meaning |
| --- | --- | --- |
| `messages` | | `{side: 'left'｜'right', name, text}[]` |
| `step` | 24 | Speech bubble spacing |
| `typing` | 10 | Typing length before reply |
| `width` | size×12 | thread width |

### Ticker {#ticker}

A band with dotted items running horizontally at `speed` px/frame. Since each item uses `cell` px columns, it rotates seamlessly in `(frame × speed) % (cell × 항목 수)` without measuring the DOM. There is a `data-clip="allow"` in the band, so it is excluded from the truncation check. The default position is 8% below, full horizontal.

| prop | basic | meaning |
| --- | --- | --- |
| `items` | | item |
| `speed` | 4 | px/frame |
| `cell` | size×9 | Khan width. wider than the longest item |
| `height` | size×2.2 | band height |

### Checklist {#checklist}

Items are raised at intervals of `stagger`, and check passes after each item are drawn at `pathLength` for `draw` frames. When everything is drawn, the box will be filled with an accent color.

| prop | basic | meaning |
| --- | --- | --- |
| `items` | | item |
| `stagger` | 14 | item spacing |
| `draw` | 12 | check mark frame |

### LogoOutro {#logooutro}

The brand name comes up as GlyphRise, the emphasis grows, the tagline comes up, and then it stops. `size` is the name size, tagline is 0.4× (so size is more than 10% of the short side). Since it does not move behind `at + 40`, it provides auxiliary movement by wrapping it with a `drift` layer before the end stop (1 second or less).

```tsx
<LogoOutro frame={frame} at={804} align="center" size={S * 0.21} palette={palette} fonts={fonts} color={palette.paper} brand="온결" tagline="하루를 잇다 · 가상 브랜드" />
```

## Kinetic typo (`kinetic.tsx`) {#키네틱-타이포-kinetictsx}

It is a block whose movements act out the meaning of the words. They are all pure functions of `frame`, and parts that require seeds use `random(seed)`. WordBeat, TextField, WhipPan, and BauhausMosaic fill their parents, so leave them inside `AbsoluteFill`. The method of writing and selection criteria is `skills/frameforge-best-practices/references/kinetic-type.md`.

| block | unique props | What to do |
| --- | --- | --- |
| `WordBeat` | `words[]`, `size`, `beat=15`, `fields[]`, `punctuation`, `weight=900` | With each beat, the entire screen changes to the next flat color and the next word is hit by a spring from 1.35x to 1x. The font color is the palette color (`readableOn`) that is best read on that color. `punctuation` is added to the last word in contrasting color. |
| `Thread` | `points[[x,y]]`, `loops[]`, `curl=42`, `draw=45`, `words[{text,x,y,size,at?}]`, `stroke=6`, `color` | A line passes under and between words, is drawn for frame `draw`, and makes one loop at point `loops`. When the dot on the head is closest to the bottom left of the word, the word rises from the mask. After you finish drawing, the sparkle continues to flow along the lines. |
| `TextField` | `rows=24`, `corpus[]`, `font`, `speed=1`, `background`, `color`, `seed`, `beat=0`, `children` | It is a background where lines of small letters flow at different speeds and directions for each line. The lines are SVG pictures, not DOM letters, so the layout audit is not as strong. The main character line is placed above with `children`. `corpus` is written in the language of the work. |
| `WhipPan` | `from`, `to`, `dur=8`, `direction`, `smear=0.2` | The two scenes zip together on one axis, and as they move, an SVG Gaussian blur that bleeds only along that axis follows their speed. The blur is limited to 4% of the screen, so the border and text between the two scenes are visible even in the center frame. The probe is in the `camera` family, so seam-check reads it. |
| `BauhausMosaic` | `colours[]`, `cols=16`, `beat=15`, `wave=1.2`, `flip=6`, `seed` | Quadrants, circles, rings, triangles, semicircles, and dot tiles fill the screen. For each gourd, a wave spreads from the seed location, and the space it touches flips over to the next tile. The background color changes halfway through the turn, preventing the gap from opening. |
| `Toggle` | `on`, `size`, `x`, `y`, `align='center'`, `offColour` | It's a glossy switch. `on` The handle on the frame moves with a spring and is pressed slightly when fast, the accent color fills the track, and the light breathes after it is turned on. `size` is the track height (px). |

```tsx
import {WordBeat, Thread, WhipPan} from '@/blocks';

<AbsoluteFill><WordBeat frame={frame} at={0} palette={palette} fonts={fonts} size={300} words={['STACK', 'SHIFT', 'SHIP']} punctuation="." fields={['#e8572a', '#f4efe4', '#1d3b2f']} /></AbsoluteFill>
```

The test is `npx tsx --test tests/blocks-kinetic.test.tsx`. Look at the same markup as the same frame, movement from frame to frame, a word per beat, the shape of the ring, whether the DOM letters are the only main character in the text field, whether there are two scenes and one axis blur in the frame in the middle of the whip pan, whether the mosaic wave flips only some cells, and the movement of the toggle knob.

## catalog {#카탈로그}

`TEXT_BLOCKS`, `LOWER_THIRD_BLOCKS`, `CARD_BLOCKS`, `KINETIC_BLOCKS` (`BlockEntry[]`) leave each file and `CATALOG` collects. The item is `{id, title, family, props, when}` and reads the list with the same studio and skill. The test is `npx tsx --test tests/blocks-text.test.tsx`. Hidden before appearance, same markup twice in same frame, stop after settling, persist without `out`, catalog id uniqueness and see listing of all blocks.
