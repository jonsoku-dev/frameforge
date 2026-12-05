---
name: frameforge-voice
description: "Frameforge エンジンを使用したナレーション優先の映画: 話し言葉の書き込み、合成と測定 (npm run voice)、測定された音声からシーンのタイミングの導出 (useNarration)、レールのオーバーレイと字幕の埋め込み、KaTeX 式の描画、およびナレーション チェックの実行。映画にナレーション、字幕、キャプション、音声説明が必要な場合、またはビジュアルがセリフを超えている場合に使用します。"
---

# Frameforge の音声 {#frameforge-voice}

リポジトリのルートは、`package.json` と `"name": "frameforge-local"` を保持します。完全な参照 (韓国語): `docs/reference/voice.md`。キャプションの教義: `skills/frameforge-best-practices/references/captions.md`。 `skills/frameforge-best-practices/SKILL.md` の他のルールはすべて適用されます。

## 仕事の順番 {#order-of-work}

セリフが 1 番目、声が 2 番目、タイミングが 3 番目、シーンが最後です。 `narration.timing.json` が存在する前にスポットを決して書き込まないでください。

1. **ライン** → `examples/samples/<slug>/narration.json`: `slug`, `language` (`ko` | `en` | `ja`), `voice {provider, name}`、オプション `rate`, `leadMs`, `gapMs`、そして `lines[] {id, text, pauseMs?, emphasis?[], embed?}`。 1 行に 1 つのアイデア、6 ～ 10 語、ID は小文字。マーク `emphasis` レールが彩るフレーズと最大1つ `embed` 1 行ごとに単語を入力し、隣接する 2 行に分割することはありません。
2. **声** → `npm run voice -- examples/samples/<slug>/narration.json`。 `auto` のプロバイダーの順序: `kokoro` (`pip install kokoro-onnx` とモデル ファイル、en と ja のみ) → `say` (macOS、ko は Yuna、ja は Kyoko、en は Samantha) → `silent` (推定長、`estimated: true` とマークされた行)。行はハッシュによってキャッシュされます。 `--force` はすべてを語り直します。出力: `public/audio/generated/<slug>/voice.wav` (48 kHz ステレオ、-16 LUFS、コミットされていない) および `narration.timing.json` (コミットされている)。
3. **タイミング** → `narration.timing.json` を読みます。 `durationInFrames` = フレームの最後の `endMs` + 60 (まだ 2 秒)、`entry.tsx` と `examples/samples/index.tsx` では同じ数値です。 `audio.json` `durationSeconds` はその長さに等しい。小節線のセクション。誰かが話している間、エネルギー ≤ 0.45。
4. **シーン** → `Spot.tsx`: `import timing from './narration.timing.json'`、`const n = useNarration(timing)`、すべてのシーンを `n.at('<id>')` から開始し、次の行まで保持します。ラインの進行状況は`interpolate(frame, [n.line(id).startFrame, n.line(id).endFrame], [0, 1], clamp)`です。 `<Voiceover src="/audio/generated/<slug>/voice.wav" />` をルートに一度マウントし、音楽を `<Audio volume={0.45}>` 以下に保ちます (まだレンダラで音声をダッキングしていません)。
5. ルートの最後の子として **キャプション** → `<Subtitles timing fonts palette radius />` (前にあるオーバーレイ)。 `<Subtitles style="embed" />` は、埋め込みワードを所有するシーン内の件名の下に移動します。シーンを真のフレームの中心に配置します。小さなラベルは下部のキャプション範囲に入らないようにしてください。式は`<Formula tex="..." draw highlight />`です。 JSX 属性にバックスラッシュを 1 つ付けて TeX を記述します。
6. **チェックする** → `npm run narration-check -- examples/samples/<slug> --prompt prompt.md` は `PASS` (コード: `line_overlap`、`line_too_fast`、`line_past_end`、`scene_inside_line`、`embed_adjacent`、`voice_missing`) を出力する必要があります。次に、通常のチェック: チェック フレーム上のコンタクト シート、`npx tsc --noEmit`、`npm test`、`npm run lint:video`、レンダリング。

## コマンド {#commands}

| 必要 | コマンド |
| --- | --- |
| 話して測る | `npm run voice -- examples/samples/<slug>/narration.json` |
| 他の場所でテキストを変更した後、もう一度話します | `npm run voice -- examples/samples/<slug>/narration.json --force` |
| シーンに合わせてタイミングを確認する | `npm run narration-check -- examples/samples/<slug> --prompt prompt.md` または `--scenes 0,121,253` |
| 機械可読レポート | `npm run narration-check -- examples/samples/<slug> --json` |
| 字幕ファイル | `serializeSrt({lines: captionsFromTiming(timing).map(c => [c])})` |
| 発電機のセルフチェック | `python3 scripts/assets/voice.py --self-check` |

## ルール {#rules}

- 声は時計です。ビジュアルはラインの境界で変化するか、保持されます。決して線の内側を切らないでください。
- セリフはレール内で逐語的に話されます。キャプションを言い換えないでください。
- すべてのフレーズはドロップ、レール、または埋め込みです (captions.md を参照)。レールがデフォルトです。埋め込みは希少です。
- 字幕はオーバーレイです。シーン内でスペースを空けるために上に移動するものは何もありません。
- `narration.timing.json` はコミットされています。 `voice.wav` とラインキャッシュはそうではありません。 API キーをファイルに書き込まないでください。
- チェックに合格しない読解率: 韓国語は 8 音節/秒以上、英語は 4 単語/秒以上、日本語は 7 文字/秒以上。行を分割するか、`rate` を下回ります。
- コピーするサンプル: `examples/samples/narrated-explainer/` (韓国語、プロバイダー `say`、7 行、1 つの埋め込み、1 つの式)。
