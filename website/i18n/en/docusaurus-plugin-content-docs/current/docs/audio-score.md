# Music creation for each piece {#작품별-음악-생성}

Do not place audio files in the storage. Each work with sound has a specification file, and `scripts/assets/score.py` synthesizes music and sound effects from that specification when necessary. The results are written in `public/audio/generated/<slug>/` and this folder is in `.gitignore`. Even if deleted, it will be recreated on the next request or render.

## Specification Location {#사양-위치}

- Sample: `examples/samples/<slug>/audio.json`
- There are no specifications for works without sound.

`slug` must be the same as the folder name. If they are different, the generator produces an error. Like `template.audio.json` in the template, files named `<slug>.audio.json` are compared with the value obtained by subtracting `.audio.json` from the file name.

## specification format {#사양-형식}

```json
{
  "slug": "demo-spot",
  "fps": 30,
  "durationSeconds": 30.0,
  "bpm": 120,
  "key": "C major",
  "mood": "upbeat",
  "sections": [
    {"from": 0, "to": 5, "energy": 0.25, "label": "problem"},
    {"from": 5, "to": 22, "energy": 0.8, "label": "features"},
    {"from": 22, "to": 27, "energy": 0.6, "label": "promise", "role": "break"},
    {"from": 27, "to": 30, "energy": 0.1, "label": "hold"}
  ],
  "hits": [5.0, 22.0],
  "sfx": [
    {"name": "click", "preset": "click"},
    {"name": "whoosh", "preset": "whoosh", "variant": 3},
    {"name": "rise", "preset": "riser", "length": 3.5}
  ],
  "seed": 11,
  "loudness": {"I": -24, "TP": -2},
  "provider": "synth"
}
```

| field | meaning |
| --- | --- |
| `durationSeconds` | The exact length of `music.wav`. Adjust the number of samples (48 kHz × length) |
| `bpm` | 60–180. Determine the length of one beat and the measure (4 beats). If the mood is outside the normal range, a warning line is left on stderr and it is made as is. |
| `key` | `<으뜸음> major` or `minor`. The tonic note is C C# D D# E F F# G G# A A# B |
| `mood` | One of the 13 below. Choose the instrument, progression, rhythm, and space |
| `sections` | It must continue seamlessly from 0 seconds to the end. Each section lasts at least one night. `energy`(0–1) sets density, filter, and volume. `label` is a human-reading note |
| `sections[].role` | Select. Automatic judgment is overwritten with one of `intro`, `verse`, `build`, `drop`, `break`, or `outro` |
| `hits` | Array of numbers (seconds) or `{"at": 초, "weight": 0–1, "style": "slam"｜"lift"｜"soft"}` objects (may be mixed). Numbers determine weight in context. If `weight`, `style` of the object are optional, that value wins. "Hits" section below |
| `sfx` | One file per name (`<name>.wav`). `intent` Resolve the source in a sentence (sound effect clause). Placement is determined by the work code. |
| `sfx[].source` | Select. `auto` (default), `library`, `synth`. sound effect verse |
| `sfx[].variant` | Select. 1–3, Basic 1. Three sounds with different characteristics for each synthesis preset. |
| `sfx[].length` | Select. Length in seconds (0.05–10). If not, preset default length |
| `seed` | Change random details. Same specifications and same seeds produce the same bytes. |
| `loudness` | Music's target integrated loudness `I` (LUFS) and true peak `TP` (dBTP) |

Existing specifications without selection fields operate as is.

## section role {#구간-역할}

Each section has one role. If `role` is not present, the energy and neighboring sections are determined. If the first judgment is correct, it stops there.

1. If there is more than one section and it is the last section, `outro`.
2. If it is the first section and the energy is less than 0.4, `intro`.
3. If the energy is above 0.75, `drop`.
4. If the previous section is 0.75 or more and 0.15 or more lower than that, `break`.
5. If the next section is higher than 0.1, `build`.
6. The rest are `verse`.

