# studio {#스튜디오}

This is a studio reference copied from README. The design document is [../studio/spec.md](../studio/spec.md), and the process record format is Section 3, “Process Visibility” of that document.

## Execution and Entry Points {#실행과-진입점}

Works on Node 24 or higher. Checked on Node 24.20.0, npm 11.19.0.

```sh
npm ci
npm run dev
```

Preview: <http://127.0.0.1:4317>

The default entry point is `examples/samples/index.tsx`, which registers all sample works. You can copy the existing video code and local assets inside the project and then specify the entry point as follows.

```sh
VIDEO_ENTRY=examples/my-video/index.tsx npm run dev
```

The `public/` asset is referred to as `staticFile()`. In Studio, you pick and play scenes, and queue MP4/contact sheet renders in the Output tab (“Studio 2.0” below). There is no input value field. Preview is a development server and not a production service.

## studio 2.0 {#스튜디오-20}

Float with `npm run dev` (the default entry point is the entire sample). The design document is `docs/studio/spec.md`. Left composition rail (model/version badge), middle stage (safe area/title safe overlay, text cut outline), four inspector tabs on the right, timeline below (scene strip, sound strip, inspection strip, process markers).

- Planning tab: `prompt.md` and scene table of the work.
- Process tab: `process.json` execution history (creation, review, modification, render, inspection, request) in the most recent card. Click on the sheet thumbnail to move the frame, display review comments and resolved versions. If you write down a change request that specifies a frame, the request is recorded as execution (the agent picks it up). The record format is `docs/studio/spec.md` section 3, with additions `node scripts/process.mjs append <folder> '<json>'`.
- Adjustment tab: Instantly preview and change the values (text, color, timing offset, volume) that your work declares to `export const variables` and save them to `overrides.json`. Saving remains in the process as the modification is executed. Currently, none of the samples in the repository declare variables or have `process.json`, so the Process and Adjustment tabs are populated as new works are recorded.
- Output tab: Enqueue MP4/Contact Sheet renders, view progress (SSE), and display guard/flash/frame quality/volume/color tag result cards when finished. The result is `renders/studio/<slug>/`.
- The server API is loopback-only and rejects paths outside the project folder (`src/studio/server/`).

## Preview {#미리보기}

To launch just one work, give `entry.tsx` of that work as the entry point. For example, `VIDEO_ENTRY=examples/samples/cafe-morning/entry.tsx npm run dev` only opens `CafeMorning` (1920×1080, 30fps, 20 seconds).
