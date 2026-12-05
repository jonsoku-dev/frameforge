# ブロックカタログ：レタリング、ロアサード、カード {#블록-카탈로그-글자-로어서드-카드}

`src/blocks/`の文字（`text.tsx`）、ロアサード（`lower-thirds.tsx`）、カード（`cards.tsx`）ブロックリファレンスです。チャート・コード・ダイアグラムブロックは[blocks-data.md](blocks-data.md)にあります。どのブロックを選ぶか`skills/frameforge-blocks/SKILL.md`、全体の使用例は`examples/samples/blocks-reel/Spot.tsx`です。

```tsx
import {LowerThird, GlyphRise, StatCard} from '@/blocks';
```

## 共通契約 {#공통-계약}

すべてのブロックはフレーム関数です。シーンが`useCurrentFrame()`で受け取った`frame`をそのままめくり、ブロックはそのフレームの画面のみ描きます。状態、効果、CSSアニメーションはありません。

| 小道具 | 意味 |
| --- | --- |
| `frame` | 現在のフレーム。シーンがめくる |
| `at` | 登場が始まる絶対フレーム。その前は`visibility: hidden`で隠す（アンマウントしない） |
| `out` / `duration` | 退場が始まる絶対フレーム、または`at`からの長さ。両方がなければ最後までとどまる。退場は登場と同じ軸を逆に行く |
| `fps` | 基本30.春計算に書く |
| `palette` | `{ink, paper, accent, soft}`。暗いシーンでは`{...palette, ink: paper, paper: ink}`のように変えてめくる |
| `fonts` | `{display, ui}`。 `googleFont()`が返したフォントファミリー文字列 |
| `size` | ブロックのメイン文字サイズ（px）。発呼者は短い辺で決める。補助文字は0.7×（トースト本文・時間と吹き出しイニシャルは0.8×）なので、補助文字があるブロックは短辺の5％以上、見出しブロックは10％以上 |
| `x`, `y` | pxの位置。なければ`align`（`left`・`center`・`right`）でセーフエリア（左右5％）内に縦の真ん中に置く。ロワーサードとティッカーは基本が下8％ |
| `id` | モーションプローブキー。基本`<블록>-<at>`。同じフレームに同じブロックを置くと違うようにする |

すべての動きは`interpolate`・`spring`・`Easing`でのみ作成されます。ブロックごとに`<MotionProbe>`一つが動きを報告するので、シーンルートに`<MotionSound role families />`を宣言すると効果音が出ます（文字ブロックは`text`、ロアサードとカードは`card`ファミリー）。文字マスクはテンプレートの`Glyphs`パターン（上0.1em、左右0.06em余裕）で、文字切り抜き検査に合格し、スペースは`' '`に入れます。

`text.tsx`がエクスポートする補助関数も書くことができます。 `blockRise(frame, from, dur, easing?)`は0..1イージング、`blockSettle(frame, at, dur, fps, settle)`はスプリング、`blockPhase(props, enter, exit)`は登場・退場を合わせた`{p, leave, end, hidden}`、`blockPlace(props, hidden)`は配置スタイル、`blockMask`は文字マスクスタイルです。

## 文字ブロック(`text.tsx`) {#글자-블록-texttsx}

### グリフライズ {#glyphrise}

言葉がマスクから出てきます。基本（`by="word"`）は、1単語の文字が一緒に上がって、どのフレームで止まっても単語が1つのベースラインに完全に見えます。テンプレート`Glyphs`の一般型。退場は同じ順序で降ります。

| 小道具 | 基本 | 意味 |
| --- | --- | --- |
| `text` | | 一行 |
| `stagger` | 1 | 単語（または文字）間のフレーム |
| `rise` | 8 | 一単位が上がるフレーム |
| `by` | `'word'` | `'glyph'`は文字ごとに交互に上がってくる。中枠で文字の高さが違って割れて見えるので短い一言だけ |
| `color` | `palette.ink` | 文字色 |
| `weight` | 900 | 太字 |

```tsx
<GlyphRise frame={frame} at={10} size={S * 0.125} palette={palette} fonts={fonts} color={palette.paper} text="하루를 잇는" x={W * 0.05} y={H * 0.33} />
```

### ワードカスケード {#wordcascade}

複数行の単語が下から滝のように入ります。文字数が多い（重い）単語ほど遅く、ゆっくり来ます。

| 小道具 | 基本 | 意味 |
| --- | --- | --- |
| `lines` | | 行配列。スペースで単語を分割する |
| `stagger` | 4 | 単語間の基本間隔 |
| `color`, `weight` | | 上記と同じ |

