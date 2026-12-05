# リモートピクセル同等性測定 {#remotion-픽셀-동등성-측정}

測定日は2026-10-20です。対象は当時リポジトリにあった公開コミュニティ例6コンポジションであり（2026-10-21にリポジトリから消した）、各コンポジションの30フレームと90フレームを実際のRemotion 4.0.537とFrameforgeでそれぞれレンダリングして比較した。結論から言えば内容のあるフレームの中でPSNR 40dBを超えるペアは一つもない。違いの大きな部分は、グリフラスタ化ではなく、Frameforge側のレイアウトのデフォルト値の3つから来ます。コンポジション要素の`box-sizing`、`Sequence`ラッパーのフレックス方向、基本フォントです。

## 方法 {#방법}

Remotion側はプロジェクト外の臨時ディレクトリ`<scratch>/parity/remotion-project/`に`npm init -y`後`remotion@4.0.537`、`@remotion/cli@4.0.537`、`react@19.3.0`、`react-dom@19.3.0`を設置した。コンポジションファイルは`examples/community/compositions/`をそのままコピーした。 `src/Root.jsx`は`examples/community/index.jsx`と同じid、1920x1080、30fps、同じ長さで6個を登録し、`src/index.js`が`registerRoot`を呼び出す。 `npm init -y`が入れた`"type": "commonjs"`はRemotionバンドラがESMエントリファイルを拒否するようにして消した。 `remotion.config.ts`は必要なかった。スチールは次のコマンドで作った。

```
npx remotion still src/index.js <Id> ../stills/remotion-<Id>-<n>.png --frame <n> --image-format png --scale 1 --overwrite
```

Remotionは独自の`chrome-headless-shell`（Chromium 157.0.8080.0）でレンダリングします。Frameforgeでは`VIDEO_ENTRY=examples/community/index.jsx npx vite --host 127.0.0.1 --port 4400`（Vite 8.3.4）で開発サーバーを起動し、インストール済みのGoogle Chrome 155.0.8059.85を`--headless=new`で起動します。CDPで`window.__FRAMEFORGE__.renderFrame(id, n)`を呼び出した後、`Page.captureScreenshot`で1920 × 1080、deviceScaleFactor 1のPNGを取得しました。キャプチャースクリプトは`<scratch>/parity/shoot.mjs`です。どちらもChrome系のレンダラーですが、ブラウザーのビルドが異なるので、アンチエイリアスとグラデーションのディザリングが一致するとは限りません。

FrameforgeはBarChartの2つのフレームで`Clipped text: "使用 spring 实现弹性生长" bottom 18.2px`エラーでレンダリングを拒否します。このチェックはフレームペイントの後に回転するため、キャプチャスクリプトのコピーはこのエラーのみを記録し、スクリーンショットをそのまま撮ります。つまり、BarChartのFrameforgeスチールは、実際のFrameforgeレンダリングパイプラインであればエクスポートしなかったフレームです。 （box-sizing修正後は切り捨てが消え、ガードが通過する。下記「修正後再測定」節。）

比較は`<scratch>/parity/compare.py`が行う。 ffmpeg 7.1.1は`-lavfi "psnr;ssim"`をそのまま受け取らず（入力1つを2つのフィルタが分けて書けない）`[0]split[a0][a1];[1]split[b0][b1];[a0][b0]psnr;[a1][b1]ssim`に置き換えた。正確な一致率はnumpyで`np.mean(np.all(a == b, axis=-1))`を計算した。エッジ集中度は、Remotionフレームの輝度にSobelを適用し、サイズ40を超える画素をエッジでつかみ、2px膨張した後、他の画素のうちその中に入る割合である。この値が高いと差が文字輪郭に集まっているという意味で、低いと輪郭外の広い領域が異なるという意味だ。差画像は`blend=all_mode=difference`結果を8倍増幅(`lutrgb=val*8`)して保存した。

