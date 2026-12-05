---
title: Render your first video
sidebar_label: Quickstart
slug: /quickstart
---

Render a three-second extract from `CafeMorning` and verify the video and audio streams.

## Preview the sample catalog

Install Node.js 24 or later, Chrome or Chromium, FFmpeg with `ffprobe`, and Python 3 with NumPy. See the [installation reference](https://github.com/jonsoku-dev/frameforge/blob/main/docs/install.md) for browser paths and environment variables.

```sh
git clone https://github.com/jonsoku-dev/frameforge.git
cd frameforge
npm ci
npm run dev
```

Open [the local studio](http://127.0.0.1:4317/) and select `cafe-morning` in the sample catalog. Its composition ID is `CafeMorning`.

## Export and inspect an MP4

In a second terminal, run these commands from the Frameforge checkout.

```sh
npm run render -- examples/samples/cafe-morning/entry.tsx CafeMorning renders/cafe-morning.mp4 --frame-range 0-89
ffprobe -v error -show_entries stream=codec_name,width,height,nb_frames -of csv=p=0 renders/cafe-morning.mp4
```

The output has an H.264 video stream at 1920 × 1080 with 90 frames and an AAC audio stream. Choose a new output path when rerunning the command. Frameforge protects existing output files.

[Sample source](https://github.com/jonsoku-dev/frameforge/tree/main/examples/samples/cafe-morning) · [Rendering reference in Korean](https://github.com/jonsoku-dev/frameforge/blob/main/docs/reference/rendering.md)
