---
title: Use Frameforge with Grok Build
sidebar_label: Grok Build
slug: /grok-build
---

Frameforge ships skills that Grok Build can use for local video work. The skills describe how to turn a brief into a React composition, render it with Frameforge, and review the output. Frameforge performs the render locally.

## Register the Frameforge skills

Install the [Grok Build CLI](https://x.ai/build) and complete the [Frameforge quickstart](./quickstart.md). Run these commands once from a fresh Frameforge checkout in a POSIX shell.

```sh
mkdir -p .grok/skills
for skill in skills/frameforge-*; do
  ln -s "../../$skill" ".grok/skills/${skill##*/}"
done
grok inspect
```

These links register the skills for this checkout. In `grok inspect`, look for `frameforge-create`, `frameforge-render`, and `frameforge-check`.

## Render a sample with Grok Build

Start a Grok Build session from the Frameforge checkout and enter this prompt.

```text
Use the frameforge-render and frameforge-check skills.
Render frames 0–89 from examples/samples/cafe-morning/entry.tsx,
composition CafeMorning, to renders/cafe-morning-grok.mp4.
Use ffprobe to report the video codec, dimensions, frame count, and audio codec.
Keep the sample source files as they are.
```

Look for the MP4 at the requested path and compare the reported streams with the [quickstart's expected output](./quickstart.md). The prompt covers the render and stream checks. To try scene authoring, open a separate session and start with the `frameforge-create` skill.

[Frameforge skills](https://github.com/jonsoku-dev/frameforge/tree/main/skills) · [Grok Build CLI skill discovery](https://github.com/xai-org/grok-build/blob/main/crates/codegen/xai-grok-pager/docs/user-guide/08-skills.md#viewing-skill-details)