## 結果 {#결과}

スチールは`<scratch>/parity/stills/remotion-<Id>-<n>.png`と`<scratch>/parity/stills/frameforge-<Id>-<n>.png`、違いイメージは`<scratch>/parity/diffs/diff-<Id>-<n>.png`にある。元の数値は`<scratch>/parity/results.txt`にある。

| コンポジション | フレーム | PSNR (dB) | SSIM | 正確な一致率 | エッジ集中度 | 判定 |
|---|---|---|---|---|---|---|
| タイプライター | 30 | 25.76 | 0.9813 | 0.9865 | 0.858 | レイアウトのように、グリフ幅の違いで中央揃えテキストが押されます |
| タイプライター | 90 | 25.56 | 0.9804 | 0.9857 | 0.854 | 上記と同じ |
| フェードインフェードアウト | 30 | 19.58 | 0.9724 | 0.9843 | 0.468 | レイアウトの相違、タイトルの水平位置 |
| フェードインフェードアウト | 90 | 無限大 | 1.0000 | 1.0000 | 該当なし | 空のフレーム、2つのレンダラーの一致 |
| 棒グラフ | 30 | 16.09 | 0.8921 | 0.7174 | 0.106 | レイアウトの違い、チャートが下に押され、キャプションが切り捨てられました |
| 棒グラフ | 90 | 13.00 | 0.8293 | 0.6058 | 0.113 | 上記と同じ |
| 春の物理学 | 30 | 18.72 | 0.9408 | 0.9158 | 0.223 | レイアウト違い、内容全体が約100px右下に移動 |
| 春の物理学 | 90 | 16.18 | 0.8924 | 0.8360 | 0.204 | 上記と同じ |
| スライドトランジション | 30 | 無限大(白背景合成後) | 1.0000 | 1.0000 | 該当なし | 空のフレーム、2つのレンダラーの一致 |
| スライドトランジション | 60 | 26.98 | 0.9846 | 0.9902 | 0.761 | レイアウト等、基本フォントの違い（補助測定） |
| スライドトランジション | 90 | 無限大(白背景合成後) | 1.0000 | 1.0000 | 該当なし | 空のフレーム、2つのレンダラーの一致 |
| 星空 | 30 | 24.89 | 0.9675 | 0.5356 | 0.034 | 星の位置の違い、背景グラデーションディザリングの違い、デフォルトのフォントの違い |
| 星空 | 90 | 24.87 | 0.9676 | 0.5351 | 0.035 | 上記と同じ |

SlideTransition 30と90はRemotionがアルファ0の透明PNGを出し、Frameforgeキャプチャは白いページ背景上に合成されるので、元のまま比較するとPSNR 0 dB、一致0が出る。表の値は、Remotionスチールを白い背景に合成した`remotion-SlideTransitionOnWhite-<n>.png`で比較したものである。 60フレームは課題の2つのフレームしかないが、SlideTransitionが30と90で何も描かず、内容のあるフレームをもう1つ使った。

内容のあるフレームはすべてPSNR 40dB未満である。最高のSlideTransitionは60度27dBです。レイアウトが同じTypewriterとSlideTransition 60でさえ26 dB前後であるのは、2つのブラウザビルドのグリフラスター化とフォント置換が異なるため、この組み合わせでは40 dBは到達できない基準です。そこで判定はPSNRよりもエッジ集中度と差画像の形に下げた。差画像にグリフ輪郭より大きい構造が見えるペアは、FadeInFadeOut 30、BarChart 30と90、SpringPhysics 30と90、StarrySky 30と90である。

## コンポジション別観察 {#컴포지션별-관찰}

