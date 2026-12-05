# Remotion pixel equivalence measurement {#remotion-픽셀-동등성-측정}

The measurement date is 2026-10-20. The subjects were six public community example compositions that were in the repository at the time (deleted from the repository on 2026-10-21), and 30 and 90 frames of each composition were actually rendered and compared with Remotion 4.0.537 and Frameforge, respectively. To conclude, among the frames with content, there is not a single pair that exceeds PSNR 40 dB. The big difference comes not from glyph rasterization but from three layout defaults on Frameforge: The composition element's `box-sizing`, `Sequence` wrapper's flex direction and default font.

## method {#방법}

On the Remotion side, `npm init -y`, `remotion@4.0.537`, `@remotion/cli@4.0.537`, `react@19.3.0`, and `react-dom@19.3.0` were installed in the temporary directory `<scratch>/parity/remotion-project/` outside the project. The composition file copied `examples/community/compositions/` as is. `src/Root.jsx` registers six with the same ID, 1920x1080, 30 fps, and same length as `examples/community/index.jsx`, and `src/index.js` calls `registerRoot`. `"type": "commonjs"` inserted by `npm init -y` was deleted because it caused the Remotion bundler to reject the ESM entry file. There was no need for `remotion.config.ts`. The steel was created with the following command:

```
npx remotion still src/index.js <Id> ../stills/remotion-<Id>-<n>.png --frame <n> --image-format png --scale 1 --overwrite
```

Remotion renders with its own `chrome-headless-shell` (Chromium 157.0.8080.0). Frameforge launched the development server with `VIDEO_ENTRY=examples/community/index.jsx npx vite --host 127.0.0.1 --port 4400` (Vite 8.3.4), ran the installed Google Chrome 155.0.8059.85 with `--headless=new`, called `window.__FRAMEFORGE__.renderFrame(id, n)` with CDP, and took a 1920x1080, deviceScaleFactor 1 PNG with `Page.captureScreenshot`. The capture script is `<scratch>/parity/shoot.mjs`. Both renderers are from the Chrome family, but since the browser builds are different, anti-aliasing and gradient dithering cannot be expected to be the same from the start.

Frameforge refuses to render two frames of BarChart with error `Clipped text: "使用 spring 实现弹性生长" bottom 18.2px`. Because this check runs after the frame has been painted, your copy of the capture script will only log this error and take a screenshot as is. In other words, BarChart's Frameforge stills are frames that would not have been exported if it were the actual Frameforge render pipeline. (After the box-sizing correction, the truncation disappears and the guard passes. See the “Remeasurement after modification” section below.)

Comparison is made with `<scratch>/parity/compare.py`. ffmpeg 7.1.1 did not accept `-lavfi "psnr;ssim"` as is (two filters cannot share one input), so it was changed to `[0]split[a0][a1];[1]split[b0][b1];[a0][b0]psnr;[a1][b1]ssim`. The exact match rate was calculated as `np.mean(np.all(a == b, axis=-1))` using numpy. Edge concentration is the ratio of pixels larger than 40 in size to the edges by applying Sobel to the luminance of the Remotion frame, expanding them by 2 px, and then fitting them among other pixels. If this value is high, it means that the difference is concentrated in the outline of the letters, and if it is low, it means that the large area outside the outline is different. The difference image was saved by amplifying the `blend=all_mode=difference` result by 8 times (`lutrgb=val*8`).

## result {#결과}

The stills are at `<scratch>/parity/stills/remotion-<Id>-<n>.png` and `<scratch>/parity/stills/frameforge-<Id>-<n>.png`, and the difference image is at `<scratch>/parity/diffs/diff-<Id>-<n>.png`. The original figure is in `<scratch>/parity/results.txt`.

