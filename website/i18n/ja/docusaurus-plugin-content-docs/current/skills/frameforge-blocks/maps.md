# マップブロック {#map-blocks}

`src/blocks/maps.tsx`のマップブロックの参照。 `import {MapOutline, RouteMap, Markers} from '@/blocks'` でインポートします。彼らは、`SKILL.md` (`frame`、`at`、`out`、`duration`、`fps`、`palette`、`fonts`、`size`、`stroke`、`radius`、 `x`、`y`、`width`、`height`、`id`);すべてのプロップの韓国語参照は `docs/reference/blocks-maps.md` で、`examples/samples/map-story/Spot.tsx` は 3 つすべてを使用します。

## 地図データ {#map-data}

`examples/samples/<slug>/geo.json` = `{"slug", "items": [{"name", "source": "natural-earth", "layer": "countries|land|coastline|lakes", "scale": "110m|50m", "filter"?: {"iso_a3": ["KOR"]}, "simplify"?: degrees}]}` を宣言し、`npm run geo -- examples/samples/<slug>/geo.json` を実行します。パブリック ドメインの Natural Earth GeoJSON を取得し、フィルタリングし、簡略化 (Douglas-Peucker) し、`public/assets/generated/<slug>/geo/<name>.geojson` を書き込み、`geo.lock.json` で URL、sha256、ライセンスを固定します。一致するロックはフェッチをスキップします。 1 つの国が枠を満たす場合は `50m` を使用し、世界観のみを表示する場合は `110m` を使用します。 `iso_a3` が `-99` であるいくつかの国については、`adm0_a3` でフィルターします。セルフチェック: `python3 scripts/assets/geo.py --self-check`。

## 共有マップの小道具 {#shared-map-props}

`src` (GeoJSON パス、`delayRender` で一度フェッチされる) または `data` (FeatureCollection。空のものはレイヤー化のためベースマップを描画しない)、`projection` `equirectangular` (デフォルト) または `mercator` (±85° で固定)、`fit` `'bounds'` (デフォルト) または `{center: [lon, lat], zoom}` (ズーム 1 = ボックス全体で 360°。カメラの移動のためにフレームごとにアニメーション化します)、`highlight` の値 `highlightKey` (デフォルト `iso_a3`)。デフォルト: `size` 38 (ラベル プレート)、`stroke` `size × 0.12`、ボックス `size × 40` x `size × 22`。

カラーはパレットからのみ取得されます: ランド `soft` (30 %)、アウトライン `soft`、ハイライト、ルート、ピン `accent`、プレート `ink` とテキスト `paper`。暗い野原で`{...palette, ink: palette.paper, paper: palette.ink}`を通過します。 `at` より前に非表示になり (`null` を返す)、`out` より前の 8 フレームにわたってフェードアウトします。

| ブロック | 自分の小道具 | モーション | いつ使用するか |
| --- | --- | --- | --- |
| `MapOutline` | `duration` 60, `draw?` | 輪郭は、埋め立て中に `duration × 0.7` を超えるパスの長さによってトレースされます。 `highlight` の機能は、`at + duration × 0.6` から `accent` を埋めます。プローブ`shape`/`progress` | 世界または地域に物語を置き、いくつかの国に光を当てます |
| `RouteMap` | `route: [lon, lat][]`, `stops?: {at, label}[]`, `lead` 20, `duration` 90 | ベースが `lead` 上に描画され、その後、点が大圏のルートを移動し、その後ろに線が描画されます。ドットが通過するたびに、各ストップとそのプレートがポップします。プローブ `shape`/`x` | 場所間の旅 |
| `Markers` | `points: {at, label, value?}[]`, `unit?`, `lead` 20 | ピンは 8 フレームのよろめきでポップします。値が設定されたポイントはアクセントバブルを成長させ、その面積が値に続き、そのプレート内で値がカウントアップされます。プローブ `card`/`scale` | それぞれに番号が付いたいくつかの場所 |

テストおよびカスタム シーン用の純粋なヘルパー: `project`、`bounds`、`fitBounds`、`fitCenter`、`toPixel`、`geoPath`、`greatCircle`。カタログ: `MAP_BLOCKS` (家族 `map`、`sample: 'map-story'`) フィード `CATALOG`。

## サンプルのレイヤーパターン {#layering-pattern-from-the-sample}

1 つの `camera(frame)` は、すべてのマップ ブロックが取得する `fit` を返すため、すべてのレイヤーが整列します。1 つの世界 `MapOutline` は映画全体にわたって残り、同じスケールのフィルター処理されたコピー上の 2 つ目の `MapOutline` は、ズームが着地した後に国を照らし (ジオメトリが同一で、輪郭が戻ります)、`RouteMap` と `Markers` は空の領域を取得します。 `data` なので、2 番目の基本マップは描画されません。対数スケールでズームを補間し、中心をズームの前に移動し、フィルムごとに 1 つの投影を維持し、近くのポイントのプレートを離して保ちます (プレートはポイントの右側に配置されます)。テスト: `npx tsx --test tests/blocks-maps.test.tsx`。
