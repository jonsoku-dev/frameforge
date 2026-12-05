---
name: frameforge-audio
description: Music and sound for a Frameforge film: audio.json spec (mood, bpm, sections, hits, sfx intents), generation, measurement, motion-derived sound effects, ducking. Use when sound is missing, stitched, too dense or needs tuning.
---

# Audio

Read `../frameforge-best-practices/references/sound.md` and `docs/audio-score.md`. Write `audio.json` from the scene table (sections on bar lines, hits on visual events with weight/style when needed, sfx intents with length), run `npm run score -- examples/samples/<slug>/audio.json`, measure with `scripts/assets/score-report.py`, and let the engine place effects from motion probes (`useMotionSound`, `<MotionProbe>`, `<MotionSound>`). Providers for effects: Openverse CC0 → synth; the pick is pinned in `sfx.json`.

For an outside project, `score`, `voice`, and normal render audio preflight write generated audio into `<project>/public/audio/generated/<slug>/`, and studio/render read `/audio/generated/<slug>/...` from that project folder. Reads or writes targeting the engine's shared `public/audio/generated/`, another project's paths, or symlinks remain blocked. When authorized, an explicitly supplied project `public/` WAV can also be used as `/music.wav`, and an explicit full-mix snapshot can serve a partial render without running preflight. Report any unavailable audio rather than claiming the soundtrack exists. Generated art, 3D, model, and map assets follow the same project-local `<project>/public/assets/generated/<slug>/` output and R(a) non-fallthrough rules (without audio's R(b) block on engine `public/assets/generated/`).
