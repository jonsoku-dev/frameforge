# 変更履歴 {#변경-이력}

このプロジェクトは[セマンティック バージョニング](https://semver.org/lang/ko/)に従います。形式は[変更履歴を保存する](https://keepachangelog.com/ko/1.1.0/)に従います。

## 【未公開】 {#unreleased}

### 修正済み {#fixed}

- 式レンダラーKaTeXを0.18.10に上げて、既存のプロトタイプ汚染が信頼設定に影響を与える可能性がある依存性の脆弱性（GHSA-238p-pmpm-9mq7）を修正します。 `<Formula>`の既存の信頼設定は変わりません。

- Blender 子の Mesa llvmpipe worker デフォルト値を 1 つに制限し、視覚効果をオフにせずにソフトウェア GL の EEVEE 再レンダリングピクセル変動を防止します。明示的な `LP_NUM_THREADS` は保持し、有効値をレンダーキャッシュハッシュに含めます。
- Blender ジャレンダー バイト比較失敗時にすべての比較 PNG とハッシュ・ランタイム・実行履歴を無視対象診断フォルダに保存します。既存の厳密なアサーションは維持され、成功時にファイルを作成しません。これは未解決の決定性問題を診断するための変更です。

- MCP`studio_start`は、使用しているポートの他のサーバーまたは他のプロジェクトのスタジオを要求したスタジオとして誤って報告しません。開始要求をキャンセルするか、`studio_stop`を呼び出すと、起動中のスタジオも停止します。

- レンダーの終了後にChromium一時プロファイルの削除が断続的にENOTEMPTYで失敗した場合は、ブラウザの終了を待ってからレンダリングの一時ディレクトリにのみ制限された再試行を適用します。非一時的なエラーと再試行の枯渇は引き続き失敗として報告されます。

- Blender 4.2–4.3 のシーンコンポジタと既存の Glare プロパティ、4.4+ ソケット、および最新のコンポジタグループを区切って、ブルーム設定エラーを修正します。既存バージョンはオリジナルに強度調整した Bloom を加え、アルファを保存し、サイズ量子化・バージョン間の明るさの違いは 3D 文書に明記します。

- paths Oracleの検証済みLinux x64 / Node 24.22.1ランタイム差3に独立参照実行値を追加します。元のフィクスチャと比較強度は保存し、Node・V8・プラットフォーム・数学関数指紋がすべて一致する場合のみ正確な補足値を選択します。他の環境の成功を主張しません。

- Node 24のインストールされた`tsx`ローダーでテスト・ベンチマーク・アートカタログを直接実行し、CLIラッパーの不要なIPCソケット依存性を除去します。検査項目や判定基準は変更しません。

- OpenVDB Pythonバインディングの`openvdb`/`pyopenvdb`名をすべてサポートし、依存性・ABIエラーはそのまま渡します。

- Blender 4.2–4.x EEVEE 識別子およびマテリアル・ワールドノード初期化互換処理。 Python実行エラーを0終了/フレームなしで非表示にせず、失敗コードとstderrに渡します。

### 削除 {#제거}

- 有料・キーが必要な外部サービス：ElevenLabs（効果音生成、音声）、Recraft（ベクトル図）、Suno（音楽スタブ）と環境変数`ELEVENLABS_API_KEY`、`RECRAFT_API_KEY`、`SUNO_API_KEY`。効果音はOpenverse CC0→合成、図はホストファイル→`FRAMEFORGE_IMAGE_COMMAND`→Openverse CC0 SVG→キット、音声はkokoro→say→無音順です。無料サービス（Openverse、Google Fonts、Poly Haven、Natural Earth、whisperモデル）はそのままです。

### 追加 {#추가}

- **検査コマンドの品質レビューの接続**`/frameforge:check`が数値FAILかどうかに関係なく既存のレビュースキルを先に読み、保存映像・ブリーフ・以前拒絶事由を確認します。実際の観察範囲と再生・リスニングスペースを残し、数値PASSを創作品質の受け入れとして扱いません。静的回帰検査はこのガイドライン接続のみを検証し、実際の画質やホストの実行を証明しません。

- **新しい作品テンプレートの整合化**実際の`film_new`がコピーするブリーフ・企画・コード注釈から4色制限、Google Fonts強制、停止禁止と毎回ユーザー確認要求を削除します。現在制作スキルのように許可されたフォント・媒体、意図された読取り停止、代表シーン批評を使用し、診断PASSとユーザー品質の受け入れを区別します。テンプレート回帰チェックを使用して、新しいプロジェクトで以前の指示が復活しないことを確認します。

- **統合ナレーション検査入力接続**`check`が作品のシーン表と明示したフレームレートを`narration-check`に伝えます。個々のテストで検出されたナレーションのうち、シーンの遷移やフレームレートによる長さの超過が統合チェックで欠落していた問題を修正しました。

- **3Dシーン拡張チェック** 検証したカメラを広げたり下げたりする際にあらわれる床・背景の境界と、細かい布に掘り下げる標識の診断を製作指針に追加します。意図されたセット表現は保存し、マーカーは印刷・刺繍・押し出しバッジの意図に合わせて実際の変形表面で確認します。
- **検証シーンで完全編集でリンク**制作エージェント・make・MCP指針の短いシーン検証を中間段階に区分し、オリジナルフレームと全体時間軸マッピング、シーン間の物体・補償状態、全体音楽の効果音位置と実際のソース解像度を確認するように案内します。短い検証の成功を完全な映像完成として報告しません。
- **部分レンダリングオーディオスナップショット** POSIXですでに用意したプロジェクト内のPCM WAVフルミックスと明示的なマニフェストで部分レンダリングの音を切り取ることができます。追加の範囲外のReactフレーム評価と自動生成プリフライトは実行されず、選択されたWAV全体はハッシュ検証のために読み取られます。スナップショットと現在のソースの意味的な一致、知覚的な音響品質、および完全なオフライン実行は保証されません。
- **保存画像フレームの観察** MCP `video_frames`がプロジェクトのMP4で選択フレームと実際のタイムスタンプ・ファイルSHA-256を返します。 POSIX 専用で、ストップフレームの観測は通常の速度の再生やリスニングではありません。 `render.frame_range`スキーマも2つの整数配列で互換性を向上させます。
- **遷移フレーム反復検査**フルビデオレンダーに`--check-idempotent --idempotent-frames 0,30,120`を指定すると、選択したフレームを2回キャプチャして比較し、結果に実際のチェックリストを記録します。 MCP`render`では、`idempotent_frames`で指定します。基本初・中・終３フレーム検査はそのままです。検査していないフレームと画像の審美的な品質は、この検査では検証されません。
- **モーショングラフィックの状態とフィードバック設計** 製作スキルとエージェント・MCPプロンプトが事件前後の情報、視線、読み出し時間と具体的な欠陥の修正・見直しを扱います。意図した停止と未検証再生・聴取を区分し、比較根拠は`docs/research/motion-comparison-2026-10.md`に記録します。

- **MCPサーバーとClaude・OpenAI接続** `frameforge mcp`(`mcp/server.mjs`、stdio基本、 `--http`127.0.0.1 Streamable HTTPとHostチェック）：ツール `project_init`, `film_new`, `film_list`, `film_files`（作品フォルダ外パス・シンボリックリンク拒否）、 `brief_check`, `lint`, `score`, `render`(進捗通知、時間制限)、 `contact_sheet`·`still`（PNGを画像として）、 `check`, `studio_start`/`studio_stop`, `read_skill`、プロンプト `make_motion_film`, `make_explainer`。 Claude Codeプラグインの `mcpServers`, `commands/`(作る、チェックする、スタジオ)、 `agents/frameforge-maker.md`、クロード デスクトップ 확장 `mcpb/manifest.json`と `npm run pack:mcpb`、Codexプラグインの `.codex-plugin/mcp.json`、ポータブル `mcp.json`, `examples/agents/openai-agents.py`。依存性 `@modelcontextprotocol/sdk` 1.32.1, `zod` 4.6.6.
- **自分で作る最初**モーショングラフィック作品（ショーリル、アイデント、ランチング、プロモ）は自己レンダリングコードを書く。ランタイム`<Canvas2D draw>`（フォントを待ってから絵）、`<ThreeCanvas>`の中の`<Bloom>`、`rng(seed)`乱数列、参考`references/bespoke.md`。ブロック、キット、プリセットは付録`references/utilities.md`。 `references/showreel.md`は基準と自己点検だけを残した。テンプレートはシェーダー・キャンバス・DOMの3層の始点であり、かつての説明映像パターンは`examples/samples/explainer-patterns/`。感謝は`aria-hidden`・`data-fx="ghost"`複製文字と同じ文字重なりを数えず、知的基準が0.3秒（余白外文字は一度に続いて0.3秒）だ。
- **Blender 3Dスキルとスタジオ** スキル `frameforge-3d-modeling`, `-3d-materials`, `-3d-lighting`, `-3d-animation`, `-3d-review`. `3d.json`手続き型ソフトボックススタジオ、中空のボトル `subject.liquid`、ガラス `absorption`·`density`·`frost`, `view`(スタンダード・AGX・ニュートラル)、리그 `three-point`·`product`·`rim`と `light.ratio`, `subject.ops`, `subject.keys`, `motionBlur`, `scatter`, `denoise`, `radius`を抜くと切れない自動フレーミング。基本 `head`はCC0スキャンバスト（ノーマルマップを維持、オフラインの場合は彫刻バスト）。 `npm run blender -- <3d.json> --inspect`と `--review`（6方向シート）。 Cycles PNGのレンダリング時間テキストチャンクを消去し、同じ画像が同じバイトになります。
- **主人公シェーダープリセット**`shaders.planet`、`sun`、`sliced`（SDFバスト・トーラス結び・塊、光沢・走査線・ワイヤーフレーム、`u_orbit`、`u_mix`）、`orbits`。アセットなしで光を受ける3D主人公。
- **キネティックレタリングブロック**`WordBeat`、`Thread`、`TextField`、`WhipPan`、`BauhausMosaic`、`Toggle`（`src/blocks/kinetic.tsx`）と参考`references/kinetic-type.md`。
- **検査**監査コード`corner_hud`（ビデオの半分以上の角に残る小さな文字、`data-hud="allow"`で許可）。 frame-checkの`featureless`（フラットまたはぼやけたフレーム3連続）と`end hold`（最後の2秒motion share 0.5未満）。
- **コンセプトまず**作成規則：構造の前に`Concept:`段落。 `references/showreel.md`を定められたシーンリストで系列別メニュー、名前付きパレット8、系列2つ以下のルールに変更した。
- **シェーダー**`<Shader frag width height uniforms palette seed>`（`src/packages/shader.tsx`）とプリセット`shaders.iris`、`tunnel`、`liquid`、`grainField`、`gradientMesh`、`streaks`、`cubeField`。 WebGL2、整数ハッシュ、コンパイルエラーは、そのフレームのエラー。
- **後処理エフェクト** `<Glow>`, `<ChromaticShift>`, `<Scanlines>`, `<VhsGlitch>`, `<Extrude>`(`src/packages/post.tsx`).
- **キット小道具**`Bottle`（ラベル、`tilt`、`bottleNeck`）と`Glass`（`fill`、`liquid`、`ice`、`glassLevel`）。
- **スコアセルフチェック** `python3 scripts/assets/score.py --self-check`。打撃ごとにトランジエントと前後ダック、生成時に打撃の強調を計った。

### 苦情 {#고침}

- **プロジェクトイメージパス** 外部プロジェクト `public/`のPNG・JPEG・WebP・AVIF URLがエンジンディレクトリに陥り、イメージのロードに失敗した問題を修正します。既存のプロジェクトパス・シンボリックリンク検査とパブリック生成オーディオ保護は維持します。

- **外部プロジェクトオーディオ保護**同じslugのプロジェクトがエンジンのパブリック生成オーディオを上書きしたり、別のプロジェクトのファイルを読み取ることができ、プロジェクト別生成が実装されるまで外部プロジェクトのパブリック生成オーディオの書き込み・標準サービング・ミキシングをブロックします。外部`audio.json`・`narration.json`の通常のレンダープリフライトも失敗します。明示的に準備されたプロジェクト`public/`の非生成メディアは利用可能であり、同名エンジンメディアよりも優先されます。画像・3D生成パス、任意のユーザーコード、およびオペレーティングシステム全体のアクセスは、この保護範囲ではありません。
- 打撃が聞こえない：曲と打撃がリミッター1つを一緒に通過し、両方とも同じ天井に押された（ピーク基準0 dB）。曲は天井から、打撃層はその上4dBまで制限する。細かい打撃の重量は0.4以下に下がらない。生成時に打撃が前の200msより4dB以上大きくなければなりません。 `GENERATION`v4。
- テンプレートのシーン初登場がカットより数フレーム先に始まり、カットフレームが空にならない。
- `blockMask`が下0.4em、左右0.3em余裕を置く（Bodoni Modaイタリックjが左にカット）。 `Clipped text`エラーがブロック名と修正する方法を指します。
- score.pyが90 bpm、18.667秒で、パッドの尾がオートメーション曲線より長く、numpy形状エラーで止まった。
- レンダー感謝が3Dで不透明カードの後ろに隠された文字を`text_overlap`で数えたもの。

- **補助運動と流れ** `drift`、`breathe`(`src/packages/ambient.ts`)、`<Stream>`/`streamPath`(`src/packages/stream.tsx`)、いずれも`frameforge`から取得します。
- **ありがとう** `element_cropped`(`data-subject`要素がフレーム外で2%以上出る)、`subject_overlaps_text`(主人公が文字を20%以上隠す)。
- **ブロックカタログ**`src/blocks/`（`@/blocks`）：文字6、ロアサード6変形、カード6、チャート6、コードブロック（4モード）、図4。共通prop契約、モーションプローブ、`CATALOG`。サンプル`blocks-reel`、`data-reel`。スキル`frameforge-blocks`。
- **継ぎ目** `src/packages/seams.tsx`(`cutTheCurve`, `zoomThrough`, `inverseZoom`, `rackFocus`, `waterfallCut`, `waterfallEntry`, `nudge`, `<Seam>`）と `scripts/seam-check.mjs`（レンダーが書く `<out>.motion.json`で継ぎ目ベクトルを灰 `seam_mirrored_vector`, `seam_axis_swap`, `seam_dead_beat`, `seam_speed_mismatch`, `seam_pingpong`）。ドクトリン `references/seams.md`。サンプル `seam-reel`.
- **ナレーション** `scripts/assets/voice.py`(イレブンラボ、kokoro-onnx、macOS `say`、長さ推定無音順、行別ハッシュキャッシュ、 `narration.timing.json`), `useNarration`, `<Voiceover>`, `<Subtitles>`(レール/埋め込み)、 `<Formula>`(ケイテックス)、 `scripts/narration-check.mjs`。レンダラーと開発サーバー `narration.json`存在する場合は、音声を作成し、ミックスから音楽が音声の下にダウンします。字幕ドクトリン `references/captions.md`。サンプル `narrated-explainer`。スキル `frameforge-voice`.
- **3D** `scripts/assets/blender.py`と `blender_scene.py`(`3d.json` ショットをヘッドレスBlenderとして決定的なPNGシーケンスレンダリング）、 `scripts/assets/models.py`(ポリヘブン CC0 모델·HDRI, `models.lock.json`), `<ImageSequence>`, `<Model>`, `<Turntable>`, `<StudioLights>`。サンプル `turntable-spot`。スキル `frameforge-3d`.
- **作成の背景と効果** `<Generative>`とシステム9種、効果 `colorCorrectionEffect`, `lutEffect`(.cube)、 `lightLeakEffect`, `vignetteEffect`, `grainEffect`、手描きの注釈 `Highlight`, `Encircle`, `Underline`, `StrikeThrough`, `Box`, `Bracket`。サンプル `generative-ident`。スキル `frameforge-generative`.
- **レンダラー出力** `.webm`(VP9、アルファ)、 `.mov`（ProRes 4444、アルファ）、 `.gif`、PNGシーケンス、 `--transparent`, `--scale`, `--crf`, `--codec`, `--audio-codec`, `--muted`, `--strict-audit`。レンダーごと `<out>.motion.json`（動き記録）を残します。
- **監査とツール**スタジオ`audit()`が`text_outside_safe`、`text_overlap`、`contrast_low`、`text_too_small`を報告し、レンダーログに`audit`行で撮られます。 `beatGrid`/`beatsFromSpec`/`loadBeats`と`scripts/assets/beats.py`、`scripts/silence-detect.mjs`、`frameforge check`の4つの検査表(frame, flash, seam, narration)。
- **マップブロック**`MapOutline`、`RouteMap`、`Markers`（`src/blocks/maps.tsx`）と`scripts/assets/geo.py`（Natural Earth公開データ、フィルタ、簡略化、`geo.lock.json`）。サンプル`map-story`。
- **HLS出力** `.m3u8`(h264/aac、4秒切れ)。 **音声戦士**`scripts/transcribe.mjs`（whisper.cpp、韓国語を含む、SRTとCaption JSON）。 **外部アニメーションアダプタ**`<Seekable>`、`useSeekable`（Web Animationsやseekアダプタをフレームで駆動）。
- 2回のクロスレビューの後ろに見たもの：Blenderスクリプトの被写体（マグ、タイル）、オーロラ曲線の境界、字幕1枚、`<Seam>`背景をbleed。
- 調査記録`docs/research/motion-tools-absorption.md`（エージェント用映像ツール5つのREA証拠と吸収方式）。依存性`katex`（devDependencies）。

### 変わる {#바뀜}

- **行為と連続性の区別** 物体の経路が連続であるという事実と、キャラクターが実際に持ち運び・挿入したという証拠を区別します。手の支持・押し・解除と最終カメラでの反応対象を実際の保存区間で確認するように製作指針を補強しました。

- **3D 作成ガイドラインの並べ替え** builtin優先順位・一律的クロップ禁止・固定終了停止・修正回数終了基準を実際のシーン目的と観察根拠に合わせてまとめました。直接制作した資産とローカルシーンを許容し、実際のタイポ・環境を合わせた代表画面と短い動作を先に評価します。 3D使用や技術数値だけで視覚品質を通過させません。

- **動作継続性と文字診断** 製作経路が接触・物体所有・体の反応・完了状態を実際のシーケンスで対照するように具体化されました。 `text_overlap`メッセージは、実際のインク遮蔽ではなくDOM境界ボックスのオーバーラップであることを示し、検査基準と診断状態を維持します。

- **代表シーンから制作** モーションスキル・MCPプロンプト・maker・makeコマンドが、実際の資産・タイポ・照明のある代表シーンとコア動作を先に観察して修正するように連結されます。一律的な図形・色数、媒体制限と診断通過用の動き指針をまとめました。これは製造手順の改善であり、専門的な品質やユーザーの受け入れを保証しません。
- **エンターテイメント制作レビュー** モーションスキルが報酬の目標・条件・小さな画面情報階層と音楽シーンの拍子・視覚的連結をブリーフに合わせて検討するよう案内します。ゲーム・ミュージックローカル実験と実際の観察限界は`docs/research/entertainment-validation-2026-11.md`に記録します。
- **作品修正と結果批評** MCP制作プロンプトとスキルが既存作品のブリーフ・履歴・音響を読み、最新の明示指示を反映して必要なファイルのみ修正するように案内します。基準と候補の対応事件を実際の保存映像で比較し、具体的な違いを修正した後、同じ区間を見直します。部分的な MCP レンダリングは要求された設定フレーム範囲を返します。新しいセッションエージェントの自律結果や作成品質の同等性は、このガイドラインだけでは保証されません。
- **部分オーディオコンテキストとMCPキャンセル**スナップショットのない部分レンダリングの範囲外のオーディオコンテキストは`NOT_VERIFIED`で表示されます。 POSIX MCPキャンセルはリクエストごとにプロセスグループにシグナルを送信し、CLIレンダラーはSIGTERMを受信すると、追跡しているChromeをシャットダウンしようとします。レンダラー強制終了・別途セッションの子孫・Chrome補助プロセスとWindowsの完全な整理は保証しません。
- **モーション効果音長**レンダラーが`FFPROBE_PATH`に従い、長さを確認できない場合は、ランダムに1秒に置き換えずにエラーを報告します。明示的なミックス全体のスナップショットがない部分レンダリングでは、開始前のモーションエフェクトの尾が欠けている可能性があります。
- **長いモーション音響シーケンス** 多くのモーション標本の最低値・最コメント値を巡回で計算し、JavaScript関数引数限度で失敗する問題を修正しました。実際の長時間映像全体のレンダーの性能を保証するものではありません。
- **フレームチェックの整合性**誤ったFPSまたは比較するフレームを2枚未満残す明示的なホールド、FFmpegが検出したデコードエラーをパスとして報告しません。基本ホールドが画像より長い短い画像は、フレーム全体を分析します。
- **境界検査の状態**`frameforge check`は、測定されていない境界をPASSで囲むことなく、WARNまたはSKIPとその理由を表示します。実際の測定誤差はFAILであり、既存のフレームチェック基準は変更されません。 MCP `check`の`pass`はすべての行がPASSのときのみtrueであり、エラーのないWARN・SKIPを含む実行は`noFailures: true`で区切ります。
- **frame-check**基本終了停止が2秒から1秒に減少しました（`--hold`）。 0.5秒前のフレームと比較して凍った区間が1秒を超えると失敗し、`motion share`を出力します。古い停止指標（前フレームと比較、4秒基準失敗）は出力のみします。以前のルールで作成したサンプルレンダーは、この基準で失敗します（`docs/research/benchmark-loop.md`）。
- **文字ブロック**`GlyphRise`基本が単語単位（`by="word"`、`stagger`1、`rise`8）、`Typewriter`基本が単語単位（`by="word"`、`speed`4）です。文字単位は`by="glyph"`。
- **ルールの並べ替え** 意図された読み取りホールドと過程の因果を維持し、補助動き・タイポ登場・質感はシーンの目的と実際の観察に応じて選択します。技術診断結果は創作判断とは別に報告します。
- スタジオと`npm run render`、`__VIDEO_ENTRY__`の基本エントリーポイントが`examples/samples/index.tsx`です。レンダラーの基本的なコンポジションは`KitLaunch`です。
- `art.py`がモチーフキットのリストを`src/assets/catalog.ts`からのみ読みます。読み取れない場合（エンジンに`npm install`がない場合）、固定リストに代わることなく失敗します。
- 効果音密度チェック（0.5秒間隔、4秒に3つまで）はMP4レンダーで常にオンになっています。
- `verification.json`と`docs/reference/verification.md`は今リポジトリの状態だけが少なくなります。

### 削除 {#제거-1}

- 初めてのデモエントリーポイント`examples/index.tsx`と`examples/Opening.tsx`、書かなかった`tests/fixtures/entry.tsx`。
- 第三者互換デモ`examples/community/`と`community-compatibility.json`、`THIRD_PARTY_NOTICES.md`の該当節。
- 外部記事の要約`docs/references/opus-5-5/`。
- 比較実験作品`cmp-motion-*`9編とプラグイン試験作品`plugin-smoke-claude`、`plugin-smoke-codex`、そして`docs/samples/compare.md`、`plan.md`、`reviews/`、`docs/studio/process-log.md`。比較結果は`docs/guides/model-playbook.md`に2文で残した。
- 現行ルールの導入前に作成した14作品（saas-launch、kinetic-typo、data-story、event-teaser、app-onboarding、logo-reveal、podcast-promo、education-explainer、countdown-hype、product-feature、recipe-steps、fitness-timer、travel-poster、weather-brief）。スタジオのテストが読み込んでいた企画書は`tests/fixtures/`に移しました。
- `FRAMEFORGE_SFX_GUARD=off`脱出口、`examples/<slug>.audio.json`仕様位置、`GENERATION`移管メモ、書かなかった`src/components/magicui/magic-card.tsx`。
- コミットされていた`scripts/assets/__pycache__/`。 `.gitignore`に`__pycache__/`と`*.pyc`を入れました。

## [0.1.0] - 2026-10-20 {#010---2026-10-20}

初公開版です。部分互換プロトタイプです。下の図はリポジトリルート`verification.json`の記録です。

### 追加 {#추가-1}

- **コアAPI** `Composition`, `Folder`, `Still`, `Sequence`(`playbackRate`, `trimBefore`, `freeze`), `Series`, `Loop`, `Freeze`, `AbsoluteFill`, `Img`, `staticFile`, `interpolate`, `interpolateColors`, `spring`, `measureSpring`, `Easing`, `random`, `delayRender` シリーズ、 `calculateMetadata`, `getInputProps`, `googleFont`。数学関数は基準パッケージ4.0.537実行値と `1e-6` 中で正しいです（`compatibility-benchmark.json`).
- **メディア。** `Audio`, `Video`, `OffthreadVideo`(FFmpegフレーム抽出), `AnimatedImage`(`ImageDecoder`), `Solid`, `CanvasImage`, `HtmlInCanvas`, `createEffect`, `Artifact`, `Track`, `Interactive`, `IFrame`.
- **パッケージ。**切り替え（`TransitionSeries`、fade、slide、wipe、flip、clockWipe、iris）、プレーヤー（`Player`、`Thumbnail`）、パス、図形、ノイズ、モーションブラー、変形とスタイル補間、字幕（SRT、VTT、TikTok式） zod スキーマヘルパー、あらかじめ呼び出す、`ThreeCanvas`、`Lottie`。パッケージOracle 1万3000件と比較します。
- **レンダラー。** `scripts/render.mjs`。 Node内蔵`WebSocket`でChrome DevTools Protocolに貼り付けてPNGを撮り、FFmpegでH.264（bt709タグ）とAAC 48kHzを作成します。 `--frames`コンタクトシート、`--frame-range`、`--concurrency`（並列チャンク）、`--pipe`、`--check-idempotent`。
- **スタジオ2.0。** コンポジションレール、安全領域オーバーレイ、企画・過程・調整・出力タップ、シーン・音・検査・過程タイムライン、レンダーキューと結果カード。サーバーAPIはループバック専用です。
- **音。**作品別`audio.json`で音楽を合成（`score.py`）、効果音解決（ElevenLabs生成、Openverse CC0、合成順）、動きから効果音視点を引く（`useMotionSound`、`MotionProbe`、`MotionSound`）、サイドチェイン
- **アセット。** 44種パラメータモチーフキット（`src/assets/`）、`assets.json`ソルバ（`art.py`：ホストファイル、イメージコマンド、Recraft、Openverse CC0 SVG、キット）、SVGクリーンアップとパレット再彩色、`<Art>`。
- **検査。** 文字切り捨てガード（レンダリング失敗、スタジオ表示）、結晶性リント（`npm run lint:video`), `frame-check`（空の画面、ストップ、モレ、小さな要素）、 `flash-check`(放送フラッシュ指令近似)、 `snapshot-diff`(PSNR)、 `score-report.py`（音量）。
- **CLI.**`bin/frameforge.mjs`（`init`、`new`、`studio`、`render`、`score`、`art`、`lint`、`check`）でリポジトリ外プロジェクトから作品を作成します。
- **エージェントプラグイン。**スキル7個とClaude Code、Codexマニフェスト、マーケットプレイスファイル。 `npm run skill:install`、`npm run skill:uninstall`。
- **文書。** インストール、削除、エージェントインストールプロンプト、手動インストール、API・スタジオ・レンダリング・検査リファレンス、貢献案内、セキュリティポリシー、第三者通知。

### 既知の制限 {#알려진-한계}

- 既存のRemotionプロジェクトを変更せずに実行したり、ピクセル単位で同じ出力を出すという検証はしませんでした。
- 音楽作成プロバイダー`elevenlabs`、`suno`はスタブです。
- 生成された音楽、アセット、キャッシュは、外部プロジェクトでもエンジンリポジトリに蓄積されます。
- npmレジストリには配布していません。
