# プログラマティックビデオエンジンの調査：Frameforge設計のための比較（2026-10-20） {#프로그래매틱-비디오-엔진-조사-frameforge-설계를-위한-비교-2026-10-20}

この文書は、Frameforgeの次のステップを決定するために、Remotion、HyperFrames、Motion Canvas、Revideo、MotionForgeを比較します。各主張の横に直接開いたファイルパスや文書URLを書いた。 「観察」はファイルを開いて確認した事実であり、「推論」はその事実から引き出した判断である。開けなかったか確認できなかったのは最後の節に別に集めた。

## 調査基準 {#조사-기준}

| プロジェクト | 開いたストレージ | 固定コミット | 方法 |
| --- | --- | --- | --- |
| 降格 | `remotion-dev/remotion` | `main` (2026-10-20 raw 照会、法務審査文書の基準コミットは`051aeb2`) | GitHub APIで`packages/`リスト、`packages/docs/docs/*.mdx`公開文書、`LICENSE.md`のみを読む。実装ファイルは開かない |
| ハイパーフレーム | `heygen-com/hyperframes` | `f503387` | shallow clone (Git LFS スキップ), README, パッケージ README, コアソース |
| モーションキャンバス | `motion-canvas/motion-canvas` | `7b91435` | shallow clone, コアソース |
| リビデオ | `midrender/revideo`（`redotvideo/revideo`がこのアドレスにリダイレクトされ、GitHub APIの`full_name`値） | `b5de67a` | shallow clone、コアソースとdocsパッケージ |
| モーションフォージ (A) | `codedbytahir/motionforge` | `d0f2466` | 浅いクローン |
| モーションフォージ (B) | `codewithwan/motionforge` | `7576e05` | 浅いクローン |
| Theatre.js | `theatre-js/theatre` | README | ライセンス確認用 |

## 私のアプリ：Frameforge {#내-앱-frameforge}

FrameforgeはReact 19、TypeScript、Viteで作ったローカル映像ツールだ。 `src/core/index.tsx`と `src/core/math.ts`はRemotionパブリックAPIの一部です（`Composition`, `Sequence`, `Series`, `Loop`, `Freeze`, `useCurrentFrame`, `useVideoConfig`, `interpolate`, `spring`, `random`, `delayRender`, `googleFont`）をMITで独立実装したのだ。 Vite alias `frameforge`がこの実装を指すので、既存の Remotion コンポジションは import 指定子を `frameforge`に変えれば上がる（当時リポジトリにあったコミュニティの例がそうした）。実装範囲は以後大きく広がった（`docs/research/feature-parity-roadmap.md`).

コアの時間モデルは単純です（観察、`src/core/index.tsx`）。 `FrameProvider`が`TimelineContext`に`{frame, config}`を入れ、`Sequence`は`parent.frame - from`に`playbackRate`と`trimBefore`を適用して子コンテキストを新たに作る。レンダリング待機は、モジュール全体の`pending`マップと`whenRenderReady()`ポーリングで処理されます。作成当時`Video`、`OffthreadVideo`は呼び出し直ちに例外を投げた。今はffmpegフレーム抽出で実装されている（ロードマップB・F段階）。 `Audio`は定数ボリュームとトリムのみをサポートする。

`src/studio/main.tsx`は作成当時のシーンリスト、再生、スライダーナビゲーションだけを持つプレビュー画面だった。今はスタジオ2.0（レール、ステージ、インスペクター4タブ、タイムライン、`docs/studio/spec.md`）だ。 `?render` 照会がついたら、`window.__FRAMEFORGE__`に`configure(props)`、`renderFrame(id, frame, props)`、`audit()`を露出する。 `audit()`は文字切り捨てを探して報告し、プレビュー下部にも「文字切り捨てN箇所」と表示される。

`scripts/render.mjs`はVite開発サーバーを浮かべ、Chromeを`--headless=new --remote-debugging-port=0`で直接実行した後、Node内蔵`fetch`と`WebSocket`でCDPに付く。フレームごとに`renderFrame`を評価し、`Page.captureScreenshot`でPNGをディスクに書き、終了するとシステムFFmpegで`libx264`、`yuv420p`エンコーディングを行う。出力はハードリンクでアトミックに投稿されます。作成当時はシリアルレンダーであり、今は`--concurrency`チャンク並列と`--pipe`ストリーミングがある（4.2、4.3）。オーディオは2026-10-20に付けられた。 `Audio`が絶対開始フレームをレジストリに登録し、レンダラがフレームごとに収集して`adelay`/`amix`に混ぜる（4.4の提案が実装された状態）。

独立CLI`scripts/render.mjs`は2026-10-20に`puppeteer-core`なしでChrome DevTools Protocolで書き換えられ、同日当時デモ2本（600フレーム、450フレーム）を最後までレンダリングしてffprobeで確認した。下記4.2と4.3の並列・パイプ提案はこのCLIの上に載せた。

