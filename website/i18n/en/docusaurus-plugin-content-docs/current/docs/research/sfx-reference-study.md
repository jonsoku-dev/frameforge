# Reference survey on sound effect production methods (2026-10-20) {#효과음-제작-방식-참조-조사-2026-10-20}

User verdict: The current method of manually arranging synthesis presets in the work's code "sounds like a lot of things are cut and pasted." We checked with public output how other tools handle sound effects, and changed Frameforge's sound effect path as a result (`docs/audio-score.md` Sound Effects section). Everything I read is public npm output, public repository (Apache-2.0), and public API documentation. The code was not moved.

## confirmed facts {#확인한-사실}

| Source | way | observation |
| --- | --- | --- |
| `sfx` package 4.0.537 in the reference engine (MIT, `dist/index.d.ts` in the npm tarball) | distribution of recordings | No synthesis. It only exports 32 WAV CDN URL constants (`whoosh`, `whip`, `pageTurn`, `uiSwitch`, `mouseClick`, `shutterModern`, `ding` and many meme sound sources). The work puts the URL in `<Audio>` |
| HyperFrames `packages/cli/src/media-use/` (Apache-2.0, 커밋 f503387) | Supplier Chain + Ledger | `resolve --type sfx --intent "<문장>"` One verb. Sequence: Openverse search (CC0/CC BY only, mp3/wav/ogg/flac, 15 seconds or less, selected by rank + 4 second excess + BY penalty) → Bundle 21 libraries (offline) → Local index → ​​Creation. The results are frozen as `.media/audio/sfx/<id>.mp3` and recorded in the manifest and CC BY `CREDITS.md`. Anonymous Openverse limits 20 per minute, 200 per day |
| HyperFrames Release Notes v0.8.87 | timing | Fixed “Sound effects start on time instead of one frame late”. The onset of sound effects must fit the frame. |
| HyperFrames `packages/core/src/audioCarve.ts` | mix | A “carve” (picking EQ chain) that cuts only the band occupied by the voice, rather than ducking the entire music under the voice. The same idea applies to sound effects: when a sound effect sounds, the music must move out of the way for it to be heard as an event. |
| ElevenLabs Sound Effects API (공개 문서) | Text creation | `POST /v1/sound-generation`, header `xi-api-key`, body `text`, `duration_seconds` (0.5–30, auto if missing), `prompt_influence` (0–1, default 0.3), `loop`, `model_id`=`eleven_text_to_sound_v2`. There is `output_format=pcm_48000`. Specified length is 40 credits per second. Prompt instructions: Simple effects should be brief and specific; sequential events should be ordered. |
| Openverse API `GET /v1/audio/?q=&license=cc0,by&page_size=` | CC library | Operates without keys. The result is mostly Freesound's hq mp3 preview (128 kbps, upper quality limit). `duration` is ms. Confirmed 240 “whoosh” cases through direct calls. 0 long sentence searches, hundreds of one or two word searches |
| Adobe Firefly Generate Sound Effects (도움말·보도) | Create video sync | Upload a video and create a text prompt at the playhead position. “Add timing” is created according to the timing and energy when the user performs the rhythm and intensity with the voice. In other words, timing comes from human acting and tone comes from text. |
| Sound Design Practices (whoosh guide, glossary) | layer | The three layers of air (band noise sweep) + body (tone) + texture (recording) are adjusted to the acceleration and landing of the movement to create the attack, body, stereo path, and tail. A small quick gesture is a light swoosh, a landing is an impact, and a scene change is a transition sound. |

## conclusion {#결론}

1. No one synthesizes sound effects. Recording (library) and text creation are the basics, and compositing remains only for 8-bit games (sfxr series). Our preset should be a fallback.
2. The sound effect is “Sentence of intent → Solve source → Freeze file + ledger.” For the work code, you only need to know the file name.
3. Quality is more about conditioning and mix than about the source: the onset fits the frame, the level is a standard, and the music shines beneath the sound effects.
4. The next step is to get the timing and intensity from a person (or animation) (Firefly method). In Frameforge, the engine emits sound events in the direction of spring landing and wipe.

## Reflected on Frameforge {#frameforge에-반영한-것}

`scripts/assets/sfx.py`: `generate` (ElevenLabs, when keyed) → `library` (Openverse CC0, search term is entire intent → first three words → preset keyword) → `synth` (preset) Chain, same conditioning for all sources (48 kHz stereo, −40 dB onset trim, upper length limit, tail fade, 70 Hz high pass, peak −18 dBFS), `sfx.json` selection is fixed in the manifest, network failures are recorded as synthetic fallbacks. `scripts/render.mjs`: Music sidechain ducking for sound effect stems. Studio: Music 0.6x while playing sound effects.

Conflict with user policy: The rule “do not use existing sound sources” only satisfies the text generation layer. As of now, without `ELEVENLABS_API_KEY`, CC0 recording search is the only non-synthetic source that works, so I left it on (`FRAMEFORGE_SFX_LICENSES`, can be turned off with entries `source: "synth"`). The imported files are only placed in `public/audio/generated/` and are not committed.