| composition | frame | PSNR (dB) | SSIM | exact match rate | edge concentration | Judgment |
|---|---|---|---|---|---|---|
| Typewriter | 30 | 25.76 | 0.9813 | 0.9865 | 0.858 | Layout is the same, center-aligned text is pushed out due to difference in glyph width |
| Typewriter | 90 | 25.56 | 0.9804 | 0.9857 | 0.854 | Same as above |
| FadeInFadeOut | 30 | 19.58 | 0.9724 | 0.9843 | 0.468 | Different layout, title horizontal position |
| FadeInFadeOut | 90 | infinity | 1.0000 | 1.0000 | Not applicable | Empty frame, both renderers match |
| BarChart | 30 | 16.09 | 0.8921 | 0.7174 | 0.106 | Layout is different, charts are pushed down and captions are cut off. |
| BarChart | 90 | 13.00 | 0.8293 | 0.6058 | 0.113 | Same as above |
| SpringPhysics | 30 | 18.72 | 0.9408 | 0.9158 | 0.223 | Layout is different, the entire content is moved to the bottom right by about 100 px. |
| SpringPhysics | 90 | 16.18 | 0.8924 | 0.8360 | 0.204 | Same as above |
| SlideTransition | 30 | Infinity (after compositing white background) | 1.0000 | 1.0000 | Not applicable | Empty frame, both renderers match |
| SlideTransition | 60 | 26.98 | 0.9846 | 0.9902 | 0.761 | Same layout, different default font (secondary measure) |
| SlideTransition | 90 | Infinity (after compositing white background) | 1.0000 | 1.0000 | Not applicable | Empty frame, both renderers match |
| StarrySky | 30 | 24.89 | 0.9675 | 0.5356 | 0.034 | Different star positions, different background gradient dithering, different default fonts. |
| StarrySky | 90 | 24.87 | 0.9676 | 0.5351 | 0.035 | Same as above |

SlideTransition 30 and 90 produce a transparent PNG with a Remotion of alpha 0, and the Frameforge capture is composited on a white page background, so comparing it to the original produces a PSNR of 0 dB and a consistency of 0. The values ​​in the table compare Remotion stills with `remotion-SlideTransitionOnWhite-<n>.png` composited on a white background. 60 frames is two frames out of the question, but SlideTransition doesn't draw anything at 30 and 90, so I counted one more frame with content.

All frames with content have a PSNR of less than 40 dB. The highest SlideTransition 60 degree is 27 dB. Even Typewriter and SlideTransition 60, which have the same layout, are around 26 dB because the glyph rasterization and font substitution of the two browser builds are different, and 40 dB is an unattainable standard for this combination. So the decision was made based on edge concentration and the shape of the difference image rather than PSNR. The pairs whose difference images show structures larger than the glyph outlines are FadeInFadeOut 30, BarChart 30 and 90, SpringPhysics 30 and 90, and StarrySky 30 and 90.

## Observation by composition {#컴포지션별-관찰}

**StarrySky.** The positions of the stars are not and cannot be the same. This composition does not import `random()` of Remotion but calls `Math.random()` directly. So Frameforge's operation of fitting `random` to the Remotion sequence does not apply to this row. Even among Remotions, if you render the same frame 30 twice, the results are different. The exact match rate with the second render `<scratch>/parity/stills/remotion-StarrySky-30-run2.png` is 0.9910, and in the difference image `<scratch>/parity/diffs/diff-StarrySky-remotion-run1-vs-run2-30.png` only the stars are visible and the text and background are the same. 96% of the differences from Frameforge have a channel value of 3 or less, and appear as concentric circle patterns in the difference image. This means that the dithering of radial gradient backgrounds is different in the two browsers. Titles and captions are drawn in serif in Remotion and sans-serif in Frameforge. Frameforge's `random()` equivalence has not been verified with this measurement.

The reason **SlideTransition.** 30 and 90 are empty frames is because of the composition code. Scene 1 does not prevent left extrapolation, so it is 1920 px off the right screen 60 frames ago. Scene number 2 does not appear on the screen because 90 is subtracted from the value that is already a local frame within `Sequence`. The fact that both renderers clear the same frame is evidence that the `Sequence` local frame calculations match. If you take 0, 30, 60, 90, 120, and 150 frames in Remotion, there are 600,000 contents. At 60 frames, the layout is the same, the difference is in the shape of the letters. The composition does not specify `fontFamily`, but Remotion uses the browser's default serif font, and Frameforge specifies `.frame-canvas` of `src/studio/style.css` as `Arial, "Apple SD Gothic Neo", sans-serif`.

**SpringPhysics.** The bounding box of the white element starts at (370, 301) in Remotion and (473, 401) in Frameforge. It's about (+100, +100) movement. This composition gives `padding: 100` for `AbsoluteFill`, which is 100% of size. If you check with the probe composition (`<scratch>/parity/remotion-project/src/probe.jsx`, result `<scratch>/parity/probe/probe-crop.png`) that captures the style calculated on the Remotion render page, in Remotion, all elements up to the regular `<p>` are `box-sizing: border-box`. Frameforge's `src/studio/style.css` excludes `.frame-canvas` and its children from the border-box rule, so the composition element becomes a content-box, the box grows to 2120x1280, and the center-aligned content is pushed back by 100 px. The amount of movement is a measurement and the cause is an inference from these two facts.

