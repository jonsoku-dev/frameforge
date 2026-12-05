# 3D Pipeline {#3d-파이프라인}

Frameforge's 3D is a file pipeline with no sockets or servers. The script reads the specification file next to the work, writes the results under `public/assets/generated/<slug>/`, and the component plays the file using the frame function. There are three entrances.

| need | specifications | command | result | component |
| --- | --- | --- | --- | --- |
| Shot rendered with Blender | `examples/samples/<slug>/3d.json` | `npm run blender -- examples/samples/<slug>/3d.json [--shot hero] [--frames 0-9] [--force]` | `public/assets/generated/<slug>/3d/<shot>/0000.png …` + `manifest.json` | `<ImageSequence>` |
| CC0 model·HDRI·texture | `examples/samples/<slug>/models.json` | `npm run models -- examples/samples/<slug>/models.json [--force]` | `public/assets/generated/<slug>/models/…` + next to `models.lock.json` | `<Model>` or `subject.src` / `light.hdri` in 3d.json |
| Real-time 3D in your browser | None | None | None | `<ThreeCanvas>` + `<Model>` `<Turntable>` `<StudioLights>` |

Requires Blender 4.2 or higher (`blender` in PATH or `BLENDER_PATH`). Verified with 5.2 LTS. If not, `npm run blender` stops at `Blender not found`, and if there is already a rendered PNG, it is used as is. Poly Haven API does not require a key.

Select the EEVEE identifier (`BLENDER_EEVEE_NEXT`) of Blender 4.x and the identifier of later versions when running. Materials and worlds explicitly enable node usage. The field-based builtin mesh requires the ability to import the `openvdb` or distribution's `pyopenvdb` module from Blender's Python environment. It only tries the second name when the first module itself is not present, and does not hide missing internal dependencies or ABI errors. The mere presence of the OpenVDB shared library on a system is not evidence of Python bindings being installed. Python errors are reported with nonzero termination and traceback, and frame creation and overall shot verification are separately checked.

## 3d.json {#3djson}

```json
{"slug": "turntable-spot", "shots": [{
  "name": "hero", "frames": 150, "fps": 30, "width": 1920, "height": 1080, "seed": 7,
  "engine": "eevee", "samples": 32, "transparent": true,
  "camera": {"preset": "turntable", "radius": 13, "height": 3.5, "fov": 40, "from": 0, "to": 360},
  "subject": {"kind": "primitive", "primitive": "torus", "scale": 1.15, "rotation": [90, 0, 0]},
  "material": {"base": "#C8553D", "metallic": 0, "roughness": 0.28, "emission": 0},
  "light": {"preset": "studio", "strength": 1},
  "background": "transparent", "shadowCatcher": true
}]}
```

| field | value | meaning |
| --- | --- | --- |
| `name` | Lowercase letters, numbers, dashes | Output folder name `3d/<name>/` |
| `frames`, `fps`, `width`, `height` | positive integer | Sequence length and size. If you set it at the same fps as the work, one frame is one file. |
| `seed` | integer | Cycles sample seed. default 0 |
| `engine` | `eevee`(default) / `cycles` | EEVEE takes about 1 second per frame at 1080p (32 samples, M series Mac). Cycles runs on CPU and is much slower |
| `samples` | integer, default 32 | EEVEE의 `taa_render_samples`, Cycles의 `samples` |
| `transparent` | bullion | The film is written in RGBA. Same as `background: "transparent"` |
| `camera.ease`, `radiusTo`, `heightTo`, `target` | `linear`(default)·`inout`·`out`, number | Below “Camera Movement” |
| `camera.preset` | `turntable` / `orbit` / `dolly` / `static` | The turntable rotates once for `frames` (the last frame stops just before the first frame, so there is no overlap in the loop). Orbit is `from`°→`to`° (default 0→360). The dolly has radius `from`→`to` at angle 0° (if not, it stays at `radius`). static is angle `from`° (default 0) |
| `camera.radius`, `height`, `fov` | numbers | Distance and height from the center of the subject (unit m), horizontal angle of view (degrees). Angle 0° is in front of the subject (-Y), counterclockwise when viewed from above. |
| `subject.kind` | `builtin` / `primitive` / `glb` / `script` | Subject section below |
| `look`, `sweep`, `bloom`, `dof` | Below “Hero Look” | When you write a look, `material` is filled with the look default value (`accent` `trim` `lines` `width` `glow` `ior` `scroll`) |
| `subject.scale`, `rotation` | numbers, \[x, y, z\] degrees | One side/radius of a basic shape is 1 (diameter 2) |
| `material` | `base` #rrggbb, `metallic` 0–1, `roughness` 0–1, `emission` ≥ 0 | Principled BSDF. `base` is written as sRGB and the script converts it to linear. glb is overwritten only when `material` is written. |
| `light.preset` | `studio`(default) / `sunset` / `hdri` | studio uses three key, fill, and rim surface light sources, sunset uses a low warm sun and sky blue surface light source, and hdri uses .hdr of `light.hdri` as the environment. All light sources are aimed at the center of the subject |
| `light.strength` | number, default 1 | Multiplier for all presets |
| `background` | `#rrggbb` or `transparent` | The color the camera sees. The lighting is provided by a preset (HDRI if hdri), and only camera rays see this color. |
| `shadowCatcher` | bullion | Place a plate on the floor of the subject that leaves only a shadow. Cycles has its own shadow catcher, EEVEE has contact shadows created by Ambient Occlusion nodes (up to 80% alpha) |

