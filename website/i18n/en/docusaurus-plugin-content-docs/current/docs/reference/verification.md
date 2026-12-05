# Verification records and compliance investigations {#검증-기록과-호환-조사}

This is the verification record moved from README. The values ​​were measured on the date of each verse and have not been measured again now. The summary that the machine reads is `verification.json` in the repository root.

## current status {#현재-상태}

Currently it is **Partially compatible prototype**. Unmodified execution across existing projects, full functionality of the reference engine, and pixel-by-pixel output matching have not been verified.

## Verification results (2026-10-20) {#검증-결과-2026-10-20}

The 20-second TV spot in this section was omitted from the public release due to its actual branding. We only leave a record of the measurements at the time. Right now the number of tests and benchmarks in the repository is at `verification.json`.

- Passed TypeScript strict checks and Vite production build. `npm test` 138 cases passed (among them, `tests/core.test.tsx` 32 cases).
- Standard engine 4.0.537 1554 execution values (interpolate and its `posterize`·sectional `easing`, Easing, random, spring option combination, overshootClamping grid, measureSpring, interpolateColors 413, two verification functions 12, `Easing.circle`/`bounce` input fixation 20) All `1e-6` Within a match. For the 39 cases that recorded errors, check whether the same input produced the error. Regression 0.
- Sequence `playbackRate`/`trimBefore`/`freeze` behavior is verified by public tests in the baseline engine repository with expected values (nested multipliers, fractional frames 4.5, invalid multiplier values rejected). Unlike the standard engine, `premountFor`/`postmountFor` does not hide pre-raised children and does not draw anything. Components with side effects may have different mount times.
- License review and reference range: `docs/legal/`. The baseline engine implementation code was not copied, nor was it included in any product dependencies.
- Work: An actual branded 20-second TV spot (both work files and planning documents excluded from the public version) was fully rendered using CLI. The character truncation check passed for all frames.
- Sound: Audio files are not committed. In the specifications that describe the structure for each work (specification file for the spot (excluding the public version), `examples/samples/<slug>/audio.json`), `scripts/assets/score.py` synthesizes music and sound effects into `public/audio/generated/<slug>/`, and creates them automatically at the studio's first request and immediately before `npm run render`. The format and volume policy are `docs/audio-score.md`, and the spot measurement document is excluded from the public version.
- Guard reinforcement: Character truncation inspection also checks moving letters based on the resting position. If `playbackRate` of `Sequence` changes between frames, the studio throws an error (render mode doesn't catch it because it remounts every frame).
- Causes and corrections for character truncation: Gothic A1 900's Korean ink goes up to 0.87em above the baseline, but the font ascent is 0.80em, so the `line-height: 1` one-line mask cuts off the top 7%. We expanded the glyph mask by 0.1em upwards and 0.06em left and right (letters remain the same), and added a check to ensure that the render fails if the same defect occurs again.

## Command to check again {#다시-확인하는-명령}

```sh
npm test
npm run build
npm run benchmark
```

`npm run benchmark` reproduces the original observation recorded by `compatibility-benchmark.json`. Does not install or run the original baseline engine. Comparison of actual execution of the original and verification of fixture playback are separate evidence.

## REA benchmarking status {#rea-벤치마킹-상태}

On 2026-10-20, the package folder of the official tarball of Base Engine 4.0.537 was extracted and analyzed by REA. We only targeted JavaScript and intentionally did not analyze the compositor binary and FFmpeg dynamic library. Inventoryed 464 files and parsed 1 JavaScript bundle. All I wrote was a list of exports and a list of API surface differences, and I didn't import any implementation methods from the bundle. Evidence: `ev_263915abdb2bcf84299c7409fc4c06ae8f3d32af871605f72bbd75bf0492c9ab`.

## License and Source {#사용권과-출처}

The independently written code in this folder is provided under the enclosed MIT License. Third-party libraries and Chrome/FFmpeg are subject to their own licenses. We have no official affiliation with the reference engine. It does not imply a comprehensive legal judgment or unlimited rights guarantee for independent API implementations.

The confirmed standard Engine 4.0.535 distribution license specifies free status for individuals, commercial organizations with 3 or fewer employees, and non-profit organizations, and places restrictions on the sale/sublicense of derivative works that copy or modify the original code. Free eligibility is not determined solely by being in-house or local. You must check the current web terms and licenses for each distribution version separately.

The source of the official terms and conditions and license documents and the basis for judgment are located in `docs/legal/`.

The next real proof you need is a compliance test run with your existing project. Videos (`Video`/`OffthreadVideo`) are implemented in the "Media and Canvas" section of [api.md](api.md).
