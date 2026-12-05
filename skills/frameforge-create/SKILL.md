---
name: frameforge-create
description: Make or revise a Frameforge film and verify the saved MP4.
---

# Make a film

In a repository checkout, use `node bin/frameforge.mjs` as `frameforge`. On MCP hosts, `doctor` checks local prerequisites.

1. Keep the request verbatim. Resolve its style with `style_get` (`frameforge style get <id|number>`). Use its guide and kit signatures. If unspecified, choose from `style_list` (`frameforge style list`) or draw your own. Plan shots. Initialize with `frameforge init <dir>` (`project_init`), then `frameforge new <slug> --style <id>` (`film_new` with `style`) to use the kit and its default duration. Omit the flag for the generic template. Set delivery specs in `entry.tsx`. For revisions inspect `film_list` and `film_files`. Preserve user files and designated renders. Note superseded requirements. `film_files` replaces whole files.
2. Draw with React, DOM, SVG, Canvas or CSS. Drive animation with `useCurrentFrame()` and variation with seeded `rng`. Avoid wall clocks, unseeded randomness and self-clocked animation. Run `frameforge lint <slug>` (MCP `lint`) or pass `examples/samples/<slug>/entry.tsx` in a checkout. Choose a font with all required glyphs and check them in the render. The template bundles LINE Seed Sans KR for Hangul.
3. Use `<Audio src="/audio/track.wav" />` for sound under project `public/`. Generate `/audio/generated/<slug>/` with `audio.json` and `frameforge score <slug>` (MCP `score`). Wrap effects in `<Sequence from={frame}>`. Preserve requested audio or silence. Omit an unused template score by removing its `audio.json` and import. Never delete user-owned files.

   ```json
   {"slug":"demo","durationSeconds":3,"bpm":100,"key":"C major","mood":"warm","seed":1,"loudness":{"I":-24,"TP":-2},"sections":[{"from":0,"to":3,"energy":0.5}],
   "sfx":[{"name":"click","preset":"click","peakDb":-12,"pitchSemitones":3}]}
   ```

   Match the folder's `slug`. Cover all seconds (`energy` 0–1). Moods: upbeat, calm, dramatic, minimal, tech, warm, corporate, lofi, house, hiphop, cinematic, ambient, chiptune. Force `"source":"synth"` with click, pop, whoosh, impact, riser, ding, tick, swell, stinger, or shimmer.

4. Build a representative shot. Open `renders/still/00030.png` after `frameforge render <slug> <Id> renders/still/ --frame-range 30-30` (MCP `still`, `scale: 1`). Fix visible defects, then test motion with `frameforge render <slug> <Id> renders/study.mp4 --frame-range 30-59` (MCP `render`). Verify authorization for preflight, network requests, paid services and other effects. Selecting a frame still allows preflight for the whole composition.
5. Render the authorized range or full film with `frameforge render <slug> <Id> renders/film.mp4`. MCP `render` takes the stem `name` and returns the path. Run `frameforge check <mp4> --film <slug>` (MCP `check`). Inspect frames from the exact saved MP4 with `video_frames` (`max_dimension` set to the source’s longer side) or an authorized local player. Check key transitions, reading intervals and the last frame. Stills and contact sheets do not verify a saved MP4. Saved MP4 frame 0 corresponds to the requested composition start. Align references by time or event and verify facts against their sources. Fix defects and inspect the same intervals in the new MP4 before delivery.
   For full renders, prefer `--concurrency 4` (MCP `concurrency: 4`).
6. Report the MP4 path, actual check statuses and every required or forbidden condition as MET, UNMET or NOT VERIFIED with evidence. Watch at normal speed and listen when available. Sampled frames and `media_info` measurements only establish what was measured.

## Optional references

Open only when needed. MCP hosts can use `read_skill`.

- `frameforge-blocks` for ready-made layouts.
- `frameforge-styles` for more on using catalog kits.
- `frameforge-best-practices/assets` for illustration and motif kits.
- `frameforge-generative` for GPU drawing.
- `frameforge-3d` for 3D assets and shots.
- `frameforge-voice` for narration and subtitles.
- `docs/audio-score` for generated sound settings.
- `frameforge-motion/visual-development` for staging and physical action.
