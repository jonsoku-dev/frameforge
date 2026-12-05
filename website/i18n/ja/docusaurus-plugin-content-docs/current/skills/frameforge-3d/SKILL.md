---
name: frameforge-3d
description: "レンダリングされた 3D を Frameforge フィルムに追加します。ヘッドレス Blender によってレンダリングされた 3d.json ショット スペックを <ImageSequence> で再生する PNG シーケンスに変換します (組み込みの彫刻されたヒーローの被写体、光沢、ガラス、クロム、走査線から光沢へのスイープによる走査線、ブルーム、被写界深度、緩和された軌道、押し込みとクレーンの動きなどのプレミアムな外観)、Poly Haven から取得した CC0 モデルと HDRI です。 models.json、および <ThreeCanvas> 内の <Model>/<Turntable>/<StudioLights>。ブリーフで 3D ヒーロー、光または光沢のある被写体、製品のターンテーブル、ドリーまたはオービット ショット、または回転するプリミティブの代わりに実際のモデルを要求する場合に使用します。"
---

# フレームフォージ 3D {#frameforge-3d}

バンドルされている Blender ルートは、Spot の隣にあるスペック ファイルとべき等スクリプトを使用します。別途作成されたローカル シーンもプロダクションの選択肢としてサポートされています。その出所と検証は個別に記録する必要があります。どちらのルートでも、ライブ Blender ソケットやサーバーは必要ありません。完全な参照: `docs/reference/three-d.md`。

ショットを作成するには、3D スキルを開きます: `frameforge-3d-modeling` (被写体、操作、フレーミング)、`frameforge-3d-materials` (ルック、ガラス、ビュー)、`frameforge-3d-lighting` (リグ、比率、ソフトボックス ワールド)、`frameforge-3d-animation` (カメラ、キー、モーション ブラー、スキャッター) および `frameforge-3d-review` (`--inspect`、 `--review`、ビジュアルおよび技術レビュー)。

## ショットの被写体とレンダリング ルートを選択します {#choose-the-subject-and-rendering-route-for-the-shot}

次元のヒーローの場合、意図したシルエットと表現に合わせて、作成された主題、適切なライセンスモデル、または組み込みを選択します。 Blender は、ジオメトリ、マテリアル、コンタクト シャドウ、カメラ深度を `<ImageSequence>` にレンダリングできます。 ThreeCanvas または作成されたシェーダーもブリーフを提供できます。プリセット名や 3D への切り替えでは、仕上がりは確立されません。動きを拡張する前に、実際の代表画像と観察された参照画像を比較します。

これらは利用可能なルートであり、優先順位ではありません。
1. 内蔵ヒーロー: `head` (CC0 でスキャンした古典的な胸像。一度取得して共有。オフラインまたは `subject.scan: false` で蓋、虹彩、唇、回転したソクルに短いカールを付けた彫刻された胸像)、`bottle` (ゴールドのキャップが付いた美容液ボトル)、`gem` (ラウンド ブリリアント)、`knot` (ツイスト (2, 3) 丸い三角形の輪郭を持つトーラスノット)、`plush` (耳と光沢のある黒い目を持つ柔らかい丸いマスコット)。
2. `models.json` までの Poly Haven CC0 モデル。ブリーフでは実際のオブジェクト (`marble_bust_01` はスキャンされた古典的な胸像、`horse_statue_01` は磁器の馬、`rubber_duck_toy`、`vintage_pocket_watch`) を `"subject": {"kind": "glb", "src": "models/<name>/<name>.gltf"}` と名付けます。 `look` はそのマテリアルをオーバーライドします。スキャンしたテクスチャを保持するには、`look` を省略します。
3. `subject.kind: "script"` 作成されたジオメトリまたはステージングの場合 (組み込みは存在するが、そのシルエット、表現、または構造が適合しない場合を含む)。ショットにこの仕様外のリグまたはシーン コントロールが必要な場合は、別途作成されたローカル Blender シーンもオプションです。コマンド、ソース、シード、バージョン、プロジェクト所有の出力パスを記録します。生成された共有アセットを上書きしないでください。仕様レンダラのマニフェスト、検査コマンド、および決定性テストは、別個のスクリプトを自動的にカバーしません。同等のローカル来歴を記録し、実際のフレーム出力と Frameforge 再生を検証します。

