# ホスト {#hosts}

スキルは、リポジトリ内の 7 つの `skills/frameforge-*/` フォルダーです。プラグインとして、リポジトリ (`docs/plugin.md`) とともにインストールされます。簡単なスキルとして、エージェントが参照する各フォルダーをリンクします。

| エージェント | 個人的な | プロジェクト |
| --- | --- | --- |
| クロード・コード | `~/.claude/skills/frameforge-*` | `.claude/skills/frameforge-*` |
| コーデックス | `~/.codex/skills/frameforge-*` | `.agents/skills/frameforge-*` |
| カーソル | `~/.cursor/skills/frameforge-*` | `.cursor/skills/frameforge-*` |
| グロクビルド | `~/.grok/skills/frameforge-*` | `.grok/skills/frameforge-*` |

`npm run skill:install` は、すべての `frameforge-*` フォルダーを存在する各個人の場所にシンボリックリンクし、残りをスキップします。要求された場合にのみインストールしてください。ホストによって実際に公開されるモデルを使用して、ユーザーのプロダクション モデルの好みを尊重します。方向、アセット、アニメーションの実装、リビジョンはすべて創造的な判断が必要です。想定される層に基づいてモデルをキットに制限しないでください。要求されたモデル設定を、ホストが公開しないランタイム ID とは別に記録します。承認されたイメージ/ベクター コマンドがすでに使用可能な場合、`FRAMEFORGE_IMAGE_COMMAND` は PNG パスまたは JSON `{paths: [...]}` を出力する `{prompt}` のテンプレートを受け入れます。利用可能だからといって、新しい有料サービスが許可されるわけではありません。
