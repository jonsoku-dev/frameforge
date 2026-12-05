# サンプル作品 {#샘플-작품}

今ルール（`rules.md`）に従う作品17編とスタートテンプレートです。ブランドはすべて仮想で、数字は例として表記されています。音楽と効果音は作品ごとに`audio.json`仕様で生成します（`docs/audio-score.md`）。新しい作品は`examples/samples/_template/`をコピーすることから始まります。

## 作品 {#작품}

| ナメクジ | コンポジション | フォーマット | 何を見せるか |
| --- | --- | --- | --- |
| [cafe-morning](../../examples/samples/cafe-morning/) | `CafeMorning` | 1920×1080、20秒 | 近所のカフェスポット。音楽1曲と効果音3組、動きから受ける効果音 |
| [kit-launch](../../examples/samples/kit-launch/) | `KitLaunch` | 1920×1080、20秒 | 音声ライトリリーススポット。図はすべてモチーフキット（`@/assets`） |
| [light-festival](../../examples/samples/light-festival/) | `LightFestival` | 1920×1080、60秒 | バーチャルライトフェスティバルスポット。直接グリーンアセット（`assets.tsx`） |
| [transitions-reel](../../examples/samples/transitions-reel/) | `TransitionsReel` | 1920×1080、20秒 | 4都市リール。カットごとに異なる`TransitionSeries`切り替え |
| [shape-noise](../../examples/samples/shape-noise/) | `ShapeNoise` | 1920×1080、20秒 | 星から成長する六角形、ノイズシート、パスモーフィング、`Trail`モーションブラー |
| [caption-explainer](../../examples/samples/caption-explainer/) | `CaptionExplainer` | 1920×1080、25秒 | 字幕だけで話すアプリの説明。 SRT解析、ショートバンド字幕、`fitText` |
| [video-collage](../../examples/samples/video-collage/) | `VideoCollage` | 1920×1080、20秒 | 同好会シーズンリキャップ。 `Video` 2つのクリップと`AnimatedImage` GIF |
| [route-story](../../examples/samples/route-story/) | `RouteStory` | 1920×1080、20秒 | 注文したものの道。パス上の点と接線、`interpolateColors` |
| [three-spin](../../examples/samples/three-spin/) | `ThreeSpin` | 1920×1080、10秒 | アイデント。 `ThreeCanvas`がレンダラーで決定的に回っていることを確認する |
| [blocks-reel](../../examples/samples/blocks-reel/) | `BlocksReel` | 1920×1080、30秒 | ブロックカタログ1：文字6、ロアサード6変形、カード6を1リールに |
| [data-reel](../../examples/samples/data-reel/) | `DataReel` | 1920×1080、30秒 | ブロックカタログ2：チャート6、コードブロック4モード、図4 |
| [seam-reel](../../examples/samples/seam-reel/) | `SeamReel` | 1920×1080、30秒 | 継ぎ目5技法とキャリア、ナジー、`seam-check`通過 |
| [morph-ui](../../examples/samples/morph-ui/) | `MorphUi` | 1920×1080、60fps、16秒 | 連続モーフィング：図形一つがカットなしでボタン・ローダー・トグル・スライダー・タップ・チャート・トースト・名前になる。カメラ構図、`springTrack`、`CameraMotionBlur`、六マス企画の例 |
| [narrated-explainer](../../examples/samples/narrated-explainer/) | `NarratedExplainer` | 1920×1080、29秒 | ナレーション先：`say`音声7行、測定時間でシーン、rail・embed字幕、KaTeX式 |
| [turntable-spot](../../examples/samples/turntable-spot/) | `TurntableSpot` | 1920×1080、24秒 | ヘッドレス Blender ターンテーブル・ドリーショット（`ImageSequence`）、Poly Havenモデル（`Model`） |
| [generative-ident](../../examples/samples/generative-ident/) | `GenerativeIdent` | 1920×1080、18秒 | オーロラ・フローフィールド背景、ライトリーク継ぎ目、グレイン・ビネット、手描き注釈、スタジオ変数 |
| [map-story](../../examples/samples/map-story/) | `MapStory` | 1920×1080、20秒 | 地図ブロック：世界輪郭、韓国拡大、ソウル→釜山→済州ルート、例示マーカー |
| [showcase-spot](../../examples/samples/showcase-spot/) | `ShowcaseSpot` | 1920×1080、24秒 | 上記レバー全てを片側に：ナレーション、ブロック、継ぎ目6箇所、Blenderヒーロー、生成背景・効果 |

[_template](../../examples/samples/_template/)は`SIZES`表、`span`、`pop`、`push`、`Glyphs`、`Screen`、`Callout`とシーン表様式を盛り込んだ始点です。サンプル束には登録しません。

## 結果表 {#결과표}

2026-10-20にフルレンダーした記録です（`renders/samples/results.json`、レンダー結果はコミットしません）。レンダーはすべてbt709タグ、30 fps、AAC 48 kHzステレオです。フラッシュは1秒間の最悪の遷移数（許容6）、フレームチェックのシンはヘッドラインクラスの要素を持たないフレームレート（基準0.08未満）、huddledは中央に集められたフレームレート（基準0.25未満）です。

