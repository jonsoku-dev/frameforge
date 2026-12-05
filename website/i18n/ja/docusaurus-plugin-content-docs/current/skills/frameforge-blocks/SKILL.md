---
name: frameforge-blocks
description: "準備ができているモーション グラフィック ブロック (タイトル、ローワー サード、カウンター、カード、ティッカー、チェックリスト、キネティック タイプ、チャート、コード、ダイアグラム) を、手書きするのではなく、Frameforge カタログから src/block に選択して配置します。映画にタイトル、名刺、番号、トースト、チャット、ティッカー、チャート、または図表が必要な場合、または映画がアマチュアに見え、そのテキストとカードをカタログ ブロックに置き換える必要がある場合に使用します。"
---

# Frameforge ブロック {#frameforge-blocks}

`src/blocks/` は、リポジトリのバー (サイズ、マスク、プローブ、出口) をすでに満たしているフレーム関数 React コンポーネントを保持します。タイトル、ローワーサード、カウンター、カード、ティッカーを手書きする前にカタログを検索してください。これらの手描きバージョンは、映画がアマチュアに見える最初の要素です。このスキルは、テキスト、ローワー サード、カード ファミリをカバーします。チャート、コード、ダイアグラム ファミリはこのファイルの隣の [data.md](data.md) にリストされ、マップ ファミリ (Natural Earth データの世界の輪郭、ルート、マーカー) は [maps.md](maps.md) にリストされます。

```tsx
import {GlyphRise, LowerThird, StatCard} from '@/blocks';
```

韓国語の小道具とスニペット全体: `docs/reference/blocks-text.md`。使用中のすべてのブロック: `examples/samples/blocks-reel/Spot.tsx` (構成 `BlocksReel`)。

## 選び方 {#how-to-pick}

1. 仕事の名前を 1 つのフレーズで指定します (見出し、発言者、1 つの番号、製品の瞬間、リスト、多数の項目のストリップ)。表の「いつ使用するか」列で見つけてください。
2. シーンにブロックの他にフレームを埋めるオブジェクトがあることを確認してください。ローワーサード、トースト、カウンターはオーバーレイです。背景に単独で表示されたフレームは、薄くて密集したチェックに合格しません。
3. 適合するブロックがない場合は、`examples/samples/explainer-patterns/Spot.tsx` のモチーフ キット (`@/assets`) または説明パターン (`Glyphs`、`Screen`、`Callout`) を使用してください。決してアイコン ライブラリやフェードインする 1 回限りのアニメーションを使用しないでください。

## プロップ契約 {#the-prop-contract}

すべてのブロックは同じプロップを使用するため、シーンではいずれのプロップも同じ方法で配置できます。

| 小道具 | 意味 |
| --- | --- |
| `frame` | シーンによって渡された現在のフレーム (ルートに 1 回 `useCurrentFrame()`) |
| `at` | エントリが開始される絶対フレーム。その前にブロックは `visibility: hidden` をレンダリングし、アンマウントされることはありません |
| `out` または `duration` | 終了が始まる絶対フレーム、または `at` 以降のフレーム。どちらも永久に保持されるという意味ではありません。出口は同じ軸上の入口を反転します |
| `fps` | デフォルト 30 |
| `palette` | `{ink, paper, accent, soft}`;インクシーンパス`{...palette, ink: palette.paper, paper: palette.ink}`、アクセントシーン`{...palette, accent: palette.ink}` |
| `fonts` | `{display, ui}` `googleFont()` のフォントファミリー文字列 |
| `size` | ブロックのメイン フォント サイズ (ピクセル単位)。呼び出し側によって短辺から導出されます。二次テキストは 0.7 倍 (トースト本文と時間、スレッドのイニシャル 0.8 倍) なので、二次テキストのあるブロックの場合は短辺の 5 % 以上、見出しブロックの場合は 10 % 以上を渡します (`docs/samples/rules.md` 最小値: ラベル ≥ 3.5 %、見出し ≥ 10 %) |
| `x`, `y` | ピクセルの配置;それらがない場合、`align` (`left`、`center`、`right`) はブロックを 5 % の安全領域内に垂直方向の中央に配置します。下 3 分の 1 とティッカーはデフォルトで下位 8 % に設定されます |
| `id` | モーションプローブ キー、デフォルト `<block>-<at>`; 1 つのブロックの 2 つのインスタンスが同じフレームで開始するときに設定します。 |

