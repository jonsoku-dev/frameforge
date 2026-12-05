# モーショングラフィックアセットはどこから来るか: ツール・オープンソース調査 (2026-10-20) {#모션그래픽-에셋은-어디서-오는가-도구오픈소스-조사-2026-10-20}

ユーザー判定：haiku・lunaのような弱いモデルが描いたアセットはワンワン・バーワンレベルで作品品質を落とす。アセットはモデルではなくパイプラインによって保証されるべきです。そのため、実際のツールとオープンソースがアセットをどのように扱うかを調べた。出所は公開文書・公開API・ブログであり、コードは移さなかった。

## 1.観察：誰もアニメーションツールの中でアセットを「描かない」 {#1-관찰-아무도-애니메이션-도구-안에서-에셋을-그리지-않는다}

| ツール | アセットのソース | アニメーションツールがすること |
| --- | --- | --- |
| After Effects + Bodymovin/Lottie | Illustratorでレイヤー別に描かれたベクトル。動く彫刻ごとにレイヤー一つ、説明的名前、関節は重なり、グラデーション・影・ビットマップ禁止、文字は輪郭線で | 読み込んだレイヤーをシェイプレイヤーに置き換え、JSONにエクスポート |
| ライブ / ジッター / リニアリティ ムーブ | Figma・Illustrator・Sketchで作ったSVG（レイヤー構造維持）を貼り付け・プラグインにインポート | インポートしたレイヤーに状態・タイミングを与える |
| モーションキャンバス | `Img`ノードにファイルを入れたり(`import`)、`Path`ノードにSVGパスデータを与えたり、3.11の制限付き`SVG`ノード | コードでツイン・モーフィング |
| マニム | `SVGMobject(파일)`でSVGをベクトルオブジェクトとして呼び出す。コミュニティプラグインがTikZ・Font AwesomeをSVGMobjectにする | 変換・フェード・描画 |
| 基準エンジンの「プロンプト→モーショングラフィック」テンプレート | 公開文書にはアセットソースがありません。スキルにLottieルールがあり、LottieFilesアニメーションを挟むようにする | コード生成 |
| LottieFiles | 無料アニメーションはLottie Simple License（商業利用許可、作者表示推奨、再配布時などの条件）、作品ごとにライセンスが異なる場合がある | プレイヤー |
| イラストライブラリ | Open Peeps・Humaaans CC0、unDraw独自ライセンス（商業OK、再パッケージ・AI学習禁止）、Storyset無料は作者表示、Blush無料はPNG | 静的SVG、モジュラー組立（人キャラクター） |
| アイコンライブラリ | Reicon（24グリッド、1.5px線、一定の角）、exaBase（2px線規則）、Phosphor（太字6ステップ、IconContextでグローバルデフォルト） | ラインシステムが「一貫性」の実体だ |
| AIベクトル生成 | Recraft `POST /v1/images/generations`（`style: vector_illustration`、`/generations/vector`専用エンドポイント、色5つ指定）、Adobe Firefly text-to-vector（SVG書き出し、ネイティブかどうか論争）、QuiverAI（テキスト→SVG、画像→SVG）。 LLMが直接SVGを書く方法もありますが、複雑なシーンは壊れます | プロンプトで新しいベクトル |
| オープンバース | 画像検索に`license=cc0&extension=svg`となり、Wikimedia CommonsのCC0 SVG（コーヒーカップなど）がすぐに出てくる。キーなし | CC0ベクトルソース |

結論3。
1. アセットは**ファイル**です。デザイナーはベクトルツールからレイヤー単位で描き、アニメーションツールはインポートします。コードで描くのは、図形レベル（Motion Canvas`Path`、Manim基本図形）でのみ行う。
2. 一貫性は**ラインシステム**から来る。良いアイコンセットの共通点はグリッド・線太さ・エッジルール一つだ。
3. 弱いモデルに描かずに**選んでパラメータを与える**しなければならない。効果音と同じ構造：意図→ソース解決（生成→CC0ライブラリ→内蔵キット）→条件化（正規化・再色）→マニフェスト。

