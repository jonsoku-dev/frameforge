---
name: frameforge-styles
description: 'Find a named Frameforge look and apply its reusable kit to a new video subject. Use for the style catalog, style names or numbers, and reference scenes.'
---

# Use a named style

1. Find a look with MCP `style_list` or CLI `frameforge style list`. CLI `frameforge style search <word>` searches the name, look, reference scene and examples. Resolve the ID or catalog number with MCP `style_get` (`id`) or CLI `frameforge style get <id|number>`.
2. Read the returned style definition and guide. Keep the palette, material, composition rules and motion character. Replace the subject, copy and data with the user's. Use the start, move and end fields to storyboard the shot. Treat `duration` (seconds) and `intensity` (motion multiplier) as ranges for the composition you author.
3. Import the kit using the returned `kit.importPath` in a Frameforge composition. The import works in this engine and in projects created with `frameforge init`. Open the kit for the rest of its exports. The returned `sample.entry` and `sample.poster` are relative to the engine checkout.
4. Read `frameforge-check` for the review workflow. Look at a full-size representative frame, then the key movement and the final rendered video. Check subject recognition, collisions, cropping, legibility and the start and end compositions. Use two renders of the same frame to check determinism.

On a repository clone, run `npm run score -- styles/<id>/sample/style-<id>.audio.json` before rendering the sample entry. The score uses a unique name so each style writes its own music.

Spring tokens from `frameforge` define physical response. Use `spring({frame, fps, config: springTokens.gentle})` and pick the token by motion character.

| Token | Stiffness | Damping | Mass | Settled at 30 fps | Peak overshoot |
| --- | ---: | ---: | ---: | ---: | ---: |
| gentle | 170 | 26 | 1 | 17 frames (566.7 ms) | 0.00% |
| quick | 300 | 34 | 1 | 13 frames (433.3 ms) | 0.00% |
| bouncy | 180 | 13 | 1 | 26 frames (866.7 ms) | 17.55% |
| slow | 72 | 17 | 1.2 | 23 frames (766.7 ms) | 0.00% |

Settlement uses `measureSpring` with the default 0.005 threshold over a unit step. Peak overshoot is sampled with `spring` at 240 fps through the measured settling frame.
