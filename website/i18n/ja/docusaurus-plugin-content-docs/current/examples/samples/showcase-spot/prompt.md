# 日決・ショーケーススポット（ShowcaseSpot） {#하루결--쇼케이스-스팟-showcasespot}

目的：Frameforgeの新しいレバーが片側でどのように係合するかを示す24秒の製品スポット。仮想ブランド「一日決」（一定・メモ・やる事を一結で集めるアプリ）。数字はすべて例です。

- 形式：1920×1080、30fps、720フレーム。最後の2.3秒停止。
- 색: インク `#121A2B`、紙 `#F4F1EA`、アクセント `#2F5BFF`、ソフト `#CFD6E6`。
- フォント：Gothic A1 900（ディスプレイ）、Noto Sans JP 500/600（UI）。
- ナレーション：`narration.json`7行、macOS`say`Yuna。シーンは`narration.timing.json`の行の始まりからだけ変わる（`useNarration`）。
- 音：`audio.json`120bpm（2秒節）、音楽は音声の下に下がる（レンダラーダッキング）。効果音は動きで（`MotionSound` move/land）。

## レバー {#레버}

| レバー | どこで |
| --- | --- |
| ブロックカタログ | `GlyphRise`(すべてのタイトル)、`LowerThird mask-reveal`(名前)、`NotificationCard`×3(製品)、`Donut`+`StatCard`(データ)、`ProcessSteps`(段階)、`LogoOutro`(仕上げ) |
| 継ぎ目 | 一方向（左）`cutTheCurve`3ヶ所、名前で入る`zoomThrough`、約束が大きく来る`inverseZoom`、最後の`rackFocus` |
| ナレーション | `Voiceover`、rail `Subtitles`、embedした単語（一日決） |
| 3D | `3d.json`のトーラストンテーブル150フレーム（EEVEE、透明）を`ImageSequence`で名前・製品シーンに |
| 生成背景・効果 | フックの`aurora`、約束の`flowField`、cta継ぎ目の`lightLeakEffect`、最後のカードの`vignetteEffect`+`grainEffect` |
| コメント | フックの`Encircle`、約束の`Highlight` |

## シーン表（絶対フレーム、ナレーションタイミングから派生） {#장면표-절대-프레임-나레이션-타이밍에서-파생}

| フレーム | 行 | 画面を埋める |
| --- | --- | --- |
| 0–132 | フック | オーロラの上の2行のタイトル、2行目のワンコメント |
| 133–174 | 名前 | トーラスヒーロー（横62％）とembed「一日決」、ロアサード |
| 175–274 | 製品 | タイトル+トーストカードセットが右から入り、ヒーローが右に残る |
| 275–403 | データ | ドーナツ80%とステータスカード8人 |
| 404–524 | ステップ | 3段階プロセス |
| 525–589 | 約束する | フローフィールドの上の2行、2行目のハイライト |
| 590–720 | CTA | ロゴアウトで、ビネットとグレイン、ストップ |

## 検査フレーム {#검사-프레임}

30, 100, 150, 200, 250, 320, 380, 450, 500, 560, 620, 700

## 確認できなかったこと {#확인하지-못한-것}

prompt.mdを書く時点でフルレンダー前。結果は`docs/samples/README.md`と`verification.json`に書く。