```tsx
<WordCascade frame={frame} at={92} out={172} size={S * 0.11} palette={palette} fonts={fonts} lines={['가볍게 시작하고', '단단하게 이어집니다']} />
```

### ズームスワップ {#zoomswap}

単語をZ軸に置き換えます。出る単語は1→1.2に大きくなり、10pxまでぼやけて消え、最も曇りの瞬間にハードスワップ、入ってくる単語は0.75→1に焦点が合います。 1フレームに1単語だけをマウントするため、2つは同時に読み取られません。イージングは​​ power-4 in/out 対称。

| 小道具 | 基本 | 意味 |
| --- | --- | --- |
| `words` | | 順番に表示する単語 |
| `hold` | 36 | 一言が明確に滞在するフレーム |
| `swap` | 16 | 書き換えに使うフレーム（出る半分、入ってくる半分） |

```tsx
<ZoomSwap frame={frame} at={176} out={284} align="center" size={S * 0.175} palette={palette} fonts={fonts} words={['출근길에', '점심시간에', '잠들기 전에']} hold={26} swap={14} />
```

### タイプライター {#typewriter}

基本（`by="word"`）は、単語が`speed`フレームごとに1つずつ丸ごと表示され、半分の単語が見えるフレームがありません（`by="glyph"`は1文字ずつ）。ブロックカラットが`blink`フレームごとにオン/オフになります（フレーム関数、CSSアニメーションではありません）。退場は逆さまにクリアされます。全体の文章を見えないように敷いておき、中央揃えでも文字が押されません。

| 小道具 | 基本 | 意味 |
| --- | --- | --- |
| `text` | | 文章 |
| `speed` | 4 | ステップ（単語または文字）あたりのフレーム |
| `by` | `'word'` | `'glyph'`は1文字ずつ |
| `blink` | 15 | カラット点滅サイクル |
| `weight` | 500 | UIフォントを書く |

### ハイライトスイープ {#highlightsweep}

文章中の単語の後ろに強調色の帯が左から書いて通り過ぎ、帯が多いと単語が紙色に変わります。

| 小道具 | 基本 | 意味 |
| --- | --- | --- |
| `before`, `word`, `after` | | 前文、強調語、裏文 |
| `delay` | 12 | 文が浮かんだ後、帯が始まるまで |
| `sweep` | 14 | 帯が冷えるフレーム |

```tsx
<HighlightSweep frame={frame} at={366} align="center" size={S * 0.11} palette={palette} fonts={fonts} before="작은 기록이 " word="큰 흐름" after="이 됩니다" />
```

### カウンター {#counter}

数字を`from`から`to`まで数えます。 cubic ease-out, tabular 数字で幅が揺れず、値を一度だけ丸め、どのフレームでも桁数が同じです。千単位のカンマ。 `formatNumber(value, decimals)`も書き出します。

| 小道具 | 基本 | 意味 |
| --- | --- | --- |
| `to` | | 終了値 |
| `from` | 0 | 開始値 |
| `decimals` | 0 | 小数桁 |
| `prefix`, `unit` | '' | 前・後付の文字（単位は0.5×） |
| `count` | 40 | カウントフレーム |
| `example` | 偽 | サンプルデータタグ（0.35×、従ってサイズは108以上）。 `true`なら`lang`または文字の文字体系でSample、サンプル、例を選び、文字列であればその文字を使う |
| `lang` | なし | `'en' \| 'ja' \| 'ko'`。タグ文字の言語 |

```tsx
<Counter frame={frame} at={446} align="center" size={S * 0.26} palette={palette} fonts={fonts} color={palette.paper} to={1284} unit="일" example />
```

## ロワーサード（`lower-thirds.tsx`） {#로어서드-lower-thirdstsx}

### ローワーサード {#lowerthird}

名前と役割をセーフエリアの下の隅（デフォルトの左側、`side="right"`の場合は右側）に配置します。 `size`は名前の大きさ、役割は0.7×なので短辺の5%以上を超えます。すべての変形が自分の側から入り（マスク・バー・ブロックが先に、文字が次）、退場は同じ道を戻ります。

| `variant` | 形 |
| --- | --- |
| `clean-bar` | 縦強調バーが下から育ち、名前・役割がマスクから上がる |
| `bold-block` | インクブロックが横から広がり、中の紙色の名前が上がります。役割はハイライトバンド |
| `kicker-name` | 役割が強調色のキッカーで名前の上に先に来、名前が下から上がる |
| `soft-pill` | ソフト色の丸薬が広がり、名前が表示されます。役割は下から滑ります |
| `mask-reveal` | 名前と役割がclip-pathで横から明らかになり、間に強調された下線が成長する |
| `side-rule` | 水平強調ルールが上から成長し、名前が上がり、役割がルールに従ってくる |

