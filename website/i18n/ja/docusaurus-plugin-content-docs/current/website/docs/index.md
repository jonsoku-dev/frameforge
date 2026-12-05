---
title: Frameforge
sidebar_label: 概要
slug: /
description: ローカルスタジオ、コマンドラインレンダラー、Grok Build用スキルを備えたオープンソースのReact動画エンジンです。
---

FrameforgeはMITライセンスのReact動画エンジンです。ReactとTypeScriptでモーショングラフィックスを作り、ローカルスタジオでフレームごとに確認し、ChromeとFFmpegで書き出せます。

## 作れるもの

- フレーム番号に応じて描画するReactコンポジションで、製品紹介動画、タイトルシーケンス、解説動画を作成できます。
- シーンのコードと一緒に音声仕様の `audio.json` を管理できます。Frameforgeはレンダリング時に仕様に合わせて音楽や効果音を合成できます。
- MP4やPNGフレームを書き出し、文字の見切れ、空白や静止が続く区間、画面の点滅を検査できます。

## サンプルを試す

[Cafe Morning](https://github.com/jonsoku-dev/frameforge/tree/main/examples/samples/cafe-morning)には、Reactコンポジション、音声仕様、制作ブリーフが含まれています。[クイックスタート](./quickstart.md)では、最初の90フレームをレンダリングしてMP4を確認します。

## Grok Buildで使う

リポジトリには、Grok Buildが制作ブリーフを読み、コンポジションを編集し、出力を検査する手順を記したスキルがあります。[Grok Buildガイド](./grok-build.md)には、設定手順とサンプル動画をレンダリングするプロンプトがあります。

## ドキュメントを探す

[ドキュメント一覧](https://github.com/jonsoku-dev/frameforge/blob/main/docs/README.md)から、インストール、API、サンプル、スキル、調査記録を参照できます。概要、クイックスタート、Grok Buildガイドは3言語に対応しています。詳細資料は原文で表示され、主に韓国語です。

Frameforgeは独自実装のエンジンです。部分互換プロトタイプの検証範囲は[互換性と検証の記録](https://github.com/jonsoku-dev/frameforge/blob/main/docs/reference/verification.md)を参照してください。

[ソースコード](https://github.com/jonsoku-dev/frameforge) · [ライセンス](https://github.com/jonsoku-dev/frameforge/blob/main/LICENSE) · [APIリファレンス（韓国語）](https://github.com/jonsoku-dev/frameforge/blob/main/docs/reference/api.md)
