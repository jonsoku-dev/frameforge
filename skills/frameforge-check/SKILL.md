---
name: frameforge-check
description: "Verify a Frameforge film before calling it done: stills, type check, tests, determinism lint, the full render's audit line, frame-check, flash-check, seam-check, narration-check (check), sound numbers. Use when asked to check, review or fix a film."
---

# Check

Saved-MP4 observation, frame mapping, evidence boundaries, `text_overlap` handling, intentional-hold reporting, and `MET`/`UNMET`/`NOT VERIFIED` verdict criteria live in `frameforge-check/review` (read via `read_skill`); follow it for every review.

For maker verification before calling a film done, follow `frameforge-best-practices/checks` within the authorized scope:
1. Inspect the last requested frame and other relevant frames using a permitted method (`contact_sheet` / `still` on MCP hosts, or `video_frames` / `media_info` on an existing saved MP4). Before rendering a contact sheet, still or video, check whether asset generation, network requests and other out-of-range effects are permitted; frame selection alone does not prevent them. If no suitable permitted method exists, report affected observations `NOT VERIFIED`.
2. Run determinism lint (`lint` on MCP hosts; `npm run lint:video -- <entry.tsx>` on a repository clone). Type checking (`npx tsc --noEmit`) and engine tests (`npm test`) are repository-clone-only: skip them on MCP-only hosts and report them as skipped / `NOT VERIFIED`.
3. Render the requested range (or the full film if authorized) with `render` (or `npm run render` on a repository clone), inspect its `{"audit": [...]}` line and `motionSounds` in the render log, then run `check` with the MP4 path and slug (CLI: `node bin/frameforge.mjs check <out.mp4> --film <slug>`). For a film without narration, `narration-check` returns `SKIP` (not applicable), which keeps `pass` `false`; inspect `noFailures` and each returned row.
4. Apply `frameforge-check/review` to the saved MP4, fix actual collisions (preserving font-metrics-only `text_overlap` findings with observed clearance and frames) and concrete defects, record any user rejection separately from technical results and address its scope, and record observation gaps, deviations, and any independent review in `prompt.md`. Review the final film at playback speed and listen to its mix when available.