目的は、ClaudeのようなAIエージェントに広告とモーショングラフィックス画像を決定的なフレーム関数として作成させることです。法的境界は`docs/legal/remotion-license-review.md`にある。 Remotion実装コードはコピーしたり近づけたりせず、公開文書と公開タイプ、ブラックボックス動作だけを使う。 Apache-2.0とMITプロジェクトは深く読んでパターンを再実装することができ、コードを移すとソースが残ります。

## 1. アーキテクチャの比較 {#1-아키텍처-비교}

| アイテム | 降格 | ハイパーフレーム | モーションキャンバス | リビデオ | モーションフォージ(A/B) |
| --- | --- | --- | --- | --- | --- |
| コンポジション表現 | Reactコンポーネント | HTMLファイル+`data-*`プロパティ | TSXで作られたCanvasシーングラフ（`2d/src/lib/components`） | Motion Canvasと同じ | A：Reactコンポーネント、B：`project.config.json`+シングル`index.html` |
| 時間モデル | `useCurrentFrame()` ランダムアクセス | `data-start`/`data-duration`, `FrameAdapter.seekFrame(frame)` | ジェネレーター`yield*`、`Thread.time`シグナル | 同じ、変数はシグナル（`Variables.ts`） | A：フレーム番号のコンテキスト、B：一時停止したGSAPタイムライン |
| レンダーパイプライン | ヘッドレス Chrome + FFmpeg(`@remotion/renderer`)、WebCodecs クライアントレンダー(`@remotion/web-renderer`) | ヘッドレス Chrome `HeadlessExperimental.beginFrame` + FFmpeg | ブラウザCanvas、`Exporter.handleFrame`、FFmpegプラグイン | ブラウザ Canvas + WebCodecs(`mp4-wasm`)、オーディオのみ Node FFmpeg | A: SVG `foreignObject`→キャンバス→`VideoEncoder`/`MediaRecorder`、B: Puppeteer PNG + FFmpeg |
| プレビュー/エディタ | スタジオ、ビジュアルプロップ編集、`@remotion/player` | スタジオ、`<hyperframes-player>`、`snapshot` CLI | エディタ（`ui`パッケージ）、タイムイベント | エディタ、React `<Player/>` | A：Next.jsアプリ、B：`?debug=1`スクラブパネル |
| 配置/分散 | `renderMedia`의 `frameRange`、`concurrency`、Lambda、Cloud Run | `parallelCoordinator`、AWS Lambda、レンダーHTTPサーバー | なし（エディターからエクスポート） | `renderVideo({workers})`, `renderPartialVideo()` | なし |
| ライセンス | リモートライセンス（無償ライセンス/自社ライセンス） | Apache ライセンス 2.0 | MITライセンス | MITライセンス | MIT ライセンス |

Remotionライセンスの要約（観察、`LICENSE.md`）。 Free License の資格は、「an individual」、「a for-profit organization with up to 3 employees」、「a non-profit or not-for-profit organization」、商業使用前の評価段階である。他の営利団体はCompany Licenseを買わなければならない。機能差はないとFAQが明らかにする（`packages/docs/docs/license/faq.mdx`）。派生物の制限は、Free License節の下の次の文です。 Company License句は、Free Licenseの許可用途を付与するだけであるため、この制限がCompany License保有者にもそのままかかることは推論である。 "It is not allowed to copy or modify Remotion code for the purpose of selling, renting, licensing, relicensing, or sublicensing your own derivate of Remotion." 5.0でフレーズが変わるというガイドは同じファイルの頭にあります（PR＃3750、法務レビュー文書にまとめられています）。パッケージ別にMITのもの（`@remotion/paths`、`@remotion/shapes`など）とRemotion Licenseのものが混ざっていることも法務文書に記録されている。

Theatre.jsはREADMEだけを開いた。コア（`@theatre/core`）はApache-2.0、スタジオ（`@theatre/studio`）はAGPL 3.0、最後のプッシュは2024-08-14です。スタジオコードをMIT製品に混在させることはできないため、この記事ではこれ以上説明しません。

## 2. 各プロジェクトでうまく作られた部分 {#2-각-프로젝트에서-잘-만든-부분}

### 降格 {#remotion}

DXと学習曲線。 Reactを知っている人には「フレーム番号を受け取り、画面を返す関数」というモデル一つで十分だ。 `flickering.mdx`は、このモデルを4つのチェックにまとめます。 `random()` 他の乱数禁止。

結晶性と安定性。レンダラーが複数のタブにフレームを分割するため、フレーム関数が純粋でない場合はすぐにちらつきになる（`flickering.mdx`）。つまり並列性が結晶性を強制する構造だ。アセット待機は`delayRender`とメディアコンポーネントが担当する。

アニメーション制御。 `interpolate`、`spring`、`Sequence`、`Series`の組み合わせは直感的です。時間シフトがコンポーネントツリー構造に現れ、コードだけを見てタイミングを読み取ることができます（推論）。

AIエージェントの親和性。公式Agent Skills（`/remotion-best-practices`、`/remotion-markup`、`/remotion-render`など、`ai/skills.mdx`）、MCP、各プラグイン文書（`ai/`ディレクトリリスト）を備えた。 `schemas.mdx`はエージェントに与えるプロンプトを文書にそのまま載せる。