| role | What to do |
| --- | --- |
| `intro` | The pad comes out in front. Arpeggios at half speed. Kick energy starts from 0.45 |
| `verse` | Kick (starting at 0.3), Snare (starting at 0.4), closed hi-hat, pattern bass. Ghost notes start at 0.55. Arpeggio starts at 0.6 |
| `build` | The snare roll tightens to 4, 8, and 16 minutes in the last two measures. The filter opens 1.5 octaves further along the section. riser at the end |
| `drop` | Full kit, open hi-hat, ghost note, sidechain max, lead (step) voice |
| `break` | The drum falls out and the pad comes up. The bass plays long notes in each measure. |
| `outro` | Pad centered, drums only when there is energy left. Reduces to silence until the end |

## How music is made {#음악이-만들어지는-방식}

- Mars. For each mood, two or three major and minor progressions are allowed, and one is selected as the seed. One chord per word. Each mood list contains one or more progressions with chords borrowed from other modes (major: ♭VII, iv, ♭VI; minor: V in harmonic minor, IV in Dorian, ♭II in Neapolitan). After the last hit, resolve by staying on the tonic chord.
- Rhythm. For each mood, there are 16 bars of kick, snare, hi-hat, bass, and lead patterns. Capital letters are accents, `g` is a ghost note, and `o` is an open hi-hat (only opens in the drop). Odd 16th notes are delayed by the swing of the mood (50–66% MPC style). The beat position is ±4 ms and the intensity is ±12%. Shake like a human (determined by seed). The hit itself doesn't shake.
- Energy. For hi-hats, at less than 0.3, 8 beats only, at less than 0.5, 8 minutes, and all patterns above that. Bass: one note per bar below 0.4, only 4th position below 0.5.
- musical instrument. All receive ADSR and century.
  - Superso: For each note, 7 detuned sawtooth waves (aliasing is reduced with PolyBLEP) are spread out to the left and right.
  - Pulse: A square wave with slowly moving pulse width (PWM).
  - Subtractive synthesis: Sawtooth, square, pulse, and triangle waves are passed through a resonant two-pole state variable filter (SVF). Filter cutoff follows energy, build progression, mood LFO, and note-by-note filter envelope.
  - FM: 2 operators. Used for bells, electric piano, and classical arpeggios.
  - Plug: Car Plus-Strong String.
  - Kick: Click transient, sign of downward pitch, overlapping serves.
  - Snare: Bandpass noise burst, 180 Hz tone, short decay.
  - Hi-hat: Bandpass noise. Closed and open have different attenuation lengths.
  - Pad: Passes two detuned sawtooth waves through a slow filter, creating stereo with a modulated delay chorus.
  - Base: Filtered sawtooth/square/pulse wave, or sine/808. The envelope follower of the kick bus presses into the sidechain.
- Fill. A four-sixteenth note fill (either snare, tom, or shuffle) is added on the last beat of every section boundary without a hit, and the snare and hi-hat on that beat are left out.
- hit. Each hit has a weight (0–1) and all elements are proportional to the weight. If all the hits are the same full stack, even if it hits twice within 15 seconds, it will stop and then make a slamming sound.
  - The weight is determined in the number hit as follows. Starting at 0.4, add the energy increase in the section before and after the hit × 0.9, and at the end of the build section, add 0.15. If it is closer than 4 measures (16 beats) to the previous hit, multiply by `0.5 + 0.5 × 거리/16박`. Do not exceed 1. A 120 BPM 15-second sample (energy 0.25 → 0.6 at 2.5 seconds, no rise at 12.5 seconds) becomes 0.715 and 0.4.
  - `slam` (default): Over the preceding beat, a snare roll speeds up and grows louder (weight at least 0.4, 2–8 hits). The riser requires a weight of at least 0.35. Its duration is scaled by (0.4 + 0.6w) and volume by (0.3 + 0.7w). The kick always plays with volume scaled by (0.5 + 0.5w). A sub drop plays above 0.5 weight. The crash uses a volume multiplier of (0.25 + 0.75w) and a strong reverb send. When the weight exceeds 0.6, the drums mute for half a beat before the hit. The harmony voices and hi-hat drop by 0–6 dB (6 × w) during the beat before the hit.
  - `lift`: Riser, 5 open hi-hats, reverse crash swell, kick. No sub, mute, no dip.
  - `soft`: One kick and a short reverb swell. No risers, rolls, serves, mutes or dips.
  - Weight 1 is the same as the old full stack. The studio timeline (`src/studio/model.ts`) also shows object hits at position `at`, but the weight and style are not visible.
