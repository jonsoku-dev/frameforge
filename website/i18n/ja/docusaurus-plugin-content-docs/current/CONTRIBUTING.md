# 貢献ガイド {#기여-안내}

Frameforgeに貢献していただきありがとうございます。このドキュメントは、開発環境、確認コマンド、独立実装ルール、サンプルワークの作成順序、コミット方法、ドキュメントの場所をカバーします。

## 開発環境 {#개발-환경}

開発に必要なプログラムは[設置要件](docs/install.md#요구-사항)を確認してください。

```sh
git clone https://github.com/jonsoku-dev/frameforge.git
cd frameforge
npm ci
npm run dev        # 스튜디오 http://127.0.0.1:4317
```

パスごとのインストールと確認は[docs/install.md](docs/install.md)にあります。

## 確認コマンド {#확인-명령}

変更を送信する前に、以下をすべて通過します。

| コマンド | 確認するもの |
| --- | --- |
| `npx tsc --noEmit` | TypeScript strict タイプチェック |
| `npm test` | `tests/*.test.tsx` 全体（コア、パッケージOracle再生、スタジオ、CLI、ツール） |
| `npm run benchmark` | `compatibility-benchmark.json`の基準実行値再生。違いがあれば終了コード1 |
| `npm run build` | タイプチェックとViteプロダクションビルド |
| `npm run lint:video -- <entry.tsx>` | 作品の結晶性リント。変えた作品ごとに回します |
| `claude plugin validate .` | プラグインとマーケットプレイスマニフェスト（スキルやマニフェストを変えるとき） |

`npm run lint`というスクリプトはありません。コードスタイルのリンターは置かず、映像結晶性のリントのみあります。

Pythonスクリプトには独自のチェックがあります。 `scripts/assets/`を変えたら回します。

```sh
python3 scripts/assets/art.py --self-check
python3 scripts/assets/score.py --self-check
python3 scripts/assets/sfx.py
```

レンダラーを変更した場合は、短い区間を実際にレンダリングし、変更前の出力と比較します。

```sh
npm run render -- examples/samples/kit-launch/entry.tsx KitLaunch renders/after.mp4 --frame-range 0-89
node scripts/snapshot-diff.mjs --against renders/before.mp4 renders/after.mp4
```

## 独立実装ルール {#독립-구현-규칙}

FrameforgeはRemotionと提携していない独立した実装です。パブリックライセンス（MIT）を守るには、基準エンジンコードからのものがリポジトリに入ってはいけません。判断の根拠は[docs/legal/remotion-license-review.md](docs/legal/remotion-license-review.md)と[docs/legal/open-source-audit.md](docs/legal/open-source-audit.md)にあります。

**参考にしてもよいこと。**

- パブリックドキュメント（remotion.devのAPIドキュメントとガイド）
- npmパッケージに含まれる公開型宣言ファイル（`.d.ts`）
- npmパッケージをブラックボックスで実行して得られた入力と出力
- 基準リポジトリ公開テストが期待する値（テストが何を期待するが、実装ではない）

**してはいけないこと。**

- 基準エンジンの実装ファイル（`.ts`、`.tsx`、`.js`ソースとバンドルされた`dist/`コード）を開いて読み、移動、行単位で書き込み
- compositor バイナリ、FFmpeg ダイナミックライブラリ、Lambda 出力のデコンパイルまたは逆工学
- `remotion`または`@remotion/*`を`package.json`に入れる
- 基準エンジンがレンダリングしたマークアップ文字列をリポジトリにそのままコミットします。比較に必要な構造と数字だけをまとめておきます（`tests/oracle-digest.ts`）。

実装が詰まったらドキュメントと`.d.ts`で動作を決め、知らない部分はブラックボックス実行で観察します。観察ができなければ、その機能はサポートしていないというエラーを出して文書に書き留めます。

### Oracleの再作成 {#오라클-다시-만들기}

Oracleは、基準パッケージを実行して記録した入力・出力ペアです。テストはリポジトリの実装として同じ入力を実行して履歴と比較します。

1. リポジトリ**外**の空のフォルダを作成します。ベースパッケージはそのフォルダにのみインストールされます。

   ```sh
   mkdir -p ~/oracle-scratch && cd ~/oracle-scratch
   npm init -y
   npm install remotion@4.0.537
   ```

   必要なパッケージ（`@remotion/paths`など）も同じバージョンでインストールします。 tarballを固定するには、`npm pack remotion@4.0.537`のsha256を`compatibility-benchmark.json`の`reference.sha256`と比較します。

2. 生成スクリプトをそのフォルダに書き込みます。スクリプトは公開エクスポートのみを呼び出し、入力ごとに呼び出し、戻り値またはスローされたエラーメッセージを記録します。パッケージの内部パスをインポートしません。

3. 結果を`compatibility/<이름>.json`（数学APIは`compatibility-benchmark.json`）に書き込みます。ファイルの頭に`source`（パッケージとバージョン）、`generator`（スクリプト名）、`method`（何を比較するか）を置きます。マークアップは数字と構造の要約に減らされます。

4. リポジトリに戻って再生します。

   ```sh
   npm test
   npm run benchmark
   ```

5. 生成スクリプトとscratchフォルダはコミットしません。

基準エンジンライセンスは、個人と従業員3名以下の組織などに無料使用を許可します。 Oracleを再作成する人がその資格に該当するかどうかを自分で確認します。リポジトリ内の既存のOracleを再生するには、基準パッケージは必要ありません。

## サンプル作品を作る {#샘플-작품-만들기}

サンプルは、エンジン機能を示し、回帰をキャッチする作品です。ルールは[docs/samples/rules.md](docs/samples/rules.md)です。実際の会社、製品、ロゴ、数値は書きません。ブランドは仮想でなければなりません。

1. テンプレートをコピーします。

   ```sh
   cp -R examples/samples/_template examples/samples/<slug>
   mv examples/samples/<slug>/template.audio.json examples/samples/<slug>/audio.json
   ```

   `audio.json`の`"slug"`、`Spot.tsx`のコンポーネント名、`entry.tsx`のコンポジションidをslugに合わせて変更します。置換リストはテンプレートの`prompt.md`にあります。

2. `prompt.md`に企画を先に書きます。目的の文、ブリーフに合った色とフォントの役割、絶対フレームシーン表、音、検査フレームです。代表シーンを実際のアセットとして最初に実装し、配信サイズから批評します（`skills/frameforge-motion/references/visual-development.md`）。
3. アセットは、演出に合わせて直接製作したり、使用権のある資料を書き込みます。モチーフキット（`import {Cup} from '@/assets'`）と`assets.json`+`npm run art -- examples/samples/<slug>/assets.json`も必要に応じて選択できます。
4. `Spot.tsx`をフレーム関数として書き、`examples/samples/index.tsx`にインポートした行と`<Composition>`1行を加算します。
5. 音を作ります。 `npm run score -- examples/samples/<slug>/audio.json`
6. 検査します。

   ```sh
   npm run lint:video -- examples/samples/<slug>/entry.tsx
   npm run render -- examples/samples/<slug>/entry.tsx <Id> renders/samples/<slug>.mp4
   npm run frame-check -- renders/samples/<slug>.mp4
   node scripts/flash-check.mjs renders/samples/<slug>.mp4
   ```

7. コースを記録します。 `node scripts/process.mjs append examples/samples/<slug> '<json>'`。記録形式は[docs/studio/spec.md](docs/studio/spec.md)3節「プロセス可視性」です。

レンダリング結果（`renders/`）と生成された音・画像（`public/audio/generated/`、`public/assets/generated/`）はコミットしません。

## コミット方式 {#커밋-방식}

以下は提案するルールです。リポジトリに強制するツールはありません。

- タイトルは[従来のコミット](https://www.conventionalcommits.org/ko/v1.0.0/)形式で書き込みます。例：`feat(render): add --pipe encoding`、`fix(studio): reject non-loopback Host`、`docs: add uninstall guide`。
- 範囲(scope)は`core`、`packages`、`render`、`studio`、`audio`、`assets`、`cli`、`plugin`、`samples`、`docs`のいずれかを
- 1つのコミットには1つの変更だけが含まれ、その変更を確認したコマンドを本文に書きます。
- ユーザーに表示される変更は、[CHANGELOG.md](CHANGELOG.md)の次のバージョンセクションに1行になります。

## 文書の場所 {#문서-위치}

| 場所 | 内容 |
| --- | --- |
| `README.md` | 最初の画面。はじめに、クイックスタート、要件、書き方 |
| `AGENTS.md`, `CLAUDE.md` | エージェントガイドライン |
| `docs/install.md`, `docs/uninstall.md`, `docs/manual.md`, `docs/agent-install.md` | インストールと削除 |
| `docs/reference/` | API、スタジオ、レンダリング、検査、CLI、検証履歴 |
| `docs/guides/` | 企画・制作ガイド |
| `docs/samples/` | サンプルルールと結果 |
| `docs/studio/` | スタジオ設計書とコース記録規約 |
| `docs/legal/` | ライセンスレビューと公開前の確認 |
| `docs/research/` | 調査記録 |
| `skills/` | エージェントスキル。人物の文書と内容が重なっている場合は、両方を修正します |

完全なリストは[docs/README.md](docs/README.md)にあります。新しい文書を追加すると、そのリストにも1行を追加します。