The path is based on two criteria. `subject.src` and `light.hdri` are based on `public/assets/generated/<slug>/` (the path written by `npm run models` like `models/vase/vase.gltf`), and `subject.script` is standard next to 3d.json.

### subject {#피사체}

- `builtin`: Hero Messi. `head` is the default CC0 scanned classic bust. When `blender.py` first writes, it receives it once as `scripts/assets/scans/models.json` and places it in `public/assets/generated/frameforge-scans/`, and all works use it together (`scans/models.lock.json` fixes id and md5). No matter what look you apply, the normal map of the scan is maintained. If you are offline or `subject.scan: false`, a sculpted bust (eyelids, sculpted iris, lips, short curly hair growing from the skin, and a wheel base) appears instead, and write down whether `subject` in `manifest.json` is `scan` or `builtin`. The others are `bottle` (a serum bottle with a gold cap. It is a hollow glass shell that goes up the outside wall, over the opening, and down inward, with the bottom three times the thickness of the wall. `subject.liquid: {"fill": 0..1, "colour": "#rrggbb"}` fills the liquid inside), `gem` (round brilliant cut), `knot` ((2, 3) torus knot with a round triangular cross section twisted three times), `plush` (soft mascot with ears and black glossy eyes). For head and plush, the sign distance field (mixing chunks with smooth min) written with numpy is sampled on a voxel grid, written with OpenVDB, meshed with Blender's Volume to Mesh, then refined and subdivided. `subject.detail`(64–512, default 256) is the number of voxels on the long side. There are no random numbers, so the same specifications are the same mesh. Each part has a role: `body` receives the look, `trim` (cap) receives `material.trim` metal, `eye` receives black gloss, and `plinth` (base) receives black stone. If there is no look, it is `glossy`.
- `primitive`: `cube` `sphere` `torus` `monkey` `cylinder`. Except for the cube, the shading is done smoothly, the monkey has a 2-stage subdivision, and the cylinder has an angle smoothed at 30°, so there are edges.
- `glb`: Read as `bpy.ops.import_scene.gltf` (both .gltf+sidecar and .glb). Set the longest side to be 2 × `scale` and place the center at the origin.
- `script`: Python file next to 3d.json. It runs inside Blender and calls `build(scene, shot)`. `shot` is a shot specification with default values ​​filled. If you return a subject object (one or a list), the shadow plate and camera reference will follow its bounding box. Returning `None` treats all meshes in the scene as subjects.

```python
import bpy

def build(scene, shot):
    bpy.ops.mesh.primitive_cone_add(radius1=1.0, depth=2.0, vertices=32)
    return bpy.context.active_object
```

## hero look {#히어로-룩}

Select from `script` created directly according to the subject's silhouette, expression, material, and scene purpose, a model with permission to use it, or builtin, and priority is not enforced. Blender, ThreeCanvas, and self-created shaders are production tools, and completeness is not judged solely by using 3D or presets. After comparing the actual representative screen with the observed reference material, it is expanded into action. If you write down `look` of the external model, it covers the material, and if you leave it out, the original texture is used. If you need to control a rig or scene outside of the specification, you can use a separate local Blender scene to record the commands, source, seed, version, and project-owned output path, and avoid overwriting public creations.