- space. Each bus has an amount sent to reverb and delay, and the mood increases or decreases that amount. The reverb is Schroeder type (4 comb filters, 2 all-pass, pre-delay, slightly different right channel delay), and the delay is ping-pong according to the tempo (mostly 8 minutes).
- Master. The order is one-pole shelf EQ tilt, bus compressor (soft knee, attack/release), mid/side width (side below 180 Hz is mono), section ride, and limiter without look ahead. The section ride adjusts the gain for each section so that the RMS of each section is `7 × (1 − energy)` dB below the highest energy section and repeats it again behind the limiter. So the section RMS order follows the energy order. If there is a hit at the boundary where the energy drops, the volume of the previous section will drop past the hit and into the next beat. The limiter places the ceiling at 9.5 dB above the RMS of the noisy section.
- The end. During the last section (the last 2 seconds if it is shorter than the last 2 seconds), it decreases to silence in a cubic curve.

| mood | bpm | pad | bass | upper voice | drop lead | kit and groove | space |
| --- | --- | --- | --- | --- | --- | --- | --- |
| upbeat | 100–140 | sawtooth | Sawtooth, octave 8 minutes | Pluck 8 minutes | Superso staff | 4 beat kick, ghost snare, swing 52 | Medium reverb, 8 minute delay |
| calm | 60–100 | sawtooth (dark) | autograph, 2 minutes | Pluck 4 minutes | FM keyboard (from 0.6) | Halftime, swing 54 | long reverb |
| dramatic | 70–130 | sawtooth | sawtooth, long | Pulse 8 minutes | Super So Brass | Cinematic Kit, a Rare Strike | big reverb |
| minimal | 90–130 | None | sign | Pluck, random order | None | Rare kick, ghost snare | delay center |
| tech | 110–140 | PWM | square, 16 minutes | Pulse 16 minutes, resonance strong | super cow | 4-night kick, 16-minute hi-hat | short reverb |
| warm | 70–110 | triangle | triangle, 5 degrees | plug | FM keyboard (from 0.5) | Lo-fi kit, swing 56 | dark tilt |
| corporate | 95–125 | sawtooth | sawtooth 8 minutes | plug | FM Piano (from 0.55) | 4 night kick | bright tilt |
| lofi | 70–95 | sawtooth (dark) | sign | None | FM electric piano (from 0.25) | Lo-fi kit, drum low pass, swing 60 | Tilt to cut down on high frequencies |
| house | 118–128 | sawtooth | sawtooth, back teeth | plug random | Superso back staff | 4-beat kick, back beat open hi-hat, strong side chain | middle |
| hiphop | 80–100 | sawtooth (dark) | 808 | FM bell 4 minutes | None | Boom bap kick, ghost snare, swing 58 | short reverb |
| cinematic | 60–110 | sawtooth | sawtooth, long | pulse ostinato | Super So Brass | Cinematic Kit, Tom Peel | very loud reverb |
| ambient | 60–90 | Sawtooth, slow attack | sign drone | FM 벨 | None | Almost none (small ghosts) | Very long reverb, long delay |
| chiptune | 120–170 | None | pulse, octave 16 minutes | Pulse 16 minutes | pulse | Chip Kit (Square Kick, Step Noise) | almost dry |

## Rules for making an arrangement sound like one song {#편곡이-한-곡으로-들리게-하는-규칙}

