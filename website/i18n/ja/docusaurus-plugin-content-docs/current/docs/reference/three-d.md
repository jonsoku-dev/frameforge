# 3Dパイプライン {#3d-파이프라인}

Frameforgeの3Dは、ソケットもサーバーもないファイルパイプラインです。作品の横の仕様ファイルをスクリプトが読み込み、`public/assets/generated/<slug>/`の下に結果を書き、コンポーネントがそのファイルをフレーム関数で再生する。 3つの入り口があります。

| 必要 | 仕様 | コマンド | 結果 | コンポーネント |
| --- | --- | --- | --- | --- |
| Blenderでレンダリングしたショット | `examples/samples/<slug>/3d.json` | `npm run blender -- examples/samples/<slug>/3d.json [--shot hero] [--frames 0-9] [--force]` | `public/assets/generated/<slug>/3d/<shot>/0000.png …` + `manifest.json` | `<ImageSequence>` |
| CC0モデル・HDRI・テクスチャ | `examples/samples/<slug>/models.json` | `npm run models -- examples/samples/<slug>/models.json [--force]` | `public/assets/generated/<slug>/models/…`+横の`models.lock.json` | `<Model>`または3d.jsonの`subject.src`/`light.hdri` |
| ブラウザ内のリアルタイム3D | なし | なし | なし | `<ThreeCanvas>` + `<Model>` `<Turntable>` `<StudioLights>` |

Blender 4.2以降が必要です（`blender`がPATHにあるか`BLENDER_PATH`）。 5.2 LTSで検証した。なければ`npm run blender`が`Blender not found`で止まり、すでにレンダリングされたPNGがあればそのまま使う。 Poly Haven APIにはキーは必要ありません。

Blender 4.xのEEVEE識別子（`BLENDER_EEVEE_NEXT`）とそれ以降のバージョンの識別子を実行するときに選択します。マテリアルとワールドはノードの使用を明示的に有効にします。フィールドベースのbuiltinメッシュには、BlenderのPython環境で`openvdb`またはディストリビューションの`pyopenvdb`モジュールをインポートできなければなりません。最初のモジュール自体がない場合にのみ2番目の名前を試してください。内部依存性の欠落やABIエラーを隠すことはありません。システムのOpenVDB共有ライブラリだけがあるのは、Pythonバインディングインストールの証拠ではありません。 Pythonエラーはnonzeroの終了とトレースバックとして報告し、フレームが生成されたかどうかと全体のショット検証を別々に確認します。

## 3d.json {#3djson}

```json
{"slug": "turntable-spot", "shots": [{
  "name": "hero", "frames": 150, "fps": 30, "width": 1920, "height": 1080, "seed": 7,
  "engine": "eevee", "samples": 32, "transparent": true,
  "camera": {"preset": "turntable", "radius": 13, "height": 3.5, "fov": 40, "from": 0, "to": 360},
  "subject": {"kind": "primitive", "primitive": "torus", "scale": 1.15, "rotation": [90, 0, 0]},
  "material": {"base": "#C8553D", "metallic": 0, "roughness": 0.28, "emission": 0},
  "light": {"preset": "studio", "strength": 1},
  "background": "transparent", "shadowCatcher": true
}]}
```