写真の素材、光、カメラを一緒に選択します。固定カメラは有効です。 API 設定の例 (ビジュアル テンプレートではありません):

```json
{"name": "reveal", "frames": 90, "fps": 30, "width": 1920, "height": 1080, "samples": 32,
 "camera": {"preset": "orbit", "from": -40, "to": 28, "ease": "inout", "radius": 9, "radiusTo": 7.4, "height": 1.6, "heightTo": 0.8, "target": 0.3, "fov": 30},
 "subject": {"kind": "builtin", "builtin": "head"},
 "look": "scanline", "sweep": {"to": "glossy", "from": 18, "until": 72},
 "material": {"base": "#D8D0C4", "accent": "#7FE8FF", "scroll": 0.04}, "dof": 4, "background": "#05060A"}
```

| `look` | それは何ですか | `material` から読み取ります |
| --- | --- | --- |
| `glossy` | クリアコートラッカー、ソフトスタジオ反射 | `base` |
| `glass` | ソフトボックススタジオを屈折させるクリアな透過。ボトルは中空シェルで、オプションの `subject.liquid` が付いています。サイクルズで最高 | `ior` (1.45; 宝石 2.4)、`absorption` 色合い、`density`、`frost` |
| `chrome` | スタジオルームを映すミラーメタル | `base` 色合い |
| `plush` | 柔らかいマットの上に光沢のある毛羽立ち、細かいノイズバンプ | `base` |
| `toon` | 3 つのフラット ライト バンド、ハード ハイライト、インク アウトライン (EEVEE のみ) | `base` |
| `scanline` | 黒に近いボディ上の水平放射スライス、キーライトが当たる場所はより明るくなります。 | `accent`、`lines` (ユニットあたり、36)、`width` (0.16)、`glow` (5)、`scroll` (フレームあたりのライン数) |
| `wireframe` | 暗いボディ上の再メッシュされたコピー上の均一な放射格子 | `accent`, `glow` |
| `holographic` | レインボーフレネルリムを備えたブラックラッカーに薄膜虹色発光 | `base`, `glow` |

- `sweep: {to, from, until}` は、ショットの `look` を下から上に、これらのフレーム間で `to` にワイプし、境界の `accent` に明るい継ぎ目を付けます。古典的なもの: `scanline` から `glossy`。
- `bloom` (デフォルトは外観ありで 0.5、外観なしでは 0): 白よりも明るいピクセルにコンポジターのグレアがあるため、スキャン ライン、継ぎ目、ハイライトが光りますが、それらから離れた背景は六角形 (1080p フレームの隅に正確に) を保ちます。ブルームのある不透明な背景を使用します。透明なフィルムでは被写体の外側のハローが失われます。
- `dof`: F ストップ (例: 4);焦点は注視点に続きます。 `motionBlur` (フレーム単位のシャッター): カメラと `subject.keys` はフレームごとにキー設定されるため、ブラーによって実際の動きがわかります。
- カメラ: `ease` (`linear`、`inout`、`out`) は軌道、ドリー、移動を形作ります。 `radiusTo`は押し込み、`heightTo`はクレーン、`target`はカメラが見る高さです（頭：0.3）。 3 つすべてを任意のプリセットと組み合わせます。
- 外観はありますが HDRI はありません。照明はヒーロー リグ (ソフト キー、2 つのストリップ リム、トップ) に、反射と屈折のための手続き型ソフト ボックス スタジオを加えたものです。 `light.preset` `three-point`、`product`、`rim` は、主題別のキー:フィル:リムの比率を持つリグです (`light.ratio`)。 `view` は `standard` (正確な 16 進数)、`agx` または `neutral` です。 `light.hdri` にはバンドル名も付けられます: `studio`、`city`、`courtyard`、`forest`、`interior`、`night`、`sunrise`、`sunset`、`light.rotate` は回転 (度) します。
- 速度 (Apple M シリーズ Mac、EEVEE、32 サンプル、1080p): `detail` 300 で頭をスカルプトするための 1 回限りの 15 ～ 20 秒後、スイープ、被写界深度、ブルームを使用した頭のフレームあたり約 0.9 秒 (他の組み込みの場合は 2 ～ 3 秒)。 90 フレームのヒーロー ショットには 103 秒かかりました。 960x540 でレンダリングし、ソフトな外観 (光沢のある、豪華な、トゥーン、クロム) の場合のみ `<ImageSequence fit="cover">` でスケールします。フレームあたり約 0.4 秒でレンダリングされ、時間のおよそ半分になりますが、スケールアップするとスキャン ラインとワイヤーフレームが柔らかくなり、きらめくため、1080p のままにします。

