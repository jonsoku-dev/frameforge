# Where do motion graphics assets come from: Tools and open source survey (2026-10-20) {#모션그래픽-에셋은-어디서-오는가-도구오픈소스-조사-2026-10-20}

User judgment: Assets drawn by weak models such as haiku and luna are only one circle and one bar, which reduces the quality of the work. Assets should be guaranteed by the pipeline, not the model. So I looked into how actual tools and open sources handle assets. The sources are public documents, public APIs, and blogs, and the code was not moved.

## 1. Observation: No one “draws” assets in an animation tool {#1-관찰-아무도-애니메이션-도구-안에서-에셋을-그리지-않는다}

| tools | Source of assets | What animation tools do |
| --- | --- | --- |
| After Effects + Bodymovin/Lottie | Vector drawn in layers in Illustrator. One layer for each piece to be moved, descriptive name, overlapping joints, no gradients, shadows or bitmaps, text as outlines. | Convert imported layers into shape layers, move them around, and export them as JSON |
| Rive / Jitter / Linearity Move | SVG (maintaining layer structure) created in Figma, Illustrator, and Sketch can be pasted and imported as a plug-in. | Apply status and timing to imported layers |
| Motion Canvas | Put a file in the `Img` node (`import`), give SVG path data to the `Path` node, or the limited `SVG` node in 3.11. | Tweening and morphing with code |
| Manim | Load SVG as a vector object with `SVGMobject(파일)`. Community plugin turns TikZ·Font Awesome into SVGMobject | Transform/Fade/Draw |
| “Prompt → Motion Graphics” template of the standard engine | There is no asset source in the public document. There is a Lottie rule in the skill to insert the LottieFiles animation. | Code generation |
| LottieFiles | Free animations are licensed under the Lottie Simple License (commercial use permitted, attribution recommended, same conditions for redistribution); licenses may vary for each work. | player |
| illustration library | Open Peeps·Humaaans CC0, unDraw own license (commercial OK, no repackaging/AI learning), attribution for free Storyset, PNG for free Blush | Static SVG, modular assembly (human characters) |
| icon library | Reicon (24 grids, 1.5px lines, constant edges), exaBase (2px line rule), Phosphor (6 thickness levels, global default as IconContext) | The line system is the substance of “consistency” |
| AI Vector Generation | Recraft `POST /v1/images/generations` (`style: vector_illustration`, `/generations/vector` dedicated endpoints, specify 5 colors), Adobe Firefly text-to-vector (SVG export, native or not debate), QuiverAI (text→SVG, image→SVG). There is also a way for LLM to use SVG directly, but complex scenes are broken. | New vector at the prompt |
| Openverse | In an image search, `license=cc0&extension=svg` is displayed, and CC0 SVG (coffee mug, etc.) from Wikimedia Commons appears immediately. no key | CC0 vector source |

Conclusion three.
1. The asset is **file**. Designers draw layer by layer in vector tools, and import animation tools. Drawing with code is done only at the shape level (Motion Canvas `Path`, Manim basic shape).
2. Consistency comes from **line system**. A good icon set has one thing in common: grid, line thickness, and corner rules.
3. Don't let a weak model draw it, but do it **Choose and give parameters**. Same structure as sound effect: intent → source resolution (generation → CC0 library → built-in kit) → conditioning (normalization/recolor) → manifest.

## 2. What goes into Frameforge {#2-frameforge에-들이는-것}

All four arrived on 2026-10-20. Differences from actual implementation are written at the end of each item.

1. **Motif Kit `src/assets/`**: A library of parameter assets drawn once by a strong model (cups, cards, phones, laptops, pins, clocks, calendars, bells, hearts, stars, coins, coin towers, bar charts, line charts, map paths, doors, speech bubbles, envelopes, play buttons, badges, trophies, leaves, sun, clouds, scooters, bags, towers, bridges, mountains, etc.). All assets receive the same 400 grid, line thickness, and edge constants (`stroke`, `radius`, `ink`, `accent`, `soft`) and appear in `draw` (drawn) and `parts` (assembly order). For weak models, only `import {Cup} from '@/assets'` is required. Implementation: 44 species (`src/assets/catalog.ts`). There is no map route, there is `Pin`.
2. **Asset resolution chain `scripts/assets/art.py` + `assets.json`**: Contract like sound effect. `{name, intent, source}` → Recraft vector creation (`RECRAFT_API_KEY`) → Openverse CC0 SVG (Wikimedia Commons) → Kit mapping. The imported SVG is cleaned up (removing scripts, external references, `foreignObject`, normalizing the viewBox, and remapping the colors to the artwork palette), placed in `public/assets/generated/<slug>/<name>.svg`, and written in `assets.json` manifest and `CREDITS.md`. Core `<Art slug name draw />` is drawn inline for draw-in and recoloring. Implementation: The order is `host` (file placed by the host agent) → `image-command` (`FRAMEFORGE_IMAGE_COMMAND`) → `generate` → `library` → `kit`, and the component is `<Art src="/assets/generated/<slug>/<name>.svg" size draw ink accent soft paper />`.
3. **Lottie adapter `<Lottie src frame />`**: Frame deterministic playback with `goToAndStop(frame, true)` in lottie-web (MIT). LottieFiles Free animations use Simple License (check the license on the work page and write it in `prompt.md`).
4. **Inspect asset sheets**: The kit is drawn as `AssetSheet` of `src/assets/Sheet.tsx`. Render only the work's assets in a still state on one sheet and visually check the silhouette test and line thickness (`docs/guides/assets.md` main asset quality standard).

## Source {#출처}

- Illustrator→AE→Lottie 준비 규칙: pixflow.net/blog/illustrator-to-after-effects-workflow, elpassion.com/blog/lottie-who-common-mistakes, ics.media/en/entry/230928
- Rive·Jitter·Move 가져오기: rivemasterclass.com/blog/import-figma-to-rive, jitter.video/product, linearity.io/academy/move/.../import-assets
- Motion Canvas 미디어·SVG 노드: motioncanvas.io/docs/media, motioncanvas.io/blog/version-3.11.0; Manim SVGMobject: docs.manim.community
- LottieFiles 라이선스: help.lottiefiles.com/animation-licensing-basics-, docs.lottiefiles.com premium-animations
- 일러스트 라이브러리 라이선스: pixels.market/blog/undraw-license, sketchvalley.com/blog/free-illustrations-no-attribution
- 아이콘 선 시스템: github.com/dqev/reicon, exawizards.com/exabase/design/icons, Phosphor React
- AI 벡터: recraft.ai/docs/api-reference/endpoints.md, openart.ai/blog/best-ai-vector-generators, perfectvector.com/blog/can-ai-generate-svg
- Openverse image API direct call (2026-10-20): `GET /v1/images/?q=coffee%20cup&license=cc0&extension=svg` → Wikimedia Commons CC0 SVG 5 cases
