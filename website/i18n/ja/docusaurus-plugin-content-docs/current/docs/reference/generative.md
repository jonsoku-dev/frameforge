# 生成された背景、シェーダー、後処理エフェクト、グリーン注釈 {#생성형-배경-셰이더-후처리-이펙트-그린-주석}

`frameforge`が書き出す`<Generative>`と9つのシステム、WebGLシェーダ`<Shader>`とプリセット七、DOM後処理エフェクト5、そして文字の上に手描きのような`<Highlight>`のような注釈コンポーネントだ。どちらもフレームとシードの純粋関数です。フレーム間に蓄積する状態はなく、同じフレームとシードは同じピクセルを与えます。

## 哲学段階 {#철학-단계}

システムを選ぶ前に`prompt.md`の一番上に短い宣言を書く。背景が何を表現するか（一文）、ルール（シードと時間の関数、四色、文字と競合しない）、拒否すること（ダストパーティクル、貼り付けたアイコン、ストック画像、最後の文字を選別するエフェクト）。宣言がシステムと引数を決め、引数のうち2つを作品変数として公開する。例：`examples/samples/generative-ident/prompt.md`。

## `<Generative>` {#generative}

```tsx
<Generative system="aurora" seed="mulgyeol" width={1920} height={1080} fit="fill" palette={{ink, paper, accent, soft}} params={{bands: 4, speed: 0.06}} effects={[...]} />
```

| 小道具 | 意味 |
| --- | --- |
| `system` | システムID文字列またはシステムオブジェクト |
| `seed` | 文字列または数字。同じ種は同じ絵です |
| `width`, `height` | キャンバスの論理サイズ（px）。 `pixelDensity`で倍率 |
| `palette` | 作品の4色`{ink, paper, accent, soft}`。必須で、基本色はありません。 `#rgb`や`#rrggbb`と書く。グラデーションのアルファとボロノイのセル色は16進色のみを読み、他の表記はアルファなしで描かれたり黒く出る |
| `params` | システムスキーマの数値引数。抜けた値はデフォルト値、範囲外の値は切り捨てられる |
| `fit` | 単位正方形をキャンバスに置く方法。 `cover`（基本、長辺の正方形）、`contain`（短辺）、`fill`（四角全体に増やす） |
| `effects` | 描いた後に適用する効果チェーン（`docs/reference/effects.md`） |

時間`t`は`useCurrentFrame() / fps`秒だ。 `<Sequence from>`の中に置くとその場面の0秒から始まる。キャンバスは`Solid`と同じ方式（`useLayoutEffect`内の`paintCanvas`）で描くので、ヘッドレスChromeキャプチャと合ってブラウザの時計を使わない。


## `<Shader>` {#shader}

写真のようなテクスチャ（マクロ、液体、トンネル、グレイン）はストック画像ではなく、シェーダプリセットで作成されます。フレームごとに画面全体を覆うフラグメントシェーダをWebGL2で描画します。

```tsx
import {Shader, shaders} from 'frameforge';
<Shader frag={shaders.iris} width={1920} height={1080} palette={{ink, paper, accent, soft}} seed="<slug>" uniforms={{u_dilate: open}} />
```

| 小道具 | 意味 |
| --- | --- |
| `frag` | GLSL ES 3.00 フラグメントソース。 `#version` 並んでいなければヘッダーが付く。基本制服、ソースが直接宣言していないユーザー制服、`out vec4 fragColor`、ヘルパー`hash(cell)`、`vnoise(p)`、`fbm(p)`、`centred()`(短い変化 -0.5..0.5) |
| `uniforms` | 数字は`float`、長さ2–4の配列は`vec2–vec4`、`#rgb`/`#rrggbb`文字列は0..1`vec3` |
| `palette` | `u_ink`、`u_paper`、`u_accent`、`u_soft`（vec3）を埋める |
| `seed` | `u_seed`(0..1)。同じ種は同じ絵です |
| `width`, `height`, `pixelDensity` | キャンバスの論理サイズと倍率 |