## 2. Frameforgeに入るもの {#2-frameforge에-들이는-것}

2026-10-20にネットすべて入ってきた。実際の実装と異なる点は、各項目の最後に書かれています。

1. **モチーフキット `src/assets/`**：強いモデルが一度描かれたパラメータアセットライブラリ（カップ、カード、電話、ノートブック、ピン、時計、カレンダー、ベル、ハート、星、コイン、コインタワー、棒グラフ、線グラフ、マップパス、ドア、フキダシ、封筒、再生ボタン、バッジ、トロフィー、リーフ、太陽、雲、すべてのアセットが同じ400グリッド・線太さ・角定数を受けて（`stroke`、`radius`、`ink`、`accent`、`soft`）、`draw`（描く）と`parts`弱いモデルは`import {Cup} from '@/assets'`だけすればよい。実施：44種（`src/assets/catalog.ts`）。地図経路はなく、`Pin`がある。
2. **アセット解決チェーン`scripts/assets/art.py`+`assets.json`**：効果音などの契約。 `{name, intent, source}` → Recraftベクター生成（`RECRAFT_API_KEY`）→Openverse CC0 SVG（ウィキメディアコモンズ）→キットマッピング。インポートしたSVGは整理（スクリプト・外部参照・`foreignObject`除去、viewBox正規化、色を作品パレットで再マッピング）し、`public/assets/generated/<slug>/<name>.svg`に置いて`assets.json`マニフェストと`CREDITS.md`を使う。コア`<Art slug name draw />`がインラインで描画され、draw-inと再色になる。実装：シーケンスは`host`（ホストエージェントが置いたファイル）→`image-command`（`FRAMEFORGE_IMAGE_COMMAND`）→`generate`→`library`→`kit`で、コンポーネントは`<Art src="/assets/generated/<slug>/<name>.svg" size draw ink accent soft paper />`です。
3. **ロッティアダプター`<Lottie src frame />`**：lottie-web（MIT）の`goToAndStop(frame, true)`でフレーム決定的再生。 LottieFiles無料アニメーションはSimple License（作品ページのライセンスを確認して`prompt.md`に書く）。
4. **アセットシートの確認**：キットは`src/assets/Sheet.tsx`の`AssetSheet`で描きます。作品のアセットだけ一枚に静止状態でレンダリングし、シルエットテストと線太さを目で見る（`docs/guides/assets.md`主アセット品質基準）。

## ソース {#출처}

- Illustrator→AE→Lottie の手順: pixflow.net/blog/illustrator-to-after-effect-workflow、elpassion.com/blog/lottie-who-common-missing、ics.media/en/entry/230928
- Rive・Jitter・Move の詳細: rivemasterclass.com/blog/import-figma-to-rive、jitter.video/product、linearity.io/academy/move/.../import-assets
- Motion Canvas のバージョン・SVG バージョン: motioncanvas.io/docs/media, motioncanvas.io/blog/version-3.11.0; Manim SVGMobject: docs.manim.community
- LottieFiles の詳細: help.lottiefiles.com/animation-licensing-basics-、docs.lottiefiles.com premium-animations
- 일러스트 라이브러리 라이선스:Pixel.market/blog/undraw-license、sketchvalley.com/blog/free-illustrations-no-attribution
- 例: github.com/dqev/reicon、exawizards.com/exabase/design/icons、Phosphor React
- AI のバージョン: recraft.ai/docs/api-reference/endpoints.md、openart.ai/blog/best-ai-vector-generators、perfectvector.com/blog/can-ai-generate-svg
- Openverse Image APIダイレクトコール（2026-10-20）：`GET /v1/images/?q=coffee%20cup&license=cc0&extension=svg`→Wikimedia Commons CC0 SVG 5件
