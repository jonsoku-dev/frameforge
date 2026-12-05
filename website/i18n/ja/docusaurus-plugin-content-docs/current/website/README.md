# Frameforgeドキュメントサイト

Node.js 24以降を使い、`website/`で以下を実行します。

```sh
npm ci
npm run build
npm run serve
```

`http://localhost:3000/frameforge/`で公開用ビルドを開き、英語、韓国語、日本語を切り替えられます。編集中のページをすぐ確認するには、`npm start -- --locale ja`を実行します。別の言語を確認する場合は`ja`を対象の言語コードに置き換えます。

## ドキュメントの編集 {#edit-documentation}

リポジトリにあるMarkdown原本を編集します。サイトは`docs/`、`skills/`、`examples/`、リポジトリ直下の方針文書を直接読み込みます。英語の概要、クイックスタート、Grok Buildガイドは`website/docs/`にあります。翻訳ファイルは`website/i18n/<locale>/docusaurus-plugin-content-docs/current/`以下で原本と同じパスに置きます。文書を編集するときは翻訳も更新し、公開済みの見出しIDを保持します。翻訳チェックでは言語ファイルの不足を検出します。

リポジトリ内のファイルには相対Markdownリンクを使います。公開文書へのリンクはサイト内で、コード、ライセンスファイル、サンプルディレクトリへのリンクはGitHubで開きます。ドキュメント用のディレクトリを追加したら、`repository-docs.mjs`とサイドバーを更新します。

`npm test`で翻訳ファイルとリンク変換を確認します。Markdownやサイトのソースを変更するプルリクエストではGitHub Actionsがサイトをビルドします。対象の変更が`main`にプッシュされると、GitHub Pagesに公開します。
