# データ・コード・ダイアグラムブロック {#데이터코드다이어그램-블록}

`src/blocks/charts.tsx`、`src/blocks/code.tsx`、`src/blocks/diagrams.tsx`のブロックリファレンスです。すべて`import {BarChart} from '@/blocks'`にインポートする純粋なフレーム関数コンポーネントです。文字・字幕・カードブロックは同じフォルダの別のファイルにあり、全リストは`CATALOG`（`src/blocks/catalog.ts`）にあります。書く例は`examples/samples/data-reel/Spot.tsx`です。

## 共通契約 {#공통-계약}

| 小道具 | 意味 |
| --- | --- |
| `frame` | シーンが引き渡す現在のフレーム。ブロックは`useCurrentFrame()`を歌わない |
| `at` | 開始フレーム（絶対値）。その前には何も描かない(`null`) |
| `out` | 選択。このフレームから消える。直前8フレームの間透明になる |
| `duration` | 選択。メインアニメーションの長さ（フレーム）。ブロックごとにデフォルト値が異なる（下表） |
| `fps` | 基本30.春計算にのみ書く |
| `palette` | `{ink, paper, accent, soft}`。色はこのネットとその混合物からだけ出てくる |
| `fonts` | `{display, ui}`。 `googleFont()`が返したフォントファミリー文字列。数字は`display`、ラベルは`ui`。 `CodeBlock`は`mono`をもっと受け取る |
| `size` | 基準px。短辺の３．５％（１０８０基準３８）が下限であり、ラベル文字サイズとなる。基本38 |
| `stroke` | 線の太さ。基本`size × 1.5/3.5`（38なら16.3）。軸・接続線・チェックがすべてこの太さ |
| `radius` | コーナー半径1つ。基本`size × 0.4` |
| `x`, `y`, `width`, `height` | 親の中の絶対位置とサイズ（px）。ブロックは`position: absolute`ボックスです |
| `id` | 選択。 `MotionProbe`キー。基本`<block>-<at>`。同じ`at`に同じブロックを置くと指定する |
| `example` | チャートのみ。基本`true`、右上にサンプルタグ錠剤を貼り付ける。文字は`lang`またはチャートラベルの文字体系で、Sample、サンプル、例の1つであり、文字列を与えればその文字である。作品で一度だけオンにするか、脚注1つに代わる |
| `lang` | チャートのみ。 `'en' \| 'ja' \| 'ko'`。タグ文字の言語 |

すべての動きは`frameforge`の`interpolate`、`spring`、`Easing`から出て、線は`evolvePath`で長さに沿って描かれます。文字は`<svg>`外のHTMLに置き、文字切り捨て検査がかからないようにし、数字は`tabular-nums`です。棒・経路は`MotionProbe`family`shape`、パネル・行は`card`と報告するので`<MotionSound families={['shape', 'card']}>`が音を受けます。

## チャート (`charts.tsx`) {#차트-chartstsx}

### 棒グラフ {#barchart}

バーがベースラインで視差を置いて成長し、値ラベルが一緒に上がって数えられ、目標線はバーが下がって左から描かれます。目標線がある場合は、右側に`size × 4`だけラベルの位置を空にします。

| 小道具 | 意味 |
| --- | --- |
| `data` | `{label, value}[]` |
| `max` | 選択。軸の最大値。基本は最大値（目標含む）の1.1倍 |
| `target` | 選択。目標線の値。ラベル `목표 N` |
| `unit` | 選択。数字の後の単位（`만`、`%`） |
| `duration` | 基本60 |

```tsx
<BarChart frame={frame} at={70} out={150} palette={palette} fonts={fonts} size={43} x={160} y={240} width={1600} height={760}
  data={[{label: '1월', value: 42}, {label: '2월', value: 51}]} target={60} unit="만" />
```

### 折れ線グラフ {#linechart}

軸が最初に描かれ、線が長さに沿って描かれ、前髪に点が走ります。綿は、線が半分になったときに透明度0.18と浮かび上がります。 y軸には`min`・`max`目盛り、x軸には点ごとにラベル、前髪の上には最後の値が数えて上がります。

| 小道具 | 意味 |
| --- | --- |
| `data` | `{label, value}[]` |
| `max`, `min` | 選択。デフォルトの最大値×1.1、0 |
| `area` | 基本`true` |
| `unit` | 選択 |
| `duration` | 基本60 |

### 棒グラフレース {#barchartrace}

スナップショット間でランクが変わります。各バーのyは2つの隣接するスナップショットのランク間を、幅は値間をイージングで補間し、ラベルが一緒に移動します。 `duration`全体をスナップショット数−1で割って書き込みます。右下に現在のスナップショットラベルが大きいです。

| 小道具 | 意味 |
| --- | --- |
| `snapshots` | `{label, values: {이름: 값}}[]` |
| `top` | 選択。表示する行数 |
| `unit` | 選択 |
| `duration` | 基本90 |

```tsx
<BarChartRace frame={frame} at={235} duration={96} palette={palette} fonts={fonts} size={43} x={160} y={240} width={1600} height={760}
  snapshots={[{label: '1월', values: {식비: 38, 교통: 22}}, {label: '2월', values: {식비: 41, 교통: 20}}]} unit="만" />
```

### ドーナツ {#donut}

`makePie`で作った輪が値まで書いて中央の数字が数えます。 `label`は数字の下に続きます。

| 小道具 | 意味 |
| --- | --- |
| `value`, `max` | 値と最大値（デフォルト100） |
| `unit` | 基本`%` |
| `label` | 選択 |
| `thickness` | リングの厚さ。基本`size × 0.8` |
| `duration` | 基本45 |

