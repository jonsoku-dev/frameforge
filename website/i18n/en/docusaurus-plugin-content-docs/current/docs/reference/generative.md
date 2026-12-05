# Generative backgrounds, shaders, post-processing effects, and green annotations {#생성형-배경-셰이더-후처리-이펙트-그린-주석}

`frameforge` exports `<Generative>` and nine systems, WebGL shader `<Shader>` and seven presets, five DOM post-processing effects, and annotation components such as `<Highlight>` that look like they were hand-drawn on letters. Both are pure functions of frame and seed. There is no accumulated state between frames, and the same frame and seed give the same pixel.

## philosophy stage {#철학-단계}

Before choosing a system, write a short declaration at the top of `prompt.md`. What the background represents (one sentence), what the rules are (seed and function of time, four colors, not competing with letters), what it rejects (dust particles, pasted icons, stock images, effects that cover the last letter). The declaration sets the system and arguments, and exposes two of the arguments as work variables. Example: `examples/samples/generative-ident/prompt.md`.

## `<Generative>` {#generative}

```tsx
<Generative system="aurora" seed="mulgyeol" width={1920} height={1080} fit="fill" palette={{ink, paper, accent, soft}} params={{bands: 4, speed: 0.06}} effects={[...]} />
```

| prop | meaning |
| --- | --- |
| `system` | system id string or system object |
| `seed` | String or number. Same seed, same picture |
| `width`, `height` | Canvas logical size (px). Scale to `pixelDensity` |
| `palette` | The four colors of the work `{ink, paper, accent, soft}`. It is required and there is no default color. Write it as `#rgb` or `#rrggbb`. The gradient's alpha and voronoi's cell color read only hexadecimal colors, and other notations are drawn without alpha or appear black. |
| `params` | Numeric arguments to the system schema. Missing values are default values, values outside the range are truncated. |
| `fit` | How to place a unit square on a canvas. `cover` (default, long side square), `contain` (short side), `fill` (stretch to full square) |
| `effects` | Effect chain to apply after drawing (`docs/reference/effects.md`) |

Time `t` is `useCurrentFrame() / fps` seconds. If you put it in `<Sequence from>`, it starts from 0 seconds of the scene. The canvas is drawn in the same way as `Solid` (`paintCanvas` within `useLayoutEffect`), so it matches headless Chrome capture and does not use the browser clock.


## `<Shader>` {#shader}

Photo-like textures (macro, liquid, tunnel, grain) are created from shader presets, not stock images. For each frame, one fragment shader that covers the entire screen is drawn using WebGL2.

```tsx
import {Shader, shaders} from 'frameforge';
<Shader frag={shaders.iris} width={1920} height={1080} palette={{ink, paper, accent, soft}} seed="<slug>" uniforms={{u_dilate: open}} />
```

| prop | meaning |
| --- | --- |
| `frag` | GLSL ES 3.00 fragment source. `#version` If there is no line, a heading is added. Default uniform, user uniform not directly declared by source, `out vec4 fragColor`, helpers `hash(cell)`, `vnoise(p)`, `fbm(p)`, `centred()` (short edge -0.5..0.5) |
| `uniforms` | `float` for numbers, `vec2–vec4` for arrays of length 2–4, and 0..1 `vec3` for strings `#rgb`/`#rrggbb` |
| `palette` | Fill `u_ink`, `u_paper`, `u_accent`, `u_soft`(vec3) |
| `seed` | `u_seed`(0..1). Same seed, same picture |
| `width`, `height`, `pixelDensity` | Canvas logical size and scale |

The default uniforms are `u_time` (second, `useCurrentFrame() / fps`), `u_frame`, `u_resolution` (drawing buffer px), and `u_seed`. Since the canvas is created with `preserveDrawingBuffer`, the frame is drawn within `useLayoutEffect`, and it ends with `gl.finish()`, the screen captured by the renderer is a picture of that frame. The first frame is held at `delayRender` until the context is created and drawn once. A compilation error causes the frame to fail with `<Shader> fragment shader failed to compile: ERROR: 0:<사용자 소스의 줄>: ...`. A hash is an integer hash. `fract(sin(...))` Hash is not used as the results are different for each GPU.

