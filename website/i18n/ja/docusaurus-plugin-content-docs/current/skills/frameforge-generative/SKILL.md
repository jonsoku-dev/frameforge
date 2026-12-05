---
name: frameforge-generative
description: "生成的な背景、WebGL シェーダー テクスチャ、ポスト エフェクト、カラーおよびフィルム エフェクト、Frameforge フィルム用の描画テキスト アノテーション。映画にアルゴリズムの背景 (フロー フィールド、オーロラ、メッシュ グラデーション、ハーフトーン、波紋、ボロノイ、スターフィールド、パーティクル、ノイズ ライン)、コードで作成された画像のようなテクスチャ (マクロ アイ、トンネル、液体、グレイン、光速縞、アイソメトリック キューブ)、グロー、色収差、走査線、VHS グリッチ、押し出しタイプ、光漏れ、粒子、ビネット、カラー グレードまたは LUT が必要な場合に使用します。テキスト上の手書きのハイライト、円、下線、ボックス、または括弧。"
---

# Frameforge ジェネレーティブ {#frameforge-generative}

ここにあるものはすべて、フレームとシードの純粋な機能です。同じフレームとシード、同じピクセル。フレーム間では何も蓄積されません。参照: `docs/reference/generative.md` および `docs/reference/effects.md` (韓国語)。作業例: `examples/samples/generative-ident/`。

## ワークフロー {#workflow}

1. **まずは哲学。** システムを選択する前に、`prompt.md` の上部に 3 つの短い段落を書きます: 背景が表現するもの (ブランドのアイデアに関連付けられた 1 文)、そのルール (`(seed, t)` の閉じた機能、フィルムの 4 色のみ、テキストと決して競合しない)、および背景が拒否するもの (埃の粒子、貼り付けられたアイコン、ストック画像、フレームごとのランダム シード、最終的なテキストを隠す効果)。哲学はシステムを選びます。システムは哲学を選びません。
2. **システムを選択してください。** `GENERATIVE_SYSTEMS` には、`flowField`、`particles`、`starfield`、`meshGradient`、`halftone`、`ripples`、`voronoi`、`noiseLines`、`aurora`の9つがリストされます。ジオメトリがアイデアであるものを選択します (電流 → flowField、空 → オーロラ、ソフト カラー → メッシュグラデーション)。 `meshGradient` または `aurora` はフィルムの 1 つのグラデーションです。フィルムに CSS グラデーションの両方が含まれることはありません。 `particles` は塵ではなく、大きなディスクを描画します。 `starfield` テキストのないシーンのみ。
3. **置きます。** `<Generative system="aurora" seed="<slug>" width={W} height={H} fit="fill" palette={{ink, paper, accent, soft}} params={{...}} />` をシーンの下の絶対レイヤーとして使用します。現場で開始時刻になったら`<Sequence from={sceneStart}>`で包みます。背景がテキストと競合することはありません。見出しが表示されている間は、線は細く、アルファは低く、アクセントはテキストに属します (`palette={{...palette, accent: soft}}` をテキストの下の行システムに渡します)。 3b. **画像のようなテクスチャ: `<Shader>`。** マクロ、液体、トンネル、または粒子の場合は、シェーダー プリセットを使用し、ストック イメージを使用しないでください: `<Shader frag={shaders.iris} width={W} height={H} palette={{ink, paper, accent, soft}} seed="<slug>" uniforms={{u_dilate: p}} />` (`import {Shader, shaders} from 'frameforge'`)。プリセット: `iris` (マクロアイ、`u_dilate`)、`tunnel` (ワープカメラトンネル、`u_speed`)、`liquid` (マーブリング、`u_flow`)、`grainField` (フィルムグレインハーフトーン、`u_cell`)、`gradientMesh`、 `streaks` (光速、`u_speed`)、`cubeField` (ビートに合わせてジャンプするアイソメトリックキューブ、ビートあたり `u_beat` 秒、`u_cells`)。あなた自身の `frag` は、`u_time`、`u_frame`、`u_resolution`、`u_seed`、すべてのユーザーのユニフォーム (番号、2 ～ 4 の配列、vec3 としての 16 進数の色)、`fragColor`、および`hash`/`vnoise`/`fbm`/`centred()`;整数 `hash` を使用し、`fract(sin(...))` は使用しないでください。コンパイル エラーにより、フレームは GLSL ログで失敗します。 3c. **DOM のポストエフェクト。** ラップタイプまたはレイヤー: `<Glow radius intensity color>` (ブルーム、パルス `intensity` フレームから)、`<ChromaticShift amount angle>`、`<Scanlines density opacity roll frame>`、`<VhsGlitch seed amount frame>`、`<Extrude depth color angle>`。それぞれがその子を 1 回ラップするため、監査ではテキストが 1 回読み取られます。
4. **変数を公開します。** シード (`type: 'string'`) とシステム独自の 2 つのパラメーター `schema` を使用してスポットで `export const variables` を宣言します (各エントリにはすでに `type, default, min, max, step` があります。キーの名前を変更して `group` を追加します)。エントリの `<Composition>` に `variables={variables}` を渡し、デフォルトのスポット小道具として読み取ります。スタジオ チューン タブでは、バックグラウンドがライブで変更されます。
5. **Effects.** `Solid`、`CanvasImage`、`AnimatedImage`、`HtmlInCanvas`、または`Generative`に`effects`を加えます。テキストまたは DOM の上に、透明な `<Solid width height effects={[...]} />` を上に置きます。 `lightLeakEffect({seed, progress})` は継ぎ目用 (進行 0 と 1 には何もありません)、フィルム全体に `vignetteEffect` と `grainEffect({seed, frame})` を置きます。粒子は最終的なロックアップを生かし続けます。 `colorCorrectionEffect` デフォルトは ID です。 `lutEffect`には`parseCubeLut(text)`がかかります。
6. **注釈は貼り付けられるのではなく、描画されます。** `<Highlight>`、`<Encircle>`、`<Underline>`、`<StrikeThrough>`、`<Box>`、`<Bracket side>` はテキストをラップし、シードされた `roughness` を使用して `progress` (0..1) によって描画します。映画のイージングに合わせて `progress` をアニメーション化します。 `<MotionProbe family="text" axis="progress" />` で報告すると、出現音がストローク上に着地します。見出し行ごとに 1 つの注釈。決して手作業で配置された SVG 落書きではありません。
7. **Check.** 一般的なチェック (`skills/frameforge-check`) に加えて: `npx tsx --test tests/generative.test.tsx tests/effects.test.tsx`;背景がシーン全体で 1 つのアイデアとして読み取られるコンタクト シート。背景のあるすべてのフレームでテキストが判読可能。最後のロックアップはまだ動いています (グロー パルス、ドリフト、またはグレイン)。

## ルール {#rules}

- レイヤーの深さ: テクスチャ背景 (シェーダーまたはジェネレーティブ)、タイプ、タイプに対する効果。
- 背景がテキストと競合することはありません。
- 注釈は貼り付けではなく描画されます。
- シードは映画にちなんで名付けられた文字列 (`<slug>-flow`) で、映画用に固定されています。時間は `t` として入力され、フレームごとのシードとしては決して入力されません。
- 統合が必要なシステム (flowField) は、シードごとにパス全体を 1 回計算し、`t` のプレフィックスを描画します。決して前のフレームから前に進まないでください。
- いいえ、`requestAnimationFrame`、タイマー、またはペインターの React 状態。キャンバスは`useCurrentFrame()`から`Solid`のように`useLayoutEffect`で描かれます。
