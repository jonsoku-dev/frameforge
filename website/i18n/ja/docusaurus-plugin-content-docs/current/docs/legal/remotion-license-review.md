# RemotionライセンスレビューとFrameforgeの参照範囲（2026-10-20） {#remotion-라이선스-검토와-frameforge의-참조-범위-2026-10-20}

この文書は、FrameforgeがRemotionを参照しながら守る境界を書いています。法律諮問ではなく、ライセンス原文を読んで下した判断だ。法人規模が変わったり、商業サービスに切り替えた場合は再検討する。

## 参照した原文 {#참조한-원문}

| 素材 | 識別子 |
| --- | --- |
| GitHub `remotion-dev/remotion` メイン | コミット `051aeb2d5fd02a1870932195ac357a26e03d1c5d` (2026-10-19) |
| `LICENSE.md`, `packages/core/LICENSE.md` | 上記のコミット |
| `packages/docs/docs/terms.mdx` (利用規約) | 上記のコミット |
| `packages/docs/docs/license/faq.mdx` | 上記のコミット |
| npm `remotion@4.0.537` tarball | SHA-256 `e75511d3bc8ec4a981bfc125d5fb519a7aa190e249af99860a58fbda1375e3e4` |
| 5.0 ライセンス変更案 | PR #3750 |

## 条項のまとめ（原文引用） {#조항-요약-원문-인용}

허용。無料ライセンス 자격은 「個人」、「従業員数 3 名までの営利組織」、「非営利」、「評価中...まだ商用目的で使用していない」。 허용 용도는 「ビデオや画像を作成する目的でソフトウェアを使用し、自分の好みに合わせてソフトウェアを変更すること」。

소스 열람。条件: 「Remotion ソフトウェアのソース コードは GitHub で確認できます。」

금지 1 (ペラペラ)。 「リモート ソフトウェアの派生製品の販売、レンタル、ライセンス、再ライセンス、またはサブライセンスを目的として、リモート ソフトウェアをコピーまたは変更することは許可されていません。」

금지 2 (역공학)。 「リバース エンジニアリング、逆アセンブル、逆コンパイル、または Remotion によってソース コード形式で提供されていない Remotion ソフトウェアまたはサービスの一部のソース コードを導出しようとする試みは許可されていません。」

5.0変更（PR＃3750）は、禁止1の表現を「source-code」に変更し、ユーザーが自分のRemotionコードを上げるレンダリングサービスの操作禁止を追加します。派生物条項の実質は同じである。

パッケージ固有のライセンス（package.json`license`フィールド、4.0.537）。 `remotion`、`@remotion/google-fonts`、`@remotion/player`、`@remotion/renderer`、`@remotion/cli`はRemotion License。 `@remotion/transitions`は`UNLICENSED`。 `@remotion/paths`、`@remotion/shapes`、`@remotion/media-utils`、`@remotion/preload`はMIT。 `@remotion/animation-utils`は、LICENSE.mdがMIT本体ですが、package.jsonにlicenseフィールドがありません。

## 判断 {#판단}

FrameforgeはMITとして配布します。 Remotion License パッケージのコードをコピーしたり、近くに移動して書けば、禁止 1 の「relicensing one's own derivative」に該当するのでしない。この文書以降も同じ規則である。

許容される参照は次の3つです。

1. 公開文書(remotion.dev/docs)と公開タイプ宣言(`dist/*.d.ts`)でAPI名と引数の形を合わせる。
2. npmパッケージをNodeで実行し、入力と出力のみを記録する（ブラックボックスオラクル）。個人資格の評価使用であり、製品依存性に入れない。
3. REAでnpmバンドルのエクスポートリストとモジュール構造をインベントリします。ソースが公開されたJavaScript出力のみを対象とし、`@remotion/compositor-*`のバイナリ、FFmpeg動的ライブラリ、Lambda出力は禁止2が及ぶ範囲なので開かない。

実装ファイルの閲覧履歴。 `packages/core/src/random.ts`は、乱数発生器がどの公開アルゴリズムであるかを確認しようとしました。結果はmulberry32（Tommy Ettinger、パブリックドメイン）とJava`String.hashCode`方式の文字列ハッシュです。 Frameforgeの`random`はこれら2つの公開アルゴリズムの定義から作成し、出力はnpmパッケージ実行値と比較して検証した。このファイルから取り出したRemotion固有の事実は一つだ。数字seedを`10000000000`倍してジェネレータに入れるという点であり、同じ乱数列を出すには避けられないのでそのまま書いた。アルゴリズムと定数は著作権保護対象の表現ではないと判断したが、この定数を捨てて乱数列互換を放棄する選択も開いている。他の実装ファイルは読まなかった。テストファイル`packages/core/src/test/wrap-sequence-context.tsx`、`sequence-playback-rate.test.tsx`、`sequence-premounting.test.tsx`は、Sequenceタイミングの期待動作を仕様にするために読んだ。ハーネスは実際には実行できず、テストが期待する入力と出力のペアだけがFrameforgeテストの期待値に移動しました。ハーネスコードは製品コードに移動しませんでした。

## 使用資格の仮定 {#사용-자격-가정}

このリポジトリの労働者は個人であり、フリーライセンスの資格です。 4人以上の営利団体がnpmパッケージを実行してOracleを再作成するには、Company Licenseが必要です。リポジトリのソースと文書を読むだけではライセンス購入は必要ありません。

## 未解決 {#미해결}

「derivative」の定義はライセンスにありません。コードをコピーしていないAPI準拠の実装は、条項の文言上の対象ではないと読むが、確定するには<hi@remotion.dev>に問い合わせるか、弁護士レビューが必要である。
