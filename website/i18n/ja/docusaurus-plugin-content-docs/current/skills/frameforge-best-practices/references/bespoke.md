# カスタム レンダリング: ランタイム ヘルパー {#bespoke-rendering-the-runtime-helpers}

モーション グラフィックス フィルムは、独自のレンダリング コードを作成します。 Frameforge は決定論的なレンダラー、クロック、サウンド、チェックです。その写真はあなたのものです。これらのヘルパーはインフラストラクチャのみです。各ヘルパーはレンダラーが要求するフレームを同期して再描画するため、同じフレームは常に同じピクセルを与えます。すべて`frameforge` からインポートします。

## レイヤー {#layers}

| 必要 | ヘルパー | 契約書 |
| --- | --- | --- |
| フラグメント シェーダ (レイマーチング、フィールド、流体、ポスト) | `<Shader frag={src} width={W} height={H} uniforms={{u_x: 0.3, u_c: '#ff0000'}} palette={...} seed="..." />` | GLSL ES3.00。 `#version` 行がない場合、ソースはプレリュードを取得します: `u_time` (s)、`u_frame`、`u_resolution`、`u_seed`、通過した未宣言のすべてのユニフォーム、`out vec4 fragColor`、`centred()`、`hash()`、`vnoise()`、`fbm()` (整数)ハッシュ、すべての GPU で同じ）。独自の `#version` 行を使用すると、書かれたとおりに正確にコンパイルされます。ユニフォーム: 数値は浮動小数点数、2 ～ 4 の数値は vec、16 進文字列は vec3 色です。コンパイル エラーにより、ソース内の行に名前が付けられます。 |
| ペイントする 2D キャンバス (パーティクル、ジオメトリ、タイプ、トレイル) | `<Canvas2D width={W} height={H} draw={(ctx, frame, {width, height, fps, time}) => ...} />` | キャンバスは `draw` の前にクリアされ、その状態は CSS ピクセルでの `pixelDensity` でリセットされます。 `draw` は、その引数とその外部で作成されたシード値のみを読み取ります。最初のペイントは映画の Google Fonts を待ちます。 |
| 明るい 3D シーン | `<ThreeCanvas width={W} height={H} camera={{position: [0, 0, 5], fov: 40}}>...</ThreeCanvas>` 内部に反応 3 ファイバー JSX を搭載 | `frameloop="demand"`、フレームごとに 1 つの同期前進。 `useFrame` のタイミングや `clock` ではなく、`useCurrentFrame()` からアニメーション化します。 |
| 3D シーンに花を咲かせる | `<ThreeCanvas>`の中の`<Bloom strength={1.2} radius={0.4} threshold={0.8} />` | それぞれの進行時に 3 人独自の EffectComposer (レンダリング、UnrealBloom、出力)。小道具はフレームごとに変更される場合があります。 |
| 種類 | キャンバス上の DOM 要素 | DOM テキストは、レンダリング監査で測定されるものです (安全領域、サイズ、オーバーラップ、コントラスト)。 |

レイヤーを絶対的に配置された兄弟としてスタックします。フレームによって駆動される CSS `mix-blend-mode` と `filter` をブレンドします。 Chrome は約 16 個のライブ WebGL コンテキストを保持します。多くのシェーダーよりも複数のものを描画する 1 つのシェーダーを優先し、残したショットをアンマウントします (アンマウント時に `<Shader>` はそのコンテキストを返します)。

提供されていません: キャンバスをシェーダー テクスチャとしてアップロードします。キャンバスをシェーダの上に重ねてブレンドするか、シェーダ内にタイプを描画します。

## 繰り返す必要がある数字 {#numbers-that-must-repeat}