サーバー/配置適合性。 `renderMedia`は`frameRange`、`concurrency`、`everyNthFrame`、`separateAudioTo`、`forSeamlessAacConcatenation`、`repro`、`cancelSignal`など運用オプションが豊富である（`renderer/render-media.mdx`のオプション一覧）。 `distributed-rendering.mdx`は自己分散レンダラーの青写真を公開する。コアルールは「Every chunk must render the same amount of frames, except the last one」であり、AACオーディオシームによるものと説明する。

スケーラビリティとエコシステム。 `packages/`の下に、transitions、lottie、three、skia、captions、whisper、media-parser、webcodecs、web-rendererなど数十個のパッケージがある（GitHub APIリスト）。ビジュアル編集は`defaultProps`からコントロールを推論し、インラインリテラルであればコードとして再保存する（`visual-editing.mdx`）。

### ハイパーフレーム {#hyperframes}

DXと学習曲線。ビルドステップなしで`index.html`がそのまま再生される（README「Why HyperFrames？」）。タイミングは`data-start`、`data-duration`、`data-track-index`属性であり、アニメーションは一時停止したGSAPタイムラインを`window.__timelines`に登録する方式である（README「How It Works」）。

結晶性。文書が規則を短く打つ。壁時計の禁止、シードのない乱数の禁止、レンダリング中のフェッチの禁止、サイズとfpsの固定、有限の長さ（`docs/concepts/determinism.mdx`）。フレーム時間は`time = floor(frame) / fps`で整数演算する。キャプチャは`HeadlessExperimental.beginFrame`で原子的にする（観察、`packages/engine/src/services/screenshotService.ts`の`beginFrameCapture`）。 DockerレンダリングでChromium、フォント、FFmpegを固定することをお勧めします。

パフォーマンス。 `frameCapture.ts`に静的フレーム重複排除がデフォルトでオンになっている。バイトが同じ連続フレームは直前バッファを再使用し、PSNR検証を付けた（観察、`packages/engine/src/services/frameCapture.ts`の`staticDedup*`フィールド、`parallelCoordinator.ts`の`psnrDb`import）。 `streamingEncoder.ts`はPNGをディスクに書かずにFFmpegに直接流す（`packages/engine/README.md`）。

アニメーション制御。 `FrameAdapter`が5フィールドの小さな契約である（観察、`packages/core/src/adapters/types.ts`）。

```ts
interface FrameAdapter {
  id: string;
  init?: (ctx: FrameAdapterContext) => Promise<void> | void;
  getDurationFrames: () => number;
  seekFrame: (frame: number) => Promise<void> | void;
  destroy?: () => Promise<void> | void;
}
```

契約文書は、順方向、逆方向、任意探索の両方とも同じ状態になければならず、非同期操作はキャプチャの前に終了する必要がある（`docs/concepts/frame-adapters.mdx`のContract句）。 GSAP、Lottie、Three.js、CSS、WAAPIを同じ契約の下に置きます。

AIエージェントの親和性。この項目が最も強い。 21個のスキルとルータースキル（`/hyperframes`）、`/remotion-to-hyperframes`移植スキルがある（README「Skills」）。リンターは機械が読めるコードを出す。例: `css_transition_used`("runs on the browser clock and cannot be seeked deterministically"), `missing_timeline_registry`, `root_missing_dimensions`, `timeline_id_mismatch`(観察、`packages/lint/src/rules/core.ts`)。 CLIには`lint`、`check`、`snapshot`、`validate`、`inspect`、`keyframes`、`layout`、`contrast-*`があります（観察、`packages/cli/src/commands/`）。 `snapshot`は、キーフレーム数枚や均等間隔フレーム、特定要素の拡大、基準画像との比較（`--against ref.mp4`）をサポートする（`snapshot.ts`の例示文字列）。エージェントが映像をすべてレンダリングせずに自ら検証できるようにするツールだ（推論）。

サーバー/配置。 `@hyperframes/producer`は `createRenderJob`/`executeRenderJob`とHTTPレンダリングサーバー（`startServer`, `POST /render`）を提供し、mp4、webm（VP9アルファ）、mov（ProRes 4444）、png-sequence、hlsを出力します（`packages/producer/README.md`). `parallelCoordinator.ts`の `WorkerTask`は `startFrame`, `endFrame`, `outputFrameOffset`、そしてインターリーブ分配用 `stride`を持つ。

スケーラビリティ。 `data-composition-variables`に変えてもよい入力をタイプとともに宣言する(`docs/concepts/variables.mdx`)。カタログ(`hyperframes add`)でブロックを設置する。

### モーションキャンバス {#motion-canvas}

DXと学習曲線。ジェネレーター文法(`yield* waitFor(1)`)は最初は見慣れないが「順番に起こる事」を述べるのが良い。一方、Reactの経験はほとんど再利用されません（推論）。

結晶性。シーンごとにメタファイルのシードで`Random`を作る（観察、`packages/core/src/scenes/GeneratorScene.ts`150、289行）。 `Thread`は`time`に加えてフレーム長の倍数である`fixed`時間を別にして、1フレームより短い待機を補正する（観察、`packages/core/src/threading/Thread.ts`）。