| 小道具 | 基本 | 意味 |
| --- | --- | --- |
| `name`, `role` | | 名前、役割 |
| `side` | `left` | 着信側と位置 |
| `enter`, `exit` | 16, 12 | 登場・退場フレーム |

```tsx
<LowerThird frame={frame} at={102} out={160} size={S * 0.06} palette={palette} fonts={fonts} variant="clean-bar" name="김온결" role="제품 디자이너 · 가상 인물" />
```

暗いシーンでは`palette={{...palette, ink: palette.paper, paper: palette.ink}}`、ハイライトシーンでは`palette={{...palette, accent: palette.ink}}`に渡します。

## カード(`cards.tsx`) {#카드-cardstsx}

### 統計カード {#statcard}

大きなカウンターとラベル付き紙カード。テンプレート`Screen`のように、インクオフセットブロックが後ろにあり、スプリングで下から上がります。 `size`はラベルサイズ、数字は2.4×、`예시`タグ（0.7×）は数字ではなく、ラベルの横に貼ってカードの端と出会いません。

| 小道具 | 基本 | 意味 |
| --- | --- | --- |
| `value`, `label` | | 数字、ラベル |
| `unit`, `prefix`, `decimals` | | Counterにそのまま |
| `example` | 本当の | サンプルデータタグ（`true`、`false`、文字）。作品で一度だけオンにする |
| `lang` | なし | `'en' \| 'ja' \| 'ko'`。タグ文字の言語 |
| `width`, `height` | サイズ×10、サイズ×5.2 | カードサイズ |

```tsx
<StatCard frame={frame} at={504} out={582} x={W * 0.1} y={H * 0.3} size={S * 0.06} palette={palette} fonts={fonts} value={1284} unit="일" label="이어진 날" />
```

### 通知カード {#notificationcard}

OSニュートラルトースト。キットアセットコンポーネントをアイコンの位置に受け取り（`import {Bell} from '@/assets'`）ソフトスロットの中に描き、タイトル・本文・時間（0.8×）を置きます。画面の60％幅が自然です（`width={W * 0.6}`）。上または右から滑り込んで留まり、同じ道に出ます。 `duration`で滞在する長さを決めます。

| 小道具 | 基本 | 意味 |
| --- | --- | --- |
| `icon` | | `(props: ArtProps) => JSX`キットコンポーネント |
| `title`, `body`, `time` | | 投稿 |
| `from` | `top` | `top`または`right` |
| `width` | サイズ×11 | カード幅 |

```tsx
<NotificationCard frame={frame} at={588} duration={54} x={W * 0.05} y={H * 0.12} size={S * 0.052} palette={palette} fonts={fonts} icon={Bell} title="온결" body="오늘의 기록이 저장됐어요" time="지금" />
```

### メッセージスレッド {#messagethread}

吹き出しが`step`フレームごとに順番に浮かび、返信の前には3点の点が`typing`フレームの間移動します（フレームのsin関数）。アバターは名前最初の文字が入ったワン。左はインク枠の紙丸、右は強調色の丸で、インク・紙のいずれの背景でも見えます。

| 小道具 | 基本 | 意味 |
| --- | --- | --- |
| `messages` | | `{side: 'left'｜'right', name, text}[]` |
| `step` | 24 | 吹き出し間隔 |
| `typing` | 10 | 返信前のタイピング長 |
| `width` | サイズ×12 | ねじ幅 |

### ティッカー {#ticker}

点で区切られた項目が水平に`speed`px/フレームずつ流れる帯。項目ごとに`cell`pxのマスを書くのでDOMを載せずに`(frame × speed) % (cell × 항목 수)`に途切れることなく助けます。帯に`data-clip="allow"`があり、切り取り検査から除外されます。デフォルトの位置は下8%、横全体。

| 小道具 | 基本 | 意味 |
| --- | --- | --- |
| `items` | | アイテム |
| `speed` | 4 | px/フレーム |
| `cell` | サイズ×9 | カーン幅。最長アイテムより広く |
| `height` | サイズ×2.2 | 帯の高さ |

### チェックリスト {#checklist}

項目が`stagger`間隔で上がり、各項目の後のチェックパスが`pathLength`で`draw`フレーム中に描画されます。塗りつぶすと、ボックスが強調表示されます。

| 小道具 | 基本 | 意味 |
| --- | --- | --- |
| `items` | | アイテム |
| `stagger` | 14 | アイテム間隔 |
| `draw` | 12 | チェックするフレーム |

### ロゴアウトロ {#logooutro}

