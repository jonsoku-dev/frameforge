# Data·Code·Diagram Block {#데이터코드다이어그램-블록}

Block references of `src/blocks/charts.tsx`, `src/blocks/code.tsx`, and `src/blocks/diagrams.tsx`. These are all pure frame function components imported by `import {BarChart} from '@/blocks'`. Text, subtitles, and card blocks are in different files in the same folder, and the full list is in `CATALOG`(`src/blocks/catalog.ts`). An example of writing is `examples/samples/data-reel/Spot.tsx`.

## common contract {#공통-계약}

| prop | meaning |
| --- | --- |
| `frame` | The current frame passed by the scene. Blocks do not call `useCurrentFrame()` |
| `at` | Starting frame (absolute value). Nothing is drawn before that (`null`) |
| `out` | Select. It disappears from this frame. Becomes transparent for the previous 8 frames |
| `duration` | Select. Main animation length (frames). Each block has different default values (table below) |
| `fps` | Basic 30. Used only for spring calculations |
| `palette` | `{ink, paper, accent, soft}`. Color comes only from these four and their mixture. |
| `fonts` | `{display, ui}`. The font-family string returned by `googleFont()`. The number is `display` and the label is `ui`. `CodeBlock` gets `mono` more |
| `size` | Standard px. 3.5% of the short side (38 based on 1080) is the lower limit and becomes the label font size. default 38 |
| `stroke` | Line thickness. Default `size × 1.5/3.5` (38 is 16.3). The axis, connecting lines, and checks are all of this thickness. |
| `radius` | One corner radius. Default `size × 0.4` |
| `x`, `y`, `width`, `height` | Absolute position and size (px) within the parent. A block is a `position: absolute` box. |
| `id` | Select. `MotionProbe` key. Default `<block>-<at>`. Designated when two identical blocks are placed in the same `at` |
| `example` | Chart only. Default `true`, attach a sample tag pill to the top right. The letter is `lang` or one of Sample, サンプル, Example in the chart label's character system, and if you give a string, it is that letter. Turn it on only once in the work or replace it with a footnote. |
| `lang` | Chart only. `'en' \| 'ja' \| 'ko'`. Language of tag text |

All movement comes from `interpolate`, `spring`, `Easing` of `frameforge`, and lines are drawn along its length to `evolvePath`. The letters are placed in HTML outside of `<svg>` to prevent character truncation checking, and the number is `tabular-nums`. Bars and paths are reported as `MotionProbe` family `shape`, and panels and rows are reported as `card`, so `<MotionSound families={['shape', 'card']}>` receives the sound.

## Chart (`charts.tsx`) {#차트-chartstsx}

### BarChart {#barchart}

The bars grow at a lag from the baseline, the value labels rise and count together, and the target line is drawn on the left after the bars settle. If there is a target line, leave `size × 4` label space on the right.

| prop | meaning |
| --- | --- |
| `data` | `{label, value}[]` |
| `max` | Select. Axis maximum. The default is 1.1 times the maximum (including target) |
| `target` | Select. Target line value. Label `목표 N` |
| `unit` | Select. Unit after number (`만`, `%`) |
| `duration` | default 60 |

```tsx
<BarChart frame={frame} at={70} out={150} palette={palette} fonts={fonts} size={43} x={160} y={240} width={1600} height={760}
  data={[{label: '1월', value: 42}, {label: '2월', value: 51}]} target={60} unit="만" />
```

### LineChart {#linechart}

The axis is drawn first, then a line is drawn along its length, and a dot is attached to the bangs. The surface emerges with a transparency of 0.18 when the line is halfway through. There are two tick marks on the y-axis, `min`·`max`, and on the x-axis, there are labels for each point, with the last value counting up above the head.

| prop | meaning |
| --- | --- |
| `data` | `{label, value}[]` |
| `max`, `min` | Select. Default maximum × 1.1, 0 |
| `area` | Default `true` |
| `unit` | selection |
| `duration` | default 60 |

### BarChartRace {#barchartrace}

The ranking changes between snapshots. The y of each bar is interpolated between the ranks of two neighboring snapshots, the width is easing between the values, and the labels move together. `duration` Divide the total by the number of snapshots − 1. The current snapshot label is large at the bottom right.

| prop | meaning |
| --- | --- |
| `snapshots` | `{label, values: {이름: 값}}[]` |
| `top` | Select. Number of rows to show |
| `unit` | selection |
| `duration` | default 90 |

```tsx
<BarChartRace frame={frame} at={235} duration={96} palette={palette} fonts={fonts} size={43} x={160} y={240} width={1600} height={760}
  snapshots={[{label: '1월', values: {식비: 38, 교통: 22}}, {label: '2월', values: {식비: 41, 교통: 20}}]} unit="만" />
```

### Donut {#donut}

The ring made by `makePie` sweeps up to the value, and the middle number counts. `label` appears below the number.