重要な観察の一つ。ナビゲーションはランダムアクセスではありません。 `PlaybackManager.seek(frame)`は後ろに行くか、別のシーンに行くとシーンを`reset()`して、目標フレームまで`next()`を繰り返す（観察、`packages/core/src/app/PlaybackManager.ts`83～108行）。長いシーンのエンドフレームをレンダリングするには、前の部分を再シミュレートする必要があるため、フレーム単位の分散に不利です（推論）。

アニメーション制御。 `all`、`any`、`chain`、`sequence`、`loop`、`delay`のようなフロー演算子が`packages/core/src/flow/`にあります。 `waitUntil('event')`は名前付き時間イベントを待ち、その長さは`useDuration(event)`でメタファイルから読む（観察、`packages/core/src/flow/scheduling.ts`）。エディタのタイムラインからこのイベントをドラッグすると、コードを変更せずにタイミングが変わります（ドキュメントのコメント「Time events are displayed on the timeline and can be edited」などのファイル）。ナレーション合わせに強い

AIエージェントの親和性。別のエージェントツールは見つかりませんでした。時間イベントをメタファイル（JSON）に置く構造は、エージェントが数字だけ修正するのが良い（推論）。

サーバー/配置。 `Exporter`インターフェース（`configuration`、`start(sounds, duration)`、`handleFrame(canvas, frame, sceneFrame, sceneName, signal, context)`、`stop`）がきれいだ（観察、`packages/core/src/app/Exporter.ts`）。 FFmpeg連動はViteサーバー側ブリッジとする（`packages/ffmpeg/server/FFmpegBridge.ts`）。ヘッドレスバッチレンダリングAPIはコアにありません。

スケーラビリティ。 `makePlugin`と`DefaultPlugin`でプラグインを付ける(`packages/core/src/plugin/`)。 2Dコンポーネントに`Latex`、`Code`、`CodeBlock`、`Camera`があり、説明映像に強い。

### リビデオ {#revideo}

DX。 Motion Canvasモデルをそのまま書きながら、READMEが「A scene is plain TypeScript, so Claude or Codex can produce one from a prompt」とエージェント生成を前面に置く。

パフォーマンスとパイプライン。フレーム描画とビデオエンコーディングはブラウザでCanvasとWebCodecs `VideoEncoder`とし、Node側FFmpegはオーディオ抽出とマージだけする（観察、`packages/docs/src/content/guide/rendering-videos.mdx`「How does Rendering work?」）。実装は`mp4-wasm`の`createWebCodecsEncoder`を使う（観察、`packages/core/src/exporter/WasmExporter.ts`）。 PNGの往復がないのでスクリーンショット方式より速いというのが文書の主張である("almost always faster than real-time")。直接測定しなかった。

サーバー/配置。 `renderVideo()`の`RenderSettings.workers`としたマシンで並列化し、ウォーカーごとにViteポートを一つずつ上げる（`viteBasePort`、観察、`packages/renderer/server/render-video.ts`27～58行）。サーバーレス用に`renderPartialVideo({workerId, numWorkers})`を公開し、結果は`concatenateMedia()`と`mergeAudioWithVideo()`と合わせる。フレーム分割は`packages/renderer/client/render.ts`117行付近の`framesPerWorker`計算である。

オーディオ。 `packages/ffmpeg/src/generate-audio.ts`が`atrim`、`adelay`、`amix`フィルターでクリップ別オーディオをカットして遅延させて混ぜる。 Frameforgeがオーディオを付けるとき、最も短い参考になる。

注意。 READMEにPostHogの匿名レンダリングコレクションがあり、`DISABLE_TELEMETRY=true`にドラッグします。パターンをインポートすると、テレメトリはインポートされません。

### モーションフォージ {#motionforge}

名前があいまいです。 GitHub検索に同じ名前のリポジトリが多数出ており、そのうちREADMEとLICENSEのある2つを開いた。二人は互いに無関係で、二人ともMITだ。両方確立されたエンジンと見ることは難しい。

MotionForge（A）、`codedbytahir/motionforge`。 「Free open-source Remotion alternative」を標榜するReact/Next.jsプロジェクトだ。エクスポートはDOMをSVG`foreignObject`で包み、Canvasにそして`VideoEncoder`または`MediaRecorder`にエンコードする（観察、`packages/motionforge/src/renderer/export.ts`75~111行目、204~305行）。フレームごとに`requestAnimationFrame`一度と`setTimeout(20)`を待つ（同じファイル430行付近）。 WebCodecsパスの注釈は、コンテナを食べずにチャンクをつなぎ、有効なWebMではないと自ら認める（254行付近）。ソースコメントに「Remotion-like framework」という表現がある（`core/types.ts`、`utils/animation.ts`1行）。法的注意：このコードがRemotion実装を移動したかどうかを確認していないため、Frameforgeにコードをインポートすると、回避しようとしていた制限をバイパスすることができます。アイデアも参考にしないほうがいい。