すべてのモーションは `interpolate`、`spring`、または `frame` の `Easing` です。各ブロックは 1 つの `<MotionProbe>` (テキスト ブロックのファミリー `text`、ローワー サードとカードの `card`) を報告するため、ルートで `<MotionSound role="move|land|appear" families={['card', 'text']} />` を宣言すると、映画に派生サウンドが与えられます。グリフ マスクはテンプレート (`0.1em` 上部、`0.06em` 側の許容値) に従っているため、テキスト クリップ ガードは通過します。ティッカーには`data-clip="allow"`が表示されます。

独自のシーン コード用に `@/blocks` からエクスポートされたヘルパー: `blockRise(frame, from, dur, easing?)`、`blockSettle(frame, at, dur, fps, settle)`、`blockPhase(props, enter, exit)`、`blockPlace(props, hidden)`、`blockMask`。

## カタログ: テキスト、ローワー サード、カード、キネティック タイプ {#catalogue-text-lower-thirds-cards-kinetic-type}

| ID | ブロック | 家族 | 自分の小道具 | いつ使用しますか |
| --- | --- | --- | --- | --- |
| `glyph-rise` | `GlyphRise` | テキスト | `text`, `stagger=1`, `rise=8`, `by='word'\|'glyph'`, `color`, `weight` | 見出しまたは名前。各単語は 1 つの単位 (フレームごとに単語全体) としてマスクから出てきて、出口でそれらが削除されます。 |
| `word-cascade` | `WordCascade` | テキスト | `lines[]`, `stagger=4`, `color`, `weight` | 2行または3行のコピー。言葉は下から落ちてくる、重い言葉は後から遅くなる |
| `zoom-swap` | `ZoomSwap` | テキスト | `words[]`, `hold=36`, `swap=16` | 1 スロット サイクリングの代替手段。ぼやけによる Z 軸の交換、2 つを読み取ることはできません |
| `typewriter` | `Typewriter` | テキスト | `text`, `speed=4`, `blink=15`, `by='word'\|'glyph'` | ブロックキャレットの後ろに単語ごとに書かれる文。出口がそれを削除します |
| `highlight-sweep` | `HighlightSweep` | テキスト | `before`, `word`, `after`, `delay=12`, `sweep=14` | 一言強調してください。アクセントバーが後ろに伸びて紙をめくります |
| `counter` | `Counter` | テキスト | `to`, `from=0`, `decimals`, `prefix`, `unit`, `count=40`, `example`, `lang` | 表形式の数字でカウントアップする数値と映画の言語のサンプルデータタグ |
| `lower-third` | `LowerThird` | lower-third | `variant` (`clean-bar`, `bold-block`, `kicker-name`, `soft-pill`, `mask-reveal`, `side-rule`), `name`, `role`, `side`, `enter=16`, `exit=12` | 画面上、走行シーンの上、安全領域の下隅に誰が、または何がいるのか |
| `stat-card` | `StatCard` | カード | `value`, `label`, `unit`, `prefix`, `decimals`, `example=true`, `width`, `height` | インク オフセット ブロックを備えたカード上で重要な 1 つの数字。 2 つを並べて比較する |
| `notification-card` | `NotificationCard` | カード | `icon` (`@/assets` のキットコンポーネント)、`title`、`body`、`time`、`from=top｜right`、`width` | スライドイン、ホールド、スライドアウトする OS に依存しないトーストとしての製品モーメント |
| `message-thread` | `MessageThread` | カード | `messages[{side, name, text}]`, `step=24`, `typing=10`, `width` | 各返信の前に入力ビートを伴う短い会話 |
| `ticker` | `Ticker` | カード | `items[]`, `speed=4`, `cell`, `height` | 描かれた点で区切られた、終わりなくスクロールする多数の短い項目 |
| `checklist` | `Checklist` | カード | `items[]`, `stagger=14`, `draw=12` | 描かれたチェック パスで区切られた 3 ～ 5 つのステップ |
| `logo-outro` | `LogoOutro` | カード | `brand`, `tagline`, `color` | 最後のシーン: 名前、アクセント規則、キャッチフレーズ、まだ保持されている |
| `word-beat` | `WordBeat` | 運動学的な | `words[]`, `size`, `beat=15`, `fields[]`, `punctuation` | 文は 1 拍につき 1 単語。各ビートがフレーム全体を次のフラットなカラーフィールドに切り取り、単語をパンチインします。 |
| `thread` | `Thread` | 運動学的な | `points[[x,y]]`, `loops[]`, `curl`, `draw=45`, `words[{text,x,y,size}]`, `stroke`, `color` | 思考し、接続し、フォローする: 線が言葉の下と言葉を通り抜け、丸まってループになり、頭が到着すると言葉が浮き上がります。 |
| `text-field` | `TextField` | 運動学的な | `rows=24`, `corpus[]`, `speed`, `background`, `beat`, `children` | 読書、知識、ボリューム: ヒーロー行の後ろに密な小さなテキストがスクロールします (行は画像であり、監査では無視されます) |
| `whip-pan` | `WhipPan` | 運動学的な | `from`, `to`, `dur=8`, `direction`, `smear=0.2` | 1 軸モーション ブラーを備えたカメラ ウィップとしてのカラー フィールドまたはシーン間のカットであり、フラットまたは完全にブラーされたフレームではありません。 |
| `bauhaus-mosaic` | `BauhausMosaic` | 運動学的な | `colours[]`, `cols=16`, `beat=15`, `wave`, `flip`, `seed` | 幾何学的なビート: ビートごとに波状に反転する、フレームを埋めるバウハウス タイル グリッド |
| `toggle` | `Toggle` | 運動学的な | `on`, `size`, `x`, `y`, `align`, `offColour` | プレミアム オブジェクトとして何かをオンにします: 光沢のあるトラック、跳ね上がるノブ、アクセント フィル |

