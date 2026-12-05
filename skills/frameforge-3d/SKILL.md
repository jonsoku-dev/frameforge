---
name: frameforge-3d
description: "Add rendered 3D to a Frameforge film: a 3d.json shot spec rendered by headless Blender into a PNG sequence that <ImageSequence> plays (builtin sculpted hero subjects, premium looks such as glossy, glass, chrome, scanline with a scanline-to-glossy sweep, bloom, depth of field, eased orbit, push-in and crane moves), CC0 models and HDRIs fetched from Poly Haven with models.json, and <Model>/<Turntable>/<StudioLights> inside <ThreeCanvas>. Use when a brief asks for a 3D hero, a lit or glossy subject, a product turntable, a dolly or orbit shot, or a real model instead of a spinning primitive."
---

# Frameforge 3D

The bundled Blender route uses a spec file next to the Spot and an idempotent script. A separately authored local scene is also supported as a production choice; its provenance and verification must be recorded separately. Neither route needs a live Blender socket or server. Full reference (read via `read_skill`): `docs/three-d`.

For the craft of a shot, open the 3D skills: `frameforge-3d-modeling` (subject, ops, framing), `frameforge-3d-materials` (looks, glass, view), `frameforge-3d-lighting` (rigs, ratios, soft-box world), `frameforge-3d-animation` (camera, keys, motion blur, scatter) and `frameforge-3d-review` (`--inspect` and `--review` are repository-clone-only; visual and technical review).

## Choose the subject and rendering route for the shot

For a dimensional hero, choose an authored subject, suitable licensed model or builtin for the intended silhouette and expression. Blender can render geometry, materials, contact shadows and camera depth into `<ImageSequence>`; ThreeCanvas or an authored shader can also serve the brief. A preset name or switching to 3D does not establish finish. Compare the actual representative picture with the observed reference before extending its motion.

These are available routes, not a priority order:
1. A builtin hero: `head` (the CC0 scanned classical bust, fetched once and shared; offline or with `subject.scan: false` a sculpted bust with lids, irises, lips and short curls on a turned socle), `bottle` (a serum bottle with a gold cap), `gem` (a round brilliant), `knot` (a twisted (2, 3) torus knot with a rounded-triangle profile), `plush` (a soft round mascot with ears and gloss-black eyes).
2. A Poly Haven CC0 model through `models.json` when the brief names a real object (`marble_bust_01` is a scanned classical bust, `horse_statue_01` a porcelain horse, `rubber_duck_toy`, `vintage_pocket_watch`), as `"subject": {"kind": "glb", "src": "models/<name>/<name>.gltf"}`. A `look` overrides its materials; leave `look` out to keep its scanned textures.
3. `subject.kind: "script"` for authored geometry or staging, including when a builtin exists but its silhouette, expression or construction does not fit. A separately authored local Blender scene is also an option when the shot needs a rig or scene control outside this spec; record its command, source, seed, versions and project-owned output path. Do not overwrite shared generated assets. The spec renderer's manifests, inspect commands and determinism tests do not automatically cover a separate script: record equivalent local provenance and verify its actual frame outputs and Frameforge playback.

Choose material, light and camera together for the picture; a stationary camera is valid. Example API configuration (not a visual template):

```json
{"name": "reveal", "frames": 90, "fps": 30, "width": 1920, "height": 1080, "samples": 32,
 "camera": {"preset": "orbit", "from": -40, "to": 28, "ease": "inout", "radius": 9, "radiusTo": 7.4, "height": 1.6, "heightTo": 0.8, "target": 0.3, "fov": 30},
 "subject": {"kind": "builtin", "builtin": "head"},
 "look": "scanline", "sweep": {"to": "glossy", "from": 18, "until": 72},
 "material": {"base": "#D8D0C4", "accent": "#7FE8FF", "scroll": 0.04}, "dof": 4, "background": "#05060A"}
```

| `look` | What it is | Reads from `material` |
| --- | --- | --- |
| `glossy` | clear-coated lacquer, soft studio reflections | `base` |
| `glass` | clear transmission refracting the soft-box studio; the bottle is a hollow shell with optional `subject.liquid`; best in Cycles | `ior` (1.45; a gem 2.4), `absorption` tint, `density`, `frost` |
| `chrome` | mirror metal reflecting the studio room | `base` tint |
| `plush` | sheen fuzz over a soft matte, fine noise bump | `base` |
| `toon` | three flat light bands, a hard highlight, an ink outline (EEVEE only) | `base` |
| `scanline` | horizontal emissive slices over a near-black body, brighter where the key light falls | `accent`, `lines` (per unit, 36), `width` (0.16), `glow` (5), `scroll` (lines per frame) |
| `wireframe` | an even emissive lattice on a remeshed copy over a dark body | `accent`, `glow` |
| `holographic` | thin-film iridescence on black lacquer with a rainbow fresnel rim | `base`, `glow` |