MotionForge（B）、`codewithwan/motionforge`。エンジンではなくAgent Skillだ（`SKILL.md`、`metadata.based_on: bang-motion by Bang Tutorial (MIT)`）。プロジェクトを`project.config.json`（スタイルブリーフ、シーンリスト、アセットリスト）として定義し、GSAPタイムラインを持つ単一の`index.html`を作成します。レンダーはPuppeteerでPNGを取り、FFmpegでエンコードする（`scripts/export-frames.mjs`、README "Render to MP4 / GIF"）。見どころは技術ではなく演出ルールだ。 「Scenes change because the world or the camera moves」、「At most two text tiers per scene」、「Motion every second」のように機械的に検査できるルールを置く（README「What makes it not look like slides」、全リストは`references/anti-ppt.md`広告映像をエージェントに任せる際に品質下限を上げる装置だ（推論）。

## 3. Remotionの強みと弱点、そして他のプロジェクトの補完 {#3-remotion의-강점과-약점-그리고-다른-프로젝트의-보완}

強み。まず、`useCurrentFrame()`ベースのランダムアクセス時間モデルです。どのフレームでも独立して計算でき、並列、分散、部分再レンダリングが容易です。 Motion Canvas系は構造上これがない（`PlaybackManager.seek`観察）。 Frameforgeがすでにこのモデルを持っているという点が最大の資産だ。第二に、Reactエコシステム全体を書くことができます。第三に、レンダリングオプションと分散レンダリングドキュメントが成熟しました。第四に、公式Agent Skillsとビジュアルプロップ編集があります。

| Remotionの弱点 | 根拠 | 補完するプロジェクトと方法 |
| --- | --- | --- |
| ライセンス：4人以上の営利団体はCompany License、デリバティブ再ライセンスを禁止 | `LICENSE.md` | HyperFrames(Apache-2.0)、Motion Canvas/Revideo(MIT)。 Frameforgeは独立した実装で同じ場所を狙う |
| バンドラーとReactが必須 | HyperFrames README比較表 | HyperFrames: ビルドのない HTML。エージェントが出力を1つだけ書くことができます |
| 壁時計ベースのライブラリ（GSAP、CSSアニメーション）をそのまま書くと壊れる | `flickering.mdx` | HyperFrames `FrameAdapter`: 外部ライブラリを一時停止後 `seekFrame`に駆動。リンターが`css_transition_used`で事前ブロック |
| 分散レンダリングは事実上Lambdaに誘導され、独自の実装は直接する必要があります | `distributed-rendering.mdx` | Revideo `renderPartialVideo`+`concatenateMedia`、HyperFrames`parallelCoordinator`の`WorkerTask`。どちらも許可ライセンスパターンを学習可能 |
| スクリーンショットベースのサーバーレンダリングはPNG往復費用がかかります | 推論（Frameforge自体`render.mjs`でも同じ構造） | Revideo: Canvas + WebCodecs。 HyperFrames: ストリーミングエンコーダ、静的フレームの重複排除。 Remotion自身も`@remotion/web-renderer`でWebCodecsパスを追加しました |
| エージェント自己検証ツールがレンダー/スチール中心 | `ai/skills.mdx` | HyperFrames `lint`/`check`/`snapshot --against`、機械読み取りエラーコード |
| タイミングを数字でコードに打ち込む | 推論 | Motion Canvas 名前付き時間イベント（`waitUntil`）、HyperFrames`data-composition-variables` |
| 演出品質は作者の分け前 | 推論 | MotionForge(B)の検査可能な演出ルール |

## 4. Frameforgeにインポートするアイデア（優先順位順） {#4-frameforge에-가져올-아이디어-우선순위순}

実装ステータス（2026-10-20夜）：4.1 `npm run lint:video`と `--check-idempotent`で、4.2・4.3は `scripts/render.mjs`の `--frame-range`/`--concurrency`/`--pipe`とストップフレームハードリンクで、4.4はオーディオミックスで、4.5はオーディオミックス `--frames` コンタクトシートと `scripts/snapshot-diff.mjs --against`として、4.6はスタジオ調整タブの `variables`に入った。 4.7と4.8（GSAPアダプタ）はありません。下の本文は提案を書いた時点の文である。

以下はすべてパターンレベルの提案です。 Remotionでは公開文書に書かれたルールとオプション名だけを書き、HyperFramesとRevideoでコードを移動する場合、該当のファイルパスとライセンスをコメントとして残す。

### 4.1 結晶性リントと機械読み取りエラーコード(P0) {#41-결정성-린트와-기계-판독-오류-코드-p0}

出典：HyperFrames`packages/lint/src/rules/core.ts`、Remotion`flickering.mdx`の4つの検査。

Frameforgeの目的のために、エージェントが書いたコンポジションの非結晶性をレンダリング前にキャッチすることが最も効果が大きい。静的チェックはエントリファイルとそのインポートグラフで`Math.random(`、`Date.now(`、`performance.now(`、`requestAnimationFrame(`、`setInterval(`、CSS`transition`/`animation`/`@keyframes`を探します。ランタイムチェックは、レンダリングモードで同じフレームを2回描画し、DOMシリアライゼーションまたはピクセルハッシュが同じかどうかを比較します。既にある`audit()`（文字切り）と同じ表面に貼り付ける。

