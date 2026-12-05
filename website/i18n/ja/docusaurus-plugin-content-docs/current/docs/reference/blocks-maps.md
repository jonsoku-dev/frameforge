# マップブロック {#지도-블록}

`src/blocks/maps.tsx`のブロックリファレンスです。 `import {MapOutline, RouteMap, Markers} from '@/blocks'`にインポートする純粋なフレーム関数コンポーネントで、地図データは`npm run geo`が受け取ったNatural Earth GeoJSONです。背景地図画像（タイル、衛星写真）は使用せず、パレット色の線と面でのみ描画します。書く例は`examples/samples/map-story/Spot.tsx`（コンポジション`MapStory`）です。

## 地図データの取得 {#지도-데이터-받기}

作品フォルダに`geo.json`を置きます。

```json
{
  "slug": "map-story",
  "items": [
    {"name": "world", "source": "natural-earth", "layer": "countries", "scale": "50m", "simplify": 0.03},
    {"name": "korea", "source": "natural-earth", "layer": "countries", "scale": "50m", "filter": {"iso_a3": ["KOR"]}, "simplify": 0.01}
  ]
}
```

| フィールド | 意味 |
| --- | --- |
| `name` | 出力ファイル名。小文字、数字、`-` |
| `source` | `natural-earth`のみ |
| `layer` | `countries`, `land`, `coastline`, `lakes` |
| `scale` | `110m`（軽さ、世界全体用）または`50m`（国一つを画面いっぱいに満たすとき） |
| `filter` | 選択。 `{"<속성>": [값...]}`。属性名は大文字と小文字を区別しません。フランス・ノルウェーなどいくつかの国は`iso_a3`が`-99`なので`adm0_a3`に分ける |
| `simplify` | 選択。 Douglas - Peucker許容誤差（度）。 50mの世界は0.03なら1MB前後だ |

```sh
npm run geo -- examples/samples/<slug>/geo.json          # 받기. 잠금이 맞고 파일이 있으면 건너뜀
npm run geo -- examples/samples/<slug>/geo.json --force  # 다시 받기
python3 scripts/assets/geo.py --self-check               # 로컬 HTTP 서버로 자체 검사
```

結果は `public/assets/generated/<slug>/geo/<name>.geojson`（gitignoreターゲット）に書き込んで、同じフォルダの `geo.lock.json`にURL、受信したファイルのsha256、ライセンス（public domain、Natural Earth）、地形数を固定します。属性は `name`, `name_long`, `name_ko`, `iso_a3`, `adm0_a3`, `iso_a2`, `continent`, `subregion`, `featurecla`, `scalerank`と `filter`に書いた鍵だけが小文字で残ります。ネットワークがない場合 `cannot reach ...`で、ないレイヤーやスケールは検証エラーで終わり、終了コードは 1 です。オリジナルは <https://github.com/nvkelso/natural-earth-vector> の `geojson/ne_<scale>_<layer>.geojson`です（`NATURAL_EARTH_BASE`に置き換えることができます）。

## 共通契約 {#공통-계약}

ブロック共通契約（`frame`, `at`, `out`, `duration`, `fps`, `palette`, `fonts`, `size`, `stroke`, `radius`, `x`, `y`, `width`, `height`, `id`）に地図用のpropが加わります。

| 小道具 | 意味 |
| --- | --- |
| `src` | GeoJSONパス（`/assets/generated/<slug>/geo/<name>.geojson`）。初めて受け取り、これまでレンダーを捕まえる(`delayRender`)。ファイルがない場合は、`npm run geo`をするようにエラーを出します。 |
| `data` | 選択。 FeatureCollectionを直接与えます。与えれば`src`を受けない。空のコレクションを与えると、背景もなくパスやピンだけを描く |
| `projection` | `equirectangular`（基本）または`mercator`（緯度±85°でトリミング） |
| `fit` | `'bounds'`（基本、データ全体をボックスに合わせる）または`{center: [경도, 위도], zoom}`（zoom 1の場合、硬度360°がボックスの幅）。フレームごとに変えてもいいので、カメラの動きはこの値を動かす |
| `highlight` | 選択。強調する地形の属性値のリスト |
| `highlightKey` | 基本`iso_a3` |
| `size` | ラベルプレート文字サイズ。基本38（短辺3.5％下限） |
| `stroke` | 国境線の太さ。基本`size × 0.12` |
| `width`, `height` | マップボックス。基本`size × 40`、`size × 22` |

色はパレットからのみ出てきます。土地は`soft`30％、国境線は`soft`、強調とパスとピンは`accent`、ラベル版は`ink`の背景に`paper`文字です。暗い海の上に置くときは`{...palette, ink: palette.paper, paper: palette.ink}`をめくります。地図線は`<svg>`が自ら切り、ラベルはその横のHTMLなので、文字切り捨て検査にかかりません。 `at`前と`out`の後ろは`null`で、`out`直前8フレームの間透明になります。