The generator divides the specification time into two layers. Automation (energy, filter, section level) follows the seconds in the specification and ramps over one measure before the boundary (half that if the neighboring section is less than two measures). The organization (which instrument plays) changes only at bar lines. The phase of the node line is chosen to be `hits` (weight 2) and the section boundary is closest to the node line, and each boundary is pulled to the nearest node line. So a 120 BPM song with strikes at 2.5 and 12.5 seconds will have bar lines starting at 0.5 seconds, and sections shorter than half a bar will lose their orchestration turns (remaining in the automation). A peel is only entered at a boundary where the energy rises by more than 0.2, that is, at a distance of at least two measures from a strike or previous fill. There is no need to go into the last section. The level width between sections is 4 dB between energy 0 and 1.

`scripts/assets/score-report.py` is produced together with `--spec`, as well as `continuity` (a level step greater than 5 dB in a 0.25 second window, excluding immediate and end fades after hitting) and `arrangement` (where the spectral flux above 1 kHz per beat changes by more than twice that of the preceding beat). The closer both are to 0, the more like one song it is.

## Sounds from movement (2026-10-20) {#움직임에서-나오는-소리-2026-10-20}

Instead of placing sound effects on the frame by hand, you tell the engine the value of the piece's movement, and the engine searches for sound events. Since the timing, intensity, and left and right positions come from the animation, the sound does not lag, overlap, or stick in the wrong place.

- `useMotionSound(key, value, {family, axis})` or `<MotionProbe id value family axis />` within a loop: Report one value per frame. `family` is `card` (panel/card), `shape` (main character form), `text` (headline), `wipe` (front wipe), `camera`. `axis` is `x`·`y` (pixel movement), `scale`, `progress` (progression from 0 to 1).
- `<MotionSound src role families quiet volume />`: Declare once which file will be used for which role. The roles are `move` (when the movement starts, wipe and slide), `land` (when the spring first touches the target; if there is an overshoot, it is where it first touches, not where it stops), and `appear` (when the progress value exceeds half). In `quiet`, write the frame of music `hits`. No derived sound is added in the half second before or after it (the music produces the impact).
- Event derivation traverses even long sample arrays without limit to function arguments. The 200,001 samples were verified at the function level and do not guarantee render times or memory usage for entire long works.
- Derivation rule (`src/core/sound.ts`, pure function): Stop changes below 0.4% of the value range. Movements less than 15% of range are ignored. If you move more than 4 frames, `move` (strength = movement distance × maximum speed, if x-axis, ±0.6 pan in direction). If it stops, `land` (velocity = speed just before arrival, if overshoot, +0.3). `text` is only `land` per key. Then one in half a second (counting, start+landing pairs of the same gesture are allowed), and if the same file has already been sounded three times in the previous four seconds, it is skipped (forward pass per file: busy sections leave the first three of each sound, and other sounds, such as bursts after three chain blips, go in as is). The volume is the declared value × (0.55 + 0.45 × intensity).
- Render: After drawing all the frames, the bridge `soundClips()` clips them, and the renderer pans each file in its entirety and adds it to the mix (with the exception of half a second of hand-placed sound effects). Frame, role, intensity, and pan are recorded as `motionSounds` in the render log. Studio: When you select a work, the same clip is created and played by sampling all frames at a time of 60 frames without DOM (panning is omitted).
- cafe-morning is the first example: we erased the hand-placed `<Sequence>` set and replaced it with six probes and a set of `MotionSound`.

## sound effect {#효과음}

For sound effects, the `sfx[]` item in the specifications is one file. Items include `name` (file name) and `intent` (one sentence about what it means, English is better for searching), optional `length` (second, if it is one event, be sure to write it: library recordings sometimes contain multiple events), `source` (`auto`·`library`·`synth`, default `auto`), and `preset`·`variant` for fallback. If you write `preset` without `intent`, it is synthesized as before.

`scripts/assets/sfx.py` resolves the source in this order (2026-10-20, basis is `docs/research/sfx-reference-study.md`).