- `sweep: {to, from, until}` wipes the shot's `look` into `to`, bottom to top, between those frames, with a bright seam in `accent` on the boundary. The classic: `scanline` to `glossy`.
- `bloom` (default 0.5 with a look, 0 without): compositor glare on pixels brighter than white, so scan lines, seams and highlights glow while the background away from them keeps its hex (exact at the corner of a 1080p frame). Use opaque backgrounds with bloom; a transparent film loses the halo outside the subject.
- `dof`: f-stop (e.g. 4); focus follows the look-at point. `motionBlur` (shutter in frames): the camera and `subject.keys` are keyed on every frame, so the blur sees the real move.
- Camera: `ease` (`linear`, `inout`, `out`) shapes orbit, dolly and the moves; `radiusTo` pushes in, `heightTo` cranes, `target` is the height the camera looks at (a head: 0.3). All three combine with any preset.
- With a look and no HDRI, the lighting is a hero rig (soft key, two strip rims, top) plus the procedural soft-box studio for reflections and refraction; `light.preset` `three-point`, `product` and `rim` are rigs with key:fill:rim ratios by subject (`light.ratio`); `view` is `standard` (exact hex), `agx` or `neutral`; `light.hdri` also takes a bundled name: `studio`, `city`, `courtyard`, `forest`, `interior`, `night`, `sunrise`, `sunset`, and `light.rotate` turns it (degrees).
- Speed (Apple M-series Mac, EEVEE, 32 samples, 1080p): about 0.9 s per frame for the head with a sweep, depth of field and bloom, after a one-off 15–20 s to sculpt the head at `detail` 300 (2–3 s for the other builtins); a 90-frame hero shot took 103 s. Render at 960x540 and let `<ImageSequence fit="cover">` scale it only for soft looks (glossy, plush, toon, chrome): it renders at about 0.4 s per frame, roughly half the time, but scan lines and wireframes go soft and shimmer when scaled up, so keep those at 1080p.

## When to use 3D

- A hero subject, a product or object that should turn, be lit like a studio shot, or be seen from a moving camera: render it with Blender and play the PNGs. The film stays a pure frame function; the pictures are files.
- A scene needs a real model turning live with the frame (a vase behind a title): `<Model>` inside `<ThreeCanvas>`.
- If a flat drawing already delivers the intended craft, keep it. Choose techniques and movement for the brief, without a fixed number of motion families.

## The loop: spec → render → play