ブランド名がGlyphRiseに上がり、強調下線が伸び、タグラインが浮かんだ後停止します。 `size`は名前サイズ、タグラインは0.4×(だからsizeは短辺の10%以上)。 `at + 40` 後ろは動かないので、端停止（1秒以下）の前から`drift`層に包み、補助動きを与えます。

```tsx
<LogoOutro frame={frame} at={804} align="center" size={S * 0.21} palette={palette} fonts={fonts} color={palette.paper} brand="온결" tagline="하루를 잇다 · 가상 브랜드" />
```

## キネティックタイポ(`kinetic.tsx`) {#키네틱-타이포-kinetictsx}

動きが馬の意志を延期するブロックです。すべて`frame`の純粋関数で、種子が必要な部分は`random(seed)`を書き込みます。 WordBeat、TextField、WhipPan、BauhausMosaicは親をいっぱいにするので、`AbsoluteFill`の中に置きます。書き方と選ぶ基準は`skills/frameforge-best-practices/references/kinetic-type.md`です。

| ブロック | ユニークなprops | すること |
| --- | --- | --- |
| `WordBeat` | `words[]`, `size`, `beat=15`, `fields[]`, `punctuation`, `weight=900` | 1泊ごとに画面全体が次の平面色に変わり、次の単語がスプリングで1.35倍から1倍に詰まります。文字色は、その色の上で最もよく読み取られるパレット色（`readableOn`）です。最後の単語に`punctuation`がコントラスト色でつけられます。 |
| `Thread` | `points[[x,y]]`, `loops[]`, `curl=42`, `draw=45`, `words[{text,x,y,size,at?}]`, `stroke=6`, `color` | 線が単語の下と間を通り、`draw`フレームの間に描かれ、`loops`の点で一輪の輪を助けます。頭の点が単語の左下に最も近づくと、その単語がマスクから上がります。描いた後、光沢が線に沿って流れ続けます。 |
| `TextField` | `rows=24`, `corpus[]`, `font`, `speed=1`, `background`, `color`, `seed`, `beat=0`, `children` | 小さな文字列が行ごとに異なる速度と方向に流れる背景。行はDOM文字ではなくSVG画像であり、レイアウト監査はカウントされません。主人公の行は`children`で上に置きます。 `corpus`は作品の言語で書きます。 |
| `WhipPan` | `from`, `to`, `dur=8`, `direction`, `smear=0.2` | 2つのシーンが一緒に一軸に向かって通過し、移動中にその軸にのみ広がるSVGガウスブラーが速度に追従します。ぼかしは画面の4％で囲まれ、中央のフレームにも2つのシーンの境界と文字が見えます。プローブは`camera`ファミリーなのでseam-checkが読みます。 |
| `BauhausMosaic` | `colours[]`, `cols=16`, `beat=15`, `wave=1.2`, `flip=6`, `seed` | 四分円、円、輪、三角形、半円、点タイルが画面を埋めます。パクマダ種子位置から波が広がり、届いたカーンが次のタイルにひっくり返されます。背景色は半分回ると変わり、隙間が開かない。 |
| `Toggle` | `on`, `size`, `x`, `y`, `align='center'`, `offColour` | 光沢のあるスイッチです。 `on` フレームにハンドルがスプリングでスキップして速いときに軽く押し、強調色がトラックを満たし、点灯した後に光が隠れます。 `size`はトラックの高さ（px）です。 |

```tsx
import {WordBeat, Thread, WhipPan} from '@/blocks';

<AbsoluteFill><WordBeat frame={frame} at={0} palette={palette} fonts={fonts} size={300} words={['STACK', 'SHIFT', 'SHIP']} punctuation="." fields={['#e8572a', '#f4efe4', '#1d3b2f']} /></AbsoluteFill>
```

検査は`npx tsx --test tests/blocks-kinetic.test.tsx`です。同じフレームのようなマークアップ、フレームごとの動き、1拍ごとの単語1つ、輪の形、テキストフィールドにDOM文字が主人公だけなのか、ホイップファンの中にフレームに2つのシーンと1軸のぼかしがあるのか​​、モザイクの波が一部カーンだけ反転するのか、トグルハンドルの動きを見ます。

## カタログ {#카탈로그}

`TEXT_BLOCKS`、`LOWER_THIRD_BLOCKS`、`CARD_BLOCKS`、`KINETIC_BLOCKS`（`BlockEntry[]`）が各ファイルから出て、`CATALOG`が集まります。アイテムは`{id, title, family, props, when}`で、スタジオとスキルが同じリストを読みます。検査は`npx tsx --test tests/blocks-text.test.tsx`です。登場前隠し、同じフレーム2回同じマークアップ、定着後停止、`out`なしで永久維持、カタログid唯一性とすべてのブロックの登載を見ます。
