# Remotion License Review and Frameforge's Reference Scope (2026-10-20) {#remotion-라이선스-검토와-frameforge의-참조-범위-2026-10-20}

This document sets out the boundaries that Frameforge adheres to while referencing Remotion. This is not legal advice, but a decision made after reading the original license text. If the size of the corporation changes or it converts to commercial services, it will be reviewed again.

## Original text referenced {#참조한-원문}

| material | identifier |
| --- | --- |
| GitHub `remotion-dev/remotion` main | commit `051aeb2d5fd02a1870932195ac357a26e03d1c5d` (2026-10-19) |
| `LICENSE.md`, `packages/core/LICENSE.md` | commit above |
| `packages/docs/docs/terms.mdx` (Terms and Conditions) | commit above |
| `packages/docs/docs/license/faq.mdx` | commit above |
| npm `remotion@4.0.537` tarball | sha256 `e75511d3bc8ec4a981bfc125d5fb519a7aa190e249af99860a58fbda1375e3e4` |
| 5.0 License Change Proposal | PR #3750 |

## Summary of provisions (original citation) {#조항-요약-원문-인용}

허용. Free License 자격은 "an individual", "a for-profit organization with up to 3 employees", "a non-profit", "evaluating ... not yet using it in a commercial way". 허용 용도는 "to use the software ... for the purpose of creating videos and images and to modify the software to their own liking".

소스 열람. Terms: "The source code of the Remotion Software can be studied on GitHub."

금지 1 (파생물 재라이선스). "It is not allowed to copy or modify the Remotion Software for the purpose of selling, renting, licensing, relicensing, or sublicensing one's own derivative of the Remotion Software."

금지 2 (역공학). "It is not allowed to reverse-engineer, disassemble, reverse-compile, or otherwise attempt to derive the source code of any part of the Remotion Software or Services that is not provided by Remotion in source code form."

The 5.0 change (PR #3750) changes the wording of Prohibition 1 to "source-code" and adds a ban on operating rendering services where users upload their own Remotion code. The substance of the derivative clause is the same.

Package-specific license (package.json `license` field, 4.0.537). `remotion`, `@remotion/google-fonts`, `@remotion/player`, `@remotion/renderer`, `@remotion/cli` are Remotion License. `@remotion/transitions` is `UNLICENSED`. `@remotion/paths`, `@remotion/shapes`, `@remotion/media-utils`, `@remotion/preload` are from MIT. In `@remotion/animation-utils`, LICENSE.md is the MIT text, but there is no license field in package.json.

## judgment {#판단}

Frameforge is distributed by MIT. Do not copy or closely copy the code of the Remotion License package, as this constitutes "relicensing one's own derivative" in Prohibition 1. The rules remain the same after this document.

The three permitted references are:

1. Match the API name and argument type with the public document (remotion.dev/docs) and public type declaration (`dist/*.d.ts`).
2. Run the npm package on Node and record only input and output (black box oracle). This is an evaluation use of my personal qualifications and does not constitute product dependency.
3. Inventory the export list and module structure of an npm bundle with REA. Only JavaScript output with open source is targeted, and `@remotion/compositor-*` binaries, FFmpeg dynamic libraries, and Lambda output are not opened as they are within the scope of Prohibition 2.

Implementation file view history. I read `packages/core/src/random.ts` to check what public algorithm the random number generator is. The result is a string hash in the mulberry32 (Tommy Ettinger, public domain) and Java `String.hashCode` style. Frameforge's `random` was written from the definitions of these two public algorithms, and the output was verified against the npm package execution values. There is one Remotion-specific fact taken from this file: The point is that the number seed is multiplied by `10000000000` and put into the generator, and it was unavoidable to produce the same random number sequence, so it was used as is. Although it was determined that algorithms and constants are not expressions subject to copyright protection, the option of discarding these constants and giving up random number sequence compatibility is also open. No other implementation files were read. Test files `packages/core/src/test/wrap-sequence-context.tsx`, `sequence-playback-rate.test.tsx`, and `sequence-premounting.test.tsx` were read to specify the expected behavior of sequence timing. I didn't actually run the harness, only the input and output pairs that the test expected were moved to the expectations from the Frameforge test. The harness code was not translated into the product code.

## Assuming eligibility {#사용-자격-가정}

The operator of this repository is an individual and qualifies for a Free License. A company license is required for a commercial organization with 4 or more people to run npm packages and recreate Oracle. Just reading the repository's sources and documentation does not require purchasing a license.

## unresolved {#미해결}

The definition of "derivative" is not in the license. I read that API-compatible implementations without copying the code are not subject to the wording of the clause, but to confirm, you will need to contact hi@remotion.dev or review by an attorney.
