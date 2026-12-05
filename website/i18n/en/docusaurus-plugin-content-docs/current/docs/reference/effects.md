# Color correction and film effects {#색-보정과-필름-효과}

These are effects added to the canvas effect chain (`effects` array). All are taken from `frameforge` and operate on 2D `ImageData`. Same frame and same arguments give the same pixels.

## Component that receives the effect {#효과를-받는-컴포넌트}

There are four components that receive `effects?: EffectsProp`.

| component | what to draw |
| --- | --- |
| `<Solid width height color?>` | One color canvas. If you remove `color`, it becomes a transparent canvas and can be used as an overlay. |
| `<CanvasImage src>` | still image |
| `<AnimatedImage src>` | GIF, APNG, WebP animation |
| `<HtmlInCanvas width height>` | Child HTML to Canvas |
| `<Generative system seed>` | Generative background (`docs/reference/generative.md`) |

`<Video>` has no effect. Effects are applied in array order, and items given `{disabled: true}` are skipped.

To place an effect on text or the DOM, place transparency `Solid` on top. Vignettes and grains work as overlays because they write alpha even to pixels with an alpha of 0.

```tsx
<Solid width={1920} height={1080} effects={[vignetteEffect({amount: 0.55, softness: 0.6}), grainEffect({seed: 'card', frame: Math.min(frame, HOLD), amount: 0.1, size: 2})]} style={{position: 'absolute', left: 0, top: 0}} />
```

## colorCorrectionEffect(params) {#colorcorrectioneffectparams}

The default is all equality. Exposure and color temperature are calculated from the linear light amount, and the rest is calculated from the display value (0..1).

| factor | range | basic | meaning |
| --- | --- | --- | --- |
| `exposure` | -5..5 | 0 | Stop. +1 doubles the linear light intensity |
| `temperature` | -1..1 | 0 | Negative cool, positive warm (R up, B down, up to 25%) |
| `tint` | -1..1 | 0 | Negative green, positive magenta |
| `contrast` | 0..4 | 1 | `pivot` Multiplier of perimeter |
| `pivot` | 0..1 | 0.5 | center of contrast |
| `saturation` | 0..4 | 1 | saturation scale |
| `vibrance` | -1..1 | 0 | Increase low saturation colors more |
| `blacks`, `shadows`, `highlights`, `whites` | -1..1 | 0 | Lifting of the realm of four people. One unit is up to 1/4 |

Exports the pure functions `correctPixel(r, g, b, params)` (byte in, byte out), `applyCorrection(pixels, params)`, `validateCorrection(params)`, `srgbToLinear`, `linearToSrgb`, `NEUTRAL_CORRECTION`.

## parseCubeLut(text), lutEffect({lut, intensity}) {#parsecubeluttext-luteffectlut-intensity}

Read 3D `.cube` file. You get `TITLE`, `LUT_3D_SIZE`, `DOMAIN_MIN`, `DOMAIN_MAX`, `#` comments, and `size³` lines (the ones that turn red the fastest). A file with a line number that does not match the 1D LUT is an error. The result `CubeLut` becomes `{title, size, domainMin, domainMax, data: Float32Array, key}`, and `key` is a stable identifier used in the effect key.

`lutEffect({lut, intensity = 1})` is found by trilinear interpolation and mixed by `intensity`(0..1). Exports `sampleLut(lut, r, g, b)` (0..1 input) and `applyLut(pixels, {lut, intensity})`. `.cube` The text is parsed only once at the top of the module, either as a string constant or read as a raw import in the bundler. Do not `fetch` or parse each frame.

## lightLeakEffect({seed, progress, hueShift, intensity, colors}) {#lightleakeffectseed-progress-hueshift-intensity-colors}

Procedural light leak. `seed` defines 2–4 warm (color 8–48 degrees + `hueShift`) radial gradients that sweep across for `progress` 0..1, appearing and disappearing with the `sin(π·progress)` envelope. `progress` Nothing is drawn at 0 and 1. If you mix it with `screen` on top of the sauce and put it on transparent `Solid`, only alpha light lumps remain, which can be used for scene seams. If you give `colors` a list of `#rgb`/`#rrggbb` colors, you use those colors in each chunk instead of warm colors, so it stays within the four colors of the work (`colors: [accent, soft]`). Any other notation is an error. Light leaks are used briefly (about 20 frames per scene). The glow of the letters is handled by `<Glow>` (`docs/reference/generative.md` post-processing effect). Geometry is exported separately as `lightLeakBlobs(params) → {x, y, r, hue, alpha, color?}[]` (unit coordinate).

## vignetteEffect({amount, softness, roundness}) {#vignetteeffectamount-softness-roundness}

Darken the edges. `amount` 0..1 (darkness of edges, default 0.5), `softness` 0..1 (0 for sharp edges, 1 for starting from center, default 0.5), `roundness` 0..1 (1 circle, 0 square, default 1). Opaque pixels become dark, and transparent pixels are written with black and alpha. Exports `vignetteAlpha(nx, ny, params)` (−1..1 normal coordinates) and `applyVignette(pixels, params)`.

## grainEffect({seed, frame, amount, size}) {#graineffectseed-frame-amount-size}

Monochromatic film grain. Every `(seed, frame)`, a new 256×256 tile is created with `random` and repeated on the canvas, so the same `(seed, frame)` is the same grain, and different frames are different grains. `amount` 0..1 (default 0.2), `size` 1 or more pixels (default 1). Since the grain changes from frame to frame, it is captured as movement in frame-check. The basic principle of end lockup is to keep the grain moving and alive. Only when the last frame needs to be fixed, such as in a loop work, do it with `frame: Math.min(frame, HOLD)`. Exports `grainTile(seed, frame)`, `applyGrain(pixels, params)`, and `GRAIN_TILE`.

## Pure functions and tests {#순수-함수와-테스트}

Since the pixel function operates on `{data: Uint8ClampedArray, width, height}`(`Pixels`), it is checked on the node without a canvas. `tests/effects.test.tsx` measures identity, double exposure, 2-point LUT (`tests/fixtures/effects/identity-2.cube`), light leak end points, vignette edges, and grain crystallinity.

## performance {#성능}

All effects run on a per-pixel basis using JavaScript. Since one color correction at 1920×1080 takes several tens of milliseconds, up to two or three effects are used on one canvas per scene and grouped into one transparent `Solid` on the text.