1. Write `examples/samples/<slug>/3d.json` (copy `examples/samples/turntable-spot/3d.json`). One entry per shot:
   `name`, `frames`, `fps`, `width`, `height`, `engine` (`eevee` for seconds per shot, `cycles` for minutes), `samples`, `seed`,
   `camera` {`preset`: `turntable` | `orbit` | `dolly` | `static`, `radius`, `height`, `fov` (horizontal, degrees), `from`, `to`},
   `subject` {`kind`: `builtin` | `primitive` | `glb` | `script`, `builtin`: `head` | `bottle` | `gem` | `knot` | `plush`, `detail` (voxels, 64–512, default 256), `primitive`: `cube` | `sphere` | `torus` | `monkey` | `cylinder`, `src`, `script`, `scale`, `rotation` (degrees)},
   `look`, `sweep`, `bloom`, `dof` (above),
   `material` {`base` #rrggbb, `metallic`, `roughness`, `emission`}, `light` {`preset`: `studio` | `sunset` | `hdri`, `hdri`, `strength`},
   `background` (#rrggbb or `transparent`), `shadowCatcher`.
   Hex colours come out as written (Standard view transform). A primitive is 2 units across; a glTF is normalised to 2 × `scale`.
   Frame the subject with `radius` and `fov`: at radius 13 and fov 40 a 2.3-unit torus fills about 58 % of the frame height.
2. Quick look: `blender` with `frames: "0-1"` on MCP hosts (CLI: `npm run blender -- examples/samples/<slug>/3d.json --frames 0-1`), then inspect `public/assets/generated/<slug>/3d/<shot>/0000.png` (or via `still` once wired into the Spot). Adjust the spec, repeat (`--force` is repository-clone-only when only the renderer changed).
3. Full render: `blender` on MCP hosts (CLI: `npm run blender -- examples/samples/<slug>/3d.json`; EEVEE 1080p: about one second per frame; a 150-frame hero in 2–3 minutes, speed details above). The folder gets `manifest.json` (`frames`, `fps`, `width`, `height`, `specHash`, `blender`, `seconds`). A second run with the same spec skips.
4. Play it: `<Sequence from={at} layout="none"><ImageSequence src="/assets/generated/<slug>/3d/<shot>" frames={150} fps={30} /></Sequence>`. Pass `frames` and `fps` from the manifest; the render never fetches it. Past the end the last image holds (`loop` wraps). A transparent shot composites over the film's paper colour; put kit motifs and glyph titles around it as in any scene.
5. Choose the ending and reading time for the edit. An `<ImageSequence>` holds after its last frame; a `<Turntable>` keeps turning. Use `<Freeze frame={hold - 1} active={frame >= hold}>` only for an intended hold, and report any diagnostic conflict without changing its status.

Determinism: one Blender process per shot, factory settings, camera and subject keyed on every frame from pure functions, sweep level and scan-line scroll set per frame, scatter from a fixed seed, builtin meshes built from fixed fields, fixed samples and seed, no adaptive sampling, stamps and PNG text chunks off, so the same spec gives byte-identical PNGs on the same machine, Cycles denoising and motion blur included (the test proves it). The hex background pixel is asserted by `tests/three-d.test.tsx`.

## CC0 models and HDRIs

1. Write `examples/samples/<slug>/models.json`: `{"slug", "items": [{"name": "vase", "kind": "model" | "hdri" | "texture", "query": "ceramic vase", "id"?: "ceramic_vase_01", "resolution": "1k"}]}`. Poly Haven has no search; the script picks the first catalogue id holding every query word, then name/tags. Give `id` (the last part of the asset's page URL) when you know what you want.
2. `models` on MCP hosts (CLI: `npm run models -- examples/samples/<slug>/models.json`) writes `public/assets/generated/<slug>/models/vase/vase.gltf` (plus `.bin` and `textures/`; Poly Haven serves no `.glb`), or `models/<name>.hdr`, and pins the pick in `models.lock.json` next to the spec (id, authors, CC0, every file's url and md5). Commit the lock, never the files. Offline or no match: exit 1 with the item name.
3. Use it: `<Model src="/assets/generated/<slug>/models/vase/vase.gltf" scale={6} />` inside `<ThreeCanvas>` (with `<StudioLights />` and `<Turntable speed={0.12}>`), or in 3d.json as `"subject": {"kind": "glb", "src": "models/vase/vase.gltf"}` and `"light": {"preset": "hdri", "hdri": "models/sky.hdr"}`.

Poly Haven is CC0, so no credit line is needed; `CREDITS.md` appears only if another licence ever enters the lock.

## What to put in prompt.md

- Which scenes are Blender shots (shot name, frames, engine, samples, seconds it took) and which are live `<ThreeCanvas>`.
- The Poly Haven ids used and that they are CC0; the fallback you took if a download failed (a primitive in place of the model, said plainly).
- The render command and the quick-look frames you looked at; the check frames must land inside every `<ImageSequence>` scene.
- What was not verified (a full render, a GPU other than this one).

## When Blender is absent

`blender` / `npm run blender` stops with `Blender not found: install Blender 4.2+ or set BLENDER_PATH`. Then:
- If the PNGs already exist (a teammate rendered them, or the spec is unchanged), nothing is needed; the renderer only reads files.
- Otherwise choose an available authorized route that can serve the shot, such as live ThreeCanvas, authored illustration or a licensed asset. Inspect the actual substitute before using it; a preset is not automatically equivalent. Preserve the original spec, record the substitution and any unresolved gap. Do not present a still as a rendered motion sequence.

## Checks

On MCP hosts: inspect with `contact_sheet` / `still`, run `lint`, `render`, and `check`. The script self-checks (`python3 scripts/assets/blender.py --self-check`, `python3 scripts/assets/models.py --self-check`), unit tests (`npx tsx --test tests/three-d.test.tsx`, `npm test`), and type checking (`npx tsc --noEmit`) are repository-clone-only: skip them on MCP-only hosts and report them as skipped / `NOT VERIFIED`. On a repository clone, also run `FRAMEFORGE_PORT=<port> npm run render -- <entry.tsx> <Id> <sheet.png> --frames …` and `npm run lint:video -- <entry.tsx>`.
