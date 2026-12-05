# データ、コード、図のブロック {#data-code-and-diagram-blocks}

`src/blocks/{charts,code,diagrams}.tsx` のチャート、コード、図ブロックのリファレンス。 `import {BarChart} from '@/blocks'` でインポートします。彼らは、`SKILL.md` (`frame`、`at`、`out`、`duration`、`fps`、`palette`、`fonts`、`size`、`stroke`、`radius`、 `x`、`y`、`width`、`height`、`id`);すべてのプロパティの韓国語参照は `docs/reference/blocks-data.md` で、`examples/samples/data-reel/Spot.tsx` はそれらすべてを使用します。

これらのブロックはすでにルールを保持しているため、次のことを行う必要はありません: `at` の前に非表示 (`null` が返される)、`interpolate`/`spring`/`Easing` のすべてのモーション、1 つの `stroke` (デフォルト `size × 1.5/3.5`) と 1 つの `radius` (デフォルト) の `evolvePath` で描かれた線`size × 0.4`)、表形式の数字、`size` のラベル (`size` を短辺の 3.5% 以上、1080 で 38 ピクセルにする)、クリッピング ボックスの外側のテキスト、`MotionProbe` バーとパスの場合はファミリー `shape`、パネルと行の場合は `card` のレポート。チャートにはデフォルトで 예시 錠剤が含まれています (`example={false}` でオフになります)。実在の人物は禁止されているので、韓国映画では引き続き使用してください。

| ブロック | 独自の小道具 (契約外) | モーション | いつ使用するか |
| --- | --- | --- | --- |
| `BarChart` | `data: {label, value}[]`, `max?`, `target?`, `unit?`, `duration` 60 | バーはベースラインからずらしながら成長し、カウンターはカウントアップし、バーが着地した後にターゲット ラインが横に描画され、ラベル列が右側に維持されます。 | いくつかのカテゴリまたは月を比較します。カウンタにより値を高速に読み取ることができます |
| `LineChart` | `data: {label, value}[]`、`max?`、`min?` 0、`area?` 真、`unit?`、`duration` 60 | 最初に軸が描画され、先頭のドットで長さに応じて線が描画され、領域がフェードインし、最後の値がドットの上にカウントアップされます。 | 時間の経過に伴う傾向を示します。描画線は最後の値に目を運びます |
| `BarChartRace` | `snapshots: {label, values: Record<string, number>}[]`, `top?`, `unit?`, `duration` 90 | 隣接するスナップショット間でランクと幅が補間され、ラベルがそれに沿って移動し、スナップショットのラベルが中間点で切り替わります。 | スナップショット間で変化するランキング (月、ラウンド、バージョン) |
| `Donut` | `value`, `max?` 100, `unit?` '%', `label?`, `thickness?` `size × 0.8`, `duration` 45 | `makePie` リングが値までスイープし、中心の数字がカウントアップし、ラベルが続きます | 全ビートに値する 1 つのシェアまたは完了率 |
| `Heatmap` | `rows: number[][]`、`rowLabels?`、`colLabels?`、`order?` 「行」または「シード」、`seed?`、`max?`、`duration` 60 | セルは行優先またはシード順 (`random(seed-k)`) でポップされ、アルファは値 ÷ 最大値に従います。 | 数値よりもパターンが重要な 2 軸の密度 |
| `Sparkline` | `data: number[]`、`dot?` true、デフォルトボックス `size × 8` by `size × 2`、`duration` 30 | 線が引き込まれ、点が端に乗ります。軸もラベルもありません | カード内または数字の横の小さな傾向 |
| `CodeBlock` | `code`、`lang?` ts/js/python/json/bash/plain、`mode?` タイピング/ハイライト/差分/スクロール、`highlight?: [from, to]`、`charsPerFrame?` 2、`scrollTo?`、`lines?`、`lineNumbers?` true、`fonts.mono?` | インクパネルが上がります。入力するとキャレット付きの文字が表示され、ハイライトすると行上のアクセント バーがスイープされ、残りが 0.3 に減光されます。差分は`ink` から緑/赤の色合いを混ぜ合わせて +/- 行をスライドさせます。スクロールすると、`lines` の高さのウィンドウ (`data-clip="allow"` とマーク) が `scrollTo` に移動します。 | ソースを表示: 入力する、行にスポットライトを当てる、差分を表示する、または行までスクロールします。身長 ≥ `lines × 1.5 × size + 1.6 × size`;行が折り返されていない |
| `Flowchart` | `nodes: {id, label, shape?: 'rect' or 'pill'}[]`、`edges?: [from, to][]` (デフォルトはチェーン)、`direction?` '行' または '列' | ノードはよろめきながらポップします。各コネクタとその矢印は、両端が着地した後に 1 つのパスとして描画されます | 2 ～ 6 つの名前付きステップからなるパイプラインまたは意思決定パス |
| `ProcessSteps` | `steps: string[]`、`active?` (0 ベース)、`duration` 60 | フィルはトラックに沿ってアクティブなステップまで実行され、最も近いステップは 1.3 倍にスケールアップします。 `active` がなければビートはすべてのステップを通過します | 番号付きのステップでのオンボーディングまたは仕組み |
| `Timeline` | `items: {date, label}[]`, `duration` 60 | マーカーがルールを通過し、通過するとマイルストーンが出現し、ラベルが上下に交互に表示されます | 1 つの水平ルール上の日付付きマイルストーン |
| `Compare` | `columns: [string, string]`、`rows: {label, a, b}[]`、`boolean` または `string` セル | 行は同期して上昇し (6 フレーム スタッガー)、行が着地するとチェック (アクセント) と十字 (インク) が描画され、文字列が印刷されます。 | 同じ行に対する 2 つのプランまたはオプション |

カタログ: `CHART_BLOCKS`、`CODE_BLOCKS`、`DIAGRAM_BLOCKS` (`BlockEntry[]` と `id`、`title`、`family`、`props`、`when`、`sample: 'data-reel'`) フィード`CATALOG`。トークナイザーは、テストおよびカスタム レンダリング用に `tokenize(code, lang)` としてエクスポートされます。

サンプルからの配置パターン: ソフト フィールド上のフィルムごとに 1 枚の紙ステージ カード (1920 × 1080 の `x: 160, y: 240, width: 1600, height: 760` のブロック、5% の安全領域内。カードのマージンは `frame-check` のすべてのフレームに見出しサイズのバンドを維持します)、その上に 108 ピクセルの見出し、各ブロック `at` シーン開始 + 4 および `out` 次のシーン開始で、ブロックは最後の 8 フレームにわたってフェードし、次の見出しがその場で浮かび上がります。
