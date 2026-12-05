---
name: frameforge-best-practices
description: "Frameforge エンジンを使用して、確定的なモーション グラフィックスと説明ビデオを作成します (React フレーム関数、特注の WebGL、キャンバスおよびthree.js レンダリング、生成された音楽、モーション由来のサウンド エフェクト、確定的なレンダラとチェック)。ユーザーがビデオ、スポット、広告、イントロ、説明者、リール、アイデンティティ、またはキャプション フィルムを要求する場合、またはそれらのレンダリング、チェック、修正、調整を要求する場合に使用します。 Claude Code、Codex、Cursor、Grok Build でも同様に機能します。"
---


# Frameforge のベスト プラクティス {#frameforge-best-practices}

モーション グラフィックス映画 (ショーリール、アイデンティティ、ローンチ、プロモーション、「ショーオフ」) は `../frameforge-motion/SKILL.md` のみに従います。以下のルールは、説明者、プロセス、キャプション、チャート、データ フィルムに関するものです。

タスク スキル (`frameforge-create`、`frameforge-assets`、`frameforge-audio`、`frameforge-render`、`frameforge-studio`、`frameforge-check`) とレバー スキル (`frameforge-blocks`、`frameforge-voice`、`frameforge-3d`、`frameforge-generative`) は、ワークフローとリファレンスを提供します。リポジトリのルートは、このファイルの 2 つ上のフォルダーです。

リポジトリのルートは、`package.json` と `"name": "frameforge-local"` が含まれるフォルダーです。以下のすべてはそれと相対的なものです。ステップで必要な参照ファイルのみを読み取ります。

## 単一のワークフロー {#the-one-workflow}

1. **エンジン概要** → 新しい映画の場合は、コンセプトの前に`examples/samples/<slug>/brief.md` を記入します。改訂の場合は、まず既存の概要、計画、ソースを読んでください。フィルムを再作成せずに、元のリクエストと履歴を保存しながら、新しい要件と決定をマージします。ユーザーが以前の条件を明示的に優先し、最新の指示に従ったときを記録します。概要には、`## Request` 逐語的に、`## Intent ledger` (条項ごとに 1 行、対象となるリクエストのすべての単語: 引用条項、種類 `must`/`forbid`/`taste`/`implied`、エンジンの意味、検証される場所)、`## Engine translation` (エンジンの語彙における映画。詳細を追加し、決して矛盾せず、有効な必須または禁止を弱めたり削除したりする; オープン) が含まれます。 `Decision:`)、および `## Gaps` (エンジンが実行できないこととその代替、空の場合は `None.`) のラベルが付いた選択肢。 `node bin/frameforge.mjs brief-check <slug>` を実行し、未解決の競合があれば報告します。ユーザーの意図は台帳です。以降の各ステップは翻訳の後に続きます。
2. **計画** → 新しい映画の場合は、エンジン翻訳から `examples/samples/<slug>/prompt.md` を書き込みます。改訂の場合は、既存の計画を保持し、必要なものだけを更新します。テンプレートは以下をカバーします: 入力、方向 (最初の `Concept:` 段落: 単一のアイデア、その世界、繰り返し登場する 1 人のヒーロー、コンセプトから派生したパレット、シグネチャーの動きとそれぞれを作成するコード、モーションがコピーの各行をどのように実行するか、次に `Banned:` 行)、構造 (BPM、バー、絶対フレーム内のビートまたはバーごとに 1 行)、ビルド (レンダリング計画: レイヤー、テクニック、カメラ、フォント)、2 番目のパス、注意点。コードの前に構造テーブルを表示します。ルール: `docs/samples/rules.md` には拘束力があります。テンプレート: `examples/samples/_template/`。このリポジトリのドキュメントやサンプルには、再利用できるシーン、パレット、ラインは含まれていません。シーン リストを変更せずに別のプロンプトのフィルムに貼り付けることができる場合は、最初からやり直してください。
3. **フィルムの種類ごとのビルド** →
   - モーション グラフィックス (ショーリール、リール、アイデンティティ、ローンチ、プロモーション、ブランド フィルム、「ショーオフ」): `../frameforge-motion/SKILL.md` をフォローしてください。コンセプトに合わせてタイポグラフィー、メディア、レンダリング技術を選択します。ヘルパーと契約は`references/bespoke.md`にあります。
   - リクエストで要求される説明、プロセス、キャプション、チャート、データ、または落ち着いたフィルム: ユーティリティ付録 (`references/utilities.md`: ブロック、モチーフ キットおよび `assets.json`、シェーダー プリセット、生成背景、ポスト エフェクト、ナレーション、レンダリングされた 3D ヒーロー)。表現上の適合性と権利を考慮してアセットを選択し、実際の統合を検査します。詳細は`references/assets.md`で。