| フィールド | 値 | 意味 |
| --- | --- | --- |
| `name` | 小文字・数字・ダッシュ | 出力フォルダ名 `3d/<name>/` |
| `frames`, `fps`, `width`, `height` | 正の整数 | シーケンスの長さとサイズ。作品と同じfpsで置くと1フレームが1ファイル |
| `seed` | 整数 | Cyclesサンプルシード。基本0 |
| `engine` | `eevee`(基本) / `cycles` | EEVEEは1080p1フレームに約1秒（32サンプル、MシリーズMac）。 CyclesはCPUに向かってはるかに遅い |
| `samples` | 整数、基本32 | EEVEE `taa_render_samples`、サイクル `samples` |
| `transparent` | ブリアン | フィルムをＲＧＢＡで書く。 `background: "transparent"`と同じ |
| `camera.ease`, `radiusTo`, `heightTo`, `target` | `linear`(基本)・`inout`・`out`、数字 | 下「カメラ移動」 |
| `camera.preset` | `turntable` / `orbit` / `dolly` / `static` | ターンテーブルは`frames`の間に1輪（最後のフレームは最初のフレームの直前に停止し、ループに重なりがありません）。 orbitは`from`°→`to`°（基本0→360）。 dollyは各0°で半径`from`→`to`（なければ`radius`に留まる）。 staticは各`from`°（基本0） |
| `camera.radius`, `height`, `fov` | 数字 | 被写体中心からの距離と高さ（単位m）、横画角（度）。各0°は被写体正面（-Y）、上から見て反時計方向 |
| `subject.kind` | `builtin` / `primitive` / `glb` / `script` | 下の被写体節 |
| `look`, `sweep`, `bloom`, `dof` | 下「ヒーロールック」 | ルックを書くと`material`にルックデフォルト値（`accent` `trim` `lines` `width` `glow` `ior` `scroll`）が満たされる |
| `subject.scale`, `rotation` | 数字、\[x、y、z\]度 | 基本図形の一辺・半径は1（直径2） |
| `material` | `base` #rrggbb、`metallic` 0–1、`roughness` 0–1、`emission` ≥ 0 | Principled BSDF。 `base`はsRGBで少なく、スクリプトが線形に変わる。 glbには`material`を書いたときだけ上書きする |
| `light.preset` | `studio`(基本) / `sunset` / `hdri` | スタジオはキー・フィル・リム面光源のセット、sunsetは低い暖かい太陽と空の面光源、hdriは`light.hdri`の.hdrを環境に使う。すべての光源は被写体の中心に向かって |
| `light.strength` | 数字、基本1 | プリセット全体の倍率 |
| `background` | `#rrggbb`または`transparent` | カメラが見る色。照明はプリセットが与え（hdriならHDRI）、カメラ光線だけこの色を見る |
| `shadowCatcher` | ブリアン | 被写体の底に影だけ残る板を置く。 Cyclesは独自のシャドウキャッチャー、EEVEEはAmbient Occlusionノードで作られたコンタクトシャドウ（アルファ最大80％） |

パスは2つの基準です。 `subject.src`と`light.hdri`は`public/assets/generated/<slug>/`基準（`models/vase/vase.gltf`のように`npm run models`が書いた経路）、`subject.script`は3d.jsonの横基準だ。

### 被写体 {#피사체}

- `builtin`：ヒーローメッシュ。 `head`基本はCC0スキャン古典的なバストです。 `blender.py`が初めて使うとき `scripts/assets/scans/models.json`として一度受け取る `public/assets/generated/frameforge-scans/`に置いてすべての作品が一緒に書く（`scans/models.lock.json`このidとmd5を固定します）。どんなルックを着てもスキャンのノーマルマップを維持する。オフラインまたは `subject.scan: false`綿の彫刻された胸像（まぶた・彫刻のアイリス・唇、肌で育つ短い巻き毛、台座台）が代わりに出てくる `manifest.json`の `subject`秋 `scan`認知 `builtin`認知書く。残りは `bottle`（金色のキャップのセラムボトル。外壁を上がって入り口を越えて内側に降りてくる中が空のガラスの殻で、底は壁の3倍の厚さだ。 `subject.liquid: {"fill": 0..1, "colour": "#rrggbb"}`秋の中に液体を充填する）、 `gem`(ラウンドブリリアントカット)、 `knot`(丸三角断面が3回ねじれる(2、3)トーラス結び目)、 `plush`（耳と黒の光沢のある目のあるマランマスコット）。 head と plush は numpy で少ない符号距離長(smooth min で塊を混ぜる)をボクセル格子にサンプルして OpenVDB で書き、Blender の Volume to Mesh でメッシュ化した後、整えてサブディビジョンする。 `subject.detail`（64–512、基本256）が長い辺のボクセル数です。乱数がないので同じ仕様は同じメッシュだ。部品ごとに役割があります `body`はルックを、 `trim`（キャップ）は `material.trim` 金属、 `eye`は黒い光沢を、 `plinth`（支柱）は黒い石を受けます。ルックがなければ `glossy`だ。
- `primitive`：`cube` `sphere` `torus` `monkey` `cylinder`。 cube以外はスムーズにシェーディングし、monkeyにはサブディビジョン2段、cylinderは30°基準角度スムージングなのでボーダーが生きる。
- `glb`：`bpy.ops.import_scene.gltf`で読む（.gltf+サイドカー、.glbすべて）。最長辺が2×`scale`になるように合わせて中心を原点に置く。
- `script`：3d.jsonの横にあるPythonファイル。 Blender内で実行され、`build(scene, shot)`を呼び出します。 `shot`はデフォルト値が満たされたショット仕様です。被写体オブジェクト（1つまたはリスト）を返すと、シャドウプレートとカメラの基準が境界ボックスに従います。 `None`を返すと、シーンのすべてのメッシュを被写体とみなす。