```ts
// src/studio/main.tsx 의 window.__FRAMEFORGE__ 확장
type LintCode = 'wall_clock' | 'unseeded_random' | 'css_time_animation'
  | 'frame_not_idempotent' | 'text_clipped' | 'pending_delay_render';
interface LintFinding {
  code: LintCode; severity: 'error' | 'warning';
  compositionId: string; frame?: number;
  message: string; fixHint: string; // 에이전트가 그대로 읽고 고칠 수 있는 한 문장
}
interface FrameforgeBridge {
  audit(): Omit<ClippedText, 'element'>[];   // 기존
  lint(id: string, sampleFrames: number[]): Promise<LintFinding[]>; // 신규
}
```

`scripts/render.mjs`に`--lint-only`モードを置き、結果をJSONに出力します。 `random()`はすでにシード型なので`fixHint`に「`random('seed')`を使いなさい」と書くことができる。

### 4.2 フレーム範囲分割パラレルレンダー(P0) {#42-프레임-범위-분할-병렬-렌더-p0}

ソース：Remotionドキュメントの`frameRange`/`concurrency`オプション名とチャンクルール、Revideo`renderPartialVideo`、HyperFrames`WorkerTask`。

Frameforgeのフレーム関数はすでにランダムなアプローチなので、並列化に構造的な障害はありません。 `renderMedia`に`frameRange`と`concurrency`を追加し、ワーカーごとにChromeプロセス（または同じChromeのタブ）を1つずつ置き、各ワーカーが自己範囲をセグメントファイルにエンコードした後FFmpeg concat demuxer（`-f concat -c copy`）に合わせる。オーディオはビデオと分離し、最後に一度だけ貼り付ければRemotion文書が警告したAACチャンク境界問題を避ける。

```ts
// scripts/render.mjs
interface RenderMediaOptions {
  serveUrl: string; composition: string; outputLocation: string;
  inputProps?: Record<string, unknown>;
  frameRange?: [number, number];   // 포함 구간, 0..durationInFrames-1
  concurrency?: number;            // 기본 1
}
interface Chunk { index: number; start: number; end: number; file: string }
// 청크는 마지막을 제외하고 같은 길이로 나눈다.
```

レンダリングフロー：Viteサーバー1個→`configure`1回路メタデータ確定→チャンクプラン→ワーカーN個がそれぞれCDPセッションで`renderFrame`+キャプチャ+FFmpeg stdinエンコーディング→concat→（オーディオがあれば）mux→ハードリンク公開。失敗したチャンクだけを再試行する。

### 4.3 PNGディスクの往復除去と静的フレームの再利用(P1) {#43-png-디스크-왕복-제거와-정적-프레임-재사용-p1}

出典：HyperFrames`streamingEncoder.ts`、`frameCapture.ts`の静的重複排除。

作成時に`render.mjs`はフレームごとにbase64 PNGをディスクに書き、最後にFFmpegを回す。 FFmpegを最初に`-f image2pipe -i -`で浮かせてデコードしたバッファをstdinに書き込むとディスクI/Oと一時空間が消える。広告映像は静止区間が多いため、直前のフレームとバイトが同じPNGはハッシュ比較で再利用する。比較はキャプチャ後バッファで行われるため、精度に影響はありません。 HyperFramesはキャプチャ自体をスキップする予測までするが、その部分は検証コストが大きいので後退する。

`HeadlessExperimental.beginFrame`にはアトミックキャプチャという利点がありますが、`chrome-headless-shell`が必要です（HyperFrames`packages/engine/README.md`のbrowserManagerの説明）。 Frameforgeでテストされていないため、測定後に決定します。

### 4.4オーディオ：宣言収集後のFFmpegミックス（P1） {#44-오디오-선언-수집-후-ffmpeg-믹스-p1}

出典：Revideo`packages/ffmpeg/src/generate-audio.ts`（MIT）、HyperFrames`audioMixer.ts`（Apache-2.0）の構造。 Remotionの`<Audio>`公開propsの名前だけを合わせる。

`src/core/index.tsx`の`Audio`は作成当時例外を投げた。レンダーモードでは音を再生する必要がないので、`Audio`がレンダー中自身の絶対開始フレームと長さをレジストリに登録して何も描かなければならない。プレビューでは、`<audio>`要素を現在のフレームに合わせて同期します。絶対フレーム計算のために`TimelineContext`に親基準オフセットを一緒に載せる必要があります（現在は地域`frame`のみあり）。

```ts
// src/core/index.tsx
interface AudioClip {
  src: string;                 // staticFile() 결과
  startFrame: number;          // 루트 타임라인 기준 절대 프레임
  durationInFrames: number;
  trimBefore: number;          // 원본 오디오에서 건너뛸 프레임
  volume: number | number[];   // 상수 또는 프레임별 값
}
// 렌더 모드 브리지: window.__FRAMEFORGE__.audioClips(id): AudioClip[]
```