純粋な関数もエクスポートします。 `project([lon, lat], projection)`、`bounds(data)`、`fitBounds(box, W, H, projection, pad)`、`fitCenter(center, zoom, W, H, projection)`、`toPixel(p, view)`、`geoPath(geometry, view)`、`greatCircle(route)`。硬度が180°を超えて跳ね返るフック（110mのフィジー）は、新しいサブパスで始まり、画面を横切る線をブロックします。

## 地図概要 {#mapoutline}

国境線が長さに沿って描かれ（`duration × 0.7`）、土地が一緒に埋められ、`highlight`地形は線が下がった後（`at + duration × 0.6`から）`accent`で満たされます。 `MotionProbe`ファミリー`shape`、axis`progress`。

| 小道具 | 意味 |
| --- | --- |
| `duration` | 基本60 |
| `draw` | 選択。 0..1.主な場合は、描画と塗りつぶしをこの値に固定します |

```tsx
<MapOutline frame={frame} at={0} duration={80} palette={night} fonts={fonts} src="/assets/generated/map-story/geo/world.geojson"
  projection="mercator" fit={{center: [12, 14], zoom: 1}} width={1920} height={1080} x={0} y={0} stroke={2.5} />
```

強調をズームした後に与えるには、強調する国だけがろ過した2番目の項目（同じ縮尺と単純化）を同じ`fit`で遅く重ねます。幾何学が同じで、線がそのまま再描画されます。

## ルートマップ {#routemap}

背景マップが`lead`（基本20）フレームの間に描かれた後、ドットが大権経路に沿って`duration`（基本90）の間移動し、線がその後に沿って描かれます。経由地は点が過ぎると円とラベル板が飛び出します。 `MotionProbe`ファミリー`shape`、axis`x`。

| 小道具 | 意味 |
| --- | --- |
| `route` | `[경도, 위도][]`。区間ごとに約2°ずつ大圏上の点に分ける |
| `stops` | 選択。 `{at: [경도, 위도], label}[]` |
| `lead` | 基本20 |
| `duration` | 基本90 |

```tsx
<RouteMap frame={frame} at={240} out={364} lead={10} duration={95} palette={night} fonts={fonts} size={48} data={{type: 'FeatureCollection', features: []}}
  projection="mercator" fit={fit} width={1920} height={1080} x={0} y={0}
  route={[[126.98, 37.57], [129.08, 35.18], [126.53, 33.5]]} stops={[{at: [126.98, 37.57], label: '서울 · 09:00'}, {at: [129.08, 35.18], label: '부산 · 13:00'}]} />
```

## マーカー {#markers}

背景が描かれた後、ピンが8フレーム時差で飛び出し、`value`のある点は値の面積に比例する`accent`泡が成長し、ラベル板に値が数え上がります。 `MotionProbe`ファミリー`card`、axis`scale`。

| 小道具 | 意味 |
| --- | --- |
| `points` | `{at: [경도, 위도], label, value?}[]` |
| `unit` | 選択。値の後の単位（`건`） |
| `lead` | 基本20 |

```tsx
<Markers frame={frame} at={360} lead={6} palette={night} fonts={fonts} size={48} unit="건" data={{type: 'FeatureCollection', features: []}}
  projection="mercator" fit={fit} width={1920} height={1080} x={0} y={0}
  points={[{at: [126.98, 37.57], label: '서울', value: 1240}, {at: [129.08, 35.18], label: '부산', value: 860}]} />
```

ラベルプレートは点の右側に置かれます。同じ緯度に近い 2 点はプレートが重なっているため、ポイント間をプレート幅以上に浮かせたり、1 つを引いたりします。

## 上書き {#겹쳐-쓰기}

`examples/samples/map-story`は、カメラ関数1つが返した`fit`をすべてのマップブロックに渡します。世界レイヤー一つが最初から最後まで残り、その上に強調レイヤー、パス、ピンが同じ`fit`と空の`data`で重なっていつも噛み合います。ズームは対数スケールで補間し、中心を最初に移動し、目標が画面の外に揺れないようにします。一つの作品の中で、投影法は一つだけ書く。

## 検査 {#검사}

ブロック単位テストは`npx tsx --test tests/blocks-maps.test.tsx`（投影、フィット、パス文字列、大権、ブロックの登場・定着・結晶性、カタログ、`geo.py --self-check`）です。作品の検査は他のブロックと同じです（コンタクトシート、`npx tsc --noEmit`、`npm run lint:video`、フルレンダー、`node bin/frameforge.mjs check`）。
