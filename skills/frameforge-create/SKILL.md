---
name: frameforge-create
description: Make or revise a Frameforge film and verify the saved MP4.
---

# Make a film

Without an installed CLI, use `node <engine>/bin/frameforge.mjs` with the absolute engine path. On MCP hosts, `doctor` checks prerequisites.

1. Keep the request verbatim in `brief.md`. Read `style_get` (`frameforge style get <id|number>`) for the guide and kit signatures. If unspecified, use `style_list` (`frameforge style list`) or draw your own. Plan shots. Run `frameforge init <dir>` (`project_init`), then work inside that project. Run `frameforge new <slug> --style <id>` (`film_new` with `style`) or omit the flag for the generic template. Build the scene in `films/<slug>/Spot.tsx`. Match delivery specs in its `entry.tsx` and `films/index.tsx`. For revisions inspect `film_list` and `film_files`. Preserve user files and designated renders. Note superseded requirements.
2. Draw with React, DOM, SVG, Canvas or CSS. Drive animation with `useCurrentFrame()` and variation with seeded `rng`. Avoid wall clocks, unseeded randomness and self-clocked animation. Run `frameforge lint <slug>` (MCP `lint`) or pass `examples/samples/<slug>/entry.tsx` in a checkout. Choose a font with all required glyphs and check them in the render. The template bundles LINE Seed Sans KR for Hangul.
3. Preserve requested audio or silence. Synthesize the sound for this film. Write a deterministic synthesis script in the film folder in Python with NumPy or in Node. Fix the seed and write 48 kHz stereo WAV files to the project's `public/audio/<slug>/`. Reference them with `<Audio>`. Choose instruments, rhythm, key and mood from the subject. Make each effect sound like its object and use `<Sequence from={frame}>` to align it to the visual event, such as an entrance, collision, arrival or transition. Write a fresh script for each film. Let the music run to the end and resolve briefly. The renderer sets the final mix loudness. Never delete user-owned files.

   If the host cannot run scripts, skip sound and state in the final report that the film has no sound.
4. Unmarked text fails if clipped at rest. Unmarked clipping caused only by CSS transforms goes unreported. Mark intentional clipping with `data-clip="allow"`. Check INFO ranges and the final frame. Open `renders/still/00030.png` after `frameforge render <slug> <Id> renders/still/ --frame-range 30-30` (MCP `still`, `scale: 1`). Fix defects. Run `frameforge render <slug> <Id> renders/study.mp4 --frame-range 30-59` (MCP `render`). Check authorization for preflight, network, paid services and other effects. Selecting a frame still allows preflight for the whole composition.
5. Render the authorized range or full film with `frameforge render <slug> <Id> renders/film.mp4`. MCP `render` takes the stem `name` and returns the path. Run `frameforge check <mp4> --film <slug>` (MCP `check`). Inspect frames from the exact saved MP4 with `video_frames` (`max_dimension` set to the source’s longer side) or an authorized local player. Check key transitions, reading intervals and the last frame. Stills and contact sheets do not verify a saved MP4. Saved MP4 frame 0 corresponds to the requested composition start. Align references by time or event and verify facts against their sources. Fix defects and inspect the same intervals in the new MP4 before delivery.
   For full renders, prefer `--concurrency 4` (MCP `concurrency: 4`).
6. Report the MP4 path, actual check statuses and every required or forbidden condition as MET, UNMET or NOT VERIFIED with evidence. Watch at normal speed and listen when available. Sampled frames and `media_info` measurements only establish what was measured.

## Optional references

Open only when needed. MCP hosts can use `read_skill`.

- `frameforge-blocks` for ready-made layouts.
- `frameforge-styles` for more on using catalog kits.
- `frameforge-best-practices/assets` for illustration and motif kits.
- `frameforge-generative` for GPU drawing.
- `frameforge-motion/visual-development` for staging and physical action.
