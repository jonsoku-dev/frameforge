# 継ぎ目(Seams) {#이음새seams}

シーンごとに別々に動いた映像は、カットごとに目の慣性が切れてスライドのように見える。継ぎ目は、カットを2つのシーンが分けている1つの動きとして扱うライブラリと検査だ。規則全体（ベクトルの法則、流れ、ぼかし、移動量）は`skills/frameforge-best-practices/references/seams.md`にあり、この文書はAPIと検査命令を書きます。

## ライブラリー`src/packages/seams.tsx` {#라이브러리-srcpackagesseamstsx}

`import {Seam, cutTheCurve, zoomThrough, inverseZoom, waterfallCut, rackFocus, waterfallEntry, nudge} from 'frameforge'`。すべてフレームの純粋関数だ。

- タイプ：`SeamAxis = 'x' | 'y' | 'z'`、`SeamVector = {axis, direction: 1 | -1}`、`SeamSide = {transform, opacity, filter, value}`（`value`はx・yはpxオフセット、zはスケール）、`SeamStyles = SeamVector & {cut, exit, entry}`。
- 共通オプション `SeamOptions`: `frame`, `at`(継ぎ目開始フレーム)、 `duration`（全長、カットは `at + duration / 2`), `axis`（基本 `'x'`), `direction`（基本 `-1`、左）、 `travel`(基本フレーム辺の12%、zは0.12)、 `subject`(`'text'` ブラー10ピクセル、 `'surface'` 18 ピクセル、表面)、 `width`/`height`（基本1920×1080）。
- `cutTheCurve(o)`：出てくるラッパーはpower-4 ease-inで`travel`ほど押され、入ってくるラッパーは反対側から同じ方向にpower-4 ease-outで到着する。カットフレームの最後のステップと最初のステップが同じです。
- `zoomThrough(o)`：z、両方とも大きくなる（発信側1→1.12、着信側0.88→1）。 `inverseZoom(o)`：両方とも小さくなる。カットで不透明度も床0.35でステージ色が映える。
- `waterfallCut({..., words, stagger = 2})`：単語別`SeamStyles[]`。行全体が一つの`cutTheCurve`オフセットを共有し、単語間隔はそのままで、単語iは`stagger`フレームずつ遅く曇って消え、新しい単語も同じ順序で鮮明になる。片方の長さ`duration / 2 - (words - 1) * stagger`が0以下の場合はエラー。
- `rackFocus(o)`：同じ軸で3％ドリフト+カットで最大ブラー。
- `waterfallEntry({frame, at, index, weight = 1, stagger = 3, height = 1080})`→`{progress, y, opacity, transform}`：下から高さの12％を上がり、後ろの項目と重い項目が遅い（長さ`14 + 2·index + 6·(weight − 1)`）。
- `nudge({frame, at, duration, from, to})` → number: 時間 10/65/25、距離 6/79/15 の遅い - 速い - 遅い 3 区間、速度が切れない。
- `<Seam at duration technique axis direction travel subject id from to fromBackground toBackground>`：カット前には`from`、カットから`to`を一つの absolute ラッパーの中にそして（ぼかしはラッパーのみ）、`fromBackground`/`toBackground`に各シーンの背景色を与えればその色を移動距離だけで色分けすることができます。ラッパーの値を`family="camera"`プローブ（`<id>-out`、`<id>-in`、軸`x`\|`y`\|`scale`）で報告します。 `technique`は`cutTheCurve`（基本）\| `zoomThrough`\| `inverseZoom`\| `rackFocus`。ラッパーが動いている間だけ`data-clip="allow"`がついてセーフエリア監査が休み、静止状態では文字検査がそのまま適用される。 `to`に次の`<Seam>`を入れて続く。

## 検査`scripts/seam-check.mjs` {#검사-scriptsseam-checkmjs}

```sh
npm run seam-check -- renders/samples/<slug>.mp4.motion.json --prompt examples/samples/<slug>/prompt.md
npm run seam-check -- renders/x.mp4.motion.json --scenes 90,240,390 [--window 12] [--width 1920] [--height 1080] [--json]
```

- 入力はレンダーがMP4の横に使う`<output>.motion.json`（`{composition, fps, from, to, samples, sounds}`）。 `--frames`コンタクトシートは書かない。
- 境界（カットフレーム）：`--scenes`がある場合はその値、`--prompt`がある場合はシーンテーブルから各テーブル行の最初の`a-b`範囲を読み、最初の行を引いた残りの行の開始フレーム、両方がない場合はプローブキーセットが複数変更されるフレームを推定します。最後の停止区間は最後のシーン行に入れる（別に置くと何も動かない境界になる）。
- 境界ごとに出てくるベクトル（カット前`window`フレーム、基本12）と入ってくるベクトル（カットから`window`フレーム）を計った。値はフレーム比で正規化(x/width, y/height, scale そのまま)、差はプローブキー別に計算し、軸は \|Δ\|和が最大の軸、方向はその軸のΔ和符号、速度はその軸のフレーム当たりの平均｜Δ｜。窓の中に`camera`家族プローブが一つでもあればそれだけ見る。
- 境界は、両方のウィンドウにすべて`camera`ファミリープローブ（`<Seam>`が報告するもの）がある場合にのみ測定し、誤差を出す。一方でもなければ、他の家族プローブが示したベクトルを少ない警告`seam_unmeasured`だけ出す。 `<Seam>`を使わない作品（ワイプ、ハードカット）は警告だけを受けて失敗せず、終了コード0、`PASS with n warning(s)`を撮る。
- コードと基準： `seam_axis_swap`(軸の違い), `seam_mirrored_vector`（同じ軸、反対の符号; zはpush↔pull）、 `seam_dead_beat`（いずれの側でも速度0.0015/フレーム未満：カット前に停止するか、カットの後ろに停止から出発）、 `seam_speed_mismatch`（両方とも移動するのに入る速度/出る速度が0.5-2の外;完璧なミラーも出る側の最後の一歩（カットフレームへの一歩）が標本になくて約1.4と読み取られる）、 `seam_pingpong`（測定された連続した2つの継ぎ目が同じ軸反対方向）、 `seam_no_motion_data`（片側にプローブがまったくない、警告）。
- レンダー範囲外の境界はスキップしてリストに書く（`--frame-range`部分レンダーはその中の継ぎ目だけを検査）。エラーがあれば終了コード1、`--json`は`{boundaries, skipped, current, vectors, findings}`を撮り、findingごとに`fix`文がある。
- テスト用フィクスチャ `tests/fixtures/seams/clean.motion.json`（通過）、`mirrored.motion.json`（`seam_mirrored_vector`）。純粋関数`seamVector`、`checkSeams`、`parseScenes`、`inferBoundaries`は`scripts/seam-check.d.mts`でタイプがあり、テストが直接呼ぶ。

## サンプル {#샘플}

`examples/samples/seam-reel`（仮想ブランドの水道、30秒）：カット90・240・390・540・690にcutTheCurve、zoomThrough、waterfallCut、inverseZoom、rackFocusを一つずつ書き、カード行に `nudge`、タイトルに `waterfallEntry`、最初の継ぎ目を渡る硬貨、名前の前の停止がある。 `prompt.md`の場面表が検査の境界だ。