**StarrySky.**星の位置は同じではなく、同じでもありません。このコンポジションはRemotionの`random()`をインポートせずに`Math.random()`を直接呼び出します。そのため、Frameforgeの`random`をRemotion修飾に合わせた作業は、この行には適用されません。 Remotion同士も同じフレーム30を2回レンダリングすると結果が違う。 2番目のレンダー`<scratch>/parity/stills/remotion-StarrySky-30-run2.png`との正確な一致率は0.9910で、違いイメージ`<scratch>/parity/diffs/diff-StarrySky-remotion-run1-vs-run2-30.png`には星だけが見え、文字と背景はそのままだ。 Frameforgeとの差のうち、96％はチャンネル値3以下であり、差画像に同心円模様で現れる。ラジアルグラデーションの背景のディザリングが両方のブラウザで異なることを意味します。タイトルとキャプションは、Remotionでセリフ、Frameforgeでサンセリフで描かれています。 Frameforgeの`random()`同等性はこの測定では検証されていません。

**SlideTransition.**30と90が空のフレームであるのはコンポジションコードのためだ。 1番シーンは左外挿を妨げず、60フレーム前には1920 px右画面外にある。 2番シーンは`Sequence`の中ですでに地域フレームである値から90を取り除いて画面に入らない。両方のレンダラーが同じフレームを空にすることは、`Sequence`地域フレーム計算が一致するという証拠だ。 Remotionで0、30、60、90、120、150フレームを撮ってみると60万内容がある。 60フレームでは、レイアウトは同じで、違いは文字状です。コンポジションが`fontFamily`を指定しないが、Remotionはブラウザのデフォルトセリフフォントを書き、Frameforgeは`src/studio/style.css`の`.frame-canvas`が`Arial, "Apple SD Gothic Neo", sans-serif`を指定する。

**SpringPhysics.**白い要素の境界ボックスは、Remotionでは（370、301）、Frameforgeでは（473、401）から始まります。約（+100、+100）移動です。このコンポジションはサイズ100％の`AbsoluteFill`に`padding: 100`を与える。 Remotionレンダリングページで計算されたスタイルをとるプローブコンポジション（`<scratch>/parity/remotion-project/src/probe.jsx`、結果`<scratch>/parity/probe/probe-crop.png`）で確認すると、Remotionでは一般`<p>`まですべての要素が`box-sizing: border-box`だ。 Frameforgeの`src/studio/style.css`は`.frame-canvas`とその子を border-box ルールから引くのでコンポジション要素が content-box となり、ボックスが 2120x1280 に大きくなり中央揃えの内容が 100 px ずつ押される。移動量は測定値であり、原因はこれら二つの事実から推論したものである。

**BarChart.**SpringPhysicsと同じ`padding: 100`構造であり、内側のチャートに`padding: 40`がもう一つある。白色要素の始点は（３９７、１７７）から（４６５、２３７）に、終点は（１５２１、７８８）から（１６５３、９２８）に移動した。チャートが下に押されて下部キャプションがフレームから18.2 px出て、これがFrameforgeクリッピング検査がレンダーを拒否した理由だ。 Remotion スチールではキャプションが切れない。ガードが誤って鳴ったのではなく、Frameforgeのbox-sizing欠陥を正確に捉えたものだった（修正後通過）。バーの高さも差画像で異なって見えますが、チャートボックスのサイズが異なる結果かスプリング値が異なるかはこの測定では区別できませんでした。

**FadeInFadeOut.** 30フレームタイトルがRemotionではx 2から、Frameforgeではx 713から描画されます。縦位置は同じです。プローブ結果Remotionの`Sequence`ラッパーは`display: flex; flex-direction: row`だ。 Frameforgeの`Sequence`は`src/core/index.tsx`の`AbsoluteFill`(flex-direction column)で包みます。 columnではブロック子が全幅に増え、`textAlign: center`が文字を中央に送り、rowでは子が内容幅に減って左に付く。 90フレームは両方のレンダラーが背景色の1つです。 2番と3番のフレーズも地域フレームから`delay`をもう一度抜いて終わって見えない。

