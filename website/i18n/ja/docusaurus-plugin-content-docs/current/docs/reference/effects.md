# 色補正とフィルム効果 {#색-보정과-필름-효과}

キャンバス効果チェーン（`effects`配列）に入れる効果だ。全て`frameforge`から取り込み、2D`ImageData`上で動作する。同じフレームのような要因は同じピクセルを与えます。

## 効果を受けるコンポーネント {#효과를-받는-컴포넌트}

`effects?: EffectsProp`を受けるコンポーネントはネットだ。

| コンポーネント | 何を描く |
| --- | --- |
| `<Solid width height color?>` | 一色のキャンバス。 `color`を除くと透明キャンバスになりオーバーレイ用になる |
| `<CanvasImage src>` | 静止画 |
| `<AnimatedImage src>` | GIF、APNG、WebPアニメーション |
| `<HtmlInCanvas width height>` | 子HTMLをキャンバスに |
| `<Generative system seed>` | 生成型の背景（`docs/reference/generative.md`） |

`<Video>`は効果を受けない。効果は配列順に適用され、`{disabled: true}`を与えた項目はスキップされた。

文字やDOMの上に効果をのせるには透明`Solid`を一番上に置く。ビネットとグレインは、アルファがゼロのピクセルにもアルファを書き込むため、オーバーレイとして動作します。

```tsx
<Solid width={1920} height={1080} effects={[vignetteEffect({amount: 0.55, softness: 0.6}), grainEffect({seed: 'card', frame: Math.min(frame, HOLD), amount: 0.1, size: 2})]} style={{position: 'absolute', left: 0, top: 0}} />
```

## colorCorrectionEffect(パラメータ) {#colorcorrectioneffectparams}

デフォルトはすべて恒等です。露光と色温度は線形光量で、残りは表示値（0..1）で計算します。

| 引数 | 範囲 | 基本 | 意味 |
| --- | --- | --- | --- |
| `exposure` | -5..5 | 0 | ストップ。 +1の場合、線形光量は2倍 |
| `temperature` | -1..1 | 0 | 負の冷たい、正の暖かい（RオリゴB降り、最大25％） |
| `tint` | -1..1 | 0 | 負の要約、正のマゼンタ |
| `contrast` | 0..4 | 1 | `pivot` 周の倍率 |
| `pivot` | 0..1 | 0.5 | コントラストの中心 |
| `saturation` | 0..4 | 1 | 彩度倍率 |
| `vibrance` | -1..1 | 0 | 彩度の低い色をもっと上げる |
| `blacks`, `shadows`, `highlights`, `whites` | -1..1 | 0 | 4つの明度領域の持ち上げ。 1単位が最大1/4 |

純粋関数`correctPixel(r, g, b, params)`（バイト入力、バイト出力）、`applyCorrection(pixels, params)`、`validateCorrection(params)`、`srgbToLinear`、`linearToSrgb`、`NEUTRAL_CORRECTION`をエクスポートします。

## parseCubeLut(テキスト)、lutEffect({lut, 強度}) {#parsecubeluttext-luteffectlut-intensity}

3D`.cube`ファイルを読む。 `TITLE`、`LUT_3D_SIZE`、`DOMAIN_MIN`、`DOMAIN_MAX`、`#`錫、そして`size³`行（赤が一番早く変わる）を受ける。 1D LUTと行数が合わないファイルはエラーだ。結果`CubeLut`は`{title, size, domainMin, domainMax, data: Float32Array, key}`であり、`key`は効果キーに書く安定した識別子である。

`lutEffect({lut, intensity = 1})`は三線形補間で探して`intensity`(0..1)だけ混ぜる。 `sampleLut(lut, r, g, b)`（0..1入力）と`applyLut(pixels, {lut, intensity})`をエクスポートします。 `.cube`テキストは文字列定数のままにするか、バンドラの生のインポートとして読み込み、モジュールの上部で一度だけ解析します。フレームごとに`fetch`したり解析しない。

## lightLeakEffect({シード、進行状況、色相シフト、強度、色}) {#lightleakeffectseed-progress-hueshift-intensity-colors}

手続き型光線。 `seed`で2–4個の暖かい(色8–48度+`hueShift`)放射状グラデーションを定め、`progress`0..1の間にわたって使い過ぎ、`sin(π·progress)`包絡線で現れて消える。 `progress`0と1では何も描かない。ソースの上に`screen`で混ぜるので透明`Solid`に載せばアルファある光の塊だけが残ってシーンの継ぎ目に使うことができる。 `colors`に`#rgb`/`#rrggbb`色のリストを与えると、暖かい色の代わりにその色を塊ごとに書き換えるので作品の4色の中に留まる（`colors: [accent, soft]`）。他の表記はエラーです。光泉は短く(1シーン継ぎ目20フレーム内外)書く。文字のグローは`<Glow>`（`docs/reference/generative.md`後処理エフェクト）が担当する。期限は`lightLeakBlobs(params) → {x, y, r, hue, alpha, color?}[]`（単位座標）で別にエクスポートする。

## vignetteEffect({量, 柔らかさ, 丸み}) {#vignetteeffectamount-softness-roundness}

エッジを暗くする。 `amount`0..1(角の暗さ、基本0.5)、`softness`0..1(0なら鋭い枠、1なら中央から始まり、基本0.5)、`roundness`0..1(1円、0四角、基本1)不透明ピクセルは暗くなり、透明ピクセルには黒とアルファを書き込む。 `vignetteAlpha(nx, ny, params)`（−1..1正規座標）と`applyVignette(pixels, params)`をエクスポートします。

## GrainEffect({シード, フレーム, 量, サイズ}) {#graineffectseed-frame-amount-size}

モノクロフィルムグレイン。 `(seed, frame)`ごとに`random`で256×256タイルを新しく作ってキャンバスに繰り返すので、同じ`(seed, frame)`は同じグレイン、異なるフレームは異なるグレインである。 `amount`0..1（基本0.2）、`size`1以上のピクセル（基本1）。グレインはフレームごとに変わるので、フレームチェックでモーションで捉えられます。最後のロックアップもグレインが動き続けて生きているのが基本だ。ループ作品のように最後のフレームを固定しなければならないときだけ`frame: Math.min(frame, HOLD)`で結ぶ。 `grainTile(seed, frame)`、`applyGrain(pixels, params)`、`GRAIN_TILE`をエクスポートします。

## 純粋関数とテスト {#순수-함수와-테스트}

ピクセル関数は`{data: Uint8ClampedArray, width, height}`（`Pixels`）の上で動作するので、キャンバスなしでnodeで検査します。 `tests/effects.test.tsx`が恒等、露出2倍、2点LUT(`tests/fixtures/effects/identity-2.cube`)、光泉端点、ビネットエッジ、グレイン結晶性を測った。

## パフォーマンス {#성능}

すべての効果はピクセルごとにJavaScriptで回ります。 1920×1080で色補正一度が数十msなので、効果はシーンごとに1つのキャンバスに2～3個まで書き、文字の上には透明`Solid`1で結ぶ。