| preset | picture | additional uniforms |
| --- | --- | --- |
| `iris` | Radial iris fibers around the breathing pupil, dark border, single wet highlight | `u_dilate` 0..1 |
| `tunnel` | Curved camera tunnel. A striped wall approaches and the far end disappears into ink. | `u_speed` (default 1) |
| `liquid` | Domain distortion fbm marbling and fine paper grain | `u_flow` (default 1) |
| `grainField` | Halftone dots on paper and film grain that changes from frame to frame. | `u_cell` Point spacing px (default 10) |
| `gradientMesh` | Mesh gradient of four colored dots floating around the seed ellipse, fine grain preventing banding. | None |
| `streaks` | Three layers of beam stripes extending from the center, bright head and center glow | `u_speed` (default 1) |
| `cubeField` | Isometric cube pillars. The seed height rises in waves spreading from the center every beat. | `u_beat` beat length seconds (default 0.5), `u_cells` (default 10) |
| `planet` | A planet receiving light. Sunlight reflections from the ocean, seed continents and polar ice, flowing clouds, the boundary between day and night and warm twilight, night city lights (`u_accent`, warm white if not present), atmospheric rims and halos, and star fields. The sea and land are real colors | Add `u_spin` radians per second (default 0.12), `u_light` sun direction vec3, `u_zoom` radius (short edge ratio, default 0.36), `u_center` vec2, `u_tilt` axis tilt. |
| `sun` | Starburst. Boiling rice grain patterns (warri cells), sunspots, main rays, stem corona, horizontal flares and ghosts. The colors are paper (hot), soft, accent (edge), and without a palette, the actual sun color. | `u_zoom` (default 0.26), `u_center` vec2, `u_flare` flare intensity (default 1) |
| `sliced` | Ray Marching SDF protagonist. `u_shape` 0 bust (cranium, face, nose, eyelids, lips, ears, neck, shoulders), 1 (2,3) torus knot, 2 breathing mass. `u_style` 0 shine (soft body, accent rim, paper reflection), 1 scan line (horizontal contours that glow along the shape, inner accent light), 2 wireframe (contours and meridians). need a palette | `u_orbit` Camera horizontal angle in radians (moves in frame), `u_mix` 0..1 Swipe from top to bottom to change to glossy and border glow, `u_zoom` (default 1), `u_slices` Lines per unit (default 15) |
| `orbits` | Light orbits around a sphere. Each tilted ring has a light head, leaving an accent tail, and the back half passes behind the sphere. The sphere has an accent border and halo. need a palette | `u_rings` 1..8 (default 6), `u_speed` (default 1), `u_zoom` (default 1) |

All presets are pure functions of `u_time`, `u_seed`, and uniform. Test (`tests/generative.test.tsx`) compiles all eleven presets in headless Chrome, renders 30 frames twice and checks whether all frames are the same byte-for-byte.

The protagonist presets (`planet`, `sun`, `sliced`, `orbits`) draw a 3D protagonist illuminated without assets. Write it as one main character in a video and have it appear again in each scene. `sliced` receives the camera angle from the frame, so it rotates like `u_orbit: frame * 0.01`, and at the moment when the scan line head changes to a glossy bust, `u_mix` is interpolated from 0 to 1. A `sliced` 30-frame render at 1920×1080 took about 5 seconds (headless Chrome on this Mac, including startup).

## Post-processing effects {#후처리-이펙트}

Wraps text or layers in a DOM scene. Since the child is drawn only once (no copies), the auditor reads the text once. The moving value is received as `frame`.

| component | What to do |
| --- | --- |
| `<Glow radius intensity color>` | Bloom spreads in three layers of drop-shadow (radius 1×, 2.5×, 6×) following the shape of the child. If you move `intensity` 0..1 to the frame, it will pulsate. `glowFilter` gives the filter string |
| `<ChromaticShift amount angle>` | SVG filter moves the red and blue channels in the `angle` direction by `amount` px (`chromaticOffsets`). |
| `<Scanlines density opacity roll frame>` | One dark scan line every `density` px, flowing at `roll` px every frame. |
| `<VhsGlitch seed amount frame>` | Seed turbulent displacement pushes the horizontal bands aside, smears the red, and passes through the noise bands during the burst. The burst is determined by the seed in units of three frames, and a weak shake remains between them (`vhsGlitch`) |
| `<Extrude depth color angle shadow>` | Extruded 3D letters and soft shadows (`extrudeShadow`) at `depth` px depth in `text-shadow` layers at 1px spacing. |

## system {#시스템}

All systems are contained in `GENERATIVE_SYSTEMS` and have the shape `{id, title, schema, geometry, paint}`. Each item in `schema` is in the shape of a variable (`{key, label, type: 'number', default, min, max, step}`) in the studio adjustment tab, so it can be expanded to `variables`. `geometry(seed, params, t)` returns a shape with unit coordinates (0..1) without a canvas, and `paint` draws it. Exports `clampParams(system, params)`, `getGenerativeSystem(id)`, `fitBox(fit, w, h)`, and `paintGenerative(ctx, system, {...})`.