| `look` | appearance | Value read from `material` |
| --- | --- | --- |
| `glossy` | Clearcoat lacquer, soft studio reflections | `base` |
| `glass` | Clear transmission refracting softbox studio. The color is `absorption` (Cycles is Volume Absorption that becomes darker depending on the thickness, and EEVEE is a transparent color). In EEVEE, the bottle wall is drawn as a transparent wall + Fresnel reflection, making the liquid inside visible. Cycles is recommended for glass and gem heroes. | `ior`(1.45, water 1.33, gem 2.4), `absorption`, `density`(2), `frost`(0) |
| `chrome` | mirror metal illuminating the studio | `base`(Hue) |
| `plush` | Cyan fluff, matte background, fine noise bumps | `base` |
| `toon` | Three levels of light, hard highlights, ink outline (inverted hull). EEVEE only | `base` |
| `scanline` | Horizontal luminescent stripes on an almost black body, the side illuminated by the key light is bright. | `accent`, `lines` (36 per unit), `width` (0.16), `glow` (5), `scroll` (lines per frame) |
| `wireframe` | Even luminous grid on remeshed copy, dark body | `accent`, `glow` |
| `holographic` | Thin-film interference rainbow on black lacquer, Fresnel rim rotating with height | `base`, `glow` |

- `sweep: {"to": <look>, "from": <프레임>, "until": <프레임>}`: The `look` of the shot is wiped from bottom to top to `to`, and a bright seam of `accent` color passes along the border. The height is a pure function of the frame number (`sweep_level`, in-out easing). The representative combination is `scanline` → `glossy`.
- `bloom`: Default 0.5 if look is present, 0 if not. Compositor Glare (Bloom, threshold 1.0), so only pixels brighter than white are smeared, and the background is the same as the hex away from the bright pixels (the corners of the 1080p frame are exactly the same, and in the 96x54 test thumbnail, the blur reaches the corners by 1 level). Transparent film loses blur outside the subject, so it is used on an opaque background.
  - Choose by Blender API appearance: `scene.node_tree` + the existing Glare property for 4.2–4.3, the provided Glare input socket for 4.4+, and `scene.compositing_node_group` for newer versions. The Bloom/High/Threshold 1/Size 0.6 of the latest socket remains the same.
  - Since the existing Glare does not have Strength, only the effect is extracted with `mix=1` and composited with `원본 + bloom × 효과` (no clamp, original alpha maintained). `bloom=0` is the original, and values ​​greater than 1 increase the effect. The existing Size is an integer/exponential level, so 8 is used, which is the half-frame range closest to 0.6. In Blender 4.4, the Bloom energy conservation algorithm has also changed, so brightness, blurring, and pixel consistency between versions is not guaranteed. The above edge color measurement is an existing verification of the latest path and is not a numerical guarantee for 4.2–4.3.
  - Evidence: [Blender 4.3 Glare API](https://docs.blender.org/api/4.3/bpy.types.CompositorNodeGlare.html), [4.3 Glare size description](https://docs.blender.org/manual/en/4.3/compositing/types/filter/glare.html), [4.4 Change/compatibility records](https://developer.blender.org/docs/release_notes/4.4/compositor/).
  - Check for regression: `node --import tsx --test tests/blender-startup.test.tsx`. Examine the API model (old, 4.4 transition, latest) and the offline CPU Cycles raw cube of the installed Blender. In 4.3.2, EXR original/0/0.5/2 renders of opaque and transparent films confirmed zero intensity identity, positive additive effect, intensity 2 unclamped scale, and alpha preservation. 4.4+ Verification of actual execution, overall work, and aesthetic quality are separate.

- `dof`: f-stop (e.g. 4). Focal length is the point at which the camera looks at each frame.
- `motionBlur`: Shutter (in frames, greater than 0 but less than or equal to 2). We keyframe the camera and `subject.keys` every frame, so the blur sees actual movement.
- If you have a look or are using a lighting rig (`three-point` `product` `rim`) and no HDRI, a procedural softbox studio (a dark room with a front left key box, an upper box, two back vertical strips, a right fill, and a low light behind the subject) provides reflections and refraction. `light.rotate` turns the room and `light.environment`(#rrggbb) colors it. The camera still sees `background`. Instead of a file, you can write the bundle name `studio` `city` `courtyard` `forest` `interior` `night` `sunrise` `sunset` in `light.hdri` and turn it to `light.rotate` (degrees).
- If you have a look, turn on EEVEE ray tracing. However, shots containing `toon` or `scanline` are turned off. When ray tracing is turned on, EEVEE's Shader to RGB cannot read the light, so the brightness of bands and lines becomes flat.

### studio field {#스튜디오-필드}

| field | value | meaning |
| --- | --- | --- |
| `view` | `standard` / `agx` / `neutral` | Color management view conversion. Only standard (default) has accurate hexes. agx gently lays down bright highlights, while neutral (Khronos PBR Neutral) brings product color closer to the hex. |
| `light.preset` | `three-point` / `product` / `rim` | League. three-point: front left soft key, wide feel, rear rim. product: upper box, back vertical strips on each side, low front fill. rim: strong back strip, weak key |
| `light.ratio` | `[key, fill, rim]` | League energy multiplier. If not, values for each subject type: organic 1:0.3:0.6, hard 1:0.45:0.9, metal 0.7:0.7:1, glass 0.5:0.6:0.45 (since a strong rim washes out the color of glass or liquid, use a weak rim and plenty of fill) |
| `subject.ops` | `[{"op": ..., ...}]` | Apply to the body in order and bake once. `bevel`(width, segments), `subdivide`(levels), `remesh`(voxel), `smooth`(factor, iterations), `inflate`(amount, normal direction), `displace`(strength, scale, cloud noise). Size is per scene |
| `subject.keys` | `[{"frame", "location"?, "rotation"?, "scale"?}]` | A transformation added on top of the subject's own rotation and size. Between keys, `subject.ease` (default inout) stops before the first key and after the last key. |
| `scatter` | `{count, shape: sphere/cube/gem, size, radius, flatten, seed, spin, material: trim/body}` | Set instances that share a mesh around the subject to `random.Random(seed)` and rotate to `spin` (degrees/frame) |
| `denoise` | bullion | Cycles OpenImageDenoise(CPU). Same bytes on same machine (checked) |
| `camera.fill` | 0.1–1 | Subtracting `radius` solves the radius so that the subject's bounding box occupies this proportion of the screen (by default 0.9) at the widest moment of its movement. `elevation` (degrees, default 10) determines the height, and the center of the box determines `target`. dolly writes the radius directly |

### inspection order {#검사-명령}

- `npm run blender -- <3d.json> --inspect [--shot 이름]`: Create a scene and write `<shot>/inspect.json` and output without rendering. Subject source (`scan`, etc.), type and scale, bounding box, object (number of sides, material, normal map or not), lighting energy and position, world, camera, `framing` (maximum box corners touch `extent`, `cropped`, `small` in 17 frames of movement), `warnings`.
- `--review`: Add to the numbers above to create `<shot>/review.png` (3 rows) taken from each of the six directions: front, 3/4, side, back, opposite side, and above. The tile is ffmpeg xstack.

### camera movement {#카메라-이동}

You can add `radiusTo` (push in), `heightTo` (crane), and `target` (looking height, 0.3 for bust) to all presets, and `ease` determines the trajectory/dolly/movement curve (`linear`, `inout` smoothstep, `out` starts quickly and stops smoothly). The turntable's rotation itself is always linear so that the loop is not broken.

```json
{"name": "reveal", "frames": 90, "fps": 30, "width": 1920, "height": 1080, "samples": 32,
 "camera": {"preset": "orbit", "from": -40, "to": 28, "ease": "inout", "radius": 9, "radiusTo": 7.4, "height": 1.6, "heightTo": 0.8, "target": 0.3, "fov": 30},
 "subject": {"kind": "builtin", "builtin": "head"},
 "look": "scanline", "sweep": {"to": "glossy", "from": 18, "until": 72},
 "material": {"base": "#D8D0C4", "accent": "#7FE8FF", "scroll": 0.04}, "dof": 4, "background": "#05060A"}
```

### speed {#속도}

Based on Apple M series Mac, EEVEE, 32 samples, 1080p: head with sweep, depth of field, and bloom is about 0.9 seconds per frame. Initially carving the head to `detail` 300 takes 15–20 seconds once (other builtins take 2–3 seconds). A 90-frame hero shot took 103 seconds. If you render at 960x540 and increase `<ImageSequence fit="cover">`, the time will be reduced by half to about 0.4 seconds per frame, but thin lines for scanlines and wireframes will be blurred and shiny, so leave them at 1080p. Use only for soft looks such as glossy·plush·toon·chrome.

There are two keys to speed. The builtin mesh bakes smoothing and subdivisions once so they are not recalculated every frame. Values ​​that change from frame to frame (sweep height, line flow) are entered not as value nodes but as Attribute nodes that read scene user properties. Changing the default value of the value node caused EEVEE to recompile the material, which took over 10 seconds per frame.

## crystallinity {#결정성}

The same specs produce PNGs with the same bytes (I verified this by rendering twice in both EEVEE and Cycles on this Mac. I don't claim that different GPUs, drivers, or Blender versions produce the same bytes). `blender_scene.py` fixes:

- One Blender process per shot, `--factory-startup`, `read_factory_settings(use_empty=True)`. User settings are not mixed.
- The camera and subject are calculated from pure functions of the frame numbers `camera_pose`·`subject_pose` and placed as keyframes in every frame (the interval is linear). Sweep height (`sweep_level`), scanline flow, and depth of field focus are included every frame. scatter is a fixed seed. Bloom is the definitive compositor node. Frame 5, which only renders `--frames 5`, has the same bytes as frame 5 of the full render (the test confirms this).
- EEVEE: `taa_render_samples = samples`, motion blur only when `motionBlur` is present. Cycles: `samples`, `seed`, `use_animated_seed = False`, `use_adaptive_sampling = False`, denoise only when `denoise`, `device = 'CPU'`.
- The default value of `LP_NUM_THREADS` in the Blender child environment is `1`. In the default settings of Blender 4.3.2 / Mesa llvmpipe 25.0.7 / LLVM 19.1.7 in the cloud, EEVEE pixels were different depending on the execution of parallel software GL, and were the same in the diagnosis limited to one worker. Glass, motion blur, ray tracing, and denoise remain the same, and the number of CPU render threads in Blender does not change. Two diagnostic runs on a basic studio frame 1 and a 32-bit EXR tap took 12.63–12.92 seconds, respectively, and 15.55–15.96 seconds on one worker (including process start and EXR save, not a fixed performance benchmark). The `0` or multiple worker values ​​specified by the caller are maintained, and the parent environment is not modified. Byte identity is not guaranteed for other GPUs, drivers, Blender versions, or explicit overrides.
- Color Management: Display sRGB, View Conversion `view` (default Standard), Look None, Exposure 0, Gamma 1. `background` and `material.base` have fewer hexes (test checks background pixels).
- PNG 8 bit, compression 15, `use_stamp_*` all off, delete tEXt chunk after writing. The render/synchronization times recorded by Stamp and Cycles were different bytes in the same picture.

`specHash` of `manifest.json` is a hash of shot JSON + valid `LP_NUM_THREADS` value + script·model·HDRI file byte + `blender_scene.py`·`blender_builtins.py`·`blender_looks.py`·`blender_studio.py` byte, or if you use scan bust, that file byte + `GENERATION`. If it has the same hash and all the requested PNGs are found, it is skipped. If you change the builder or worker settings, it will be rendered again. Bundle HDRI names do not include file bytes in the hash (picture may vary depending on Blender version).

## models.json {#modelsjson}

```json
{"slug": "turntable-spot", "items": [
  {"name": "vase", "kind": "model", "query": "ceramic vase", "id": "ceramic_vase_01", "resolution": "1k"},
  {"name": "sky", "kind": "hdri", "query": "studio small", "resolution": "1k"}
]}
```

- `kind`: `model` (default) / `hdri` / `texture`. `resolution`: `1k` (default) `2k` `4k` `8k` `16k`. If the resolution is not provided, it stops by providing a list of available resolutions.
- Pick: If there is `id`, that asset. If not, in the entire list of Poly Haven (there is no search API), ID contains all query words → Name/Tag contains all words → At least one word, first in the order of ID sorting at each step. The same query selects the same asset. If you're sure what you want, write `id` (the last piece of your site's URL).
- Output: model is `models/<name>/<name>.gltf` and next to it `.bin`, `textures/` (Poly Haven does not give .glb). hdri is `models/<name>.hdr`, texture is `models/<name>.jpg` (diffuse map). All files are checked against the API's md5.
- `models.lock.json` (next to models.json, commit): id, kind, resolution, title, author, license (CC0), asset page, path·url·md5 for each file. If all files have the same lock, kind·resolution·id/query, the network is not used. `--force` is received again.
- Poly Haven is all CC0, so `CREDITS.md` is not used. It is only used when a license other than CC0 is entered into the lock.
- If offline or no matching asset exists, one line `models.json: <name>: …` and exit code 1.

## Confirmation of separate production scenes {#별도-제작-장면의-확인}

The spec wrapper's inspection and determinism guarantees are not automatically applied to Blender scenes you create yourself. Record the source, command, Blender version, seed, and output path, and ensure that the actual face is connected to the intended material. Since empty material slots may remain after Boolean/conversion, assignment is not determined to be complete just because a material data block exists. Examine the number of `material_index` stars on the relevant face and the associated material name, then view the actual composite frame. In addition to the raw 3D images, final typography, backgrounds and compositions are viewed together, and short saved sequences of key actions are inspected and then expanded to the full timeline. Technical inspection, visual observation, and unverified playback/listening are reported separately.

## component {#컴포넌트}

All are taken from `frameforge`.

### `<ImageSequence>` {#imagesequence}

```tsx
<Sequence from={120} layout="none">
  <ImageSequence src="/assets/generated/turntable-spot/3d/hero" frames={150} fps={30} />
</Sequence>
```

| prop | meaning |
| --- | --- |
| `src` | Folder containing `0000.png …`. Output path of `npm run blender` |
| `frames` | Number of files. Required when rendering (does not read manifest.json). If the studio is left empty, it will be filled in in the manifest. |
| `fps` | fps of sequence. The default is fps. `sequenceIndex` selects the file number with `floor(frame × fps ÷ 작품fps)` |
| `loop` | For the first time after the end. The default is to stop at the last file. |
| `pad` | Number of file name digits, default 4 |
| `startFrame` | First file number (truncate), default 0 |
| `fit` | `contain`(default) / `cover` / `fill` |

The frame is set to `delayRender` until the file is loaded, and the next file is received in advance. If there is no sequence, the studio will issue an error indicating `npm run blender -- examples/samples/<slug>/3d.json`, and the render will issue `cancelRender` with the same phrase. The pure functions `sequenceIndex(frame, fps, seqFps, frames, loop?, startFrame?)` and `sequenceFile(src, index, pad?)` are also exported.

### `<Model>`, `<Turntable>`, `<StudioLights>` {#model-turntable-studiolights}

Write within `<ThreeCanvas>`. The three are compiled without the JSX type of fiber, but if you want to use tags like `<group>` directly in your work, put `import type {} from '@react-three/fiber'` on a single line.

```tsx
<ThreeCanvas width={W} height={H} camera={{position: [0, 0.6, 6.4], fov: 32}} gl={{alpha: true}}>
  <StudioLights intensity={1.1} />
  <group position={[1.75, -1.15, 0]}>
    <Turntable speed={0.12}>
      <Model src="/assets/generated/turntable-spot/models/vase/vase.gltf" scale={6} />
    </Turntable>
  </group>
</ThreeCanvas>
```

- `<Model src scale position rotation>`: Read `src` with three's GLTFLoader (dynamic import, installation guide if three is not present). The same src is received only once on the page, and each `<Model>` uploads a duplicate of the scene. Hold the frame with `delayRender` until it is loaded, and release it after the uploaded commit. `rotation` is radians.
- `<Turntable speed phase>`: Rotate the child `speed` revolutions per second (default 0.25) on the vertical axis. `phase` is the starting angle (radians). It is a function of the frame, so if you want to count the last 2 seconds, wrap it in `<Freeze>` (refer to the sample).
- `<StudioLights intensity color>`: Ambient light + key (-3.5, 4.5, 5) · fill (4.5, 2, 3) · rim (1, 4, -5) directional light. The position is fixed and `intensity` controls the four together.

## sample {#샘플}

`examples/samples/turntable-spot/`: hero (turntable torus, transparent film, composited on paper color) and dolly (cylinder, ink) in 3d.json, `ceramic_vase_01` in models.json to `<Model>`. There is something in `prompt.md` that has not been confirmed with the scene table.

## inspection {#검사}

- `python3 scripts/assets/blender.py --self-check`: Color conversion, camera preset, frame range, default, hash, validation without Blender.
- `python3 scripts/assets/models.py --self-check`: Pick with local fake API, glTF+sidecar, HDRI, md5, skip lock, credit, error path.
- `npx tsx --test tests/three-d.test.tsx`: The above two plus file number calculation, markup determinism, and if you have Blender, render `tests/fixtures/three-d/3d.json` (including shots with scanline → glossy sweep, bloom, depth of field, and easing orbit in builtin plush) twice to check byte identity, background pixel, manifest, and partial render matching (if not, skip).
