# APIリファレンス {#api-지원-범위}

このドキュメントは README から移動した API リファレンスです。内容は2026-10-20基準です。インストールは[../install.md](../install.md)、レンダーは[rendering.md](rendering.md)、検査は[quality-checks.md](quality-checks.md)にあります。

独立実装した個人・社内用React映像エンジンです。コンポジションは`import {Composition, Sequence, useCurrentFrame} from 'frameforge'`でコア(`src/core/`)を書き、その名前はVite/TypeScript aliasです。外部イメージライブラリは製品依存性にありません。 API形式の参照範囲とライセンスレビューは、以下の検証記録と`docs/legal/`にあります。

## サポート範囲 {#지원-범위}

- シーン登録：`registerRoot`、`Composition`、`Folder`
- タイムライン：`useCurrentFrame`、`useVideoConfig`、`Sequence`、`Series`、`Loop`、`Freeze`
- レイアウト/画像：`AbsoluteFill`、`Img`、`staticFile`
- フォント：`googleFont('Family Name', {weights})`は、Google Fontsのどのファミリでも必要な太字のみを呼び出します。ないファミリは代替フォントのままで、レンダーはフォントの読み込みが終わった後にフレームをキャプチャします。
- 数学：`interpolate`、`spring`（`durationInFrames`、`durationRestThreshold`、`reverse`、`delay`、`overshootClamping`を含む）、`measureSpring`、主な`Easing`、`random`（参照エンジン4.0.537と同じ値）
- シーケンスタイミング：`Sequence`の`playbackRate`、`trimBefore`、`freeze`。 `premountFor`/`postmountFor`は受け入れますが、何もしません。このエンジンにはあらかじめ載せておくメディアがなく、フレーム出力は同じだからです。
- レンダリング待機：`delayRender`、`continueRender`、`cancelRender`、`useDelayRender`。レンダーモードでは、フレームキャプチャが開いたハンドルがすべて閉じるまで待ちます。基本制限30秒、`timeoutInMilliseconds`に調整。 `retries`は受け取るだけです。タイムアウトを超えるか、`cancelRender`が呼び出されると、そのフレームだけが失敗し、次のフレームは再試行します。
- レイアウトのデフォルト値は、基準エンジン観測値と同じです。すべての要素`box-sizing: border-box`、コンポジション基本フォントはブラウザ基本（セリフ）、`Sequence`の`absolute-fill`ラッパーはflex row。実際の基準エンジン4.0.537レンダーとのピクセル比較は`docs/research/`のパリティ記録。
- 環境：`getFrameforgeEnvironment`、`useFrameforgeEnvironment`（`isRendering`は`?render`クエリで決定）。 `Still`はfps 1、1フレームの`Composition`です。
- 入力値：`getInputProps`;シーンナビゲーション前に入力値を注入し、最終メタデータとしてレンダリング
- オーディオ：`<Audio src="/audio/music.wav" volume={0.8} />`は`public/`の下のファイルをレンダーMP4に混ぜて（AAC 48kHzステレオ）、スタジオ再生でも聞こえます。サンプル作品のオーディオはリポジトリになく、仕様から生成されます（`docs/audio-score.md`）。オーディオは置いた`Sequence`が始まるフレームから出て、`trimBefore`/`trimAfter`（オーディオファイル基準フレーム）で前後を切り、`volume`は0～1定数です。 `src`は`/`で始まります。 `loop`、`playbackRate`、`muted`、`startFrom`、`endAt`、関数型`volume`、1でない`playbackRate`の`Sequence`の中では、`Freeze`の中では`--frames`コンタクトシートに音はありません。
- `interpolateColors(input, inputRange, outputRange, {easing, posterize})`：hex（3/4/6/8桁）、 `rgb()`/`rgba()`, `hsl()`/`hsla()`、CSSカラー名、 `transparent`, `oklch()`/`oklab()`/`lab()`/`lch()`/`hwb()`を受けて常に両端を固定（clamp）して `rgba(r, g, b, a)` 文字列を返します。色一つの範囲にもなります。
- `interpolate`オプション`posterize`（入力をその間隔で下げる）と区間別`easing`配列（長さ`inputRange.length - 1`）
- `assertValidInterpolateEasingOption(easing, inputRangeLength)`：`easing`が関数でもなく、区間数だけの関数配列でもなければエラーを出します。
- `assertValidInterpolatePosterizeOption(posterize)`：`posterize`が正の有限数でない場合はエラーを出します（ない場合は通過）。
- `getStaticFiles()`：`public/`下のファイルリスト`{name, src, sizeInBytes, lastModified}`。スタジオとレンダーの両方を起動するときは、Viteの`/__frameforge/static-files`で一度読みます（最大10000個）。
- `watchStaticFile(name, onChange)`：スタジオで2秒ごとにリストを読み直し、ファイルが変わったらそのファイルを、消去すると`null`をめくります。レンダリング中は何もせず、`{cancel}`だけ返します。
- `prefetch(src, {method, contentType, credentials, onProgress})`：スタジオからすぐにダウンロードし、`waitUntilDone()`が`blob:`（または`method: 'base64'`の場合は`data:`）URLを与えます。 `free()`は停止し、URLを解放します。レンダリング中はダウンロードせずに`src`をそのまま与えます。すでに書いている`<Img src>`をダウンロードしたURLに置き換えてくれません。
- `useCurrentScale()`：スタジオステージの拡大率（100％で1）、レンダーでは1。コンポジションの外で呼び出すとエラーで、`{dontThrowIfOutsideOfFrameforge: true}`（または基準エンジンのオプション名）を与えれば1を返します。
- `usePixelDensity()`：スタジオで`window.devicePixelRatio`、レンダーでは1（レンダラーが倍率1でキャプチャ）。コンポジション外のルールは`useCurrentScale`と同じです。
- `useBufferState().delayPlayback()`：返されたハンドルをすべて`unblock()`するまでスタジオの再生を停止します。レンダーでは何もしません。オーディオ要素は停止しません。
- `useIsInsideNonPremountFreeze()`：`<Freeze>`や`<Sequence freeze>`の中であればtrue。前もっていないので、すべての停止が対応します。
- `VERSION`：Frameforgeバージョン文字列（`package.json`と同じ）
- `Config`：空の固定オブジェクト。レンダー設定は`npm run render`引数で与えます。
- `FolderContext`：包み込む`<Folder>`の`{folderName, parentName}`、フォルダ外では両方`null`
- `Html5Audio`、`Html5Video`：`Audio`、`Video`の別名
- `IFrame`：`<iframe>`を、`load`が来るまで`delayRender`でフレームキャプチャをキャッチします。ロード失敗は`onError`がなければ`cancelRender`です。
- `MediaPlaybackError`：`new MediaPlaybackError({message, src})`、`Error`のサブクラス
- `absoluteFillSchema`：`AbsoluteFill`が書き込む基本スタイルオブジェクト（固定）。基準エンジンの同じ名前は、スタジオ操作用のスキーマラ形状が異なります。
- `Experimental.Null`：このフレームはキャプチャせず、黒い空のフレームとして書き込みます。 `Experimental.Clipper x y width height`：その四角形だけをキャプチャします。 1つのレンダーのすべてのフレームが同じサイズでなければならず、サイズが混在している場合はレンダーがエラーで停止します。 `Experimental.useIsPlayer()`は常にfalseです。
- `Series.Sequence`の`playbackRate`：子の速度を変更し、次の項目は`durationInFrames / playbackRate`フレームの後に始まります。この値は整数でなければなりません。
- メタデータ：`calculateMetadata`が入力値に`width`、`height`、`fps`、`durationInFrames`、`props`を変更できます。返された`props`は、デフォルト値と合わずにそのオブジェクトのままシーンに渡されます。 `defaultCodec`のようなレンダラーヒントは、フレームに影響がないため無視します。

