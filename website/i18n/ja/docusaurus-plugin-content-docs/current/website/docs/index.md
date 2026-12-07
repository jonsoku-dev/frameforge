---
title: Frameforge
sidebar_label: 概要
slug: /
description: コマンドラインレンダラーとGrok Build用スキルを備えたオープンソースのReact動画エンジンです。
---

FrameforgeはMITライセンスのReact動画エンジンです。ReactとTypeScriptでモーショングラフィックスを書き、ChromeとFFmpegで書き出します。

## 作れるもの

- フレーム番号に応じて描画するReactコンポジションで、製品紹介動画、タイトルシーケンス、解説動画を作成できます。
- 作品のWAVファイルを `<Audio>` で読み込みます。Frameforgeはレンダリング時に音声をミックスします。
- MP4やPNGフレームを書き出し、文字の見切れ、空白や静止が続く区間、画面の点滅を検査できます。

## サンプルを試す

[Cafe Morning](https://github.com/jonsoku-dev/frameforge/tree/main/examples/samples/cafe-morning)にはReactコンポジションと制作ブリーフがあります。[クイックスタート](./quickstart.md)では最初の90フレームを書き出してMP4を確認します。

## Grok Buildで使う

リポジトリには、Grok Buildが制作ブリーフを読み、コンポジションを編集し、出力を検査する手順を記したスキルがあります。[Grok Buildガイド](./grok-build.md)には、設定手順とサンプル動画をレンダリングするプロンプトがあります。

## ドキュメントを探す

[ドキュメント一覧](https://github.com/jonsoku-dev/frameforge/blob/main/docs/README.md)から、インストール、API、サンプル、スキル、調査記録を参照できます。言語メニューから日本語、英語、韓国語のドキュメントを選べます。 翻訳の更新中は、リファレンスに最新の原文を表示します。

Frameforgeは独立した実装です。検証範囲は[互換性と検証記録](https://github.com/jonsoku-dev/frameforge/blob/main/docs/reference/verification.md)を参照してください。

[ソースコード](https://github.com/jonsoku-dev/frameforge) · [ライセンス](https://github.com/jonsoku-dev/frameforge/blob/main/LICENSE) · [APIリファレンス](https://github.com/jonsoku-dev/frameforge/blob/main/docs/reference/api.md)