### ヒートマップ {#heatmap}

格子の区切りが行優先（`rows`）またはシード順（`seeded`、`random(seed-k)`）で飛び出して、区間の透明度が値÷最小値です。行・列ラベルは選択です。

| 小道具 | 意味 |
| --- | --- |
| `rows` | `number[][]` |
| `rowLabels`, `colLabels` | 選択 |
| `order` | `'rows'`（基本）または`'seeded'` |
| `seed` | 基本`'heatmap'` |
| `max` | 選択 |
| `duration` | 基本60（カンは前の75％にわたって出てくる） |

### スパークライン {#sparkline}

カードの中に入れる小さな線。軸もラベルもなく線だけ描かれ、最後に点が走ります。デフォルトサイズ`size × 8 × size × 2`。

| 小道具 | 意味 |
| --- | --- |
| `data` | `number[]` |
| `dot` | 基本`true` |
| `duration` | 基本30 |

## コード(`code.tsx`) {#코드-codetsx}

### コードブロック {#codeblock}

インクカラーパネルの上のコード。小さな正規表現トークナイザー（`tokenize(code, lang)`もexport）がキーワード・文字列・数字・注釈・句読点・識別子を分け、キーワードは`accent`、文字列と数字は`accent`を`paper`・`soft`と混ぜた2つのティント、注釈はフォントは`fonts.mono`、なければ`googleFont('JetBrains Mono')`。列の高さ`size × 1.5`、内側の余白`size × 0.8`なので、高さは`줄 수 × 1.5 × size + 1.6 × size`以上でなければなりません。長い行は切れません（`scroll`だけ窓を切って`data-clip="allow"`を回します）。

| 小道具 | 意味 |
| --- | --- |
| `code` | ソース文字列 |
| `lang` | `'ts' \| 'js' \| 'python' \| 'json' \| 'bash' \| 'plain'`。基本`plain` |
| `mode` | `typing`：文字が`charsPerFrame`ずつ現れ、カラットがちらつき終わると消える。 `highlight`: `highlight: [from, to]`(1から) 行に accent バーが上から倒れ、残りは 0.3 に暗くなる。 `diff`: `+`/`-`で始まる行が左・右から押されてきて`ink`に緑・赤を混ぜたティントを削る。 `scroll`：`lines`列の高さの窓が`scrollTo`行まで`duration`（基本45）の間下がる |
| `charsPerFrame` | 基本2. `duration`を与えると全長÷duration |
| `lineNumbers` | 基本`true` |

```tsx
<CodeBlock frame={frame} at={445} out={525} palette={palette} fonts={{...fonts, mono}} size={38} x={160} y={300} width={1600} height={620}
  code={source} lang="ts" mode="typing" charsPerFrame={5} />
```

## 図(`diagrams.tsx`) {#다이어그램-diagramstsx}

### フローチャート {#flowchart}

ノードは丸みを帯びた四角形（`soft`塗りつぶし）または丸薬（`accent`塗りつぶし）で、時差を付けてスプリングで飛び出します。接続線は、両端のノードが下がった後、線と矢印が1つの経路で描かれます。

| 小道具 | 意味 |
| --- | --- |
| `nodes` | `{id, label, shape?: 'rect' \| 'pill'}[]` |
| `edges` | 選択。 `[from, to][]`。基本は順番につながる |
| `direction` | `'row'`（基本）または`'column'` |

### プロセスステップ {#processsteps}

一行上に番号円が立って、塗りつぶし線が現在のステップまで走り、近いステップが1.3倍に大きくなります。 `active`がない場合は、`duration`（デ​​フォルト60）の間、すべてのステップが順番に進みます。

| 小道具 | 意味 |
| --- | --- |
| `steps` | `string[]` |
| `active` | 選択。 0からカウントする現在のステップ |

### タイムライン {#timeline}

横置きの上に日付が押されたマイルストーンが立ってラベルが上・下に交互につきます。マーカーが`duration`（基本60）の間、最初から最後まで移動し、過ぎたマイルストーンが飛び出します。

| 小道具 | 意味 |
| --- | --- |
| `items` | `{date, label}[]` |

### 比較する {#compare}

2列の表。行が同じ拍子に上がり（6フレーム時差）、`boolean`の欄は行が下がった後、チェック（accent）やはさみ（ink）が描かれ、文字列の欄は文字で撮られます。偶数行に`soft`ストライプが敷かれています。

| 小道具 | 意味 |
| --- | --- |
| `columns` | `[string, string]` |
| `rows` | `{label, a: boolean \| string, b: boolean \| string}[]` |

## カタログ {#카탈로그}

`CHART_BLOCKS`, `CODE_BLOCKS`, `DIAGRAM_BLOCKS`秋 `BlockEntry[]`(`id`, `title`, `family`, `props`, `when`, `sample: 'data-reel'`）としてエクスポートされます `CATALOG`にまとめられます。 `tests/blocks-data.test.tsx`がidの重複とエクスポートの欠落をキャッチします。

## 既知の制限 {#알려진-한계}

- バーの値が目標線の直下（1文字の高さ内）の場合、値ラベルは目標線と重なります。データを選ぶか、`max`を育てて間隔を広げる。
- `CodeBlock`は行を折らない。横60文字以上であれば`size`を38に下げるか`width`を育てる。
- ブロックは磁気ボックスだけを切らない。ラベルが箱の外に少し出ることができるので、箱をセーフエリアの内側に置く。