基本制服は`u_time`（秒、`useCurrentFrame() / fps`）、`u_frame`、`u_resolution`（描画バッファpx）、`u_seed`だ。キャンバスは`preserveDrawingBuffer`で作って`useLayoutEffect`の中でそのフレームを描いた後、`gl.finish()`で終わるので、レンダラーがキャプチャする画面はそのフレームの絵だ。最初のフレームはコンテキストが発生し、一度描くまで`delayRender`でつかまえます。コンパイルエラーは`<Shader> fragment shader failed to compile: ERROR: 0:<사용자 소스의 줄>: ...`でそのフレームを失敗させます。ハッシュは整数ハッシュです。 `fract(sin(...))`ハッシュはGPUごとに結果が変わらない。

| プリセット | 絵 | 追加制服 |
| --- | --- | --- |
| `iris` | 息をのむ瞳孔の周りの放射状アイリス繊維、暗い枠線、濡れたハイライト | `u_dilate` 0..1 |
| `tunnel` | 曲がるカメラトンネル。帯状の壁が近づき、遠い端はinkで消える | `u_speed`(基本1) |
| `liquid` | ドメイン歪みfbmマーブリングと細いペーパー | `u_flow`(基本1) |
| `grainField` | paper上のハーフトーンポイントとフレームごとに変わるフィルムグレイン | `u_cell`点間隔px（基本10） |
| `gradientMesh` | シード楕円を浮かべる4色点のメッシュグラデーション、バンディングを防ぐ細い粒 | なし |
| `streaks` | 中心から伸びる光束ストライプ3層、明るい髪と中心グロー | `u_speed`(基本1) |
| `cubeField` | 等尺性キューブ柱。種子の高さが一晩中中心から広がる波に湧き出る | `u_beat` 泊長秒（基本0.5）、`u_cells`（基本10） |
| `planet` | 光を受ける惑星。海の日光反射、シード大陸と極氷、流れる雲、昼と夜の境界と暖かい薄明、夜の街灯（`u_accent`、なければ暖かい白）、大気枠とハロー、星畑。海と土地は実際の色です | `u_spin`毎秒ラジアン（基本0.12）、`u_light`海方向vec3、`u_zoom`半径（短辺比、基本0.36）、`u_center`vec2、`u_tilt`自転軸の傾きを追加 |
| `sun` | 恒星。沸騰米粒柄（ウォリーセル）と黒点、主演感光、茎コロナ、横フレアとゴースト。色はpaper（熱）、soft、accent（一番先）で、パレットがなければ実際の太陽色 | `u_zoom`（基本0.26）、`u_center`vec2、`u_flare`フレア世紀（基本1） |
| `sliced` | レイマーチングSDF主人公。 `u_shape` 0バスト（頭蓋、顔、鼻、目、唇、耳、首、肩）、1（2、3）トーラスの結び目、2呼吸する塊。 `u_style` 0光沢（ソフトボディ、accentリム、paper反射）、1走査線（形状に沿って輝く水平等高線、内側accent光）、2ワイヤフレーム（等高線と経線）。パレットが必要です | `u_orbit`カメラ水平角度ラジアン（フレームで動く）、`u_mix`0..1上から下に書いて光沢に変わり、境界が輝く、`u_zoom`（基本1）、`u_slices`単位あたりの線数（基本15） |
| `orbits` | 球の周りの光の軌道。傾いた輪ごとに光の頭が走り、アクセントの尾を残し、後半は球の後ろに進む。球は accent ボーダーとハロー。パレットが必要です | `u_rings`1..8(基本6)、`u_speed`(基本1)、`u_zoom`(基本1) |

すべてのプリセットは`u_time`、`u_seed`、ユニフォームの純粋関数だ。テスト（`tests/generative.test.tsx`）はヘッドレスChromeで開いたプリセットをすべてコンパイルして30フレームを2回レンダリングし、すべてのフレームがバイト単位で同じかどうか見る。

主人公プリセット（`planet`、`sun`、`sliced`、`orbits`）はアセットなしで光を受ける3D主人公を描く。ある映像の主人公一つで書いて、シーンごとに再び出るようにする。 `sliced`はカメラ角度をフレームから受けるので`u_orbit: frame * 0.01`のように回し、走査線の頭が光沢バストに変わる瞬間は`u_mix`を0から1に補間する。 1920×1080で`sliced`30フレームレンダーは約5秒でした（このMacのヘッドレスChrome、スタートを含む）。