キネティック ブロックは、穏やかな映画またはデータ フィルム (`../frameforge-best-practices/references/utilities.md`) で言葉を演じます。モーション グラフィックス フィルムは、独自のタイプのアニメーションを作成します (`../frameforge-best-practices/references/kinetic-type.md`)。フルフレームのもの (`WordBeat`、`TextField`、`WhipPan`、`BauhausMosaic`) は親を埋めて、`frame`、`at`、`palette` を取得しますが、`size`/`align` は取得しません。

同じリストは、`TEXT_BLOCKS`、`LOWER_THIRD_BLOCKS`、`CARD_BLOCKS`、`KINETIC_BLOCKS` (`BlockEntry[]` に `id`、`title`、`family`、`props`、`when`) が `@/blocks` から `CATALOG` にマージされています。エージェントまたはスタジオは実行時にそれを読み取ることができます。

## シーン内にブロックを配置する {#placing-a-block-in-a-scene}

```tsx
function Stats({frame}: {frame: number}) {
  const size = S * 0.06;
  return <AbsoluteFill style={{background: palette.paper}}>
    <StatCard frame={frame} at={AT.stats + 4} out={AT.next + 2} x={W * 0.1} y={H * 0.3} size={size} palette={palette} fonts={fonts} value={1284} unit="일" label="이어진 날" />
    <LowerThird frame={frame} at={AT.stats + 26} out={AT.next - 10} size={S * 0.06} palette={palette} fonts={fonts} variant="mask-reveal" name="김온결" role="제품 디자이너 · 가상 인물" />
  </AbsoluteFill>;
}
```

`out` に次のシーンのワイプ内に数フレームを与えて、ワイプがブロックを覆っている間ブロックがまだそこにあるようにします。ビートごとに 2 ～ 5 秒、1 つの主要なモーション方向、アンビエント ドリフトを許可した状態で最終ホールドを最大 1 秒維持します (`LogoOutro` は、`at` の 40 フレーム後に安定します。維持するために `drift` レイヤーでラップします)。

## 小切手 {#checks}

ブロックは、`frameforge-check` のフィルム チェックを置き換えません。許可された方法を使用して許可されたフレームを検査し、`npx tsc --noEmit`、`npm test`、`npm run lint:video` を実行し、`frame-check` と `flash-check` で要求されたレンダリングを確認します。コンタクト シート、静止画、またはビデオをレンダリングする前に、アセットの生成、ネットワーク リクエスト、その他の範囲外の効果が許可されているかどうかを確認してください。フレームを選択するだけではそれらを防ぐことはできません。適切な許可された方法が存在しない場合は、影響を受ける観察結果が検証されていないことを報告します。部分的なチェックでは、フィルム全体のステータスは確立されません。ブロック単体テストは `npx tsx --test tests/blocks-text.test.tsx` です。
