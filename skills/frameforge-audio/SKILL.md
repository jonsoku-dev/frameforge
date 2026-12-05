---
name: frameforge-audio
description: Music and sound for a Frameforge film: audio.json spec (mood, bpm, sections, hits, sfx intents), generation, measurement, motion-derived sound effects, ducking. Use when sound is missing, stitched, too dense or needs tuning.
---

# Audio

Read `frameforge-best-practices/sound` and `docs/audio-score` (both via `read_skill`). Write `audio.json` from the scene table (sections on bar lines, hits on visual events with weight/style when needed, sfx intents with length), generate with `score` on MCP hosts (CLI: `npm run score -- examples/samples/<slug>/audio.json`), and let the engine place effects from motion probes (`useMotionSound`, `<MotionProbe>`, `<MotionSound>`). Detailed WAV acoustics (`python3 scripts/assets/score-report.py`) are repository-clone-only: skip on MCP-only hosts and report as skipped (use `media_info` on the rendered MP4 to check audio stream presence and mean/max loudness). Providers for effects: Openverse CC0 → synth; the pick is pinned in `sfx.json`.

For an outside project, `score`, `voice`, and normal render audio preflight write generated audio into `<project>/public/audio/generated/<slug>/`, and studio/render read `/audio/generated/<slug>/...` from that project folder. Reads or writes targeting the engine's shared `public/audio/generated/`, another project's paths, or symlinks remain blocked. When authorized, an explicitly supplied project `public/` WAV can also be used as `/music.wav`, and an explicit full-mix snapshot can serve a partial render without running preflight. Report any unavailable audio rather than claiming the soundtrack exists. Generated art, 3D, model, and map assets use `<project>/public/assets/generated/<slug>/`. Outside runs resolve these asset URLs in the project and block access to slug-specific generated assets in the engine. The shared CC0 scan cache lives in the engine's `.cache/frameforge-scans/`.
