---
name: frameforge-render
description: Render a Frameforge composition to MP4 or a contact sheet, with frame ranges, parallel chunks, piped encoding and idempotency checks. Use when the user asks to render, export or make a still.
---

# Render

On MCP hosts, use `render` (with optional `frame_range`, `concurrency`, `idempotent_frames`, `audio_snapshot`, `audio_snapshot_manifest`), `contact_sheet`, or `still`, then run `check` (and `video_frames` / `media_info` to inspect the saved MP4). From a repository clone: `npm run render -- <entry.tsx> <CompositionId> <out.mp4>` (options `--frames 30,120` for a contact sheet PNG, `--frame-range a-b`, `--concurrency N`, `--check-idempotent`; `--pipe` and non-MP4 containers are repository-clone-only). Restrict output and observation to the authorized scope. Asset preflight can run before the requested frames. Check its inputs and authorization. Mixed frame sizes and existing output paths stop rendering. The audit records text clipping at the rendered position without stopping. The CLI and MCP `check` report unmarked clips as FAIL and clips marked with `data-clip="allow"` as INFO. After rendering, run MCP `check` or `node bin/frameforge.mjs check <out.mp4>`. Assess only the rendered range.

To check selected transitions during a video render, pass `idempotent_frames` to `render` (CLI: `--check-idempotent --idempotent-frames 0,30,120`). The result lists the frames actually compared; unchecked frames and creative quality remain unverified by this test.

On POSIX, for a partial video, an explicitly selected project-relative WAV snapshot and its matching version 1 manifest (composition, fps, durationInFrames, sha256; prepared with `audio_snapshot_prepare` on MCP hosts) may be supplied with `audio_snapshot` and `audio_snapshot_manifest` plus `frame_range` (CLI: `--audio-snapshot <file.wav> --audio-snapshot-manifest <file.json> --frame-range a-b`). Both paths and a partial frame range are required; this mode cannot be combined with silence or a contact sheet. Do not select a snapshot automatically or silently replace a missing one. Report the actual audio source and scope from the summary. The snapshot's current-source equivalence and perceptual listening remain NOT VERIFIED without separate evidence; this mode does not establish an absolute offline or byte-access guarantee.