```python
import bpy

def build(scene, shot):
    bpy.ops.mesh.primitive_cone_add(radius1=1.0, depth=2.0, vertices=32)
    return bpy.context.active_object
```

## ヒーロールック {#히어로-룩}

被写体のシルエット・表情・材質・シーン目的に合わせて直接製作した`script`、使用権限のあるモデル、builtinの中から選択し、優先順位は強制しない。 Blender・ThreeCanvas・直接作ったシェーダーは製作手段であり、3Dやプリセット使用だけで完成度を判断しない。実際の代表画面と観察した参考物を照合した後、動作に拡張する。外部モデルの`look`を書くと材質を覆い、抜くと元のテクスチャを使う。仕様外のリーグ・シーン制御が必要で、別途ローカルBlenderシーンを使うと、コマンド・ソース・シード・バージョンとプロジェクト所有出力経路を記録し、共用製品を上書きしない。

| `look` | 外観 | `material`から読み取る値 |
| --- | --- | --- |
| `glossy` | クリアコートラッカー、ソフトスタジオ反射 | `base` |
| `glass` | ソフトボックススタジオを屈折させる透明な透過。色は`absorption`（Cyclesは厚さによって濃くなるVolume Absorption、EEVEEは透過色）。 EEVEEでは、ボトルの壁は透けて見える壁+フレネル反射で描かれ、中の液体が見えます。ガラス・宝石ヒーローにはCycles推奨 | `ior`(1.45、水1.33、宝石2.4)、`absorption`、`density`(2)、`frost`(0) |
| `chrome` | スタジオを照らすミラーメタル | `base`（色合い） |
| `plush` | シアンの残骸、艶消しの背景、細かいノイズバンプ | `base` |
| `toon` | 光3段階、硬いハイライト、インクアウトライン（反転ハル）。 EEVEEのみ | `base` |
| `scanline` | ほぼ黒いボディの上の水平発光列、キーライトが当たる方が明るい | `accent`、`lines`（単位当たり36）、`width`（0.16）、`glow`（5）、`scroll`（フレームあたりの行数） |
| `wireframe` | リメッシュしたコピーの上に均等な発光格子、暗いボディ | `accent`, `glow` |
| `holographic` | 黒いラッカー上の薄膜干渉虹、高さに応じて回るフレネルリム | `base`, `glow` |

