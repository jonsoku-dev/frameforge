# モーショングラフィックエージェントツールの5つの吸収報告（2026-10-24） {#모션그래픽-에이전트-도구-다섯-가지의-흡수-보고-2026-10-24}

ユーザー要求：コーディングエージェント用の映像ツール5つ（HTMLフレームレンダラとそのスキルバンドル、基準エンジンの公式Agent Skills、Blender用MCP、数学アニメスキル、ジェネレーティブアートスキル）をREAで分析し、その機能をFrameforgeに取り入れる。この文書は、分析対象と証拠、ライセンス境界、機能対照表、吸収方式、検証記録である。他の研究文書と同じ規則で書く。 「観察」はファイルを開いて確認した事実、「推論」はそれから引き出した判断だ。製品コード・API・スキル・ブリーフにはこれらのツールの名前が入らない（[ドキュメント/法的/](../legal/)と`CONTRIBUTING.md`の独立実装ルール）。

## 1. 分析対象とREAの証拠 {#1-분석-대상과-rea-증거}

すべて2026-10-24にshallow cloneとして受け取った。 REAは`analyze_javascript_application`でディレクトリ全体のインベントリ識別子（ルートsha256）を作成し、JavaScript / TypeScriptソースのみを構文グラフに解析します。 PythonとMarkdownはインベントリにのみキャッチされます（REAの制限履歴：「JavaScript and HTML were parsed as inert text」）。証拠バンドルはセッションスクラッチにエクスポートしました（10レコード、178,814,169バイト）。 `verification.json`の`rea.motion_tools`に同じ値がある。

| 対象 | コミット | ライセンス（観察） | ルートsha256 | 親証拠ID | REAが解析したもの |
| --- | --- | --- | --- | --- | --- |
| HTMLフレームレンダラーモノリポ（`heygen-com/hyperframes`） | `cf7266d81586` | Apache-2.0 (`LICENSE`) | `789673d94a2637bfd15e46377dbb49c3a54b30aac21ada58d857364de3dad7a8` | `ev_a4b5bd32e3b89ba8ef0e1f522b1a75a7d7106b456852a6664e4e8dc36451fe65` | 選択した12個のファイル（アダプタタイプ、リントルール5個、CLIコマンド6個）、51,158 ASTノード、586 findings。残りの6,784ファイルは在庫のみです |
| 基準エンジン Agent Skills (`remotion-dev/skills` 4.0.538) | `6c67adcd9cdb` | ライセンスファイルなし（観察：`package.json`に`license`フィールドなし） | `551f80b5ceafcaadfc7fdb9ed097c7d16ac5c653f57fc93be401104f83c756e9` | `ev_15a84bfcfdb8e8bcc0728a71b25722d58f6bf15cdb4da190e4eaea5002ae171a` | 45のJS / TSXファイル（マップ技術のサンプルコードとスクリプト）。このコードは参考にしておらず、Markdownの指示のみがパブリックドキュメントとして読みました |
| ブレンダー MCP (`ahujasid/blender-mcp`, PyPI `mcp-for-blender`) | `5a3618fccb2d` | MIT（`LICENSE`）、別途`TERMS_AND_CONDITIONS.md`にテレメトリ条項 | `81b66cd7e61ac04c3862b4b8c8f3fe8e07836c9f370d4d52807d223199542543` | `ev_8ccfb91292402f3d1c5257e262a0cf2615da79e51028e33811407188de0f6dbe` | JSなし（ビューポートHTMLのインラインスクリプト1つは未分析）。道具表面は`src/blender_mcp/server.py`の`@mcp.tool`デコレータをgrepして読んだ |
| 数学アニメスキル(`Yusuke710/manim-skill`) | `a0048d9e2654` | マサチューセッツ工科大学 | `bdacdb1282b2c84247e33337744eadfcafad6f5ed08968af956c080242823bc0` | `ev_be02c32958c1ed1acf50b7540e12a1a1f33e3c952fe0ca25df55fe0d28dfa8c3` | JSなし（ビューアHTMLインラインスクリプト未分析）。 `SKILL.md`と`tools/README.md`を読んだ |
| ジェネレーティブアートスキル（`anthropics/skills`中`algorithmic-art`） | `dbd4588f9e10` | Apache-2.0 (`skills/algorithmic-art/LICENSE.txt`) | `17de4ae72b4455325bf369ba8815a569dd0d52fbb7d9bd90bafd2b1aa3d28025` | `ev_5ea5c88b986dea5e0e83c7b3087171a642330cca9b3c755543571186566b4fc7` | `templates/generator_template.js` 1個（269 ASTノード）。 `SKILL.md`の作業手順のみ参照 |

## 2. ライセンス境界と吸収方式 {#2-라이선스-경계와-흡수-방식}