| ナメクジ | 作成モデル | フラッシュ | 統合音量LKFS/TP dBTP | フレームチェック | レンダリング |
| --- | --- | --- | --- | --- | --- |
| cafe-morning | クロードの俳句 | 1/6パス | -24.83 / -12 | 실패 (薄い 0.07、密集した 0.07) | 51s |
| kit-launch | クロードの俳句 | 2/6通過 | -24.69 / -12.66 | 통과 (薄い 0.01、密集 0.05) | 102s |
| light-festival | クロードの俳句 | 2/6通過 | -25.01 / -11.28 | 통과 (薄い 0.04、密集した 0.12) | 144s |
| transitions-reel | クロードの俳句 | 1/6パス | -25.01 / -12.57 | 통과 (薄い 0.06、密集した 0.16) | 74s |
| shape-noise | クロードの俳句 | 1/6パス | -25.23 / -13.17 | 통과 (薄い 0.06、密集した 0.04) | 54s |
| caption-explainer | クロードの俳句 | 1/6パス | -24.83 / -12.45 | 통과 (薄い 0.01、密集 0.02) | 60s |
| video-collage | クロードの俳句 | 2/6通過 | -25.8 / -12.66 | 통과 (薄い 0.04、密集した 0.07) | 123s |
| route-story | クロードの俳句 | 1/6パス | -24.77 / -13.68 | 통과 (薄い 0.03、密集した 0.02) | 53s |
| three-spin | 記録なし | 記録なし | 記録なし | 記録なし | 記録なし |

記録がある8本は文字切り捨てガードを全フレーム通過し（失敗するとエンコードはできません）、フラッシュチェックに合格し、統合音量は−24±2 LKFS内です。 cafe-morningは、カップラインの1つで始まる4秒フックが薄くてフレームチェックで失敗します。基準は床であり品質判定ではありません。 three-spin にはレンダリング履歴がありません。


### 2026-10-24 追加作品 {#2026-10-24-추가-작품}

2026-10-24にフルレンダリングして`node bin/frameforge.mjs check <mp4> --film <slug>`で検査した記録です。レンダーログの`audit`（セーフエリア、オーバーラップ、コントラスト、サイズ）行はすべて空白です。 seamは`<Seam>`が報告したカメラベクトルがあるカットのみ在庫、ない作品は警告のみ出して通過します。

| ナメクジ | フレーム | フレームチェック | フラッシュ（最悪1秒） | seam-check | narration-check | レンダリング |
| --- | --- | --- | --- | --- | --- | --- |
| blocks-reel | 900 | 통과(薄い 0.04、密集 0.09) | 1 | 通過（測定0） | 該当なし | 51s |
| data-reel | 900 | 통과(薄い 0, 密集 0.00) | 0 | 通過（測定0） | 該当なし | 54s |
| seam-reel | 900 | 渡す | 0 | 通過（5箇所、流れx−） | 該当なし | 51s |
| morph-ui | 960 (60fps) | 통과(薄い 0, 密集 0.00) | 0 | 通過（`Cuts: none`、測定0） | 該当なし | 50s |
| narrated-explainer | 870 | 渡す | 0 | 通過（測定0） | 通過（7行） | 65s |
| turntable-spot | 720 | 渡す | 0 | 通過（測定0） | 該当なし | 101s |
| generative-ident | 540 | 渡す | 0 | 通過（測定0） | 該当なし | 112s |
| map-story | 600 | 渡す | 0 | 通過（測定0） | 該当なし | 40s |
| showcase-spot | 720 | 渡す | 0 | 通過（6箇所、フローx−） | 通過（7行） | 72s |

最初のフルレンダーでは、7つのうち5つが落ちました（ストップ区間124フレーム、レターカット、シン0.093、セーフエリア、オーバーラップ）。コンタクトシートと150フレーム部分のレンダーだけでは見えなかったので、作品ごとに全体のレンダーと`frameforge check`が必須です。

検査通過後、他のモデル（sonnet）が7本のシートを交差レビューして30件を指摘しました（基本プリミティブ3Dヒーロー、パレット外色、小さな要素と空白画面、字幕版の不一致、文字の重なり、継ぎ目の舞台色枠）。指摘はすべて反映し（3D被写体パレット色と接地影、`lightLeakEffect`の`colors`、オーロラパレット固定、字幕板統一とアクセント下線強調、`<Seam>`の背景 bleed、ブロックサイズデフォルト値） 上表は反映後2番目のクロスレビュー（sonnet）は、blocks-reelと narrated-explainerをそのまま合格し、data-reelとseam-reelを中間修正後に合格と判定し、turntable-spot・showcase-spot・generative-identの残りの指摘（基本図形ヒーロー、フック対照、 3番目のレビューは回されませんでした。

## 今ルールから抜け出したところ {#지금-규칙에서-벗어난-곳}

- light-festivalは効果音8個を`<Sequence><Audio>`で手で置いた。ルールは動きから受ける効果音（`MotionProbe`、`MotionSound`）であり、手で置くのは動きのない事件だけです。
- `process.json`の作品がなく、スタジオのコースタブは空です。変数はgenerative-identのみを宣言します。

## スタジオで見る {#스튜디오에서-보기}

```sh
npm run dev
```

デフォルトのエントリポイント`examples/samples/index.tsx`は上記の17の列を登録します。再生ボタンで音と一緒にプレビューできます。作品一つだけ見るには`VIDEO_ENTRY=examples/samples/<slug>/entry.tsx npm run dev`を書きます。

## 限界 {#한계}

- エージェントは音を聞くことができません。音楽は作品別仕様で合成し、数値（音量、LRA、連続性、編曲ジャンプ）でのみ検査します（`docs/audio-score.md`）。
- フラッシュチェックは、Ofcom指令の近似であり、Harding認証ではありません。
- フォントはGoogle Fontsで実行時に受け取ります。オフラインの場合はフォールバックフォントでレンダリングされ、ガードの結果も異なる場合があります。
