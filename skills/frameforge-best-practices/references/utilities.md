# Utilities (optional appendix)

Utilities you may use when a calm explainer, captions, charts or a data film needs them. They are not the path for a motion-graphics film (`frameforge-best-practices/showreel`, `frameforge-best-practices/bespoke`), and none of them is a scene, a palette or a look to reuse: every parameter below is the film's own choice.

| Need | Utility | Reference (`read_skill`) |
| --- | --- | --- |
| Titles, lower thirds, counters, cards, tickers, charts, code panels, diagrams, maps | `import {...} from '@/blocks'` | `frameforge-blocks` |
| Kinetic blocks (one word per beat on fields, a drawn thread through words, a line on dense text, a whip between scenes, a tile mosaic, a toggle) | `WordBeat`, `Thread`, `TextField`, `WhipPan`, `BauhausMosaic`, `Toggle` from `@/blocks` | `docs/blocks-text`; each takes `frame`, `at`, `palette` and the film's own copy |
| Drawn props and icons for an explainer | the motif kit (`import {Cup, Card, Pin} from '@/assets'`) or `assets.json` + `art` (CLI: `npm run art`) | `frameforge-best-practices/assets` |
| Shader texture presets | `<Shader frag={shaders.<name>} palette={{ink, paper, accent, soft}}>`: `iris`, `tunnel`, `liquid`, `grainField`, `gradientMesh`, `streaks`, `cubeField`, `planet`, `sun`, `sliced`, `orbits` | `docs/generative` |
| Algorithmic backgrounds | `<Generative system="...">` | `frameforge-generative` |
| DOM post effects | `<Glow>`, `<ChromaticShift>`, `<Scanlines>`, `<VhsGlitch>`, `<Extrude>`, `grainEffect`, `vignetteEffect` | `docs/effects` |
| Seams between scenes | `<Seam>`, `cutTheCurve`, `zoomThrough`, `inverseZoom` | `frameforge-best-practices/seams` |
| A rendered 3D hero or turntable | `3d.json` + `blender` (CLI: `npm run blender`) + `<ImageSequence>` | `frameforge-3d` |
| Narration and captions | `narration.json`, `voice` (CLI: `npm run voice`), `<Voiceover>`, `<Subtitles>` | `frameforge-voice`, `frameforge-best-practices/captions` |
| A process shown with cause and effect | `<Stream>` (a pour from a lip), labels inside the `data-subject` element | `frameforge-best-practices/motion` |
| Transitions | `TransitionSeries` from `@/packages/transitions` | `frameforge-best-practices/motion` |

Combining a utility with bespoke code is fine: a bespoke world under a block chart, a block lower third over a shader.
