# Choose and assemble artwork

## Host image workflow

If the host offers image generation, use it for plates, characters, props, and texture. Use code for Hangul and other text, UI values, charts, movement, light, particles, and audio synchronization. Read `frameforge-assets` for tested prompts, alpha cutting, parented sprites, pose alignment, and project paths.

Keep original PNGs and prompts with the film. Keep visible files in the film project's `public/assets/host/<slug>/` and enter the project-relative `file` in `assets.json` with `source: "host"`. Use the URL printed by `frameforge art <slug>` to confirm the path. For `file: "public/assets/host/shop/cart.png"`, write `staticFile("assets/host/shop/cart.png")`. The generated directory contains the resolver's manifest. The host raster uses its declared location.

Inspect assets at delivery size. Check recognizable silhouettes, poses, expression, material, light, and legibility where the type overlaps the picture. Review the subject in its shot before extending the animation. Keep fictional properties original and preserve attribution for authorized assets.

## Artwork with code or supplied media

- Draw a reusable asset in the film's `assets.tsx`, or use one of the parametric motifs, for example `import {Cup, Phone, Pin} from '@/assets'`. Motifs accept size and palette plus controls such as `draw` for stroke reveal and `parts` for assembly groups. The clone's catalogue is `src/assets/catalog.ts`.
- `assets.json` can resolve host files, an authorized image command, CC0 SVG, or a kit entry. `art` on MCP hosts and `frameforge art <slug>` locally return a URL or kit component. Generated SVGs go under `public/assets/generated/<slug>/` with their manifest and attribution. Draw a resolved SVG with `<Art src="/assets/generated/<slug>/<name>.svg" size draw ink accent soft paper />`. Use `Img` or `Sprite` for raster PNGs.
- Use supplied or authorized screenshots for explainers. On a repository clone or local project outside MCP-only hosts (repository-clone-only / local filesystem; no MCP tool writes to `public/`), keep the originals under the project's `public/` in an ignored directory. Record measured DOM rectangles in `prompt.md` to align callouts.
- Make physical actions legible. For a tilted bottle pouring from its neck, use `bottleNeck({size, tilt, x, y})` as the `Stream` origin and `glassLevel(fill)` to place a label on the liquid surface.
- Use shader presets where the subject calls for them. Uniforms are in `docs/generative`. Inspect motion, readability, and contrast in the saved MP4.