**BarChart.** It has the same `padding: 100` structure as SpringPhysics, and there is one more `padding: 40` in the inner chart. The start point of the white element moved from (397, 177) to (465, 237), and the end point moved from (1521, 788) to (1653, 928). As the chart is pushed down, the bottom caption goes 18.2px outside the frame, which is why the Frameforge clipping checker rejects the render. Captions are not cut off in Remotion stills. It wasn't that the guard was triggered incorrectly, but it was a correct fix for Frameforge's box-sizing defect (passed after correction). The bar height also looks different in the difference image, but it was not possible to tell through this measurement whether it was a result of the chart box size changing or the spring value being different.

**FadeInFadeOut.** 30 Frame titles are drawn starting from x 2 in Remotion and x 713 in Frameforge. The vertical position is the same. As a result of the probe, the `Sequence` wrapper of Remotion is `display: flex; flex-direction: row`. Frameforge's `Sequence` is wrapped by `AbsoluteFill` (flex-direction column) of `src/core/index.tsx`. In a column, the block children grow to the full width and `textAlign: center` sends the letters to the center, and in a row, the children shrink to the width of the content and are attached to the left. At 90 frames, both renderers have one background color. Phrases 2 and 3 are also invisible because `delay` is removed once more from the local frame.

**Typewriter.** The vertical range of the green title is the same on both pages, from 455 to 527, and the horizontal range is 638 to 1302 for Remotion and 672 to 1267 for Frameforge. Even though the same `Courier New, monospace` is specified, the character string width is different at 664 px and 595 px. It is assumed that this is the result of the replacement font for the CJK glyph being selected differently in the two browsers. 86% of the differences are near the outline of the letters, so they are not layout differences.

## Remeasurement after correction (2026-10-20, same day) {#수정-후-재측정-2026-10-20-같은-날}

After fixing the set of Frameforge defects revealed by the above measurements, I reshot only the Frameforge stills and compared them with the same Remotion stills. The fixes are `src/studio/style.css` (composition root and all elements below it to `box-sizing: border-box`, default font to browser default) and `src/core/index.tsx` (`absolute-fill` wrapper of `Sequence` to flex row `div`, same as Remotion observation, instead of `AbsoluteFill` column). All three are obtained not from the Remotion source, but from the calculated style output by the probe composition above.

| composition | frame | PSNR dB (전 → 후) | SSIM (후) | Exact match rate (after) | Remarks |
| --- | --- | --- | --- | --- | --- |
| Typewriter | 30 | 25.76 → 25.76 | 0.9813 | 0.9865 | No change. Only glyph raster differences remain. |
| FadeInFadeOut | 30 | 19.58 → 78.64 | 1.0000 | 0.9991 | Resolving layout differences. Remaining difference: 1843 pixels, all letter edges |
| BarChart | 30 | 16.09 → 35.66 | 0.9949 | 0.9764 | Resolving layout differences. The caption is cut off and the guard passes. |
| BarChart | 90 | 13.00 → 35.65 | 0.9947 | 0.9502 | Same as |
| SpringPhysics | 30 | 18.72 → 24.53 | 0.9799 | 0.9543 | Large movements are resolved. A blue circle remains about 4px to the right and bottom, and the cause cannot be found. |
| SpringPhysics | 90 | 16.18 → 23.22 | 0.9660 | 0.9171 | Same as |
| SlideTransition | 60 | 26.98 → 26.98 | 0.9846 | 0.9902 | No change. Differences in default serif raster between two browsers |
| StarrySky | 30 | 24.89 → 24.93 | 0.9679 | 0.5359 | No change. Composition uses `Math.random()` so matching is impossible |

The only pair that exceeds 40 dB is FadeInFadeOut 30. For all others, the upper limit is determined by the character raster differences between the two browser builds (Remotion's Chromium 157 headless shell and system Chrome 155). Even if the same letter is drawn in the same spot, it stops at about 26 dB. The only layout difference remains is 4px from SpringPhysics.

## limit {#한계}

Only two frames (SlideTransition is three frames) were counted in each composition. The animation timing and easing between these frames was not checked. Transparency was not compared. Frameforge captures are composited onto a white page, so they cannot be directly matched to Remotion's alpha output. BarChart's Frameforge stills were taken to bypass clipping checks. StarrySky cannot be reproduced with Remotion itself because of `Math.random()`, so `random()` equivalence must be checked separately with the composition using the seed. The only basis for Remotion used in the cause analysis was the execution result and calculated style, and the Remotion implementation source was not opened.

Running Remotion was premised on the Remotion Free License for individual users. Organizations with more than three employees require a Company License to run Remotion. The Remotion package was installed only in a temporary directory outside the project and was not added to `package.json` of the project.
