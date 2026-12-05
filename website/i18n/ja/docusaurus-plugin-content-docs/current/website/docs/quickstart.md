---
title: 最初の動画をレンダリングする
sidebar_label: クイックスタート
slug: /quickstart
---

`CafeMorning` の冒頭3秒をレンダリングし、映像と音声のストリームを確認します。

## サンプルをプレビューする

Node.js 24以降、ChromeまたはChromium、`ffprobe` を含むFFmpeg、NumPyをインストールしたPython 3が必要です。ブラウザーのパスと環境変数は[インストールガイド（韓国語）](https://github.com/jonsoku-dev/frameforge/blob/main/docs/install.md)を参照してください。

```sh
git clone https://github.com/jonsoku-dev/frameforge.git
cd frameforge
npm ci
npm run dev
```

[ローカルスタジオ](http://127.0.0.1:4317/)を開き、サンプル一覧から `cafe-morning` を選びます。コンポジションIDは `CafeMorning` です。

## MP4を書き出して確認する

別のターミナルを開き、Frameforgeのリポジトリで次のコマンドを実行します。

```sh
npm run render -- examples/samples/cafe-morning/entry.tsx CafeMorning renders/cafe-morning.mp4 --frame-range 0-89
ffprobe -v error -show_entries stream=codec_name,width,height,nb_frames -of csv=p=0 renders/cafe-morning.mp4
```

1920 × 1080で90フレームのH.264映像と、AAC音声のストリームが出力されます。Frameforgeは既存ファイルを保護するため、再実行する場合は別の出力パスを指定します。

[サンプルのソース](https://github.com/jonsoku-dev/frameforge/tree/main/examples/samples/cafe-morning) · [レンダリングリファレンス（韓国語）](https://github.com/jonsoku-dev/frameforge/blob/main/docs/reference/rendering.md)
