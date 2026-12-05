# オープンソース公開前の確認（2026-10-20） {#오픈소스-공개-전-점검-2026-10-20}

公開対象：このリポジトリ全体をMITで公開する。基準エンジン（Remotion 4.0.537）をブラックボックスで観察し、公開文書を参考に独立実装したという点が重要なリスクだ。以下はリポジトリ内のファイルを一つずつ確認した結果だ。法律諮問ではなく、公開前の判断はリポジトリ所有者が行う。

## 判定のまとめ {#판정-요약}

| 評価 | 意味 |
| --- | --- |
| ブロック | 直す前には公開しない |
| アクション | 公開前に修正するのが正しい |
| 確認 | 今の状態で公開可能だが、根拠を記録しておく |

| # | アイテム | 評価 | 根拠と措置 |
| --- | --- | --- | --- |
| 1 | 実際のブランド画面キャプチャ`public/screens/youtube/*.png`（4枚）、`public/screens/wikipedia/*.png`（3枚） | ブロック | YouTubeキャプチャにはGoogleのUI・ロゴと第三者のサムネイル・チャンネルイメージが含まれている（それぞれ著作権者異なる）。ウィキバックとキャプチャは、本文がCC BY-SA 4.0であり、再配布時の作者の表示と同じ条件変更の許諾義務が生じ、MITリポジトリと合わない。処置：2つのフォルダをリポジトリから引き出し、`youtube-intro`・`cmp-website-*`サンプルは「ユーザーが直接キャプチャを入れる」方法（`.gitignore`+キャプチャスクリプト`.scratch/wiki/capture.mjs`を`scripts/capture.mjs`に昇格）に変更します |
| 2 | 実際のブランドを使った例 `examples/YahooJapan.tsx`、`examples/yahoo-assets.tsx`、`examples/LineGameSpot.tsx`、`examples/samples/tsumtsum-jp/`（「LINE：ディズニーツムツム」のフレーズ、ブリーフのDisney・LINE言及）、`examples/samples/youtube-intro/` | ブロック | 商標(Yahoo! JAPAN, LINE, LINE GAME, Disney, ツムツム, YouTube)を広告映像の形で使うと連携・保証誤認の危険がある。特に`yahoo-assets.tsx`は実際のサービスアイコンに沿って描いたもので、トレードドレスの問題になることがある。措置: 公開版では仮想ブランドに変えたり(コピー・名前・色のみ交換) 非公開フォルダに移す。業務用作品(tsumtsum-jp)は顧客資料なので公開リポジトリから差し引く |
| 3 | ブラックボックスオラクルデータ`compatibility-benchmark.json`、`compatibility/*.json`、`community-compatibility.json` | アクション | 基準パッケージを実行して得た入力・出力ペアである。数値（補間・スプリング・ノイズ・経路座標）は事実データで危険が低い。しかし、`compatibility/transitions.json`（253件）と`motion-blur.json`、`shapes.json`には基準パッケージがレンダリングされた**マークアップ文字列**がそのまま入っており、そのうちtransitionsはnpmライセンスがUNLICENSEDだ。処置: マークアップは、比較に必要な数字・構造要約（タグ名と数字配列）に置き換えるか、公開版からこれら3つのファイルを抜いてテストを選択実行に回す。各ファイルの頭の`reference` フレーズに「基準パッケージ実行出力であり、コードは含まない」を指定する |
| 4 | API名と型の同一性（`Composition`、`Sequence`、`interpolate`、`spring`、`TransitionSeries`など） | 確認 | API名・シグネチャを合わせた独立実装だ。米国Google v。 Oracle（2021）はAPIの再実装を公正利用と見ており、EU SAS v。 World Programming（2012）は、機能・プログラミング言語・ファイル形式が著作権保護対象ではないと見た。実装ファイルは開かなかったという記録が`docs/legal/remotion-license-review.md`と各ステップ報告にある。アクションなし。ただし、独立実装手順（文書・.d.ts・ブラックボックス実行のみ、実装ファイル禁止）を`CONTRIBUTING.md`に固定する |
| 5 | 基準エンジンライセンスの禁止条項（派生物再ライセンス、ソースとして提供されていない部分の逆工学） | 確認 | このリポジトリは基準エンジンコードをコピー・修正しなかった（派生物ではない）。 REAはnpmにソースとして配布されたJavaScript出力のexportリスト・モジュール名だけをインベントリし、compositorバイナリ・FFmpeg・Lambda出力は開かなかった。ブラックボックスの実行は、Free License（個人）の範囲の「使用」です。対処：公開後に貢献者が増え、チームが3人を超える場合は、基準エンジンライセンスの無料資格を再確認する（実行Oracleを再作成する場合のみ） |
| 6 | 基準エンジン名の表記 | 確認 | 残りの部分は`docs/legal/`、`docs/research/`、`verification.json`、Oracle JSONの`reference`フィールド、`examples/community/{LICENSE,source.json}`（原作者表記）だけだ。いずれも地名的使用（比較・出所）だ。処置: README の先頭に「Remotion と提携していない独立の実装」 1 行を置く (商標の指名的使用慣行) |
| 7 | 第三者コード`examples/community/`（jessai2026/remotion-playground、MIT、6ファイル） | アクション | MIT原文（`examples/community/LICENSE`）とソース（`source.json`）があります。しかし、`source.json`の「byte-for-byte unchanged」はもはや真ではありません（import指定子とコメントを1行変更する）。処置: フレーズを「インポート指定子とコメントの1行だけ変更」に修正し、ルート`THIRD_PARTY_NOTICES.md`にリストを置く |
| 8 | 글꼴 `public/fonts/line-seed/`(LINE Seed Sans/KR/JP、LY Corp.、SIL OFL 1.1) | アクション | OFLは再配布を許可しますが、ライセンスに特化する必要があり、予約フォント名の規則があります。今`NOTICE.txt`にURLだけがある。アクション: OFL 1.1 プロフェッショナルを `public/fonts/line-seed/OFL.txt` に入れて THIRD\_PARTY\_NOTICES に記録 |
| 9 | ランタイムに受け取るリソース（Google Fonts、Openverse CC0録音・SVG、ElevenLabs・Recraft製品） | 確認 | リポジトリにコミットされません（`public/audio/generated/`、`public/assets/generated/`、`.cache/`が`.gitignore`にあります）。 CC BYを書くと`CREDITS.md`が生成されます。処置: READMEに「生成物のライセンスはユーザーが確認する」とCC BY表記義務を記す |
| 10 | 自分で作ったメディア`public/footage/*.mp4·gif`（ffmpeg testsrc2・mandelbrot） | 確認 | ffmpegテストパターンとして生成。著作権問題なし |
| 11 | 個人情報・ローカルパス | アクション | `plugin.json`・オーバーレイの`repository`が`github.com/jongseoklee/frameforge`になっている（実際の公開アドレスに合わせること）。 `examples/samples/*/process.json`5つと`docs/studio/spec.md`に`/Users/jongseoklee/...`絶対パスがある。ユーザーの電子メールはリポジトリにありません。処置: 絶対パスをリポジトリ相対パスに置き換える |
| 12 | 他のプロジェクトコード参照（HyperFrames Apache-2.0、Motion Canvas・Revideo MIT） | 確認 | 設計・パターンのみ参考にしてコードを移さなかったと各報告に記録されている。 Apache-2.0コードを移動した場合、NOTICE義務が生じますが、該当しません。 `docs/research/*`にファイルパスを引用したのはソース表記だ |
| 13 | 外部投稿の概要`docs/references/opus-5-5/*.md`（note.com、X、コースなど） | アクション | 原文を移さない要約だが、表・文章が原文構造に従う部分がある。処置: 各ファイルの頭にソースと「要約、原文ではない」を置き、引用は短く保つ（今の状態でも短い）。不安なら公開版からフォルダを引く |
| 14 | 依存性ライセンス | 確認 | 直接依存性22個：MIT 18、Apache-2.0 2（class-variance-authority、typescript）、ISC 1（lucide-react）。すべてMITリポジトリと互換性があります。 `license-checker`のUNLICENSED 1件はこのリポジトリ自体（`private: true`、licenseフィールドなし） |
| 15 | `package.json` | アクション | `"private": true`、`license` フィールドなし。アクション：`"license": "MIT"`、`"repository"`、`"bugs"`、`"homepage"`追加。 npm公開時の名前を決めて`private`解除 |
| 16 | 試験・検証記録 `verification.json`、`docs/samples/*`（モデル比較） | 確認 | 内部作業記録です。モデル名・評価が入っているが問題になる内容はない。公開版から残すかどうかを選択 |
| 17 | Blender エージェントスキルリポジトリ 4ヶ所(MIT) 参考、`scripts/assets/blender_studio.py`・`skills/frameforge-3d-*` | 確認 | 2026-10-25.作業手順・品質基準・照明比率のような方法だけを参考にし、コードと文章は移さなかった（いずれも新しく作成）。移転がないのでMIT告知義務なし。調査記録は`docs/research/blender-skills.md`。スキャンバストはPoly Haven CC0（`scripts/assets/scans/models.lock.json`）で、ファイルはコミットしません |

