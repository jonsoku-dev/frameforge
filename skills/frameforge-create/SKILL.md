---
name: frameforge-create
description: Make or revise a Frameforge film and verify the saved MP4.
---

# Make a film

In a repository checkout, use `node bin/frameforge.mjs` as `frameforge`. On MCP hosts, `doctor` checks local prerequisites.

1. Keep the request verbatim and plan the shot or sequence that delivers it. Use `frameforge init <dir>` if needed (MCP `project_init`), then `frameforge new <slug>` (`film_new`). Set duration, resolution and fps in `entry.tsx`. For a revision, use `film_list` and `film_files` to read existing plans, code and audio first. Preserve user-owned files and designated renders. Record which requirements the user superseded. A `film_files` write replaces the whole file.
2. A film is a React component whose output is a function of `useCurrentFrame()`. Draw freely with DOM, SVG, Canvas and CSS. Use frame-derived time and a seeded `rng` for variation. Avoid wall clocks, unseeded randomness and animations that run on their own clock. Run `frameforge lint films/<slug>/entry.tsx` (MCP `lint`). Choose a font with all the glyphs you need. The template uses bundled LINE Seed Sans KR for Hangul. Verify actual text in the rendered image.
3. For sound, point `<Audio src="/audio/track.wav" />` at a file under the project's `public/`. To generate it, set `audio.json` and run `frameforge score <slug>` (MCP `score`). Use the resulting paths under `/audio/generated/<slug>/`. Place effects with `<Sequence from={frame}>` around `<Audio>`. Preserve requested audio or silence. For a newly copied template, an unused score can be omitted by removing its template `audio.json` and import. Never delete user-owned files.

   ```json
   {"slug":"demo","durationSeconds":3,"bpm":100,"key":"C major","mood":"warm","seed":1,"loudness":{"I":-24,"TP":-2},"sections":[{"from":0,"to":3,"energy":0.5}],
   "sfx":[{"name":"click","preset":"click","peakDb":-12,"pitchSemitones":3}]}
   ```

   Match `slug` to the film folder. Sections cover the full duration in seconds (`energy` 0–1). The score writes `music.wav` and `click.wav`. Optional effect settings are `peakDb` (−60 to 0 dBFS, default −18) and `pitchSemitones` (−24 to 24, default 0).

4. Build a representative shot with real assets and type. Get frame 30 at delivery size with `frameforge render <slug> <Id> renders/still/ --frame-range 30-30` and open `renders/still/00030.png` (MCP `still`, `scale: 1`). Fix the largest visible problem, then render a short consequential action with `frameforge render <slug> <Id> renders/study.mp4 --frame-range 30-59` (MCP `render`). Check that render preflight, network requests and other effects are authorized. Use external or paid services only when authorized. Selecting a frame still allows preflight for the whole composition.
5. Render the authorized range or whole film with `frameforge render <slug> <Id> renders/film.mp4`. CLI takes an output path. MCP `render` takes the file stem `name` and returns the actual path under `renders/`. Run `frameforge check <mp4> --film <slug>` (MCP `check`). Stills and contact sheets do not verify a saved MP4. Inspect frames from the exact saved MP4 with `video_frames` (set `max_dimension` to the source’s longer side) or an authorized local player, including key transitions, reading intervals and the last requested frame. Saved MP4 frame 0 corresponds to the requested composition start. Align an accessible reference by time or event and verify facts against their sources. Fix observed defects and inspect the same intervals in the new MP4. Inspect the actual saved frames before calling the film complete.
6. Report the MP4 path, actual check statuses and every required or forbidden condition as MET, UNMET or NOT VERIFIED with evidence. Watch at normal speed and listen when available. Sampled frames and `media_info` measurements only establish what was measured.

## Optional references

Open only when needed. MCP hosts can use `read_skill`.

- `frameforge-blocks` for ready-made layouts.
- `frameforge-best-practices/assets` for illustration and motif kits.
- `frameforge-generative` for GPU drawing.
- `frameforge-3d` for 3D assets and shots.
- `frameforge-voice` for narration and subtitles.
- `docs/audio-score` for generated sound settings.
- `frameforge-motion/visual-development` for staging and physical action.