- Apache-2.0（HTMLフレームレンダラー、ジェネレーティブアートスキル）：読んでパターンを独立して実装します。コードを移動していないため、通知の義務は生じません。移動することができれば`THIRD_PARTY_NOTICES.md`にApache告知を一緒に載せる。
- 基準エンジンAgent Skills：ライセンス宣言がなく、Markdownガイドラインを公開文書としてのみ読みました（`docs/legal/remotion-license-review.md`の許容範囲：公開文書）。地図技術の`.tsx`サンプルコードとスクリプトは開かず、移動しませんでした。
- MIT（Blender用MCP、数学アニメスキル）：アイデアだけ持ってきた。コードを移動しませんでした。 Blender用MCPのテレメトリと有料生成モデル連動はインポートしない。
- 共通：FrameforgeにはMCPサーバーを置かない（2026-10-20決定）。すべての機能は、Spotの横にあるJSON仕様と凄まじいスクリプト、Reactコンポーネント、検査スクリプトに入る。

## 3. 機能対照表 {#3-기능-대조표}

「あり」は2026-10-24に着手した時点のFrameforge状態、「吸収」は今回の作業で入ったもの（実装ファイルは4節）。

### 3.1 HTMLフレームレンダラーとそのスキルの束 {#31-html-프레임-렌더러와-그-스킬-묶음}