## 3D を使用する場合 {#when-to-use-3d}

- ヒーローの被写体、製品やオブジェクトを回転させたり、スタジオ撮影のように照明したり、移動するカメラから見たりする必要があります。これを Blender でレンダリングし、PNG を再生します。フィルムは純粋なフレーム機能のままです。写真はファイルです。
- シーンには、フレーム (タイトルの背後にある花瓶) とともにライブで回転する実際のモデルが必要です: `<ThreeCanvas>` 内の `<Model>`。
- 平面図がすでに目的のクラフトを実現している場合は、そのままにしておきます。モーション ファミリの数を固定せずに、ブリーフのテクニックと動きを選択します。

## ループ: 仕様 → レンダリング → 再生 {#the-loop-spec--render--play}

1. `examples/samples/<slug>/3d.json` と書き込みます (`examples/samples/turntable-spot/3d.json` をコピー)。ショットごとに 1 つのエントリ: `name`、`frames`、`fps`、`width`、`height`、`engine` (`eevee` はショットあたりの秒数、`cycles` は分)、`samples`、`seed`、`camera` {`preset`: `turntable` \| `orbit` \| `dolly` \| `static`、`radius`、`height`、`fov` (水平、度)、`from`、`to`}、`subject` {`kind`: `builtin` \| `primitive` \| `glb` \| `script`、`builtin`: `head` \| `bottle` \| `gem` \| `knot` \| `plush`、`detail` (ボクセル、64 ～ 512、デフォルト 256)、`primitive`: `cube` \| `sphere` \| `torus` \| `monkey` \| `cylinder`、`src`、`script`、`scale`、`rotation`（度）}、`look`、`sweep`、`bloom`、`dof`（上）、`material` {`base` #rrggbb, `metallic`, `roughness`, `emission`}, `light` {`preset`: `studio` \| `sunset` \| `hdri`、`hdri`、`strength`}、`background` (#rrggbb または `transparent`)、`shadowCatcher`。 16 進数の色は書かれたとおりに表示されます (標準ビュー変換)。プリミティブは幅 2 単位です。 glTF は 2 × `scale` に正規化されます。 `radius` と `fov` で被写体をフレームに収めます。半径 13 および fov 40 で、2.3 単位のトーラスがフレームの高さの約 58 % を占めます。
2. クイックルック: `npm run blender -- examples/samples/<slug>/3d.json --frames 0-1`、次に `public/assets/generated/<slug>/3d/<shot>/0000.png` を読み取ります。仕様を調整し、これを繰り返します（レンダラーのみが変更された場合は`--force`）。
3. フル レンダリング: `npm run blender -- examples/samples/<slug>/3d.json` (EEVEE 1080p: フレームあたり約 1 秒、150 フレームのヒーローを 2 ～ 3 分、速度の詳細は上記)。フォルダーは `manifest.json` (`frames`、`fps`、`width`、`height`、`specHash`、`blender`、`seconds`) になります。同じ仕様の 2 回目の実行ではスキップされます。
4. 再生します: `<Sequence from={at} layout="none"><ImageSequence src="/assets/generated/<slug>/3d/<shot>" frames={150} fps={30} /></Sequence>`。マニフェストから `frames` と `fps` を渡します。レンダリングではそれがフェッチされることはありません。最後を超えると、最後の画像が保持されます (`loop` ラップ)。透明なショットがフィルムの紙の色の上に合成されます。他のシーンと同様に、キットのモチーフやグリフのタイトルを周囲に配置します。
5. 編集の終了時間と朗読時間を選択します。 `<ImageSequence>` は最後のフレームの後に保持されます。 `<Turntable>` は回り続けます。 `<Freeze frame={hold - 1} active={frame >= hold}>` は目的の保留にのみ使用し、診断の競合があればステータスを変更せずに報告します。

決定論: ショットごとに 1 つの Blender プロセス、工場出荷時の設定、純粋な関数からフレームごとにカメラと被写体をキー設定、フレームごとに設定されたスイープ レベルとスキャン ライン スクロール、固定シードからのスキャッター、固定フィールドから構築された組み込みメッシュ、固定サンプルとシード、アダプティブ サンプリングなし、スタンプと PNG テキスト チャンクはオフになるため、同じ仕様で同じマシン上でバイト同一の PNG が得られ、サイクル ノイズ除去とモーション ブラーが含まれます (テストで証明されています)。 16 進数の背景ピクセルは `tests/three-d.test.tsx` によってアサートされます。

## CC0 モデルと HDRI {#cc0-models-and-hdris}

1. `examples/samples/<slug>/models.json`: `{"slug", "items": [{"name": "vase", "kind": "model" | "hdri" | "texture", "query": "ceramic vase", "id"?: "ceramic_vase_01", "resolution": "1k"}]}` と書きます。 Poly Haven には検索がありません。スクリプトは、すべてのクエリ単語を保持する最初のカタログ ID を選択し、次に名前/タグを選択します。必要なものがわかったら、`id` (アセットのページ URL の最後の部分) を入力します。
2. `npm run models -- examples/samples/<slug>/models.json` は `public/assets/generated/<slug>/models/vase/vase.gltf` (さらに `.bin` と `textures/` を書き込みます。Poly Haven は `.glb` を提供しません) または `models/<name>.hdr` を書き込み、仕様 (ID、作成者、CC0、すべてのファイルの URL、および md5) の隣の `models.lock.json` にピックを固定します。ファイルをコミットするのではなく、ロックをコミットします。オフラインまたは一致しない場合: 項目名を指定して 1 を終了します。
3. 使用方法: `<ThreeCanvas>` 内の `<Model src="/assets/generated/<slug>/models/vase/vase.gltf" scale={6} />` (`<StudioLights />` と `<Turntable speed={0.12}>` を含む)、または 3d.json 内で `"subject": {"kind": "glb", "src": "models/vase/vase.gltf"}` と `"light": {"preset": "hdri", "hdri": "models/sky.hdr"}` として使用します。

Poly Haven は CC0 であるため、クレジット ラインは必要ありません。 `CREDITS.md` は、別のライセンスがロックに入った場合にのみ表示されます。

## プロンプト.mdに何を入れるか {#what-to-put-in-promptmd}

- どのシーンが Blender ショット (ショット名、フレーム、エンジン、サンプル、かかった秒数) であり、どのシーンがライブ `<ThreeCanvas>` であるか。
- 使用されている Poly Haven ID とそれらが CC0 であること。ダウンロードが失敗した場合に取ったフォールバック (モデルの代わりにプリミティブ、はっきり言います)。
- レンダリング コマンドと調べたクイックルック フレーム。チェック フレームはすべての `<ImageSequence>` シーン内に配置される必要があります。
- 検証されていないもの (フル レンダリング、これ以外の GPU)。

## Blenderが無い場合 {#when-blender-is-absent}

`npm run blender`は`Blender not found: install Blender 4.2+ or set BLENDER_PATH`で止まります。次に:
- PNG がすでに存在する場合 (チームメイトがレンダリングした場合、または仕様が変更されていない場合)、何も必要ありません。レンダラはファイルを読み取るだけです。
- それ以外の場合は、ライブ ThreeCanvas、作成されたイラスト、またはライセンスされたアセットなど、ショットを提供できる利用可能な承認されたルートを選択します。使用する前に実際の代替品を検査してください。プリセットは自動的に等価になるわけではありません。元の仕様を保持し、置換と未解決のギャップを記録します。レンダリングされたモーション シーケンスとして静止画を表示しないでください。

## 小切手 {#checks}

`python3 scripts/assets/blender.py --self-check`、`python3 scripts/assets/models.py --self-check`、`npx tsx --test tests/three-d.test.tsx`、そして通常のコンタクトシート（`FRAMEFORGE_PORT=<port> npm run render -- <entry.tsx> <Id> <sheet.png> --frames …`）、`npx tsc --noEmit`、`npm test`、`npm run lint:video -- <entry.tsx>`。