| order | source | condition | result |
| --- | --- | --- | --- |
| 1 | `library`: Openverse audio search (no key, anonymous 20 per minute, 200 per day, can be replaced with `OPENVERSE_URL`) | Default CC0 only. CC BY allowed as `FRAMEFORGE_SFX_LICENSES=cc0,by` | The search term is the entire intent → first three words → preset keyword. mp3/wav/ogg/flac, under 15 seconds, rank + 2.5 second excess + BY penalty, choose one. Most Freesound hq mp3 previews (128 kbps). When you use CC BY, `CREDITS.md` appears and must be indicated when posting. |
| 2 | `synth`: Preset below | always possible | Fallback when there is no network or search is empty. The reason is left in the manifest |

All sources undergo the same conditioning: decoded to 48 kHz stereo, −40 dB relative to peak, onset cut to 3 ms ahead of first sample to frame, capped at `length` (intent-based 3 seconds if none, default length for presets), 10 ms tail fade, 70 Hz highpass, peak −18 dBFS. The selection is fixed at `public/audio/generated/<slug>/sfx.json` (provider, source id·url·title·author·license, onset trim ms, length). If the entry hashes are the same and the file exists, the network is not rewritten. Since library results may change over time, reproducibility lies in the manifest and generated files. Imported files are not committed.

mix. The renderer combines the sound effects into one stem and sidechain ducks the music to that stem (`sidechaincompress` threshold 0.02, ratio 4, attack 5 ms, release 180 ms; measuring 3.7 dB for pop and 6.4 dB for ding at cafe-morning). The studio approximates this by lowering the music elements to 0.6 times while the sound effects sound. Placement density rules and renderer guards use the `docs/samples/rules.md` sound clause.

### Composite Presets (Fallback) {#합성-프리셋-폴백}

All details are determined from the seed and name. If you write the same preset under two names, you will get different takes.

| preset | default length | variant 1 / 2 / 3 |
| --- | --- | --- |
| `click` | 0.20 seconds | 2.2 / 3.0 / 1.6 kHz short click |
| `pop` | 0.25 seconds | Upward pop, medium/high/low |
| `whoosh` | 0.60 seconds | Bandwidth noise passing from left to right. Dark (150 Hz–2.5 kHz) / Medium (300 Hz–6 kHz) / Light (800 Hz–12 kHz) |
| `impact` | 0.90 seconds | Sub (deep falling sine) / Metal (non-integer partial tone) / Paper (rustling noise hitting) |
| `riser` | 2.00 seconds | Noise and Tone / Noise Only / Tone Centered |
| `ding` | 0.80 seconds | FM species. 1320 Hz / 1760 Hz / 1047 Hz, different modulation ratios |
| `tick` | 0.05 seconds | Noise ticks above 3/5/8 kHz |
| `swell` | 1.00 seconds | Open chords and noise. Major 3rd chord / sus4 / Minor 7th chord |
| `stinger` | 1.20 seconds | Short superso chord hits, kicks, short crashes. Chapter / sus4 / Dan 7 |
| `shimmer` | 1.50 seconds | High-pass noise sweep. Go up / Go down / Go up and go down |

## When created {#생성-시점}

- Direct: `npm run score -- examples/samples/<slug>/audio.json`. If there are no arguments, all `examples/**/audio.json` is processed. `--force` recreates the results even if they are up to date. For each specification, one line of JSON (slug, files, measured I/LRA/TP, soft limit step, seconds taken) is output to stdout. Warnings and instructions go to stderr.
- Studio: If the Vite development server receives a request for `/audio/generated/<slug>/<file>` and the file is not found, it finds the specification `examples/samples/<slug>/audio.json`, runs the generator synchronously, and sends the file. One line `[score] <slug>: ...` remains in the server log. If there are no specifications, proceed as usual.
- Render: Creates `audio.json` in the entry file folder before `npm run render` launches Vite. If entry is sample set `examples/samples/index.tsx`, there is no `examples/samples/audio.json`, so nothing is generated. One work is rendered as `entry.tsx` of the work (`scripts/render.mjs`).