2026-10-21更新。 3行の`community-compatibility.json`、6・7行の`examples/community/`、13行の`docs/references/opus-5-5/`、16行の`docs/samples/`モデル比較記録はリポジトリから消去した。だから`THIRD_PARTY_NOTICES.md`にもコミュニティ例句がない。

## 公開前のチェックリスト {#공개-전-체크리스트}

1. \[ブロック\] `public/screens/` 削除、キャプチャスクリプトの昇格、対応するサンプルを「キャプチャを直接入れる」方式に切り替え。
2. \[ブロック\]シルブランドの例（Yahoo、LINE GAME、ツムツム、YouTubeについて）削除または仮想ブランドに置き換えます。業務用作品は別途プライベートストアとして。
3. \[対処\] マークアップ Oracle 3種を数字の要約に変えたり除外。
4. \[対処\] `THIRD_PARTY_NOTICES.md`（コミュニティ例MIT、LINE Seed OFL専門、依存テーブル）、`source.json`フレーズ修正。
5. \[対処\]絶対パス置換、マニフェストのストレージアドレスの確認、`package.json`ライセンスフィールド。
6. \[対処\] READMEに非提携フレーズ、製品ライセンスのご案内。
7. \[確認\] `CONTRIBUTING.md`に独立実装ルール（実装ファイル禁止、Oracleプロシージャ）固定。