4. **モーション** → 新しいフィルムの場合、`Spot.tsx` を `useCurrentFrame()` の純粋関数として記述します。リビジョンの場合は、デフォルトで `Spot.tsx` を置き換えるのではなく、既存の関連ファイルに必要な変更のみを加えます。モーション、カット、定まった朗読時間をブリーフに合わせます。各ショットが何を追加するか、注目がどこに移動するか、そしてエンディングがどのようにメッセージを伝えるかを計画します。編集を提供するときは、`references/seams.md` とミュージック グリッドを使用します。読みやすい単語全体を対照的に保ちます。役立つ場合は、DOM 件名 `data-subject` をマークします。フレームチェックは、固定しきい値に対するホールド、まばらなフレーム、およびエンドモーションを測定します。診断結果を変更せずに、意図したショットに対して各結果を確認し、矛盾があれば報告します。 **2回目のパス** → 許可された範囲内で、関連する状態と最後に要求されたフレームを検査します。コンタクト シートまたはスチールをレンダリングする前に、アセットの生成、ネットワーク リクエスト、またはその他の範囲外の効果が許可されているかどうかを確認してください。フレームを選択するだけではそれらを防ぐことはできません。このルートが許可されていないか、評価できない場合は、認可された観測方法を使用するか、影響を受ける観測を「未検証」としてマークしてください。シーンの目的を批判し、弱い構成、アクション、タイミングを修正します。認可された方法でリビジョンを検査します。
5. **サウンド** → 要求された音声または無音を保持します。スコアが概要に適合し、ソースが承認されている場合にのみスコアを生成します。スナップショット モード以外では、レンダラーは `audio.json` が存在するたびにスコアを生成します。未使用のオーディオ ファイルを削除し、新しくコピーしたテンプレートから取得した場合にのみインポートします。ユーザーが所有するファイルを保持し、ツールがクリーンアップを実行できない場合は制限を報告します。生成されたサウンドについては、スポットの横にある `audio.json` でセクション、ヒット、および `sfx[]` インテントを指定できます。 `references/sound.md` では、モーション由来の効果について説明します。朗読映画はナレーションが先です: `narration.json` → `npm run voice` → `narration.timing.json` → `useNarration`、`<Voiceover>`、`<Subtitles>` (`frameforge-voice`、`references/captions.md`) のシーン。
6. **チェックする** → 2 回目のパスの後、許可された方法を使用して許可されたチェック フレームを検査します。 `npx tsc --noEmit`; `npm test`; `npm run lint:video -- examples/samples/<slug>/entry.tsx`;次に、要求された範囲をレンダリングする前に、または許可されている場合はフィルム全体をレンダリングする前に、レンダリングの可能な効果と許可を確認し、`node bin/frameforge.mjs check renders/samples/<slug>.mp4 --film <slug>` (レンダリングのフレームチェック、フラッシュチェック、シームチェック、`.motion.json`、フィルムが話すときのナレーションチェック、簡単) を実行します。部分的なレンダリングでは、フィルム全体のステータスは確立されません。各mustおよびforbid条項を証拠とともにMET、UNMET、またはNOT VERIFIEDとして報告し、すべてのギャップを繰り返します。実際の技術チェックのステータスを保存します。利用可能な場合は、認可された最終出力を再生速度で確認し、ミックスを聞いてください。シートと測定値だけでは再生やリスニングは確立されません。 `references/checks.md`。
7. **スタジオ** → `VIDEO_ENTRY=examples/samples/index.tsx npm run dev` (ポート 4317) は、登録されているすべてのコンポジションをプロセス ログ、チューニング変数、レンダリングとともに表示します。 `examples/samples/index.tsx`で新しい映画を登録します。