- `rng(seed)`: シードされたストリーム。各呼び出しは、\[0, 1) の次の値を返します。シード (モジュール レベルまたは `useMemo`) ごとに 1 回作成し、固定順序でそこから描画するため、パーティクル `i` はすべてのフレームとすべてのレンダリングで同じパーティクルになります。
- `random(seed)`: シードごとに 1 つの値 (`random(\`star-${i}\`)\`)。
- `noise2D(seed, x, y)`、`noise3D(seed, x, y, z)`、`noise4D(...)`: -1..1 のシンプレックス ノイズ。時間を軸 (`noise3D('drift', x, y, frame / 90)`) として使用し、繰り返しやジャンプのない動きを実現します。
- 映画内で `Math.random`、`Date.now`、`performance.now`、`requestAnimationFrame`、タイマー、CSS アニメーションを決して使用しないでください: `npm run lint:video` は失敗します。
- パーティクル システムは、フレーム (`position = start + velocity * t + noise`) の閉じた形式、またはフレーム 0 から `draw` 内の現在のフレームまでステップを踏んだシミュレーションです。ペイント間で状態が引き継がれることはありません。レンダラーはフレーム間をジャンプし、チャンクを並行してレンダリングします。

## 時間とビート {#time-and-the-beat}

- ルートに`useCurrentFrame()`、`useVideoConfig()`。 `frame`を下に渡します。
- 映画の `audio.json` からの `beatsFromSpec(spec, fps)`: `beatAt`、`nextBeat`、`barAt`、`bars(from, to)`、`phase(frame)` (ビート全体で 0 から 1) および `pulse(frame, decay)` (ビートで 1、0 に下がる)。小節線のカット。ビートとスペックの`hits`にアクセントを付けます。
- イージング: 多くのビートでリターゲットされた値の場合、`interpolate(frame, [a, b], [x, y], {easing: Easing.bezier(...), extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})`、`spring({frame, fps, delay, durationInFrames})`、`springTrack`。独自のカーブがフレームの純粋な機能である場合には問題ありません。
- エンジンがサウンドエフェクトを導き出すように、ルート (モーション ブラーの外側) に `<MotionProbe id value family axis />` を付けて大きな動きをレポートし、`<MotionSound role src quiet />` (`sound.md`) を宣言します。

## フォント {#fonts}

モジュールレベルの`const display = googleFont('Family Name', {weights: [800]})`はCSSファミリー文字列を返します。 DOM スタイルとキャンバスで使用します: `ctx.font = \`800 ${px}px ${display}\` `. The renderer waits for every requested Google Font before it captures a frame, and `<Canvas2D>` paints only after they load. Google Fonts can access the network; use them only when authorized. A licensed local font can avoid that request. A system face can differ per machine, so report variability or substitutions. Call `googleFont\` は、コンポーネント内ではなく、モジュール レベルで使用します (フォントが決定された後に最初にリクエストされたファミリーは、キャンバスによって待機されません)。

## 監査が見ることができないテキスト {#text-the-audit-cannot-see}

- キャンバスまたはシェーダーにペイントされたテキストは DOM テキストではありません。レンダー監査ではそれが測定されません。認可された観察方法を使用して、そのサイズ (見出しは短辺の少なくとも 10 %、ラベルは 3.5 %)、マージン (5 %)、およびコントラストを検査します。コンタクト シートまたはスチールをレンダリングする前に、アセットの生成、ネットワーク リクエスト、その他の範囲外の効果が許可されているかどうかを確認してください。フレームを選択するだけではそれらを防ぐことはできません。観察された範囲を報告し、適切な許可された方法が利用できない場合は観察を「検証されていない」とマークします。
- DOM タイプの半音分割またはエコー (同じ単語を別の色でオフセットしたコピー) は、コピーに `aria-hidden="true"` または `data-fx="ghost"` のマークを付けます。監査ではそれらは無視され、同一のコピーは重複するテキストとしてカウントされません。
- 0.3 秒未満で安全マージンを超えて衝突する文字は動きであり、障害ではありません。 1 回の実行で 0.3 秒間マージンの外側にある単語が報告されます。

## 他に何かをロード中 {#loading-anything-else}

何かがロードされている間、フレームを保持します。準備ができたら `const h = delayRender('why')` と `continueRender(h)` (失敗した場合は `cancelRender(error)`) でロードされます。画像はデコードされると準備が整います。モデル、フォント ファイル (`loadFont`)、または解析時のデータ。

## 結末とポスター {#the-end-and-the-poster}

- 概要を伝える結末を選択してください。安定したロックアップ、意図的なホールド、またはライブモーションはすべて機能します。フレームチェックでは、最後の 2 秒でモーションが少ないとフラグを立てることができます。目的に照らして間隔を評価し、実際の結果と矛盾があれば報告します。ループは開始位置 (`--hold 0`) で終了する場合があります。
- ポスターまたはサムネイルは、1 つの許可されたフレーム (`npm run render -- <entry.tsx> <Id> poster.png --frames <n>`) の静止画レンダリングにすることができます。ブリーフに適合する場合は、端を保持することもできます。