- `sweep: {"to": <look>, "from": <프레임>, "until": <프레임>}`：ショットの`look`が下から上に`to`に拭いて変わり、境界に`accent`色の明るい継ぎ目が通り過ぎる。高さはフレーム番号の純粋関数（`sweep_level`、インアウトイージング）です。代表組合は`scanline`→`glossy`。
- `bloom`：ルックを使う場合の既定値は0.5、使わない場合は0です。コンポジターのGlare（Bloom、しきい値1.0）を使用するため、白より明るいピクセルだけがにじみ、明るいピクセルから離れた背景では元の16進カラー値が維持されます。1080pフレームの四隅は完全に一致し、96 × 54のテストサムネイルでは四隅に1段階分のにじみが届きます。透明フィルムでは被写体の外側のにじみが失われるため、不透明な背景で使います。
  - Blender APIの外観として選択する：4.2–4.3は`scene.node_tree`+既存のGlare属性、4.4+は提供されるGlare入力ソケット、最新バージョンは`scene.compositing_node_group`を書く。最新ソケットのBloom/High/Threshold 1/Size 0.6はそのままだ。
  - 既存のGlareにはStrengthがないので、`mix=1`で効果だけ抜き、`원본 + bloom × 효과`で合成する（クランプなし、元のアルファ保持）。 `bloom=0`はオリジナル、1より大きい値は効果をさらに育てる。既存のSizeは整数・指数段階で0.6に最も近い半フレーム範囲である8を使う。 Blender 4.4では、Bloomエネルギー保存アルゴリズムも変わり、バージョン間の明るさ・ぼやけ・ピクセル一致は保証しない。上隅の色測定は最新の経路の既存の検証であり、4.2〜4.3の数値保証ではありません。
  - 根拠：[Blender 4.3 グレア API](https://docs.blender.org/api/4.3/bpy.types.CompositorNodeGlare.html)、[4.3 Glareサイズの説明](https://docs.blender.org/manual/en/4.3/compositing/types/filter/glare.html)、[4.4 変更・互換性記録](https://developer.blender.org/docs/release_notes/4.4/compositor/)。
  - 回帰確認：`node --import tsx --test tests/blender-startup.test.tsx`。 APIモデル(既存・4.4切替器・最新)とインストールされたBlenderのオフラインCPU Cyclesの生キューブを検査する。 4.3.2で不透明・透明フィルムのEXRオリジナル/0/0.5/2レンダーで0強度同一性、正の加算効果、強度2の非クランプ倍率、アルファ保存を確認した。 4.4+ 実際の実行・全体作品・美的品質検証は別途だ。

- `dof`：f-stop（例：4）。焦点距離は、毎フレームカメラから眺める点までだ。
- `motionBlur`：シャッター（フレーム単位、0超2以下）。カメラと`subject.keys`を毎フレームキーフレームに入れるので、ブラーが実際の動きを見る。
- ルックがあるか照明リーグ（`three-point` `product` `rim`）を書いてHDRIがなければ、手続き型ソフトボックススタジオ（暗い部屋に前左のキーボックス、上のボックス、後ろの縦ストリップの両方、右のフィル、被写体の後ろの低い光）が反射と屈折を与える。 `light.rotate`バッグを回す `light.environment`(#rrggbb)が染まるカメラはまだ `background`を見る。 `light.hdri`ファイルの代わりにバンドル名 `studio` `city` `courtyard` `forest` `interior` `night` `sunrise` `sunset`を書くことができます `light.rotate`（度）に回す。
- ルックがあればEEVEEレイトレーシングをオンにする。ただし`toon`や`scanline`の入ったショットは消える。レイトレーシングをオンにすると、EEVEEのShader to RGBが光を読み取ることができず、帯とジュールの明るさが平らになる。

### スタジオフィールド {#스튜디오-필드}

| フィールド | 値 | 意味 |
| --- | --- | --- |
| `view` | `standard` / `agx` / `neutral` | 色管理ビュー変換。 standard（基本）のみヘックスが正しい。 agxは明るいハイライトを滑らかに横にし、neutral（Khronos PBR Neutral）は製品色をヘックスに近づけます |
| `light.preset` | `three-point` / `product` / `rim` | リーグ。三点：左前のソフトキー、ワイドフィル、バックリム。 product: 上のボックス、両側の後ろの縦ストリップ、低フロントフィル。 rim: 強い背部ストリップ、弱いキー |
| `light.ratio` | `[key, fill, rim]` | リーグエネルギー倍率。なければ被写体種類別値: organic 1:0.3:0.6, hard 1:0.45:0.9, metal 0.7:0.7:1, glass 0.5:0.6:0.45 |
| `subject.ops` | `[{"op": ..., ...}]` | ボディに順番に適用し、一度焼く。 `bevel`(width, segments), `subdivide`(levels), `remesh`(voxel), `smooth`(factor, iterations), `inflate`(amount, 法線方向), `displace`(strength, scale,サイズはシーン単位 |
| `subject.keys` | `[{"frame", "location"?, "rotation"?, "scale"?}]` | 被写体自体の回転・サイズの上に加える変換。鍵の間は`subject.ease`（基本inout）、最初の鍵の前と最後の鍵の後は止まる |
| `scatter` | `{count, shape: sphere/cube/gem, size, radius, flatten, seed, spin, material: trim/body}` | 被写体の周りにメッシュ一つを共有するインスタンスを`random.Random(seed)`で置き、`spin`(度/フレーム)に回す |
| `denoise` | ブリアン | Cycles OpenImageDenoise（CPU）。同じマシンで同じバイト（確認） |
| `camera.fill` | 0.1–1 | `radius`を除くと被写体境界ボックスが移動中最も広い瞬間に画面のこの割合(基本0.9)を占めるように半径を解いた。 `elevation`（度、基本10）が高さを、箱中心が`target`を定める。 dollyは半径を直接書く |

### 検査コマンド {#검사-명령}

- `npm run blender -- <3d.json> --inspect [--shot 이름]`：シーンを作成してレンダリングしないまま `<shot>/inspect.json`を書いて出力する。被写体ソース（`scan` など）、種類と比率、境界ボックス、オブジェクト（面数、材質、ノーマルマップかどうか）、照明エネルギーと位置、ワールド、カメラ、 `framing`（移動17フレームでボックスの角が届く最大 `extent`, `cropped`, `small`), `warnings`.
- `--review`：上の数字に加えて前、3/4、横、後、反対の横、上6方向からそれぞれ合わせて撮った`<shot>/review.png`（3列）を作る。タイルはffmpeg xstack。

### カメラの移動 {#카메라-이동}

すべてのプリセットに `radiusTo`(押し込み)、 `heightTo`(クレーン), `target`（眺める高さ、バストは0.3）を付けることができ、 `ease`が軌道・ドリー・移動の曲線を定める（`linear`, `inout` スムーズステップ、 `out` 早く出発してやさしく止まる）。ターンテーブルの回転自体は、ループが途切れることなく常に線形です。

```json
{"name": "reveal", "frames": 90, "fps": 30, "width": 1920, "height": 1080, "samples": 32,
 "camera": {"preset": "orbit", "from": -40, "to": 28, "ease": "inout", "radius": 9, "radiusTo": 7.4, "height": 1.6, "heightTo": 0.8, "target": 0.3, "fov": 30},
 "subject": {"kind": "builtin", "builtin": "head"},
 "look": "scanline", "sweep": {"to": "glossy", "from": 18, "until": 72},
 "material": {"base": "#D8D0C4", "accent": "#7FE8FF", "scroll": 0.04}, "dof": 4, "background": "#05060A"}
```

### スピード {#속도}

Apple MシリーズMac、EEVEE、32サンプル、1080p基準：スイープ・被写界深度・ブルームを使ったヘッドがフレームあたり約0.9秒だ。最初にヘッドを`detail`300で彫刻するのに15〜20秒が1回かかる（他のbuiltinは2〜3秒）。 90フレームヒーローショットが103秒かかった。 960x540でレンダリングして`<ImageSequence fit="cover">`を育てると、フレームあたり約0.4秒で時間が半分ほど減るが、スキャンラインとワイヤフレームは細い線がぼやけてきらめきなので1080pとする。 glossy・plush・toon・chromeのように柔らかいルックにのみ使う。

スピードの鍵は二つある。 builtinメッシュはトリミング・サブディビジョンを一度焼いておき、フレームごとに再計算しない。フレームごとに変化する値（スイープ高さ、行フロー）は、値ノードではなくシーンユーザー属性を読み取るAttributeノードに入れます。値ノードのデフォルト値を変更すると、EEVEEはマテリアルを再コンパイルし、フレームあたり10秒以上かかりました。

## 結晶性 {#결정성}

同じ仕様は同じバイトのPNGを出す（このMacのEEVEE・Cyclesともに2回レンダリングして確認した。他のGPU・ドライバ・Blender版から同じバイトが出るとは主張しない）。 `blender_scene.py`が固定するもの：

- ショットごとにBlenderプロセス1、`--factory-startup`、`read_factory_settings(use_empty=True)`。ユーザー設定が混在しない。
- カメラと被写体は`camera_pose`・`subject_pose`というフレーム番号の純粋関数で計算し、すべてのフレームにキーフレームで入れる（間は線形）。スイープ高さ（`sweep_level`）とスキャンラインの流れ、被写界深度の焦点は毎フレーム入れる。 scatterは固定シードです。ブルームは決定的なコンポジターノードです。 `--frames 5`のみレンダリングした5番フレームは、全体レンダの5番フレームと同じバイトだ（テストが確認する）。
- EEVEE：`taa_render_samples = samples`、モーションブラーは`motionBlur`がある時のみ。 Cycles: `samples`、`seed`、`use_animated_seed = False`、`use_adaptive_sampling = False`、ディノイズは`denoise`の時のみ、`device = 'CPU'`。
- Blenderの子環境の`LP_NUM_THREADS`デフォルトは`1`です。クラウドのBlender 4.3.2 / Mesa llvmpipe 25.0.7 / LLVM 19.1.7 基本設定では、並列ソフトウェアGLの実行によってEEVEEピクセルが異なり、worker 1つに制限した診断では同じだった。ガラス・モーションブラー・ray tracing・denoiseはそのまま維持し、BlenderのCPUレンダースレッド数は変えない。基本studio frame 1と32-bit EXR tapの2つの診断実行はそれぞれ12.63–12.92秒で、worker 1では15.55–15.96秒であった（プロセス開始・EXR保存を含む、固定された性能ベンチマークではない）。発呼者が指定した`0`や複数のworker値は維持し、親環境は変更しない。他のGPU・ドライバ・Blender版や明示的オーバーライドのバイト同一性を保証しない。
- カラーマネジメント：ディスプレイsRGB、ビュー変換は `view`(基本標準)、ルックノン、露出0、ガンマ1. `background`と `material.base`のヘクスが少ないとおり出る（テストが背景ピクセルを確認する）。
- PNG 8ビット、圧縮15、`use_stamp_*`すべてオフ、書いた後tEXtチャンクを消去する。スタンプとCyclesが少ないレンダ・同期化時間が同じ絵で変わったバイトだった。

`manifest.json`の`specHash`はショットJSON+有効`LP_NUM_THREADS`値+スクリプト・モデル・HDRIファイルバイト+`blender_scene.py`・`blender_builtins.py`・`blender_looks.py`・`blender_studio.py`バイト、スキャンバストを書けばそのファイルバイト+`GENERATION`同じハッシュで要求されたPNGがあればスキップしました。ビルダーやワーカー設定を変更すると、再レンダリングされます。バンドルのHDRI名はハッシュにファイルバイトを入れません（Blender版によって画像が異なる場合があります）。

## models.json {#modelsjson}

```json
{"slug": "turntable-spot", "items": [
  {"name": "vase", "kind": "model", "query": "ceramic vase", "id": "ceramic_vase_01", "resolution": "1k"},
  {"name": "sky", "kind": "hdri", "query": "studio small", "resolution": "1k"}
]}
```

- `kind`：`model`（基本）/`hdri`/`texture`。 `resolution`：`1k`（基本）`2k` `4k` `8k` `16k`。提供していない解像度面提供リストを知らせて停止する。
- 選ぶ：`id`があればその資産。なければ、Poly Havenの全リスト（検索APIがない）からidにすべての問合せ単語が入ったもの→名前・タグにすべての単語が入ったもの→1語でもかかわらず、各段階でidソート順に最初。同じクエリは同じ資産を選ぶ。欲しいものが確実な場合は`id`を書く（サイトURLの最後の部分）。
- 出力：モデルは`models/<name>/<name>.gltf`とその隣の`.bin`、`textures/`（Poly Havenは.glbを与えません）。 hdriは`models/<name>.hdr`、textureは`models/<name>.jpg`（ディフューズマップ）。すべてのファイルはAPIのmd5とは対照的です。
- `models.lock.json`（models.jsonの横、コミットする）：id、kind、resolution、タイトル、作家、ライセンス（CC0）、アセットページ、ファイルごとのパス・url・md5。ロックとkind・resolution・id/queryが同じでファイルがあればネットワークを書かない。 `--force`はまた受け取る。
- Poly HavenはすべてCC0と`CREDITS.md`を使わない。ロックにCC0以外のライセンスが入ってきたら、その時だけ使う。
- オフラインであるか、適切な資産がない場合は、`models.json: <name>: …`1行と終了コード1。

## 別途制作シーンの確認 {#별도-제작-장면의-확인}

自分で作ったBlenderシーンは、specラッパーの検査・結晶性保証が自動的に適用されません。ソース・コマンド・Blenderバージョン・シード・出力経路を記録し、実際の面が意図した材質に接続されていることを確認します。 Boolean/変換後に空のマテリアルスロットが残る可能性があるため、マテリアルデータブロックが存在するという事実だけで割り当て完了とは判断しません。関連面の`material_index`別個数に関連付けられた材質名を調べた後、実際の合成フレームを表示します。生の3D画像に加え、最終的なタイポ・背景・構図を一緒に確認し、コア動作の短い保存シーケンスを検査した後、全体のタイムラインに拡張します。技術検査、視覚観察、未検証再生・聴取を別途報告します。

## コンポーネント {#컴포넌트}

みんな`frameforge`から持ってくる。

### `<ImageSequence>` {#imagesequence}

```tsx
<Sequence from={120} layout="none">
  <ImageSequence src="/assets/generated/turntable-spot/3d/hero" frames={150} fps={30} />
</Sequence>
```

| 小道具 | 意味 |
| --- | --- |
| `src` | `0000.png …`の入ったフォルダ。 `npm run blender`の出力パス |
| `frames` | ファイル数。レンダリング時には必須（manifest.jsonを読みません）。スタジオは空にしておけばマニフェストで埋める |
| `fps` | シーケンスのfps。基本は作品fps。 `sequenceIndex`が`floor(frame × fps ÷ 작품fps)`でファイル番号を選ぶ |
| `loop` | 終わりを過ぎると初めて。デフォルトは最後のファイルで停止します |
| `pad` | ファイル名桁数、デフォルト4 |
| `startFrame` | 最初のファイル番号（前を切り取る）、基本0 |
| `fit` | `contain`(基本) / `cover` / `fill` |

フレームはそのファイルがロードされるまで`delayRender`で保持し、次のファイルを事前に受け取ります。シーケンスがなければ、スタジオは`npm run blender -- examples/samples/<slug>/3d.json`を知らせるエラーを、レンダーは同じフレーズで`cancelRender`を出す。純粋関数`sequenceIndex(frame, fps, seqFps, frames, loop?, startFrame?)`と`sequenceFile(src, index, pad?)`もエクスポートします。

### `<Model>`, `<Turntable>`, `<StudioLights>` {#model-turntable-studiolights}

`<ThreeCanvas>`の中で使う。 3つはfiberのJSXタイプなしでコンパイルされるが、作品で`<group>`のようなタグを直接書くには`import type {} from '@react-three/fiber'`を一列置く。

```tsx
<ThreeCanvas width={W} height={H} camera={{position: [0, 0.6, 6.4], fov: 32}} gl={{alpha: true}}>
  <StudioLights intensity={1.1} />
  <group position={[1.75, -1.15, 0]}>
    <Turntable speed={0.12}>
      <Model src="/assets/generated/turntable-spot/models/vase/vase.gltf" scale={6} />
    </Turntable>
  </group>
</ThreeCanvas>
```

- `<Model src scale position rotation>`：threeのGLTFLoaderで`src`を読む（動的import、threeがなければインストールガイド）。同じsrcはページで一度だけ受け取り、各`<Model>`はシーンの複製を上げます。ロードされるまで`delayRender`でフレームをつかんで、上がったコミットの後に解く。 `rotation`はラジアン。
- `<Turntable speed phase>`：子を縦軸に毎秒`speed`ホイール（基本0.25）回す。 `phase`はスタート角（ラジアン）。フレームの関数で最後の2秒を立てるには`<Freeze>`で包む（サンプル参照）。
- `<StudioLights intensity color>`：周辺光＋キー（-3.5、4.5、5）・フィル（4.5、2、3）・リム（1、4、-5）方向光。位置は固定で、`intensity`はネットを一緒に調整します。

## サンプル {#샘플}

`examples/samples/turntable-spot/`：3d.jsonのヒーロー（ターンテーブルトーラス、透明フィルム、紙色の上に合成）とdolly（シリンダー、インク上）、models.jsonの`ceramic_vase_01`を`<Model>`に。 `prompt.md`に場面表と確認していないものがある。

## 検査 {#검사}

- `python3 scripts/assets/blender.py --self-check`：Blenderなしの色変換、カメラプリセット、フレーム範囲、デフォルト、ハッシュ、検証。
- `python3 scripts/assets/models.py --self-check`：ローカルフェイクAPIを選ぶ、glTF+サイドカー、HDRI、md5、ロックスキップ、クレジット、エラーパス。
- `npx tsx --test tests/three-d.test.tsx`：上の2つとファイル番号の計算、マークアップ決定性、そしてBlenderがあれば`tests/fixtures/three-d/3d.json`（builtin plushにscanline→glossyスイープ・ブルーム・被写界深度・イージング軌道を書いたショット含む）を2回レンダリングし、バイト同一性・背景ピクセル・manifestスキップした）。