## 厳しいルール {#hard-rules}

- 決定的フレームのみ: `Math.random` なし、壁時計、タイマー、CSS アニメーション、ペイント間で状態が保持されることはありません。 `random(seed)`、`rng(seed)` ストリーム、および `noise2D/3D/4D` (`references/bespoke.md`) を使用します。
- 概要の文言をコピーします。もっともらしい具体的な名前を持つ架空のブランド (決して「クライアント A」ではありません)。映画の言語で小さい 1 回ラベル付けされたサンプル番号 (「サンプル データ」、「サンプルデータ」、「샘플 데이터」。ブロックは `lang` またはそのコピーから単語を選択します)。実際の画面は説明のみで、修正されておらず、`prompt.md` に商標の注釈が付いています。
- コミットされた共有オーディオ ファイルやアセット ファイルはありません。`public/audio/generated/` と `public/assets/generated/` の下のすべては、仕様に基づいてオンデマンドで生成されます。
- 読み取り中に文字化けした中間状態のテキストを決して表示しないでください。グリフ全体、スクランブル、半分消去されたスワップはありません。出入りする際の速いグリフの動き (スラム、スキャッター) は動きであり、読み取りではありません。
- 必要なテキストを読みやすく、装飾を避けてください。不必要な技術ラベルやコーナー HUD は避けてください (映画が `data-hud="allow"` と理由を付けてオプトインしない限り、監査では `corner_hud` と報告されます)。キャンバスとシェーダのテキストはレンダー監査の対象ではないため、許可された観察方法を使用して検査します。適切な方法が利用できない場合は、検証されていないと報告してください。概要と文書の権利と代替品のタイポグラフィとビジュアル ソースを選択します。
- `prompt.md`とレポートで確認できなかった内容を書きます。リクエスト句をサイレントに削除しないでください。これはレジャー行またはギャップです。

## コマンド {#commands}

| 必要 | コマンド |
| --- | --- |
| 1 つの映画の音楽 + 効果 | `npm run score -- examples/samples/<slug>/audio.json` |
| 1 本の映画のアセット | `npm run art -- examples/samples/<slug>/assets.json` |
| 音楽を測定する | `python3 scripts/assets/score-report.py public/audio/generated/<slug>/music.wav --spec examples/samples/<slug>/audio.json` |
| レンダリング | `npm run render -- <entry.tsx> <Id> <out.mp4> [--frames 30,60] [--concurrency 3] [--frame-range a-b] [--pipe] [--check-idempotent]` |
| コンタクトシート | `npm run render -- <entry.tsx> <Id> <sheet.png> --frames 30,120,240` |
| 糸くず | `npm run lint:video -- <entry.tsx>` |
| 成分チェック | `npm run frame-check -- <out.mp4>` |
| フラッシュチェック | `node scripts/flash-check.mjs <out.mp4>` |
| 2 つのレンダリングを比較する | `node scripts/snapshot-diff.mjs --against old.mp4 new.mp4 [--threshold 40]` |
| ナレーション付き映画の声 | `npm run voice -- examples/samples/<slug>/narration.json` 次に `npm run narration-check -- examples/samples/<slug> --prompt examples/samples/<slug>/prompt.md` |
| レンダリングの継ぎ目 | `npm run seam-check -- renders/samples/<slug>.mp4.motion.json --prompt examples/samples/<slug>/prompt.md` |
| 3D ショットと CC0 モデル | `npm run blender -- examples/samples/<slug>/3d.json [--frames 0-1]`, `npm run models -- examples/samples/<slug>/models.json` |
| 外部トラックのビート | `npm run beats -- <audio file> --out beats.json` |
| 映画の意図台帳 | `node bin/frameforge.mjs brief-check <slug>` |
| すべてのチェックを 1 つのテーブルで行う | `node bin/frameforge.mjs check <out.mp4> --film <slug>` |
| その他の容器 | `npm run render -- <entry.tsx> <Id> out.webm\|out.mov\|out.gif\|frames/ [--transparent] [--scale 2] [--crf 18]` |
| スキルをエージェントフォルダにリンクする | `npm run skill:install` |