Write the original specification text and the hash of the `GENERATION` constant (`scripts/assets/score.py`) in `.spec.sha256` in the same folder. If all output files exist and have the same hash, they are skipped. If you just change the generator code, it will not be created again, so use `--force` or raise `GENERATION`. For sound effects, each item is hashed separately and placed at `sfx.json`. The hash is recorded after writing all files, and each file is written with a temporary name and then renamed, so if the execution stops in the middle, the next execution starts again from the beginning. One 30-second track takes 3–5 seconds on this repository's development machine (Apple M4 Pro), depending on the mood (measured at 3.1–5.1 seconds).

## Volume Policy {#음량-정책}

The music is adjusted to `I` and `TP` of the specifications using ffmpeg `loudnorm` 2-pass. If the original LRA is larger than the target, the loudnorm turns into a compressor that suppresses the intentionally quiet lead-in, so the LRA target is raised to the measured value (7–50 LU) so that the second pass ends with one linear gain. The master limiter catches the peaks first, so it usually ends up being linear on the first try. If there is still no room for true peak, try again by setting the tanh soft limit at 5, 3, and 2 times the RMS in order, and if it does not work, it will fail. The sound effect is set to sample peak −18 dBFS. All 48 kHz, 16-bit, stereo PCM WAV.

The generator checks two things with assert before normalization. In the signal just before the limiter, the first 150 ms of a hit with a weight of `slam` or greater than 0.5 has the largest peak within 0.5 seconds before and after that hit (lighter hits and `lift`, `soft` only need to be greater than 40 ms immediately before and after the peak interval, since light hits are intentionally not louder than the surroundings), and the RMS of the last second is 20 ms greater than the largest 1-second interval. Is it lower than dB?

## measuring tool {#측정-도구}

`python3 scripts/assets/score-report.py <music.wav> [--spec <audio.json>]` prints one line of JSON.

- `I`, `LRA`, `TP`: ffmpeg loudnorm measurements.
- `peak_dbfs`, `crest_db`: Sample peak and peak minus total RMS.
- `balance`: Ratio of energy below 120 Hz, 120 Hz–2 kHz, 2–8 kHz, and above 8 kHz measured by numpy FFT.
- `correlation`: Left and right correlation coefficient.
- `rms_per_second`, `loudest_second`: RMS in 1 seconds and the largest 1 seconds.
- If you give `--spec`, `rms_db` and `correlation` are added to each section, and `rms_follows_energy` tells you whether the section with low energy is always quieter.
- If you give `--spec`, you also get `hits[]`. `pre_gap_ms` is the time until the last drum attack before the hit (look for spectral flux peaks above 1 kHz, so quiet snare rolls can be missed), `peak_db` is the sample peak from 20 ms before to 150 ms after the hit, `over_rest_db` is how louder that peak is than other peaks 0.5 seconds before and `dip_db` is 120 Hz–2 kHz. It is the difference between the same beat one beat before the hit of the level compared to the beat before the hit (an approximation that moves together when section transitions overlap).

To see what the fade out does to the LRA, cut off the end and measure it. Example: `ffmpeg -i music.wav -t 17 -af loudnorm=print_format=json -f null -`.

## crystallinity {#결정성}

The random number of the music is set to `seed`, the sound effect is set to `seed`, the seed is set to CRC32 of the name, `variant`, and the length (ms). Even if you add or subtract sound effects, the byte of the music does not change. In ffmpeg output, metadata is removed with `-fflags +bitexact` and `-map_metadata -1`, and the length is re-adjusted in sample units. On the same machine, with the same numpy and ffmpeg, the same specification produces the same bytes. In different versions of numpy or ffmpeg, the bytes may be different even though the sound is the same.

## quality {#품질}

This is music synthesized with numpy. Arrangement rules and measurements (bandwidth balance, crest, stereo correlation, section RMS order) adhere to the above standards, but are not a substitute for the composer writing the melody or the recording instrument. To change to a licensed sound source, change `<Audio src>` of the work to that file and delete the specifications.

What you need: Python 3, numpy, and ffmpeg in your PATH (other paths are `FFMPEG_PATH` or `FFMPEG`).