| prop | meaning |
| --- | --- |
| `value`, `max` | Value and maximum (default 100) |
| `unit` | Default `%` |
| `label` | selection |
| `thickness` | Ring thickness. Default `size × 0.8` |
| `duration` | default 45 |

### Heatmap {#heatmap}

Grid cells pop out in row-first (`rows`) or seed order (`seeded`, `random(seed-k)`), and the transparency of the cells is value ÷ maximum. Row and column labels are optional.

| prop | meaning |
| --- | --- |
| `rows` | `number[][]` |
| `rowLabels`, `colLabels` | selection |
| `order` | `'rows'` (default) or `'seeded'` |
| `seed` | Default `'heatmap'` |
| `max` | selection |
| `duration` | Basic 60 (slots appear across the first 75%) |

### Sparkline {#sparkline}

A small line that goes inside the card. There is no axis or label, just a line drawn with a dot at the end. Default size `size × 8 × size × 2`.

| prop | meaning |
| --- | --- |
| `data` | `number[]` |
| `dot` | Default `true` |
| `duration` | default 30 |

## Code (`code.tsx`) {#코드-codetsx}

### CodeBlock {#codeblock}

Code above the ink-colored panel. A small regular expression tokenizer (also exporting `tokenize(code, lang)`) splits keywords, strings, numbers, comments, punctuation, and identifiers, with two tints: `accent` for keywords, `accent` for strings and numbers mixed with `paper`·`soft`, and comments are semitransparent. If the font is `fonts.mono`, if not, `googleFont('JetBrains Mono')`. The line height is `size × 1.5`, the padding is `size × 0.8`, so the height must be at least `줄 수 × 1.5 × size + 1.6 × size`. Long strings are not cut (cut only `scroll` and attach `data-clip="allow"`).

| prop | meaning |
| --- | --- |
| `code` | source string |
| `lang` | `'ts' \| 'js' \| 'python' \| 'json' \| 'bash' \| 'plain'`. Basic `plain` |
| `mode` | `typing`: Letters appear in `charsPerFrame` increments and the caret blinks and disappears when finished. `highlight`: In lines `highlight: [from, to]` (from 1), the accent bar sweeps down from the top and the rest darkens to 0.3. `diff`: Lines starting with `+`/`-` are pushed in from the left and right, and `ink` is tinted with a mixture of green and red. `scroll`: A window with a height of `lines` lines is lowered to `scrollTo` lines for `duration` (default 45). |
| `charsPerFrame` | Default 2. If `duration` is given, total length ÷ duration |
| `lineNumbers` | Default `true` |

```tsx
<CodeBlock frame={frame} at={445} out={525} palette={palette} fonts={{...fonts, mono}} size={38} x={160} y={300} width={1600} height={620}
  code={source} lang="ts" mode="typing" charsPerFrame={5} />
```

## Diagram (`diagrams.tsx`) {#다이어그램-diagramstsx}

### Flowchart {#flowchart}

The nodes are rounded squares (`soft` filled) or pills (`accent` filled) and pop out with springs at staggered intervals. For a connection line, the line and arrowheads are drawn as one path after both end nodes are placed.

| prop | meaning |
| --- | --- |
| `nodes` | `{id, label, shape?: 'rect' \| 'pill'}[]` |
| `edges` | Select. `[from, to][]`. The basics are in order |
| `direction` | `'row'` (default) or `'column'` |

### ProcessSteps {#processsteps}

A number circle stands above one line, a fill line runs up to the current level, and the nearest level becomes 1.3 times larger. If `active` is not present, all stages are passed in order for `duration` (default 60).

| prop | meaning |
| --- | --- |
| `steps` | `string[]` |
| `active` | Select. Current step counting from 0 |

### Timeline {#timeline}

A milestone with the date is placed above the horizontal ruler, and labels are alternately affixed up and down. The marker moves from start to finish for `duration` (default 60), with past milestones popping up.

| prop | meaning |
| --- | --- |
| `items` | `{date, label}[]` |

### Compare {#compare}

Two column tables. The lines rise at the same beat (6-frame time difference), the `boolean` box is drawn with a check (accent) or a cross mark (ink) after the line goes down, and the string box is marked with letters. `soft` stripes are laid on even rows.

| prop | meaning |
| --- | --- |
| `columns` | `[string, string]` |
| `rows` | `{label, a: boolean \| string, b: boolean \| string}[]` |

## catalog {#카탈로그}

`CHART_BLOCKS`, `CODE_BLOCKS`, `DIAGRAM_BLOCKS` are exported as `BlockEntry[]` (`id`, `title`, `family`, `props`, `when`, `sample: 'data-reel'`) and merged into `CATALOG`. `tests/blocks-data.test.tsx` catches duplicate ids and missing exports.

## known limitations {#알려진-한계}

- If the bar value is directly below the target line (within one character height), the value label overlaps the target line. Select data or increase the interval by increasing `max`.
- `CodeBlock` does not fold the line. If the length is more than 60 characters, decrease `size` to 38 or increase `width`.
- Blocks do not cut outside their box. The label may extend slightly outside the box, so place the box inside the safe area.
