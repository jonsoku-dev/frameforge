---
title: Grok BuildでFrameforgeを使う
sidebar_label: Grok Build
slug: /grok-build
---

Frameforgeのスキルには、Grok Buildが制作ブリーフをReactコンポジションに落とし込み、レンダリングして出力を確認する手順が記されています。レンダリングはFrameforgeがローカルで実行します。

## Frameforgeのスキルを登録する

[Grok Build CLI](https://x.ai/build)をインストールし、[Frameforgeのクイックスタート](./quickstart.md)を完了します。新しくクローンしたFrameforgeのリポジトリで、POSIXシェルから次のコマンドを一度実行します。

```sh
mkdir -p .grok/skills
for skill in skills/frameforge-*; do
  ln -s "../../$skill" ".grok/skills/${skill##*/}"
done
grok inspect
```

このリンクで、クローンしたリポジトリにスキルを登録します。`grok inspect` の出力に `frameforge-create`、`frameforge-render`、`frameforge-check` があることを確認します。

## Grok Buildでサンプルをレンダリングする

FrameforgeのリポジトリでGrok Buildのセッションを開始し、次のプロンプトを入力します。

```text
frameforge-renderとframeforge-checkのスキルを使ってください。
examples/samples/cafe-morning/entry.tsxのCafeMorningコンポジションの
フレーム0〜89をrenders/cafe-morning-grok.mp4にレンダリングしてください。
ffprobeで映像コーデック、解像度、フレーム数、音声コーデックを確認して報告してください。
サンプルのソースファイルはそのままにしてください。
```

指定したパスのMP4を開き、報告されたストリーム情報を[クイックスタートの出力例](./quickstart.md)と比較します。このプロンプトではレンダリングとストリームの確認を行います。シーンを作成する場合は、別のセッションで `frameforge-create` スキルを使います。

[Frameforgeのスキル](https://github.com/jonsoku-dev/frameforge/tree/main/skills) · [Grok Build CLIでスキルを確認する方法](https://github.com/xai-org/grok-build/blob/main/crates/codegen/xai-grok-pager/docs/user-guide/08-skills.md#viewing-skill-details)
