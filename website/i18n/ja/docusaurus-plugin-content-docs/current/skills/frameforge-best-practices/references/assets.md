# 資産 {#assets}

品質バー: 読みやすく特徴的なシルエット、適切なポーズ/表情、一貫した素材/タイプとシーンとの軽く意図的な関係。納品サイズにて実物画像をご確認ください。形状の数、均一なアウトライン、または平らな塗りつぶしによって、特定のアイコン セットを説明できます。これらは普遍的な資産要件ではありません。ライセンス付きラスター、作成済みベクター、ローカル 3D、プロシージャル メディアはすべてオプションです。映画については、`../../frameforge-motion/references/visual-development.md` に従ってください。

簡単な実際の認可ツール用に選択された利用可能なルート:
1. **キット**: `import {Cup, Phone, Pin} from '@/assets'`。すべての資産には `{size, ink, accent, soft, paper, stroke?, radius?, draw?, parts?, style?}` かかります。 `draw` 0..1 はストロークを描画します。 `parts` は集合グループを順番に公開します。タグ付きカタログは`src/assets/catalog.ts`です。シートは`src/assets/Sheet.tsx`からレンダリングされます。
2. **リゾルバー**: `examples/samples/<slug>/assets.json` = `{"slug", "palette": {"ink","accent","soft","paper"}, "assets": [{"name", "intent", "source"?: "auto|host|image-command|library|kit", "recolor"?: true}]}` → `npm run art -- <that file>` は、`public/assets/generated/<slug>/<name>.svg`、マニフェスト、および `CREDITS.md` を書き込みます。プロバイダー: 自分で配置したファイル (`host`)、`FRAMEFORGE_IMAGE_COMMAND` を介した自分の画像スキル (PNG → ベクトル化)、Openverse CC0 SVG、次にキット。 `<Art src="/assets/generated/<slug>/<name>.svg" size draw ink accent soft paper />` で遊んでください。
3. **自分の絵**: 再利用可能なアートワークをフィルムの `assets.tsx` に入れます。アニメーションを拡張する前に、シルエット、表情豊かなポーズ、シーンの統合を検査します。意図した画像に必要なだけのディテールを使用します。

プロセス映画の小道具は、そのアイデンティティとアクションを明確にする必要があります。イラスト、適切なアイコン、ライセンスされたメディア、および 3D がその目標に役立ちます。実際の構成を確認します。ボトルを傾けて首から注ぐのはその一例です。キット API: `<Bottle size label="GIN" tilt={deg}>`、`bottleNeck({size, tilt, x, y})` (`<Stream from>` 点)、`<Glass size fill={0..1} liquid={colour} ice={0..3}>` (オンスラベルの表面高さの`glassLevel(fill)`)。

実際の画面 (説明者): 提供されたキャプチャまたは承認されたキャプチャを使用します (リポジトリには何も付属していません)。それらを変更せずに `public/` の下のフォルダーに置き、そのフォルダーを `.gitignore` に追加します。 DOM で測定された長方形を `prompt.md` に記録します。 `lucide-react` マーカーなどのアイコンには、適切な権利と、構成との視覚的な適合性が必要です。

3D の場合は、作成されたモデルまたは適切にライセンスされたモデルと適切なツール (`frameforge-3d`、または `bespoke.md` の ThreeCanvas 契約) を選択します。組み込みの Blender サブジェクトと Poly Haven モデルはオプションであり、必須のビジュアル アイデンティティではありません。 `planet`、`sun`、`sliced`、`orbits` などのシェーダー プリセットは、必要に応じて被写体または背景として使用できます。彼らの存在は品質を確立しません。制服は`docs/reference/generative.md`にあります。