`scripts/render.mjs`はビデオをすべて作った後、クリップごとに`atrim`と`adelay`、ボリュームを適用して`amix`で合わせてAACでmuxする。フレーム単位のボリューム配列は最初はサポートせず、定数のみを受け取ります。 Revideoのフィルタ構成文字列を置き換える場合は、ファイルの上部にソースとMIT通知を残します。

### 4.5 エージェントのスナップショットと照合 (P1) {#45-에이전트용-스냅샷과-대조-p1}

ソース：HyperFrames`snapshot`コマンド。

全体のレンダリングなしで代表フレームK枚だけPNGで選んで1枚のコンタクトシートにまとめる命令だ。既存の`renderFrame`とキャプチャコードをそのまま再利用する。エージェントはこのイメージを見てレイアウトを修正します。基準映像や以前のスナップショットとのピクセル差を数字で出す`--against`は回帰テストにも使われる（READMEのピクセル比較作業と同じ用途）。

```sh
npm run render -- snapshot examples/samples/kit-launch/entry.tsx KitLaunch --frames 0,45,90,300 --out renders/kit-launch-sheet.png
```

### 4.6宣言された入力変数（P2） {#46-선언된-입력-변수-p2}

出典：HyperFrames`data-composition-variables`、Remotionドキュメントの`defaultProps`推論とZodスキーマの概念。

広告は同じデザインにフレーズ、色、ロゴだけを変えることが多い。 `CompositionDefinition`にオプションの`variables`配列を置くと、スタジオがコントロールを作成し、CLIが入力JSONを検証し、エージェントが何を変えることができるかを知る。 Zod依存を追加せずに小さなJSON記述子で始めます。

```ts
type VariableSpec =
  | {id: string; type: 'string' | 'color' | 'asset'; label?: string; default: string}
  | {id: string; type: 'number'; label?: string; default: number; min?: number; max?: number}
  | {id: string; type: 'enum'; label?: string; default: string; options: string[]};
// CompositionDefinition.variables?: VariableSpec[]
```

### 4.7 名前付き時間マーカー(P3) {#47-이름-붙은-시간-마커-p3}

出典：Motion Canvas `waitUntil`/`useDuration`と`scenes/timeEvents/`。

`useMarker('cta')`がコンポジションの隣のJSONでフレーム番号を読み取ると、エージェントや人がコードの代わりに数字だけを修正してタイミングを調整できる。ただし、Frameforgeは`Sequence`の`from`がすでに同じ役割を果たし、変数(4.6)でも表現できるため、優先順位が低い。ジェネレータ時間モデル自体はランダムアクセスを失うため、インポートされません。

### 4.8 外部アニメーションライブラリアダプタ(P3) {#48-외부-애니메이션-라이브러리-어댑터-p3}

ソース：HyperFrames`FrameAdapter`。

GSAPのようなライブラリをFrameforgeの中で書きたいときに、`useFrameAdapter(adapter)`フックにレンダーごとに`seekFrame(useCurrentFrame())`を呼び出すことができる。契約（同じフレームは同じ状態、任意探索、キャプチャ前の非同期終了）はHyperFrames文書の表現を参考にして新しく書く。エージェントがReactの代わりにGSAPの知識を使用するという利点がありますが、既存のRemotion互換の目標とは直接関係がありません。

## 5. 最終整理 {#5-최종-정리}

### 導入する機能 TOP 5 {#도입할-기능-top-5}

| ランク | 機能 | 理由 | ソース | 実装場所 |
| --- | --- | --- | --- | --- |
| 1 | 結晶性リント+機械読み取りエラーコード | エージェント作成映像の最も一般的な失敗（ちらつき、非決定）をレンダリング前にブロック | HyperFrames lint、リモート `flickering.mdx` | `src/studio/main.tsx`ブリッジ、`scripts/render.mjs --lint-only` |
| 2 | `frameRange`+`concurrency`パラレルレンダリング | ランダムアプローチモデルの利点を実速度で変える | Remotion ドキュメントオプション名、Revideo `renderPartialVideo`、HyperFrames `WorkerTask` | `scripts/render.mjs` |
| 3 | オーディオクリップ収集とFFmpegミックス | 広告映像に音楽と効果音は必須、作成時の最大機能空白 | リビデオ `generate-audio.ts`、ハイパーフレーム `audioMixer.ts` | `src/core/index.tsx`の`Audio`、`scripts/render.mjs` |
| 4 | ストリーミングエンコード+静的フレームの再利用 | ディスク I/O 除去、停止区間の多い広告でキャプチャコストを削減 | ハイパーフレーム `streamingEncoder.ts`、`frameCapture.ts` | `scripts/render.mjs` |
| 5 | スナップショットコンタクトシートとピクセルコントラスト | エージェント自己検証ループ、回帰テスト | ハイパーフレーム `snapshot` | `scripts/render.mjs`サブコマンド |

### このスタックでの推奨実装 {#이-스택에서의-권장-구현}

1番は静的検査から始まる。正規表現レベルでもほとんど捕えられ、結果を`LintFinding[]`JSONに出すとエージェントがすぐ書く。ランタイムの等値チェック（同じフレームを2回レンダリングした後の比較）は、`renderFrame`を2回呼び出し、`document.getElementById('root').innerHTML`ハッシュを比較するだけで十分です。