**Typewriter.**緑のタイトルの縦範囲は両方とも455から527までと同じで、横範囲はRemotion 638から1302、Frameforge 672から1267である。同じ`Courier New, monospace`を指定したのに文字列幅が664pxと595pxで異なる。 CJKグリフの代替フォントは、2つのブラウザで異なる選択であると推定されます。違いの86％が文字の輪郭付近であり、レイアウトの違いではありません。

## 修正後の再測定(2026-10-20、同日) {#수정-후-재측정-2026-10-20-같은-날}

上記の測定が明らかにしたFrameforge欠陥セットを修正し、Frameforgeスチールのみを再び撮って同じRemotionスチールと比較した。修正したこと `src/studio/style.css`（コンポジションルートとその下のすべての要素 `box-sizing: border-box`で、デフォルトのフォントをブラウザのデフォルトにする）と `src/core/index.tsx`(`Sequence`の `absolute-fill` ラッパー `AbsoluteFill` 列の代わりに Remotion 観測値などの flex row `div`ロ）だ。 3つともRemotionソースではなく、上記のプローブコンポジションが出力した計算されたスタイルから得た事実だ。

| コンポジション | フレーム | PSNR dB (전 → 후) | SSIM (후) | 正確一致率(後) | 備考 |
| --- | --- | --- | --- | --- | --- |
| タイプライター | 30 | 25.76 → 25.76 | 0.9813 | 0.9865 | 変更なし。グリフラスターの差だけが残る |
| フェードインフェードアウト | 30 | 19.58 → 78.64 | 1.0000 | 0.9991 | レイアウトの違いを解消。残りの差1843ピクセル、すべて文字の端 |
| 棒グラフ | 30 | 16.09 → 35.66 | 0.9949 | 0.9764 | レイアウトの違いを解消。キャプションカットも消えてガードが通過 |
| 棒グラフ | 90 | 13.00 → 35.65 | 0.9947 | 0.9502 | 同じ |
| 春の物理学 | 30 | 18.72 → 24.53 | 0.9799 | 0.9543 | 大きな移動は解消。青い丸が約4px右・下に残り、原因は見つからない |
| 春の物理学 | 90 | 16.18 → 23.22 | 0.9660 | 0.9171 | 同じ |
| スライドトランジション | 60 | 26.98 → 26.98 | 0.9846 | 0.9902 | 変更なし。両方のブラウザのデフォルトのセリフラスターの違い |
| 星空 | 30 | 24.89 → 24.93 | 0.9679 | 0.5359 | 変更なし。コンポジションが`Math.random()`を使って一致できません |

40dBを超えるペアはFadeInFadeOut 30の1つです。残りは両方のブラウザビルド（RemotionのChromium 157ヘッドレスシェル、システムChrome 155）の文字ラスターの違いが上限を作ります。同じ文字を同じ場所に描いても約26dBで止まる。レイアウトの違いはSpringPhysicsの4pxの1つだけ残った。

## 限界 {#한계}

各コンポジションで2つのフレーム（SlideTransitionは3つのフレーム）だけを取りました。このフレーム間のアニメーションタイミングとイージングは​​確認されていません。透明度は比較しなかった。 Frameforgeキャプチャは白いページの上に合成されるため、Remotionのアルファ出力に直接合わせることはできません。 BarChartのFrameforgeスチールはクリッピング検査を迂回して撮影しました。 StarrySkyは`Math.random()`のためにRemotion自身とも再現されないので、`random()`同等性はシードを使うコンポジションで別に確認しなければならない。原因分析に書いたRemotion側の根拠は実行結果と計算されたスタイルだけで、Remotion実装ソースは開かなかった。

Remotionの実行は、個人ユーザーのためのRemotion Free Licenseを前提としていました。従業員が3人を超える組織がRemotionを実行するには、Company Licenseが必要です。 Remotionパッケージはプロジェクト外の一時ディレクトリにのみインストールし、プロジェクトの`package.json`には追加しませんでした。
