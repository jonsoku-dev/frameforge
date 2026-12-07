---
name: frameforge-assets
description: "Build Frameforge artwork with host image generation, raster sheets, and code-drawn alternatives. Use for background plates, characters, props, texture, and raster animation."
---

# Make art for a Frameforge film

## Choose what to generate

When the host has an authorized image generator, such as Codex ImageGen, use it for background plates, characters, props, and textures. Draw Korean and other text, interface values, and charts in Frameforge. Use frame-driven code for motion, light, particles, and cues tied to audio. Use supplied artwork within its rights. Create original fictional brands and characters and avoid imitating real companies, games, logos, or characters.

When the host lacks image generation, draw with DOM, SVG, Canvas, or a kit. The film can use the same timing and verification workflow. Run the legacy image command only if the user has authorized the command, service, and cost. See `frameforge-best-practices/assets` for kit and resolver options.

## Request animation-ready artwork

- Plan a far plate, a midground subject, and a foreground accent. Ask for the scene without the moving subjects. Leave room at the edges for camera travel and reserve space for type. Give each layer a different travel distance and recheck the edges and shared lighting on screen.
- Ask for true RGBA and transparent margins for characters and props. Request one isolated object per cell, large clear gutters, no labels, no ground, and shadows contained inside each shape. Keep the camera angle, color, and direction of light consistent. Give the generator an original character or plate as a reference and say which details it should preserve.
- For a jointed actor, request the head, torso, upper arm, forearm with hand, legs, and props as separate pieces. Define the neutral direction of each limb. Ask for round ends and enough material past the joint to overlap at full extension. A sleeve pointing right with rounded ends, paired with a forearm and hand pointing right, worked for a vendor's wave and reach. Keep a counter or other front edge available to cover waist seams.
- For a step cycle, request one left- or right-facing profile at a fixed scale. Specify distinct silhouettes such as a wide contact pose, low bent-knee pose, tall narrow passing pose, and knee-up pose. Request a consistent ground line. Put head expressions in a separate row. Check the output for joint drift, near duplicates, edges crossing the grid, and changes in proportions. The poses can keep the character's identity and still need manual ground and torso alignment.
- For a single flexible shape, a masked, frame-driven sway and squash can move an isolated steam plume. Keep the base near the source and raise, stretch, and fade successive copies.

## Put the files in the film project

1. Keep each original sheet and its exact prompt next to the film in `films/<slug>/originals/` and `films/<slug>/prompt.md`. Record reference inputs and any edits. Keep generated film assets out of engine commits.
2. Copy the PNGs used on screen to the same project's `public/assets/host/<slug>/`. Split sheets there with the CLI when the host can run commands. Use `--grid` when a cell contains several alpha islands. Omit it to detect connected alpha islands. If a shape crosses a grid line, inspect the automatic result and use the region that preserves the whole shape.
3. Open `preview.png` and `sheet.json`. The manifest has source SHA-256, crop positions and sizes, and a default center pivot in crop coordinates. The preview aligns the pieces on one baseline over a plate or neutral swatch. `similar` flags near-duplicate normalized silhouettes and colors for review. A flag can miss a weak step or match two expressions with the same outline. Check the actual pictures.

```sh
frameforge raster-sheet films/stall/originals/vendor.png stall/vendor \
  --grid 4x2 --background public/assets/host/stall/alley.png
```

The output folder in this example is `public/assets/host/stall/vendor/`. Pick a new folder for each cut. Use `--alpha` to reject faint noise and `--padding` to leave room at crop edges. If a crop warns about a soft alpha edge, lower the threshold, add padding, or adjust the grid and check the preview. Transparent pixels show whether a layer can be composited. A painted checkerboard is opaque.

## Use the project paths and animate

Set each host asset's `file` to a **project-relative** path in the film's `assets.json`, for example `{"name":"head","intent":"vendor head","source":"host","file":"public/assets/host/stall/vendor/piece-01.png"}`. Run `frameforge art <slug>` or MCP `art` and read the returned URL. In TSX pass the path **relative to public/** to `staticFile`, for example `staticFile("assets/host/stall/vendor/piece-01.png")`. The resolver writes its manifest under `public/assets/generated/<slug>/`. The host PNG stays at its declared path.

Import `Sprite`, `SpriteJoint`, and `SpritePoses` from `frameforge`. Place them in a DOM layer alongside the kit SVG. For a full-frame 1440×810 viewBox in a 1920×1080 composition, multiply SVG positions by 4/3 to place a sprite at the same point in composition pixels. If the aspect ratios differ, include the SVG's letterbox offset.

Start with the crop dimensions and place the pivot at the overlapping joint. Nest the forearm under the upper arm at the elbow. Put a hand prop under the forearm so it moves with the hand. Use `SpriteJoint` when a joint has children and no image of its own. Use a negative scale to mirror a piece when that fits its lighting and shape.

```tsx
const frame = useCurrentFrame();
const sleeve = staticFile("assets/host/stall/vendor/piece-03.png");
<Sprite image={{src: sleeve, width: 140, height: 76, pivot: {x: 20, y: 38}}}
  x={560} y={320} rotation={12 * Math.sin(frame / 8)}>
  {/* Position the forearm relative to the shoulder pivot. */}
  <Sprite image={forearm} x={110} rotation={-22} />
</Sprite>
```

For a pose loop, use `<SpritePoses poses={poses} x={800} y={ground} hold={4} />`. Each pose can set `centerX`, `baseline`, and `frames`. Measure the body axis and planted sole in crop pixels and match their scene coordinates. Keep motion and frame selection tied to `useCurrentFrame()`. For paper sprites use `paperRaster()` from `frameforge/styles/paper-cutout/raster` for a cut edge and shadow that follow the alpha.

## Verify the saved shot

Render a short MP4 of the hardest movement. Inspect saved frames at contact, passing, reach, and handoff. Compare silhouettes, seams, ground contact, and layers at delivery size. Rendering continues after text clipping. Inspect contrast in the render audit and against the actual artwork in the saved MP4. In `check`, unmarked text clipping is FAIL and clipping marked with `data-clip="allow"` is INFO. Revise and render the same intervals. Render the final film with `--check-idempotent` and report the actual frames checked. Sampled frame agreement measures rendering with the committed inputs and does not recreate the generator output. Run the usual saved MP4 checks and check timing with audio when playback is available.