サポートされていないオプションは明示的にエラーを出します。トランジション（`@/packages/transitions`）とプレイヤー（`@/packages/player`）は以下の「切り替えとプレイヤー」絶対に提供し、レンダラーオプションは`frameRange`、`concurrency`まであります（[rendering.md](rendering.md)の「結晶性リントと並列レンダー」セクション）。 CSS時間ベースのアニメーション、非決定的副作用、Suspense /非同期delayRenderローディングはフレームの決定性を保証しません。

`random`、`spring`、`interpolateColors`は実際の基準エンジン4.0.537パッケージをNodeで実行して記録した1554個の入力・出力(`compatibility-benchmark.json`)と絶対誤差`1e-6`以内で一致します。 `overshootClamping`は、4.0.537が`from`/`to`が0/1でないときに見える動作（正規化された進行値を`to`にカット）に従います。ベンチマークは`npm run benchmark`に戻すことができ、基準エンジンを取り付けません。

文字切り捨て検査は[quality-checks.md](quality-checks.md)に移動しました。

### コンバージョンとプレーヤー {#전환과-플레이어}

`src/packages/transitions.tsx`（インポート`@/packages/transitions`）：

- `<TransitionSeries>` 中 `TransitionSeries.Sequence`(`durationInFrames`, `offset`, `Sequence`の残りの属性）、 `TransitionSeries.Transition`(`timing`, `presentation`、省略した場合 `slide()`), `TransitionSeries.Overlay`(`durationInFrames`, `offset`、シーンの境界の中央に重なり、長さは変わりません）を置きます。トランジション中に2つのシーンが一緒に描画されるため、全体の長さはトランジション長さだけ短くなります（40 + 60 + 90 - 30 - 45 = 115）。一番前や一番後の切り替えはシーンの登場・退場だけ作ります。切り替えが前後シーンより長くなったり、切り替え・オーバーレイがついていたり、他の子が来るとエラーです。
- タイミング：`linearTiming({durationInFrames, easing})`（0～1に固定）、`springTiming({config, durationInFrames, durationRestThreshold, reverse})`（長さは`measureSpring`、進行値はオーバーフローをそのままにしておく）。 `{getDurationInFrames, getProgress}`オブジェクトを直接作成することもできます。
- プレゼンテーション：`fade({enterStyle, exitStyle, shouldFadeOutExitingScene})`、`slide({direction})`、`wipe({direction})`（8方向）、`flip({direction, perspective})`、`clockWipe({width, height})`、`iris({width, height})`、`none()`。各自の`enterStyle`/`exitStyle`または`outer…`/`inner…Style`を受け取ります。自分で作成したプレゼンテーションは`{component, props}`を返し、コンポーネントは`presentationProgress`、`presentationDirection`、`presentationDurationInFrames`、`passedProps`、`bothEnteringAndExiting`、`children`を受け取ります。
- `useTransitionProgress()`：切り替え中のシーンの中で`{entering, exiting, isInTransitionSeries}`。
- 基準パッケージ4.0.537をNodeで実行して記録したシーンマークアップ253件（エラー8件含む）とタイミング148件（`compatibility/transitions.json`）と比較します。マークアップは構造が同じで、数値（不透明度、変換、クリップパス座標）が`1e-6`内で等しくなければなりません。他の点：シーンの長さは整数でなければならず（基準は素数を受け取ります）、`<Sequence>`の`class`/`style`属性の順序が異なります。

`src/packages/player.tsx`（インポート`@/packages/player`）：

- `<Player component inputProps durationInFrames fps compositionWidth compositionHeight />`：Webページでコンポーネントを再生します。 `controls`（再生・ミュートボタン、時間、ナビゲーションバー）、 `loop`, `autoPlay`, `initialFrame`, `playbackRate`（−10～10、0を除く、負数は逆に再生して音は切）、 `moveToBeginningWhenEnded`(デフォルト true), `clickToPlay`, `spaceKeyToPlayOrPause`, `allowFullscreen`, `initiallyMuted`, `style`, `className`, `renderLoading`, `errorFallback`, `lazyComponent`。コンポジションは私のサイズで描いた後 `style`で指定したボックスに比率を合わせます。
- 再生は`requestAnimationFrame`の時刻を再生開始時刻と比較してフレームを決めますので、画面更新が押されても映像が遅くなりません。 `<Audio>`はスタジオと同じ方法で`<audio>`要素をフレームに合わせます。
- 参照: `play`, `pause`, `toggle`, `seekTo`, `getCurrentFrame`, `isPlaying`, `pauseAndReturnToPlayStart`, `mute`, `unmute`, `isMuted`, `setVolume`（0〜1でない場合はエラー）、 `getVolume`, `requestFullscreen`, `exitFullscreen`, `isFullscreen`, `getContainerNode`, `getScale`, `addEventListener`/`removeEventListener`。イベントは `play`, `pause`, `ended`, `seeked`, `frameupdate`, `timeupdate`(250msに1回)、 `ratechange`, `volumechange`, `mutechange`, `scalechange`, `fullscreenchange`, `error`そしてコールバックは `{detail}`を受け取ります。
- `<Thumbnail frameToDisplay … />`：1フレームだけ描きます。 refは`getContainerNode`、`getScale`、`error`イベント。
- まだないもの: `inFrame`/`outFrame`、ポスター(`renderPoster`系)、ボタン切り替え(`renderPlayPauseButton`など)、再生スピードメニュー、音量バー、バッファリング状態(`waiting`/`resume`)、プレイヤー内で`useIsPlayer()`がtrueが。

### メディアとキャンバス {#미디어와-캔버스}

`src/core/media.tsx`、`src/core/effects.tsx`（インポート`frameforge`）：

- `<Video src trimBefore trimAfter volume muted style className onError delayRenderTimeoutInMilliseconds delayRenderRetries />`と同じ実装である`OffthreadVideo`（`playbackRate`も受信）：ローカルフレームfにファイルの`(trimBefore + f × playbackRate) / fps`秒画面を表示します。スタジオではミュートした`<video>`に`playbackRate`をかけ、その時刻より100µs後にナビゲートし（Chromeが時刻をマイクロ秒にカットして前のフレームを見せることを避ける）、`seeked`まで`delayRender`で待ちます。レンダーでは、Viteミドルウェア`/__frameforge/video-frame?src&frame&fps`がffmpegで選んだファイルフレーム`floor(trimBefore + f × playbackRate)`のPNG（`.cache/video-frames/<sha>/`、一度に2秒ずつ）を`<Img>`で描きます。各フレームには、その時刻を覆う元の画面が出て（24/30/60fpsの元を30fpsで元のフレームとバイト単位で比較）、ファイルが終わると最後の画面が残ります。サウンドは同じレジストリの`<Audio>`クリップに混在し、1以外の`playbackRate`はレンダラーがffmpeg`atempo`ステップに続いて適用します。レンダーでは、`ffprobe`でサウンドトラックのあるファイルのみクリップをかけます。 `src`は`public/`パス（`/`で始まる）またはhttps URLです。 httpsファイルは開発サーバーが一度ダウンロードされ、`.cache/remote/<sha256>`に置き、そこでフレームとメタデータを読み込みます。 httpなど他のスキーム、0.25～4以外の`playbackRate`、1以外の`playbackRate`の`Sequence`内、`loop`、`startFrom`/`endAt`、関数型`volume`はエラーです。 `Freeze`内の映像は画面だけ止まり音を出せません。レンダーブリッジ`window.__FRAMEFORGE__.video()`はレンダリングされたビデオリスト（`src`、`startFrame`、`trimBefore`、`trimAfter`、`playbackRate`、`volume`、`muted`）を与えます。
- `<AnimatedImage src width height fit playbackRate loopBehavior requestInit effects onError />`：Chrome `ImageDecoder`でGIF/APNG/WebP/AVIFをsrcごとに一度解いて（`src`は`public/`パスやhttps URL、httpsは上記のようにダウンロードします）、現在の時刻を覆うフレームをキャンバス（基本サイズはコンポジション）。 `loopBehavior`は`loop`、`pause-after-finish`、`clear-after-finish`。 `ImageDecoder`のないブラウザではエラーです。
- `<Solid width height color pixelDensity effects />`、`<CanvasImage src width height fit crossOrigin maxRetries effects onError />`：キャンバスに単色または静止画を描き、`effects`を順番に適用します。カット`cropLeft/Right/Top/Bottom`（0～1）は`clip-path`になります。
- `createEffect({type, label, documentationLink, backend, calculateKey, setup, apply, cleanup, validateParams})`：エフェクトファクトリを作成します。 `{disabled: true}`の効果はスキップします。実行されるのは`backend: '2d'`だけで、WebGL2/WebGPU効果はエラーです。 2つの組み込み効果：`blurEffect({radius})`（キャンバス`filter`）、`colorMatrixEffect({matrix})`（feColorMatrixのような4×5行列、ピクセル繰り返し）。
- `<HtmlInCanvas width height onPaint pixelDensity effects>`：子をキャンバス内に配置し、`drawElementImage`で描いた後、`onPaint`または`effects`を適用します。レンダラーはChromeを`--enable-blink-features=CanvasDrawElement`で表示するので、レンダーで動作します（Chrome 155でスタイルを与えたdivが描かれていることを確認）。通常のChromeタブのスタジオにはこの機能がオフになっており、`HTML_IN_CANVAS_UNSUPPORTED_MESSAGE`でエラーが発生し、プレビューするにはchrome://flags/#canvas-draw-elementをオンにします。 `isHtmlInCanvasSupported()`、`getHtmlInCanvasUnsupportedMessage()`、`HtmlInCanvas.isSupported()`。
- `<Artifact filename content />`：レンダリング中にそのフレームにファイルを1つ登録します（`Uint8Array`はbase64でブリッジを渡ります）。レンダラーは、`scripts/artifacts.mjs`の`writeArtifacts`で出力ファイルの横に書き込みます。同じ名前が2回出るか、すでに存在する場合は上書きせずにエラーです。スタジオでは何もしません。 `Artifact.Thumbnail`はサポートしていないというエラーを出します。
- `<Track name>`：DOMを追加せずに時間属性（`from`、`durationInFrames`、`freeze`、`width`、`height`、`hidden`）のみを子に適用します。 `Interactive.Div`/`Span`/`Svg`など35個の要素と`Interactive.create({Component})`：時間・切り抜き属性を受けて一般要素で描きます。スタジオの直接操作と`Interactive.*Schema`彫刻はまだありません。

### レイアウト・メディア・字幕ユティル {#레이아웃미디어자막-유틸}

`src/packages/*`（インポート`frameforge`）。純粋関数は、基準パッケージ4.0.537をNodeで実行して記録した`compatibility/{captions,media-utils,layout-utils,zod-types}.json`と一致します（`tests/packages-utils.test.tsx`）。

- 字幕：`parseSrt({input, strict})`、`parseVtt({input})`、`serializeSrt({lines})`、`createTikTokStyleCaptions({captions, combineTokensWithinMilliseconds, breakOnSilenceAfterMilliseconds})`、`Caption`タイプ。緩いSRT解析の空白処理と厳格モードのエラーフレーズ（`SRT cue 2, line 6: ...`）まで、SRT 100個（両モード）、改ページ120件、直列化40件が基準と同じです。
- レイアウト：`measureText`、`fitText`、`fitTextOnNLines`、`fillTextBox`。ブラウザでは隠された`<span>`（`white-space: pre`）で眠るので、`letterSpacing`、`textTransform`、`fontVariantNumeric`、`additionalStyles`が画面と同じように反映されます。ノードでは、各関数の最後の引数として測定関数`(word) => {width, height}`を渡します。 `fitText`は100pxで一度在庫比例で育てます。 `validateFontIsLoaded: true`はフォントを外して再度書き直すと、「フォントがまだ呼び出されていない」というエラーを出します。
- オーディオ・ビデオ: `getAudioData(src, {sampleRate, requestInit})`(AudioContextデコード、基本48000Hz)、 `useAudioData`(`delayRender`でフレームをつかむ）、 `useWindowedAudioData`, `getAudioDurationInSeconds`/`getAudioDuration`, `getImageDimensions`, `getVideoMetadata`(ヴィーテ `/__frameforge/media-metadata?src=`秋 `ffprobe`として読む, `public/` パスまたはhttps URLのみ（httpsは `.cache/remote/`に一度ダウンロード）、 `public/` 外は拒否）、 `visualizeAudio`（周波数バー、 `numberOfSamples`は 2 の累乗)、 `visualizeAudioWaveform`, `getWaveformPortion`, `createSmoothSvgPath`, `audioBufferToDataUrl`（32ビットフロートWAV）。バー値は、基準と1e-9内で同じです。 `useWindowedAudioData`は範囲要求の代わりにファイル全体を一度デコードしてウィンドウだけ切り取り、選んだチャンネル一つだけを入れます。 `audioBufferToDataUrl`銀チャンネルが3つ以上の場合、基準とは異なり、すべてのチャンネルを書き込みます（基準は最初のチャンネルのみを書き、壊れたWAVを作成します）。
- フォント：`loadFont({family, url, format, weight, style, display, unicodeRange, ...})`がファイルを受け取り、`FontFace`として登録し、その間レンダーをキャッチします。拡張子でフォーマットがわからない場合は、`format`を渡すというエラーです。
- スキーマ：zodは依存関係にないので、`zColor(z)`、`zTextarea(z)`、`zMatrix(z)`のようにプロジェクトの`z`を引数として受け取ります（基準は引数なし）。説明文字列は`__frameforge-color`などです。 `parseColor(color)`は`interpolateColors`が受け取るすべての色を`{a, r, g, b}`バイトで返します。
- あらかじめ読み込む: `preloadImage`/`preloadFont`は`<link rel="preload">`、`preloadAudio`/`preloadVideo`はFirefoxでリンク、その他では隠し`<audio|video preload="auto">`をつけて元に戻す関数を与えます。 `resolveRedirect(src)`は最終URLを与えます。 Nodeでは何もしません。
- 3D: `<ThreeCanvas width height ...Canvas props>`は`@react-three/fiber`の`<Canvas frameloop="demand">`を描き、フレームごとに`advance()`を一度呼び、レンダリングを解除します。中では`useFrame`の代わりに`useCurrentFrame()`を書きます。 `three`と`@react-three/fiber`は選択パッケージでなければ`npm install three @react-three/fiber`を案内するエラーが出ます（Viteではないパッケージをエラーモジュールに置き換えてスタジオが壊れない）。このリポジトリは両方のパッケージをdevDependenciesとしてインストールします。内側`<Sequence>`はキャンバスの現在のフレームで新しい時間軸を開始します。回転するボックス60フレームを2回レンダリングすると、60フレームがすべて同じ（`scripts/snapshot-diff.mjs`）、サンプル`examples/samples/three-spin/`があります。

### 経路・図形・ノイズ・モーションユーティリティ {#경로도형노이즈모션-유틸}

`src/packages/{paths,shapes,noise,motion-blur,animation-utils}`（インポート`frameforge`）。基準パッケージ 4.0.537 を Node で実行して記録した `compatibility/{paths,shapes,noise,motion-blur,animation-utils}.json` 1 万 3000 件と一致します (`tests/packages-math.test.tsx`)。

- パス： `parsePath`, `serializeInstructions`, `normalizePath`, `reduceInstructions`（号・S・T・Q・H・VをM/L/C/Zへ）、 `getLength`, `getPointAtLength`, `getTangentAtLength`, `getInstructionIndexAtLength`, `getBoundingBox`, `getSubpaths`, `evolvePath`, `cutPath`, `interpolatePath`, `interpolatePaths`, `translatePath`, `scalePath`, `centerPath`, `resetPath`, `reversePath`, `warpPath`, `extendViewBox`, `debugPath`。 1582件のうち境界ボックス系列37件のみ相対1e-9内（三次曲線極値計算順序差）で、残りはビット単位で同じです。長さは基準のように三次曲線20点ガウス・ルジャンドル、弧は300本の弦で近似し、長さで位置を求めると0.1％誤差で止まるので、曲線上の点が真の弧の長さの位置と最大0.1単位異なることがあります。 `evolvePath(0)`この長さの1.5倍を与えるなど、基準の観測動作に従います。ドキュメントからv4になくなった `getParts`はありません。
- 図形: `makeRect`, `makeCircle`, `makeEllipse`, `makeTriangle`, `makeStar`, `makePie`, `makePolygon`, `makeHeart`, `makeArrow`, `makeCallout`, `makeSpark`と同じ名前のコンポーネント（`<Rect>` など、残る属性は `<path>`として）。 `path` 文字列2446件が同じです（多角形・星・三角形の一部は1e-9内）。角丸 0 の多角形と星からの基準 `width`/`height`は実際の輪郭より大きくなりますが、ここでは実際の境界を返します。コンポーネントのタイムライン属性（`from`, `durationInFrames` など）と `effects`は受け取るだけです。
- ノイズ：`noise2D(seed, x, y)`、`noise3D`、`noise4D`。 Gustavsonシンプレックスノイズに`random(seed)`で混ぜた順列表を書き込みます。 712件が1e-9内（実測最大1.4e-15）です。座標が±2^31を超えると、基準のように0になります。
- モーションブラー：`<Trail layers lagInFrames trailOpacity>`は`lagInFrames`ずつ先行するフレームのコピー`layers`個をますます透明に敷き、`<CameraMotionBlur shutterAngle samples>`はシャッター区間のコピーを`plus-lighter`で平均します。 `MotionBlur`は、`blurOpacity`の名前を受け取る古いエイリアスです。 1174件のマークアップが同じです。 `Sequence`の中では、コピーフレームをコンポジションの端ではなくその`Sequence`の端から切り取ります。 `HtmlInCanvasMotionBlur`は提供しておりません。
- 変形・スタイル補間： `makeTransform([...])`と `translate`, `translateX/Y/Z`, `translate3d`, `scale`, `scaleX/Y/Z`, `scale3d`, `rotate`, `rotateX/Y/Z`, `rotate3d`, `skew`, `skewX/Y`, `perspective`, `matrix`, `matrix3d`（数値+単位、単位文字列すべて）、 `interpolateStyles(input, inputRange, styles, {easing, extrapolateLeft, extrapolateRight, posterize})`（数値、単位、色、複数の値と関数が混在する文字列）。 7194件が同じです。 `skew(x, unit, y, unit)`は文書どおりに受け取ります（基準はエラーです）。 `output`/`outputType` オプション、入れ子関数、カンマで続く複数の影はサポートされていません。

## ブロックカタログ `@/blocks` {#블록-카탈로그-blocks}

`src/blocks/`のフレーム関数コンポーネントです。共通のpropは `frame`, `at`, `out`/`duration`, `fps`, `palette {ink, paper, accent, soft}`, `fonts {display, ui}`, `size`, `x`/`y`（または `align`), `id`で、登場前は隠され、退場は登場軸を逆さまに乗ります。すべてのブロック `<MotionProbe>`を報告します。リストは `CATALOG`(`BlockEntry[]`）で実行時にも読みます。

- 文字：`GlyphRise`、`WordCascade`、`ZoomSwap`、`Typewriter`、`HighlightSweep`、`Counter`
- ロワーサード：`LowerThird`（`clean-bar`、`bold-block`、`kicker-name`、`soft-pill`、`mask-reveal`、`side-rule`）
- カード：`StatCard`、`NotificationCard`、`MessageThread`、`Ticker`、`Checklist`、`LogoOutro`
- チャート：`BarChart`、`LineChart`、`BarChartRace`、`Donut`、`Heatmap`、`Sparkline`
- コード：`CodeBlock`（`typing`、`highlight`、`diff`、`scroll`）、`tokenize`
- 図：`Flowchart`、`ProcessSteps`、`Timeline`、`Compare`

- 地図: `MapOutline`、`RouteMap`、`Markers`、`project`、`fitBounds`、`geoPath`。データは`npm run geo -- geo.json`。

詳しくは[blocks-text.md](blocks-text.md)、[blocks-data.md](blocks-data.md)、[blocks-maps.md](blocks-maps.md)、サンプルは`blocks-reel`、`data-reel`、`map-story`。

## 継ぎ目、ビート、ナレーション、3D、生成の背景 {#이음새-박자-나레이션-3d-생성-배경}

- 継ぎ目（`frameforge`）：`cutTheCurve`、`zoomThrough`、`inverseZoom`、`rackFocus`、`waterfallCut`、`waterfallEntry`、`nudge`、`<Seam at duration technique axis direction from to>`。検査は`npm run seam-check -- <out>.motion.json --prompt prompt.md`。 [seams.md](seams.md)。
- 拍子：`beatGrid({bpm, fps})`、`beatsFromSpec(audioSpec, fps)`、`loadBeats(beatsJson, fps)`が`beatAt`、`barAt`、`phase`、`pulse`、`onBeat`、`bars`を返します。外部音源は`npm run beats -- <audio>`。 [tooling.md](tooling.md)。
- ナレーション：`narrationFrames`、`useNarration(timing)`、`<Voiceover src>`、`<Subtitles timing style="rail"|"embed">`、`<SubtitleLine>`、`captionsFromTiming`、`<Formula tex draw highlight>`。生成は`npm run voice -- narration.json`、検査は`npm run narration-check -- <film>`。 [voice.md](voice.md)。
- 3D：`<ImageSequence src frames fps loop pad startFrame fit>`、`sequenceIndex(frame, fps, seqFps, frames, loop?, startFrame?)`、`sequenceFile(src, index, pad?)`、`<Model src scale position rotation color>`（色を与えるとテクスチャマップの代わりにパレット色）、`loadModel(src)`、`<Turntable speed phase>`、`<StudioLights intensity color>`（キーライトが影をあげます）。レンダーは`npm run blender -- 3d.json`、モデルは`npm run models -- models.json`。 [three-d.md](three-d.md)。
- 重要な要素: `<Generative system seed width height palette params>`、`GENERATIVE_SYSTEMS`(flowField、パーティクル、スターフィールド、メッシュグラデーション、ハーフトーン、波紋、ボロノイ、ノイズライン、オーロラ)、`Highlight`、`Encircle`、`Underline`、`StrikeThrough`、 `Box`、`Bracket`。 [generative.md](generative.md)。
- セカンダリモーション：`drift(frame, {x, y, scale, period})`は、カメラまたはレイヤーに行CSS変換文字列（`translate(..px, ..px) scale(..)`）を返します。 x はサイン、y と scale は 4 分の 1、2 分の 1 周期遅れて移動し、どの軸でも常に移動します。基本 `period` 240フレーム、振幅 基本0. `breathe(frame, period = 60, amount = 0.03)`は1±amountを行き来する倍率（サイズ、不透明度、グロー半径）。どちらもフレームの純粋関数で、`period`が0以下の場合はエラーです。 frame-checkは0.5秒前のフレームと比較するため、見出しのある画面で1px/sのドリフトも動きで捉えます。 `src/packages/ambient.ts`、`tests/ambient.test.tsx`。
- フロー: `<Stream from={[x, y]} to={[x, y]} progress width color wobble frame>` は、源から目標に向かう塗りつぶし帯（注ぐ茎、データフロー）を親 px 座標の SVG で描画します。曲線は源泉から水平に出て目標に落ちる二次曲線であり、幅は源泉から`width`、目標で40％に細くなります。 `progress`が数字なら頭の位置（0..1）、`[tail, head]`すると尾が源泉を離れて落ちて先が尖ってしまいます。 `wobble`は源から0、目標に向かって大きくなる横揺れ（px）、`frame`は揺れを茎の下に流します。何も描くことがなければ`null`。パスだけが必要な場合は`streamPath(options)`。 `src/packages/stream.tsx`。
- 外部アニメーション：`<Seekable animate>`、`useSeekable(ref, factory, deps)`、`seekableFrame`。 [seekable.md](seekable.md)。
- 効果（`effects`prop）：`blurEffect`、`colorMatrixEffect`、`colorCorrectionEffect`、`lutEffect`+`parseCubeLut`、`lightLeakEffect`、`vignetteEffect`、`grainEffect`。 [effects.md](effects.md)。

## 動きから出る音 {#움직임에서-나오는-소리}

`useMotionSound(key, value, {family, axis})`（ループの中では `<MotionProbe>`）で動く値を報告し、 `<MotionSound src role families quiet />`で役割別ファイルを宣言すると、エンジンがすべてのフレームを見た後で始まります（`move`）・着地（`land`、オーバーシュートなら初めて届く瞬間）・登場（`appear`) イベントを見つけて、世紀とファンを貼り、ミックスに入れます。半秒に1、4秒に3、音楽打撃の近くは空にします。レンダーログ `motionSounds`に結果が撮られ、スタジオも同じ音を再生します。 `docs/audio-score.md` 動きから出る音。

## 効果音源 {#효과음-소스}

仕様の`sfx[]`は`intent`した文で音を決め、ジェネレータがOpenverse CC0録音→合成プリセット順にソースを解決して`public/audio/generated/<slug>/sfx.json`に固定します。レンダラーは効果音の下で音楽をサイドチェーンに下げます。詳細は`docs/audio-score.md`、調査根拠は`docs/research/sfx-reference-study.md`。

## アセット解決とロッティ {#에셋-해결과-lottie}

- `npm run art -- examples/samples/<slug>/assets.json`(`scripts/assets/art.py`）：作品の `assets.json`(`{slug, palette: {ink, accent, soft, paper}, assets: [{name, intent, source, recolor, file}]}`）ソースの順序 `host`（ホストエージェントが置いたSVG/PNG/WebP）→ `image-command`(`FRAMEFORGE_IMAGE_COMMAND`、vtracerによるSVG追跡）→ `library`(Openverse CC0 SVG) → `kit`（下のモチーフキット、ファイルなし）で解決します。 SVGはスクリプト・外部参照・イベント属性を消してviewBoxを貼り付け、 `recolor`ならパレットで色を変えます。結果は `public/assets/generated/<slug>/`エツゴマニフェスト `assets.json`この選択をハッシュで固定します。表記が必要な情報源があれば `CREDITS.md`が発生します。スタジオは無いSVGを求められればそれから解決し、 `npm run render`はエントリフォルダに `assets.json`存在する場合は、Viteを表示する前に解決します。詳しくは `docs/guides/assets.md`.
- `<Art src size draw ink accent soft paper style />`（インポート`frameforge`）：解決されたSVGをsrcごとに1回受け取り、インラインで描画します。 `draw`（0–1）で線を描き、色のプロパティを与えるとパレットを置き換えます。
- `<Lottie src frame loop playbackRate style />`（インポート`frameforge`、lottie-web SVGレンダラー）：ファイルのfpsをコンポジションfpsに合わせたフレームを`goToAndStop`で表示するので決定的です。アニメーションファイルのライセンスは別々に確認します。

## モチーフキット {#모티프-키트}

46 番目: バッジ、バッグ、バーチャート、ベル、本、ボトル、ブリッジ、カレンダー、カメラ、カード、時計、クラウド、コイン、コインスタック、カップ、ドア、封筒、旗、ギフト、ガラス、ヘッドフォン、ハート、キー、ノートパソコン、葉っぱ、電球、折れ線グラフ、ロック、マイク、月、山、マグカップ、電話、ピン、プレイボタン、ロケット、スクーター、 SpeechBubble、スター、太陽、タグ、チケット、タワー、トロフィー、波、ウィンドウ。

`src/assets/`は直接描画されたパラメータベクトルアセットです。すべてのアセットは、400 viewBox、8pxグリッド、正面視、同じ線太（`stroke`、基本`size × 0.045`）と角（`radius`、基本`size × 0.04`）を書き込みます。色は`ink`（線）と`accent`・`soft`・`paper`（綿）のみ受け取ります。 `draw`（0–1）は線を描き、`parts`（0–N）は`meta.parts`の順序で組み立てステップを明らかにします。

```tsx
import {Cup} from '@/assets';
<Cup size={320} accent="#ff6b4a" draw={progress} parts={3} />
```

`src/assets/catalog.ts`の`CATALOG`はアセットごとに`{name, parts, tags}`を含み、`tags`は意図マッチング用韓国語・英語の単語です。静止状態のコンタクトシートは`npm run render -- .scratch/asset-kit/entry.tsx AssetSheet .scratch/asset-kit/sheet-0.png '{"page":0}' --frames 0`で描きます（片側に24枚）。

에셋(1차 22개): カップ、マグカップ、カード、電話、ノートパソコン、窓、ピン、時計、カレンダー、ベル、ハート、スター、コイン、コインスタック、バーチャート、ラインチャート、ドア、スピーチバブル、封筒、プレイボタン、バッジ、トロフィー。