## 後処理エフェクト {#후처리-이펙트}

DOMシーンの文字や層を包み込む。子供を一度だけ描くので（コピーなし）感謝が文字を一度読む。動く値は`frame`で受け取る。

| コンポーネント | すること |
| --- | --- |
| `<Glow radius intensity color>` | 子の形に沿ってドロップシャドウ三重（半径1×、2.5×、6×）に広がるブルーム。 `intensity` 0..1をフレームで動かすと脈動する。 `glowFilter`がフィルタ文字列を与える |
| `<ChromaticShift amount angle>` | SVGフィルターで赤と青のチャンネルを`angle`方向に`amount`pxずつ逆にする(`chromaticOffsets`) |
| `<Scanlines density opacity roll frame>` | `density`pxごとに暗い走査線一つ、フレームごとに`roll`px流れる |
| `<VhsGlitch seed amount frame>` | シード乱流変位で横帯を横に押して、赤が広がり、バースト中に雑音帯が経つ。バーストは3フレーム単位でシードが決まり、間にも弱い揺れが残る（`vhsGlitch`） |
| `<Extrude depth color angle shadow>` | 1px間隔 `text-shadow`層で`depth`px奥行きの突出 3D文字と柔らかい影（`extrudeShadow`） |

## システム {#시스템}

すべてのシステムは`GENERATIVE_SYSTEMS`に含まれており、`{id, title, schema, geometry, paint}`の形です。 `schema`の各項目は、スタジオ調整タブの変数の形状（`{key, label, type: 'number', default, min, max, step}`）なので、そのまま`variables`に広げることができます。 `geometry(seed, params, t)`はキャンバスなしで単位座標(0..1)の図形を返し、`paint`が描く。 `clampParams(system, params)`、`getGenerativeSystem(id)`、`fitBox(fit, w, h)`、`paintGenerative(ctx, system, {...})`をエクスポートします。

| ID | 幾何関数 | 因子（基本） | 絵 |
| --- | --- | --- | --- |
| `flowField` | `flowFieldLines(seed, params, t) → number[][]` | ライン 140、ステップ 90、stepLength 0.006、スケール 2.4、成長 4 秒、ストローク幅 0.0025 | `noise2D`が方向を決める有線。全体線はシードごとに一度計算してメモし、`t/grow`分の前部分を描く |
| `particles` | `particleDiscs → {x, y, r, alpha}[]` | カウント 24、サイズ 0.045、軌道 0.12、速度 0.6、パルス 0.4 | シードで決めた中心を回る閉じた軌道の大きな円。ほこりではなく図形である（基本半径4.5％） |
| `starfield` | `starfieldDiscs` | レイヤー 3、密度 60、スピード 0.03、サイズ 0.006、トゥインクル 0.8 | 階ごとに速度が異なる視差移動、`noise3D`キラキラ。小さな点が多いので、文字のないシーンのみ |
| `meshGradient` | `meshGradientBlobs → {x, y, r, tone}[]` | ブロブ 4(3–5)、半径 0.55、ドリフト 0.12、速度 0.05 | inkの上にaccent・soft・paper放射状の塊がゆっくりと浮かぶ。作品の唯一のグラデーションスポット |
| `halftone` | `halftoneDots → {x, y, r}[]` | セル 0.04、スケール 2.5、速度 0.25、最大半径 0.5 | 格子点の半径を`noise3D(x, y, t)`が定める |
| `ripples` | `rippleRings → {x, y, r, alpha}[]` | ソース 3、リング 8、間隔 0.06、速度 0.08、ストローク幅 0.003 | シード原点から広がる同心円。重なるところはアルファが加わって干渉縞になる |
| `voronoi` | `voronoiSites → {x, y, tone}[]` | セル数 18、ドリフト 0.04、速度 0.05、解像度 0.2 | ゆっくりと浮かぶ席のボロノイセル。 `resolution`倍率の小さなキャンバスでピクセルごとにO（cells）で計算した後、拡大 |
| `noiseLines` | `noiseLinePaths → number[][]` | 線数 28、振幅 0.05、スケール 1.8、速度 0.2、半径 0/1、ストローク幅 0.002 | 横（または放射状）線を`noise3D`が押し出す |
| `aurora` | `auroraBands → {base, height, edge, tone}[]` | バンド 4、振幅 0.08、スケール 1.2、速度 0.06、高さ 0.2 | 上線はsine+noise、下線は別々にノイズで揺れた帯。標本ごとに縦片に上線→下線のグラデーションを塗るので、願いは線が両曲線に沿って直線で切らない。 accent・softだけ使う |

