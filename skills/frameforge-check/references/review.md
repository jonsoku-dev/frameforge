# Saved-MP4 review criteria

Authority for reviewing a saved Frameforge MP4 against the verbatim request and brief. A check request is not permission to generate assets or render a replacement.

## Observing a saved MP4

- `check`: run on the saved MP4 path and film slug, keeping every returned row (`PASS`, `INFO`, `SKIP`, `FAIL`) verbatim. `INFO` and `SKIP` are not passes; for a film without narration, `narration-check` returns `SKIP` (not applicable), which keeps `pass` `false`, so inspect `noFailures` and each returned row.
- `video_frames`: inspect decoded frames of that exact saved MP4 (with SHA-256 and presentation timestamps) across transitions (including immediately adjacent transition frames, where a clear settled lockup can still jump when DOM structure or typography changes), settled reading intervals, and flagged intervals. For motion graphics, inspect the visual-development decisions against the saved output at delivery size—hero/asset craft, type, light, and composition as well as the action and information hierarchy—and inspect canvas and shader text visually because the DOM audit cannot see it.
- `media_info`: inspect stream metadata (codecs, resolution, frame counts, duration, audio channels and sample rate) and audio loudness/silence (mean/max dB and silent segments) on the exact saved MP4 with SHA-256. It reports track presence and volume only; it does not establish musical mood, rhythm, synchronization, or perceptual listening.

## Frame-number mapping

- Saved MP4 frame indices start at 0 even for a partial render: map frame 0 to the recorded composition start frame, and align an accessible reference with a different frame rate by time or event.
- A partial check or partial render does not establish results outside the observed range.

## Evidence and non-evidence

- Frames extracted from the saved MP4 (`video_frames`) and measurements on that exact file (`check`, `media_info`) are evidence for that artifact. Re-rendered `still` or `contact_sheet` images render current source and do not prove what is in a saved MP4.
- `brief.md` and `prompt.md` state intent and plan; any claims about results written there are targets to verify against the saved MP4, not evidence.
- All-PASS numeric diagnostics are not creative approval; review the saved output against the brief even when every numeric row is `PASS`, because a technically clean film can still fail visual quality.
- Sampled stills, contact sheets, and audio measurements do not establish normal-speed playback or audio listening.
- Inspect every `FAIL` and flagged interval against its purpose: report intentional holds or unresolved conflicts with the actual status intact without turning a `FAIL` or `SKIP` into a pass.
- A `text_overlap` finding compares DOM text layout boxes, not glyph ink. Inspect the reported saved interval at delivery size before deciding whether there is a visible collision (do not change thresholds or mark required text as decoration merely to remove the diagnostic).
- Keep technical results, self-review, and user acceptance separate. Preserve any prior user quality rejection and its scope (and for a maker revision, address its scope rather than reducing an overall quality rejection to a few legibility fixes); neither numeric `PASS` nor this review clears it or declares acceptance by itself.

## Verdicts and reporting

- Report each `must` and `forbid` clause from the request as `MET`, `UNMET`, or `NOT VERIFIED` with evidence, and repeat `brief.md` Gaps.
- If the saved video, brief, reference, mapping, observation method, playback, or listening is unavailable, mark the affected judgment `NOT VERIFIED` instead of inferring quality from numeric results.
- Record observed intervals, concrete defects (saved MP4 frame range or timecode, what was observed, why it is a defect), actual `check` rows, observation method (including SHA-256 and inspected frames), whether normal-speed playback and audio listening were performed, and what could not be verified.
