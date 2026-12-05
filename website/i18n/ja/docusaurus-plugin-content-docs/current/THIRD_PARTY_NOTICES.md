# 第三者通知 {#제3자-고지}

Frameforgeの独立した作成コードは[MITライセンス](LICENSE)です。この文書は、リポジトリに含まれている第三者資料、インストールする依存関係、実行中に書き込む外部サービス、およびその結果のライセンスをまとめます。法的助言ではありません。レビューの根拠は[docs/legal/open-source-audit.md](docs/legal/open-source-audit.md)にあります。

FrameforgeはRemotionと提携していない独立した実装です。 Remotionコードはリポジトリと依存関係には含まれていません。

## リポジトリに含まれる第三者資料 {#저장소에-들어-있는-제3자-자료}

### LINEシード 글꼴 `public/fonts/line-seed/` {#line-seed-글꼴-publicfontsline-seed}

| アイテム | 内容 |
| --- | --- |
| フォント | LINEシードサンズ、LINEシードサンズKR、LINEシードJP |
| 著作権者 | LY株式会社 (<https://seed.line.me/>) |
| ライセンス | SIL オープン フォント ライセンス 1.1。 전문은 `public/fonts/line-seed/OFL.txt` |
| 書く場所 | スタジオスクリーンフォント。コンポジションはこのフォントを継承しません。 |

OFLに応じてフォントファイルのみを別々に販売することはできず、変更したフォントは予約フォント名があるとその名前を書き込むことができません。このフォントで作成された画像や文書にはこの条件は適用されません。

### 自分で作成したメディア {#직접-만든-미디어}

`public/footage/`の映像とGIFはFFmpegテストパターン（`testsrc2`、`mandelbrot`）で作ったものです。第三者の作品ではありません。

## 依存性 {#의존성}

`npm ci`が設置する直接依存性です。バージョンとライセンスは`node_modules/<패키지>/package.json`で読みました（2026-10-20）。

| パッケージ | バージョン | ライセンス | 種類 |
| --- | --- | --- | --- |
| `@radix-ui/react-scroll-area` | 1.4.0 | マサチューセッツ工科大学 | 依存関係 |
| `@radix-ui/react-separator` | 1.2.0 | マサチューセッツ工科大学 | 依存関係 |
| `@radix-ui/react-slider` | 1.6.1 | マサチューセッツ工科大学 | 依存関係 |
| `@radix-ui/react-slot` | 1.5.0 | マサチューセッツ工科大学 | 依存関係 |
| `class-variance-authority` | 0.7.1 | Apache-2.0 | 依存関係 |
| `clsx` | 2.1.1 | マサチューセッツ工科大学 | 依存関係 |
| `lucide-react` | 1.59.0 | ISC | 依存関係 |
| `react` | 19.3.0 | マサチューセッツ工科大学 | 依存関係 |
| `react-dom` | 19.3.0 | マサチューセッツ工科大学 | 依存関係 |
| `tailwind-merge` | 3.7.0 | マサチューセッツ工科大学 | 依存関係 |
| `@react-three/fiber` | 9.8.2 | マサチューセッツ工科大学 | devDependencies、`<ThreeCanvas>`の選択パッケージ |
| `@tailwindcss/vite` | 4.3.3 | マサチューセッツ工科大学 | 開発依存関係 |
| `@types/node` | 24.19.2 | マサチューセッツ工科大学 | 開発依存関係 |
| `@types/react` | 19.3.0 | マサチューセッツ工科大学 | 開発依存関係 |
| `@types/react-dom` | 19.3.0 | マサチューセッツ工科大学 | 開発依存関係 |
| `@types/katex` | 0.16.7 | マサチューセッツ工科大学 | 開発依存関係 |
| `@types/three` | 0.186.0 | マサチューセッツ工科大学 | 開発依存関係 |
| `lottie-web` | 5.13.0 | マサチューセッツ工科大学 | devDependencies、`<Lottie>`が実行中に書き込みます |
| `tailwindcss` | 4.3.3 | マサチューセッツ工科大学 | 開発依存関係 |
| `katex` | 0.18.10 | マサチューセッツ工科大学 | devDependencies、`<Formula>`の式レンダラー。フォントファイルはKaTeXディストリビューションのもの（SIL OFL 1.1） |
| `three` | 0.186.1 | マサチューセッツ工科大学 | devDependencies、`<ThreeCanvas>`の選択パッケージ |
| `tsx` | 4.23.15 | マサチューセッツ工科大学 | 開発依存関係 |
| `typescript` | 5.9.3 | Apache-2.0 | 開発依存関係 |
| `vite` | 8.3.4 | マサチューセッツ工科大学 | 開発依存関係 |

間接依存性のライセンスは、`node_modules`内の各パッケージの`package.json`とLICENSEファイルに従います。

Python側はnumpy（BSD-3-Clause以外のバンドルコンポーネントの0BSD、MIT、Zlib、CC0-1.0）を書き込みます。 `FRAMEFORGE_IMAGE_COMMAND`を書くと、`art.py`がvtracer 0.6.15（MIT）をインストールできます。両方のライセンスはインストールされたパッケージメタデータから読み取られました。

ChromeとFFmpegはリポジトリに含まれていません。ユーザーがインストールしたプログラムを実行するだけです。各プログラムのライセンスは、インストールしたディストリビューションに従います。 FFmpegはビルド設定に応じてLGPLまたはGPLです。

## 実行中に書き込む外部サービス {#실행-중에-쓰는-외부-서비스}

以下のサービスの結果はリポジトリにコミットされません。 `public/audio/generated/`、`public/assets/generated/`、`.cache/`は`.gitignore`にあります。成果物を配布する前にライセンスを確認することはユーザーの役割です。

| サービス | いつ使う | 結果のライセンス |
| --- | --- | --- |
| Google フォント (`fonts.googleapis.com`) | 作品が`googleFont()`を歌うとき | フォントによって異なります。ほとんどはSIL OFL 1.1で、一部はApache-2.0です。フォントファイルはレンダリング中にブラウザが受信するだけで、リポジトリや出力フォルダには保存されません。画像に書いた文字には、OFL条件は適用されません。 |
| オープンバース (`api.openverse.org`) | 効果音解決（`sfx.py`）、絵解決（`art.py`）でキーなし | 効果音は基本的にCC0のみ選びます。 `FRAMEFORGE_SFX_LICENSES=cc0,by`でCC BYを許可する場合は、ジェネレータが`CREDITS.md`を書き、画像を配布するときにその著者の表示を一緒に載せる必要があります。図はCC0 SVGのみを選択し、Wikimedia Commonsを最初に見ます。 |
| `FRAMEFORGE_IMAGE_COMMAND` | ホストのイメージツールを接続したとき | そのツールの規約に従います。 |
| ポリヘブン (`api.polyhaven.com`) | `models.py`が3DモデルとHDRIを受け取るとき、キーなし | CC0です。受け取ったファイルとソースは`models.lock.json`に固定します。 |
| Blender(`blender`実行ファイル) | `blender.py`が`3d.json`のショットをヘッドレスでレンダリングするとき | BlenderはGPLですが、別のプロセスで実行するだけなので、Frameforgeコードには影響がなく、レンダリングされたイメージはユーザーのものです。 |
| macOS `say`、ココロオンエックス | `voice.py`がナレーションを作るとき | `say`の音声はmacOS使用条件を、kokoro-onnxはApache-2.0モデルの重みの条件に従います。音声ファイルはコミットしません。 |
| httpsメディアURL | `<Video>`、`<AnimatedImage>`、`getVideoMetadata`にhttpsアドレスを与えるとき | 元のファイルのライセンスに従います。ファイルは`.cache/remote/`にダウンロードされます。 |

外部サービスを一つも書かなくてもレンダリングできます。音楽と効果音は内蔵合成で、絵はモチーフキットに置き換えられます。
