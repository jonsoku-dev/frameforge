# Research and absorption of public Blender agent skills (2026-10-25) {#공개-blender-에이전트-스킬-조사와-흡수-2026-10-25}

I read four MIT repositories that allow agents to handle Blender, and re-implemented only those that fit Frameforge's `3d.json` → `blender.py` flow and 3D skills. The code in the repository was not executed, only data was read. Code and sentences were not moved (completely rewritten). Therefore, there is no MIT notification obligation (`docs/legal/open-source-audit.md` no. 17). The names of these repositories are not used in product documentation and skills.

## starting point problem {#출발점의-문제}

- The head of the builtin head was shaped like a gourd head and the face looked like a mannequin.
- The glass looked like gray plastic. The only thing that refraction illuminated was the dark room, and the bottle was a solid mass.
- Still cropped (camera radius determined by hand).
- Poly Haven CC0 scan `marble_bust_01` looked much better, but when I applied `look` the normal map disappeared.

## Contents of each repository and what is imported {#저장소별-내용과-가져온-것}

| repository | What to do | brought | What you didn't bring |
| --- | --- | --- | --- |
| EL4CTEO/blender-skills | 22 skills for Blender 5.2 (modeling, UV, PBR, baking, rigging, animation, render, QA). Script tested in real Blender | Ordered organic modeling pipeline (remesh → smoothing → inflate → noise detail) → `subject.ops`. Three-point product lighting, color management for each shot → `light.preset`, `view`. Numbers first, pictures, then QA gates and multiple angle review sheets → `--inspect`, `--review`. Actual PBR value (IOR, etc.) → quality standard of `frameforge-3d-materials` | Rigging, UV, baking, game engine export (not required for video shots) |
| arjun988/blender-skills | 94 skills, run with Blender MCP. LookDev, Camera, Lens | LookDev changes only one variable per render → self-review loop for all 3D skills. Lens and camera movement rules → `frameforge-3d-animation` | Website, MCP setup, most field-specific skills |
| RobLe3/cc-blender-skill | 30 skills called chains and regression tests. Failure cases are honestly recorded in the version history. | Lighting ratio according to subject type (glass has a strong rim that washes out the color, so the rim is weak and the fill is generous) → `RATIOS` and `light.ratio`. Colored glass has Volume Absorption → `material.absorption`, `density`. Diagnose and then fix loop → `frameforge-3d-review` | An attempt to create a human face as a raw figure (the storage was also a limitation, he wrote), and wireframe reconstruction. |
| ahujasid/blender-mcp | MCP server and add-ons that connect to an open Blender as a socket. View scenes, run code, search assets | Check the scene before adding, render and check each time it is changed, and the imported model is sized and centered on the ground → `--inspect`, `import_gltf` normalization, automatic framing | Real-time sockets (Frameforge is a specification file + deterministic script), a paid/key-required creation service. |

## implemented {#구현한-것}

- **softbox studio** (`blender_studio.softbox_world`): Six square softboxes in a dark room (front left key, two vertical strips top and back, right fill, low light behind subject). Reflection and refraction see a bright square instead of a black void. The light behind the subject makes the glass look like a clear window even against a dark background.
- **glass**: White transmission + `ior` + `frost`, color `absorption`. The bottle is a hollow shell that goes up the outer wall, over the entrance, and down inward, and `subject.liquid` fills the inside. By adding a ring to the flat end, the sawtooth deflection created by the fan-shaped triangle was eliminated. EEVEE only sees one layer of refraction, so it draws the bottle wall as a mirrored wall + Fresnel reflection. Yuri Hero recommends Cycles.
- **scan bust**: The default of `builtin: head`. It is received once with `scripts/assets/scans/models.json` (lock file commit) and all works use it together. Even if the look changes materials, the normal map is reconnected to all normal inputs. If offline, return to the sculpture bust and write it in the manifest.
- **Sculpture Bust Improvements**: The hair was changed from a hat placed on the skull to a puffy + comma-shaped curly pattern growing from the skin. The thickness disappears from the forehead line to 0 and there is no border.
- **Lighting rigs and proportions**, **subject.ops**, **subject.keys**, **motionBlur** (keyframe the camera and subject every frame so the blur sees actual movement), **scatter** (instances sharing one mesh), **auto framing** (traverse the stock radius bisecting the entire moving screen projection of the bounding box corners), **`--inspect`**, **`--review`**.
- **crystallinity**: Cycles wrote the render time in the PNG tEXt chunk and erased the same image using different bytes. Denoise, motion blur, scatter, and keyed shots are also rendered twice to confirm that they are the same bytes, and a fixed shot (`studio` of `tests/fixtures/three-d/3d.json`) is tested.

## measure {#측정}

Apple M Series, Blender 5.2.1. 1080p still: scanned bust EEVEE 64 samples about 1–2 seconds, sculpted bust about 31 seconds (mostly sculpted), Cycles bottle 256 samples + denoise 68 seconds, gem 35 seconds, soft 21 seconds. The 960x540 preview is less than half that amount.

## remaining limits {#남은-한계}

- EEVEE's glass has a single layer of refraction, so the liquid appears flat. Hero Glass is rendered with Cycles.
- Sculpted busts are still less realistic than scans. It is an offline substitute.
- The cells on the review sheet do not have letter labels. The order is `review.views` of `inspect.json`.
- Remeshing or strong displacement destroys the UV of the scan, causing the normal map to be misaligned (written in the skill).
