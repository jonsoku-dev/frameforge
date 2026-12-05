---
title: Frameforge
sidebar_label: Overview
slug: /
description: An open-source React video engine with a local studio, a command-line renderer, and skills for Grok Build.
---

Frameforge is an MIT-licensed React video engine. Write motion graphics in React and TypeScript, preview them frame by frame in the local studio, and export them with Chrome and FFmpeg.

## What you can build

- Create product videos, title sequences, and explainers as React compositions driven by the frame number.
- Keep audio instructions next to the scene code in `audio.json`. Frameforge can synthesize music and sound effects during a render.
- Export MP4 or PNG frames and run checks for text clipping, empty or frozen sections, and flashes.

## Try a sample

[Cafe Morning](https://github.com/jonsoku-dev/frameforge/tree/main/examples/samples/cafe-morning) includes the React composition, an audio specification, and the project brief. The [quickstart](./quickstart.md) renders its first 90 frames and shows how to check the resulting MP4.

## Work with Grok Build

The repository includes skills that give Grok Build instructions for reading a brief, editing a composition, and checking the output. The [Grok Build guide](./grok-build.md) covers setup and includes a sample prompt for rendering and checking an existing video.

## Explore the documentation

The [document index](https://github.com/jonsoku-dev/frameforge/blob/main/docs/README.md) links to installation, the API, samples, skills, and research. The overview, quickstart, and Grok Build guide are available in English, Korean, and Japanese. Detailed documents appear in their original language, mostly Korean.

Frameforge is an independent implementation. See the [compatibility and verification record](https://github.com/jonsoku-dev/frameforge/blob/main/docs/reference/verification.md) for the prototype’s tested scope.

[Source code](https://github.com/jonsoku-dev/frameforge) · [License](https://github.com/jonsoku-dev/frameforge/blob/main/LICENSE) · [API reference in Korean](https://github.com/jonsoku-dev/frameforge/blob/main/docs/reference/api.md)
