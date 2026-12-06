---
name: frameforge-styles
description: 'Find a named Frameforge look and apply its reusable kit to a new video subject. Use for the style catalog, style names or numbers, and reference scenes.'
---

# Use a named style

1. Find a look with MCP `style_list` or CLI `frameforge style list`. CLI `frameforge style search <word>` searches the name, summary, look, reference scene and examples. Resolve the ID or catalog number with MCP `style_get` (`id`) or CLI `frameforge style get <id|number>`.
2. Read the returned style definition and guide. Keep the material and motion character. Set the palette and composition from the subject. Replace the subject, copy and data with the user's. Use the start, move and end fields to storyboard the shot. Treat `duration` (seconds) and `intensity` (motion multiplier) as ranges for the composition you author.
3. Start a film with `frameforge new <slug> --style <id>` or `film_new` with `style`. Use `kit.importPath` and each export’s `example`, argument defaults and return type. In motion examples, obtain `frame` from `useCurrentFrame()` and `fps` and `durationInFrames` from `useVideoConfig()`. The returned `sample.entry` and `sample.poster` are relative to the engine checkout.
4. Read `frameforge-check` for the review workflow. Look at a full-size representative frame, then the key movement and the final rendered video. Check subject recognition, collisions, cropping, legibility and the start and end compositions. Use two renders of the same frame to check determinism.


## Prompt for the kit's material

- **Paper cutout.** Prompt for cut cardstock, visible fibers, and light from one direction. Generate far and near plates plus transparent actors and props. Use alpha-shaped paper edges and overlapping pivots.
- **Glow sketch.** Prompt for sparse luminous marks, deep shadow, and clear silhouettes. Generate environment and characters. Use `NeonStroke` and frame-driven glow for changes timed to actions.
- **Bento dashboard.** Draw layout, labels, numbers, and charts with the kit. Generate a separate editorial illustration with a restricted palette and enough transparent space around the subject.

Spring tokens from `frameforge` define physical response. Use `spring({frame, fps, config: springTokens.gentle})` and pick the token by motion character.

| Token | Stiffness | Damping | Mass | Settled at 30 fps | Peak overshoot |
| --- | ---: | ---: | ---: | ---: | ---: |
| gentle | 170 | 26 | 1 | 17 frames (566.7 ms) | 0.00% |
| quick | 300 | 34 | 1 | 13 frames (433.3 ms) | 0.00% |
| bouncy | 180 | 13 | 1 | 26 frames (866.7 ms) | 17.55% |
| slow | 72 | 17 | 1.2 | 23 frames (766.7 ms) | 0.08% |

Settlement uses `measureSpring` with the default 0.005 threshold over a unit step. Peak overshoot uses `spring` sampled at 240 fps over the first three seconds.