2番は外部依存なしに今のCDPコードを関数で包み、N回呼び出す方式が最も小さい。 Viteサーバーは1つを共有し、Chromeはワーカーごとに一時プロファイルを別々に書き込みます。チャンク出力は同じコーデック設定のMP4セグメントになります。

3番は`TimelineContext`に絶対オフセットを追加するコア変更が先だ。次に、レンダーモード専用のレジストリとFFmpegフィルタグラフを貼り付けます。プレビューの同期は最終的になされる。

4番は`spawn(ffmpeg, ['-f','image2pipe','-framerate',fps,'-i','-', ...])`に変えて`writeFile`の代わりに`stdin.write`を使う小さな変更だ。静的再利用は、PNGバッファのSHA-1比較から始まる。

5番は既存のキャプチャパスを再利用し、FFmpeg`tile`フィルタで一枚にまとめる。

### Remotionからインポートすることを避ける {#remotion에서-가져올-것과-피할-것}

インポートするのは公開API名と引数型（`renderMedia`の`frameRange`、`concurrency`、`<Audio>`の`volume`、`trimBefore`）、公開文書に書かれた運営規則（チャンク長規則、点滅4つの検査、アセット待機原則）、アセット待機原則。これまでやってきた方式そのままだ。

避けるのは実装ファイルの閲覧と移植です。特に`remotion`、`@remotion/renderer`、`@remotion/player`、`@remotion/cli`はRemotion License、`@remotion/transitions`は`UNLICENSED`なので（法務検討文書）動作を合わせたくても文書とブラックボックス観察のみに合わせる。 `@remotion/paths`、`@remotion/shapes`のようにMITのパッケージもパッケージ別ライセンスを確認した後にのみ参考にする。また、「Remotion-like」を自治する第三者プロジェクト（MotionForge（A）など）のコードは、ソースが不確実であるため、インポートされない。 5.0ライセンスのレンダリングサービス運営禁止条項は、FrameforgeがRemotionコードを書かない限り直接適用されませんが、ホスティングサービスに行くときは法務審査を再度行います。

### ステップバイロードマップ {#단계별-로드맵}

MVP(現在の構造維持、依存性追加なし)
1. 独立CLIは検証された（2026-10-20）。この段階は終わった。
2. 結晶性静的リントとJSON出力。完了（`npm run lint:video`、`--lint-only`の代わりに別々のスクリプト）。
3. FFmpeg stdin ストリーミングエンコードとハッシュベースの静的フレームの再利用完了（`--pipe`、SHA-1ハードリンク）。
4. スナップショットコンタクトシート。完了(`--frames`)。

拡張1（速度と音）5. `frameRange`、`concurrency`、concatマージ。完了。 6. `TimelineContext`絶対オフセット、`Audio`クリップ収集、`adelay`/`amix`ミックス（定数ボリューム）。 2026-10-20 実装完了。 7. ランタイムの等値チェック（同じフレームデュアルレンダー比較）。完了（`--check-idempotent`、PNGバイト比較）。

拡張2（エージェントワークフロー）8. `variables`宣言とスタジオコントロール、CLI入力の検証。スタジオ側は完了（調整タブ、`overrides.json`）。 9. Frameforge専用のAgent Skillドキュメント（完了、`skills/frameforge-*`、`docs/plugin.md`）：決定性ルール、リントコードテーブル、スナップショットループ、MotionForge（B）方式のチェック可能な演出ルール。 10.ピクセル対照（`--against`）で回帰テストを自動化。対照ツールは完了（`scripts/snapshot-diff.mjs`）。

拡張3（オプション）11.`beginFrame`キャプチャ実験と測定。 12. Canvas専用シーンのためのWebCodecsパス（Revideo方式）。 DOMシーンには適用できないため、範囲を制限します。 13.外部ライブラリアダプタ、タイムマーカー、ビデオフレーム抽出。ビデオフレームの抽出とLottieアダプタは完成。

## 確認できなかったこと {#확인하지-못한-것}

- HyperFramesのAWS Lambda、Cloud Run、Cloud Renderの動作はパッケージ名だけを見て実行したり、コードを読み取ったりしませんでした。
- HyperFrames`beginFrame`キャプチャがFrameforge環境（macOS、システムChrome）で動作するかどうかをテストしませんでした。
- Motion CanvasエディタのタイムイベントUIは、`EditableTimeEvents.ts`ファイルがあることだけを確認し、UIコードは読みませんでした。
- Revideoワーカー分割の境界処理（`render.ts`117行付近のオフセット）は読み取ったが実行で検証しなかった。 「リアルタイムより速い」は文書の主張であり、測定しなかった。
- Remotion Lambda、Studio内部、`@remotion/web-renderer`の実際の性能は文書だけを読んだ。
- MotionForge（A）のコードソース（Remotion移植の有無）は確認されていません。他の同名店（`mayalhc/motionforge`、`danusempack/motionforge`など）は開かなかった。
- VideoFlow、html-video、Diffusion Studio coreは開かなかった。 Theatre.jsはREADMEのライセンス句だけを読んだ。