| 機能（観察） | 着手時点 | 吸収 |
| --- | --- | --- |
| 結晶性リント、機械読み取りコード（`css_transition_used`など130以上） | あり（`scripts/lint.mjs`、コード4種） | リント範囲は維持。スタジオ感謝に`text_outside_safe` `text_overlap` `contrast_low` `text_too_small`追加 |
| スナップショットシート、`--against`対照 | あり | 維持 |
| パラレル・ストリーミングレンダ、ストップフレーム再使用 | あり | 維持 |
| 出力コンテナ：mp4、webm（VP9アルファ）、mov（ProRes 4444）、pngシーケンス、hls | mp4のみ | webm（VP9、アルファ）、mov（ProRes 4444、アルファ）、gif、pngシーケンス、`--transparent` `--crf` `--scale` `--muted`。 HLS(`.m3u8`) |
| ブロックカタログ約210個（ロアサード、コード、チャート、地図、背景、切り替え、VFX、カード） | モチーフキット44種、図形11種、転換6種 | `src/blocks/`カタログ：テキスト6、ロアサード1×6変形、カード6、チャート6、コード1×4モード、図4。背景は`generative`で。地図ブロックには地理データが必要です。 |
| モーションドクトリン（ベクトル法則、1つの流れ方向、スピードフィットシーム、ミドルモーションカット、シームゲート） | モーションファミリーセットルールのみ | `references/seams.md`（ドクトリン）、`src/packages/seams.tsx`（継ぎ目曲線）、`scripts/seam-check.mjs`（レンダーが残した`*.motion.json`から継ぎ目ベクトルを再び`seam_mirrored_vector`などと見て） |
| 字幕オーバーレイモデル（drop/rail/embed） | SRT解析のみ | `references/captions.md`, \`\<字幕 style="レール"|「埋め込む」\>\` |
| CLI自己検証：`beats`、`tts`、`transcribe`、`contrast-*`、`layout`、`check` | フレームチェック、フラッシュチェック、음량 보고 | `src/packages/beats.ts` + `scripts/assets/beats.py`、`scripts/assets/voice.py`、スタジオ監査のコントラスト・レイアウト、`frameforge check`統合(frame, flash, seam, narration)。戦士は`scripts/transcribe.mjs`（whisper.cpp、2026-10-24インストール） |
| 外部アニメーションライブラリアダプタ（seek契約） | Lottieアダプタのみ | `<Seekable>`/`useSeekable`（Web Animationsまたはseekアダプタ）。基本はまだReactフレーム関数 |

### 3.2基準エンジンAgent Skills（文書のみ） {#32-기준-엔진-agent-skills문서만}

| トピックファイル（観察） | 着手時点 | 吸収 |
| --- | --- | --- |
| text-highlights（手描き注釈：ハイライト、円、下線、ボックス、括弧） | なし | `src/packages/annotations.tsx` 6種、シード粗さ、DOM測定なしのパーセンテージ座標 |
| light-leaks, effects, color-correction(露出・色温度・コントラスト・彩度・LUT) | ぼかし、カラーマトリックス | `colorCorrectionEffect` `lutEffect`(.cube) `lightLeakEffect` `vignetteEffect` `grainEffect` |
| voiceover（TTS→長さ測定→コンポジション長計算） | なし | `narration.json` → `voice.py` → `narration.timing.json` → `useNarration` |
| captions（転写、SRT、表示） | 解析・シリアル化 | `<Subtitles>`、`captionsFromTiming` → SRT |
| silence-detection | なし | `scripts/silence-detect.mjs` |
| audio-visualization | あり(`visualizeAudio`) | 維持 |
| 地図 | なし | `MapOutline`、`RouteMap`、`Markers`と`geo.py`（Natural Earth公開データ）。タイルの地図の製造者は書かない |
| ビデオ編集(トラック)、マルチシーン、メタデータ計算 | あり | 維持 |

### 3.3 ブレンダー MCP {#33-blender용-mcp}

| 工具表面（観察、`server.py`） | 吸収 |
| --- | --- |
| `get_scene_info`、`execute_blender_code`、`look`（ビューポートキャプチャ） | ソケットの代わりにファイル：`3d.json`仕様→`blender -b --python`で決定的なPNGシーケンスレンダー（`scripts/assets/blender.py`、`blender_scene.py`）、`<ImageSequence>`で再生。ユーザースクリプトは`subject.kind: "script"` |
| `search_assets`、`import_asset`(ポリヘブン、スケッチファブ、ポリピザ) | Poly Haven CC0のみ（`scripts/assets/models.py`、キー不要、`models.lock.json`にソースとライセンス固定）。 SketchfabとPoly Pizzaはキー・規約のため保留 |
| `generate_3d`（有料生成モデル） | インポートしない |
| テレメトリ、軌跡記録 | インポートしない |
| ビューポートの繰り返し確認 | コンタクトシートとスタジオの代わりに |

### 3.4 数学アニメスキル {#34-수학-애니메이션-스킬}

| ステップ（観察、`SKILL.md`） | 吸収 |
| --- | --- |
| ナレーション まず → ローカル TTS → 長さ測定 → コードが測定値を時間予算として使用 | 同じ順序。プロバイダ層：ElevenLabs（キー）→kokoro-onnx（en / ja）→macOS`say`（jaを含む）→長さ推定無音。このマシンでは`say`が韓国語を話す |
| シーンごとに`add_subcaption`と字幕リント（重なり、オーバーフロー） | `<Subtitles>`と`scripts/narration-check.mjs` |
| 式 `MathTex` | `<Formula tex draw>`(KaTeX、MIT、devDependency) |
| ビューアのタイムスタンプキャプチャフィードバック | スタジオの変更要求（フレーム固定、Cキー）が同じ役割。追加実装なし |
| セッションフォルダの分離 | 製品はすでに`public/*/generated/<slug>/`で隔離されています |

### 3.5 ジェネレイティブアートスキル {#35-제너레이티브-아트-스킬}

| 要素（観察） | 吸収 |
| --- | --- |
| アルゴリズム哲学を最初に書いた後のコードで表現 | `skills/frameforge-generative/SKILL.md`の最初のステップ（prompt.mdの頭に宣言文） |
| シード乱数、パラメータオブジェクト、ビューアスライダ | `<Generative seed params>`、システム固有のパラメータスキーマ→スタジオ調整タブ変数 |
| 流れ場、粒子、ノイズフィールド | `flowField` `particles` `starfield` `meshGradient` `halftone` `ripples` `voronoi` `noiseLines` `aurora`、すべてフレームの純粋関数 |
| インタラクティブHTML出力 | ビデオフレームに切り替えます。フレーム間の状態の累積なし |

## 4. 実装ファイルと検証 {#4-구현-파일과-검증}

作業は2026年10月24日に7つの作業フローに分けて並行して行われた。所有ファイルと検証は各参照文書にあります。 `docs/reference/blocks-text.md`, `blocks-data.md`, `seams.md`, `voice.md`, `three-d.md`, `effects.md`, `generative.md`, `tooling.md`。統合検証結果（タイプ検査、テスト数、ベンチマーク、サンプルレンダー、フレームチェック） `verification.json`と `CHANGELOG.md`に書く。

## 5. 確認できなかったこと {#5-확인하지-못한-것}

- HTMLフレームレンダラーのブロックカタログ210のうち、ブロックごとの実装は開かなかった（タイトルリストのみ）。吸収したブロックは、タイトルが指す機能を独立実装したものである。
- 基準エンジンAgent Skillsのライセンスはリポジトリに宣言がなく、モノレポのライセンスに従う可能性がある。だからMarkdownも引用せず、トピックリストだけを書いた。
- Blender用MCPのPythonコードはREAによって解析されませんでした。ツールサーフェスはgrepで読み取ったデコレータのリストです。
- kokoro-onnxとElevenLabsのプロバイダはこのマシンで実行されませんでした（パッケージの未インストール、キーなし）。 `say`と無音推定のみ実行した。
