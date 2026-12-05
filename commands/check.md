---
description: Review a rendered Frameforge film against its brief and saved output, preserving technical findings and creative-review gaps
argument-hint: <video.mp4> [film slug]
---

Check this Frameforge render: $ARGUMENTS

1. Call the `frameforge` MCP tool `read_skill` with `name: "frameforge-check/review"` (and `read_skill` with `name: "frameforge-check"` if maker verification steps also apply) and follow its saved-MP4 review criteria within the authorized scope. Read the available film brief, plan and prior user feedback; identify the exact saved video being reviewed. A check request is not permission to generate assets or render a replacement.
2. Call the `frameforge` MCP tool `check` with the video path and, when given, the film slug. Show the table rows as they come back.
3. For every `FAIL`, identify the measured finding and inspect the interval against its purpose, proposing a fix for an unintended defect while preserving intentional holds or unresolved conflicts intact per `frameforge-check/review`.
4. Review the saved output against the brief even when every numeric row is PASS, using `video_frames` and `media_info` per `frameforge-check/review` (saved-video evidence, frame mapping, and `NOT VERIFIED` rules).
5. Report each must and forbid clause as MET, UNMET or NOT VERIFIED with evidence and remaining gaps, state whether playback and listening were performed, and preserve any prior user quality rejection per `frameforge-check/review`.
