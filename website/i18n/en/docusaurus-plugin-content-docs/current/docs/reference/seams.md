# Seams {#이음새seams}

The video, which moves separately for each scene, looks like a slide as the eye's inertia is interrupted at each cut. The seam is a library and inspection that treats the cut as a single movement divided between two scenes. The full rules (vector law, flow, blur, movement amount) are in `skills/frameforge-best-practices/references/seams.md`, and this document contains the API and inspection commands.

## Library `src/packages/seams.tsx` {#라이브러리-srcpackagesseamstsx}

`import {Seam, cutTheCurve, zoomThrough, inverseZoom, waterfallCut, rackFocus, waterfallEntry, nudge} from 'frameforge'`. They are all pure functions of the frame.

- Type: `SeamAxis = 'x' | 'y' | 'z'`, `SeamVector = {axis, direction: 1 | -1}`, `SeamSide = {transform, opacity, filter, value}` (`value` is px offset for x·y, and scale for z), `SeamStyles = SeamVector & {cut, exit, entry}`.
- Common options `SeamOptions`: `frame`, `at` (seam start frame), `duration` (full length, cut is `at + duration / 2`), `axis` (default `'x'`), `direction` (default `-1`, left), `travel` (default frame 12% of the side, z is 0.12), `subject`(`'text'` blur 10 px, `'surface'` 18 px, default surface), `width`/`height`(default 1920×1080).
- `cutTheCurve(o)`: The outgoing wrapper is pushed by `travel` with power-4 ease-in, and the incoming wrapper arrives from the other side in the same direction with power-4 ease-out. The last step and the first step of the cut frame are the same.
- `zoomThrough(o)`: z, both sides increase (outgoing side 1→1.12, incoming side 0.88→1). `inverseZoom(o)`: Both sides become smaller. In the cut, the stage color shows through with an opacity of 0.35.
- `waterfallCut({..., words, stagger = 2})`: `SeamStyles[]` per word. The entire line shares one `cutTheCurve` offset, so word spacing remains the same, word i fades out and disappears `stagger` frames later, and new words become clearer in the same order. If the length of one side `duration / 2 - (words - 1) * stagger` is less than 0, it is an error.
- `rackFocus(o)`: 3% drift on the same axis + maximum blur in the cut.
- `waterfallEntry({frame, at, index, weight = 1, stagger = 3, height = 1080})` → `{progress, y, opacity, transform}`: Climbs 12% of the height from below, with back and heavier items being slower (length `14 + 2·index + 6·(weight − 1)`).
- `nudge({frame, at, duration, from, to})` → number: Three sections of slow-fast-slow with time 10/65/25 and distance 6/79/15, with no interruption in speed.
- `<Seam at duration technique axis direction travel subject id from to fromBackground toBackground>`: Draw `from` before the cut and `to` from the cut in one absolute wrapper (blur only in the wrapper). If you give the background color of each scene to `fromBackground`/`toBackground`, the color is painted outside the frame by the distance traveled (z is 12% of the side) so that the stage color does not appear as a border, and the value of the wrapper is set to `family="camera"`. Report with probes (`<id>-out`, `<id>-in`, axis `x`\|`y`\|`scale`). `technique` is `cutTheCurve` (default) \| `zoomThrough` \| `inverseZoom` \| `rackFocus`. `data-clip="allow"` is added only while the wrapper is moving, so safe area auditing is suspended, and character checking is applied as is in the stationary state. Add the next `<Seam>` to `to` and connect it.

## Inspection `scripts/seam-check.mjs` {#검사-scriptsseam-checkmjs}

```sh
npm run seam-check -- renders/samples/<slug>.mp4.motion.json --prompt examples/samples/<slug>/prompt.md
npm run seam-check -- renders/x.mp4.motion.json --scenes 90,240,390 [--window 12] [--width 1920] [--height 1080] [--json]
```

- The input is `<output>.motion.json`(`{composition, fps, from, to, samples, sounds}`) that the render uses next to MP4. `--frames` Do not use contact sheets.
- Boundary (cut frame): If `--scenes` is present, its value is found. If `--prompt` is present, the first `a-b` range of each table row is read from the scene table to estimate the start frame of the remaining rows excluding the first row. If neither is present, the frame in which two or more probe key sets change is estimated. The final still section is placed in the last scene row (if left separately, it becomes a border where nothing moves).
- For each boundary, measure the outgoing vector (`window` frame before the cut, default 12) and the incoming vector (`window` frame from the cut). Values ​​are normalized to the frame rate (x/width, y/height, scale as is), differences are calculated for each probe key, and the axis is \|Δ\| The axis with the largest sum, the direction is the sign of the Δ sum of that axis, and the velocity is the average per frame of that axis \|Δ\|. If there is even one `camera` family probe in the window, only that is visible.
- The boundary is only measured and gives an error if there is a `camera` family probe (the one reported by `<Seam>`) in both windows. If even one of them is missing, only warning `seam_unmeasured` is issued containing the vector shown by the other family probe. Works that do not use `<Seam>` (wipe, hard cut) only receive a warning and do not fail, with exit codes 0 and `PASS with n warning(s)`.
- Codes and criteria: `seam_axis_swap` (different axis), `seam_mirrored_vector` (same axis, opposite sign; z is push↔pull), `seam_dead_beat` (speed on either side less than 0.0015/frame: stop before cut or start from stop after cut), `seam_speed_mismatch` (both move, but incoming/outgoing speeds are 0.5–2 out; the last step on the outgoing side of a perfect mirror (the step to the cut frame) is missing in the sample, so it reads about 1.4), `seam_pingpong` (two successive seams measured are on the same axis and opposite sides), and `seam_no_motion_data` (no probe on one side at all, warning).
- Borders outside the render range are skipped and listed (`--frame-range` partial renders only check seams within them). If there is an error, the exit code is 1, `--json` is replaced by `{boundaries, skipped, current, vectors, findings}`, and there is a `fix` sentence for each finding.
- Test fixtures `tests/fixtures/seams/clean.motion.json` (passed), `mirrored.motion.json` (`seam_mirrored_vector`). Pure functions `seamVector`, `checkSeams`, `parseScenes`, and `inferBoundaries` have type `scripts/seam-check.d.mts` and are called directly by the test.

## sample {#샘플}

`examples/samples/seam-reel` (Virtual brand waterway, 30 seconds): Write cutTheCurve, zoomThrough, waterfallCut, inverseZoom, and rackFocus one by one on cuts 90·240·390·540·690, with `nudge` in the card row, `waterfallEntry` in the title, a coin crossing the first seam, and a stop before the name. The scene table of `prompt.md` is the boundary of the prosecutor.