| id | geometric function | Arguments (default) | picture |
| --- | --- | --- | --- |
| `flowField` | `flowFieldLines(seed, params, t) → number[][]` | lines 140, steps 90, stepLength 0.006, scale 2.4, grow 4 s, strokeWidth 0.0025 | A streamline whose direction is determined by `noise2D`. Calculate and note the entire line once for each seed, and draw the front part as much as `t/grow`. |
| `particles` | `particleDiscs → {x, y, r, alpha}[]` | count 24, size 0.045, orbit 0.12, speed 0.6, pulse 0.4 | A large circle in a closed orbit around a center determined by the seed. It's not dust, it's a shape (default radius 4.5%) |
| `starfield` | `starfieldDiscs` | layers 3, density 60, speed 0.03, size 0.006, twinkle 0.8 | Parallax movement at different speeds for each floor, `noise3D` twinkling. There are many small dots, so only for scenes without text. |
| `meshGradient` | `meshGradientBlobs → {x, y, r, tone}[]` | blobs 4(3–5), radius 0.55, drift 0.12, speed 0.05 | A radial mass of accent·soft·paper slowly floats above the ink. The only gradient spot in the work |
| `halftone` | `halftoneDots → {x, y, r}[]` | cell 0.04, scale 2.5, speed 0.25, maxRadius 0.5 | `noise3D(x, y, t)` determines the radius of a grid point. |
| `ripples` | `rippleRings → {x, y, r, alpha}[]` | sources 3, rings 8, spacing 0.06, speed 0.08, strokeWidth 0.003 | Concentric circles radiating from the seed origin. Where there is overlap, alpha is added to create an interference pattern. |
| `voronoi` | `voronoiSites → {x, y, tone}[]` | cells 18, drift 0.04, speed 0.05, resolution 0.2 | A Voronoi cell in a slowly floating spot. On a small canvas with a magnification of `resolution`, calculate O(cells) for each pixel and then zoom in. |
| `noiseLines` | `noiseLinePaths → number[][]` | lines 28, amplitude 0.05, scale 1.8, speed 0.2, radial 0/1, strokeWidth 0.002 | `noise3D` pushes horizontal (or radial) lines |
| `aurora` | `auroraBands → {base, height, edge, tone}[]` | bands 4, amplitude 0.08, scale 1.2, speed 0.06, height 0.2 | The upper line is sine+noise, and the lower line is a band shaken by separate noise. Since the top line → bottom line gradient is painted on the vertical piece for each specimen, the fading line follows two curves and is not broken by a straight line. I only use accent/soft |

Unit: The length factor is the ratio of the long side of the box `fit` (based on 1920 px for 1920×1080 `fill`). Speed ​​is revolutions or noise movement per second.

## Exposure as a work variable {#작품-변수로-노출하기}

```tsx
export const variables = [
  {key: 'auroraSeed', type: 'string', label: '오로라 시드', default: 'mulgyeol', maxLength: 24, group: '배경'},
  ...aurora.schema.filter(e => e.key === 'bands' || e.key === 'speed').map(e => ({...e, key: `aurora${e.key[0].toUpperCase()}${e.key.slice(1)}`, group: '배경'})),
];
// entry.tsx: <Composition ... variables={variables} />; Spot은 props로 받는다.
```

## determinism rule {#결정성-규칙}

- Geometry is a closed function of `(seed, t)`. In systems that require integration (flowField), the entire system is calculated once for each seed and memorized, and only the first part that fits the frame is used. `requestAnimationFrame`, cumulative variables, and random number seeds for each frame are not used.
- For noise that changes over time, fix the seed as `noise3D(seed, x, y, t)` and enter `t` as the coordinates. Seed strings that are different for each frame stack the permutation table endlessly.
- `tests/generative.test.tsx` checks if the geometry of all systems is deterministic to `(seed, t)`, differs in `t` from other seeds, the registry id is unique, and the arguments are schema truncated.

## green tin {#그린-주석}

`<Highlight>`, `<Encircle>` (`Circle` is a geometric component, so the names are different), `<Underline>`, `<StrikeThrough>`, `<Box>`, `<Bracket side>`. Everyone receives the same props.

| prop | meaning |
| --- | --- |
| `progress` | 0..1. The ratio at which the line is drawn. If 0, do not draw SVG |
| `color` | Line color (default `currentColor`) |
| `strokeWidth` | Screen pixels (unscaled lines). `Highlight`% of box height (default 85) |
| `seed` | Seed of Roughness Offset |
| `roughness` | 0..1. If 0 is a straight line, if it is 1, up to 6% of the box shakes at each point. |
| `padding` | Pixels outside the text box (default 6; `Highlight` is 0) |

It doesn't measure the DOM. Since the child is wrapped in a `inline-block` span and the `viewBox="0 0 100 100"` `preserveAspectRatio="none"` SVG is placed absolutely on top of it, the path is a percent coordinate. Lines are drawn as `progress` with `pathLength={1}` and `strokeDasharray`. `Highlight` is drawn behind the letters `z-index: -1`, and the rest are drawn on top (the enclosing span is `isolation: isolate`, so it does not go behind the scene background). Because we export the path function `annotationPath(kind, seed, roughness)`, the test examines the path without markup.

```tsx
<Highlight progress={span(frame, 192, 22)} color={accent} seed="form" strokeWidth={70}><Glyphs text="형태" ... /></Highlight>
<Encircle progress={span(frame, 280, 26)} color={accent} seed="big" roughness={0.7} strokeWidth={10} padding={26}>큰 물결로</Encircle>
```

When annotation progress is reported as `<MotionProbe family="text" axis="progress">`, `MotionSound role="appear"` is followed by a pen sound.
