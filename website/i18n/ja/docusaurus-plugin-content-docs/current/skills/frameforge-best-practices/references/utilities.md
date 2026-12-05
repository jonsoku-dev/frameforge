# ユーティリティ (オプションの付録) {#utilities-optional-appendix}

穏やかな説明、キャプション、グラフ、データ フィルムが必要な場合に使用できるユーティリティ。これらはモーション グラフィックス フィルム (`showreel.md`、`bespoke.md`) のパスではなく、再利用するシーン、パレット、ルックでもありません。以下のすべてのパラメーターはフィルム独自の選択です。

| 必要 | ユーティリティ | 参考資料 |
| --- | --- | --- |
| タイトル、ローワー サード、カウンター、カード、ティッカー、チャート、コード パネル、図、地図 | `import {...} from '@/blocks'` | `../../frameforge-blocks/SKILL.md` |
| キネティック ブロック (フィールド上のビートごとに 1 つの単語、単語の間で描かれた糸、密集したテキスト上の線、シーン間の鞭、タイル モザイク、トグル) | `@/blocks`から`WordBeat`、`Thread`、`TextField`、`WhipPan`、`BauhausMosaic`、`Toggle` | `docs/reference/blocks-text.md`;それぞれに `frame`、`at`、`palette` とフィルム自体のコピーが必要です |
| 説明者用に描かれた小道具とアイコン | モチーフキット (`import {Cup, Card, Pin} from '@/assets'`) または `assets.json` + `npm run art` | `assets.md` |
| シェーダーテクスチャのプリセット | `<Shader frag={shaders.<name>}>`: `iris`, `tunnel`, `liquid`, `grainField`, `gradientMesh`, `streaks`, `cubeField`, `planet`, `sun`, `sliced`, `orbits` | `docs/reference/generative.md` |
| アルゴリズムの背景 | `<Generative system="...">` | `../../frameforge-generative/SKILL.md` |
| DOM ポストエフェクト | `<Glow>`, `<ChromaticShift>`, `<Scanlines>`, `<VhsGlitch>`, `<Extrude>`, `grainEffect`, `vignetteEffect` | `docs/reference/effects.md` |
| シーン間の継ぎ目 | `<Seam>`, `cutTheCurve`, `zoomThrough`, `inverseZoom` | `seams.md` |
| レンダリングされた 3D ヒーローまたはターンテーブル | `3d.json` + `npm run blender` + `<ImageSequence>` | `../../frameforge-3d/SKILL.md` |
| ナレーションと字幕 | `narration.json`, `npm run voice`, `<Voiceover>`, `<Subtitles>` | `../../frameforge-voice/SKILL.md`, `captions.md` |
| 原因と結果を示すプロセス | `<Stream>` (唇から注ぐ)、`data-subject` 要素内のラベル | `motion.md` |
| トランジション | `@/packages/transitions`から`TransitionSeries` | `motion.md` |

ユーティリティとオーダーメイドのコードを組み合わせるのは問題ありません。ブロック チャートの下にオーダーメイドの世界があり、シェーダーの上にブロックの下 3 分の 1 が配置されます。