単位：長さ係数は`fit`ボックスの長い辺の比率です（1920×1080`fill`の場合は1920 px基準）。速度は毎秒回転またはノイズシフトです。

## 作品変数として公開する {#작품-변수로-노출하기}

```tsx
export const variables = [
  {key: 'auroraSeed', type: 'string', label: '오로라 시드', default: 'mulgyeol', maxLength: 24, group: '배경'},
  ...aurora.schema.filter(e => e.key === 'bands' || e.key === 'speed').map(e => ({...e, key: `aurora${e.key[0].toUpperCase()}${e.key.slice(1)}`, group: '배경'})),
];
// entry.tsx: <Composition ... variables={variables} />; Spot은 props로 받는다.
```

## 決定性ルール {#결정성-규칙}

- 期限は`(seed, t)`の閉じた関数だ。積分が必ず必要なシステム（flowField）はシードごとに全体を一度計算してメモしてフレームに合う前部分だけ使う。 `requestAnimationFrame`、累積変数、フレーム別乱数シードは書かない。
- 時間とともに変化するノイズは、`noise3D(seed, x, y, t)`のようにシードを固定し、`t`を座標に入れる。フレームごとに異なるシード文字列は、順列表を無限に積み重ねます。
- `tests/generative.test.tsx`がすべてのシステムの幾何が`(seed, t)`に決定的であり、他のシードとは異なる`t`から異なり、レジストリidが唯一で、引数がスキーマに切り捨てられるかどうかを判断した。

## グリーンコメント {#그린-주석}

`<Highlight>`、`<Encircle>`（`Circle`は図形コンポーネント名が異なる）、`<Underline>`、`<StrikeThrough>`、`<Box>`、`<Bracket side>`。すべて同じpropsを受け取る。

| 小道具 | 意味 |
| --- | --- |
| `progress` | 0..1.線が描かれた比率。 0ならSVGを描かない |
| `color` | 線色（基本`currentColor`） |
| `strokeWidth` | 画面ピクセル（ビスケール線）。 `Highlight`のみ箱の高さの％（基本85） |
| `seed` | 粗さオフセットのシード |
| `roughness` | 0..1. 0なら直線、1ならポイントごとに箱の6%まで揺れる |
| `padding` | 文字ボックスの外に出るピクセル（基本6;`Highlight`は0） |

DOMを見ないでください。子を`inline-block`spanで包み、その上に`viewBox="0 0 100 100"` `preserveAspectRatio="none"`SVGを絶対配置するので、パスはパーセント座標だ。線は`pathLength={1}`と`strokeDasharray`で`progress`だけ描かれる。 `Highlight`は`z-index: -1`で文字の後に、残りは上に描く（包むスパンが`isolation: isolate`とシーン背景の後ろに行かない）。パス関数`annotationPath(kind, seed, roughness)`をエクスポートするので、テストはマークアップなしでパスをチェックします。

```tsx
<Highlight progress={span(frame, 192, 22)} color={accent} seed="form" strokeWidth={70}><Glyphs text="형태" ... /></Highlight>
<Encircle progress={span(frame, 280, 26)} color={accent} seed="big" roughness={0.7} strokeWidth={10} padding={26}>큰 물결로</Encircle>
```

注釈の進行度を`<MotionProbe family="text" axis="progress">`と報告すると、`MotionSound role="appear"`がペンの音をつける。
