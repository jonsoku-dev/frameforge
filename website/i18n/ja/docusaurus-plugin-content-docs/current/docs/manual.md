# 最初からフォローする {#처음부터-따라-하기}

この文書は、何もインストールされていないコンピュータから最初の画像を作成して消去するまでを人が一歩ずつ従うためのガイドです。各段階に期待する出力をつけました。出力は、2026-10-20でmacOS（Apple Silicon）で実行した結果を減らしたものです。パスと時間はコンピュータによって異なります。

エージェントに委任するには[agent-install.md](agent-install.md)を、インストールパスごとの詳細と環境変数は[install.md](install.md)を表示します。

## 1. 必要なプログラムのインストール {#1-필요한-프로그램-설치}

Node.js 24以降、Git、FFmpeg（ffprobeを含む）、Python 3とnumpy、Chromeが必要です。

### macOS (自作) {#macos-homebrew}

```sh
brew install node@24 git ffmpeg python numpy
brew install --cask google-chrome
```

`node@24`はkeg-onlyとPATHにすぐ上がらない場合があります。インストールの終わりにHomebrewが通知する`echo 'export PATH=...' >> ~/.zshrc`行を実行します。すでにnvmのようなバージョンマネージャを書いている場合は、`nvm install 24`に置き換えます。

### Ubuntu（適切） {#ubuntu-apt}

UbuntuデフォルトリポジトリのNodeは24より古いため、NodeSourceリポジトリから受け取ります。

```sh
curl -fsSL https://deb.nodesource.com/setup_24.x | sudo -E bash -
sudo apt install -y nodejs git ffmpeg python3 python3-numpy chromium-browser
```

Chromeを書き込むには、Googleの`.deb`をインストールします。このとき、実行可能ファイルがレンダラーのデフォルトリスト（`/usr/bin/chromium`、`/usr/bin/chromium-browser`、`/usr/bin/google-chrome`）にない場合は、`export CHROME_PATH=$(command -v google-chrome-stable)`のように指定します。 Ubuntuの手順は、この記事を書くときには実行されませんでした。

### Windows (ウィンジェット) {#windows-winget}

```powershell
winget install OpenJS.NodeJS.LTS Git.Git Gyan.FFmpeg Python.Python.3.13 Google.Chrome
py -m pip install numpy
```

Windowsでは確認していません。既知の違いが3つあります。レンダラーのデフォルトのChromeリストにWindowsパスがないため、`CHROME_PATH`が必要です（`$env:CHROME_PATH = "C:\Program Files\Google\Chrome\Application\chrome.exe"`）。 npmスクリプトは`python3`を呼び出すので、その名前でPythonを実行する必要があります。 `npm run skill:install`はシンボリックリンクを作成するため、開発者モードまたは管理者権限が必要です。詰まった場合は、WSL2のUbuntuで上記のUbuntu手順に従う方が安全です。

### 確認 {#확인}

```sh
node -v
ffmpeg -version | head -1
ffprobe -version | head -1
python3 -c "import numpy; print(numpy.__version__)"
```

期待される出力:

```text
v24.20.0
ffmpeg version 7.1.1 Copyright (c) 2000-2025 the FFmpeg developers
ffprobe version 7.1.1 Copyright (c) 2007-2025 the FFmpeg developers
2.4.4
```

Nodeがv24未満の場合、レンダラーはChromeに接続できません。

## 2.クローンとインストール {#2-클론과-설치}

```sh
git clone https://github.com/jonsoku-dev/frameforge.git
cd frameforge
npm ci
npm test
```

期待出力（最後の部分）：

```text
ℹ pass 144
ℹ fail 0
```

テストの数はバージョンによって異なります。 `fail 0`であればいいです。

## 3. 最初のレンダー {#3-첫-렌더}

サンプル`cafe-morning`の最初の3秒をレンダリングします。

```sh
npm run render -- examples/samples/cafe-morning/entry.tsx CafeMorning renders/cafe-morning.mp4 --frame-range 0-89
```

期待出力（短縮）：

```text
{"slug": "cafe-morning", "files": ["music.wav", ...]}
30/90 frames
60/90 frames
90/90 frames
{
  "outputLocation": ".../renders/cafe-morning.mp4",
  "composition": {"id": "CafeMorning", "width": 1920, "height": 1080, "fps": 30, "durationInFrames": 600},
  "frames": 90,
  ...
  "seconds": 11.0
}
```

最初の行は音楽とエフェクト音の生成結果です。初めて実行するときは、生成に数秒かかります。ファイルを確認してください。

```sh
ffprobe -v error -show_entries stream=codec_name,width,height,nb_frames -of csv=p=0 renders/cafe-morning.mp4
```

```text
h264,1920,1080,90
aac,142
```

`Set CHROME_PATH to your installed Chrome/Chromium executable.`が出たら、Chromeパスを`CHROME_PATH`に指定してもう一度実行します。 `Output already exists`が出たら出力ファイルの名前を変更します。

## 4. スタジオを開く {#4-스튜디오-열기}

```sh
VIDEO_ENTRY=examples/samples/index.tsx npm run dev
```

ブラウザで<http://127.0.0.1:4317>を開きます。左のリストから作品を選んで再生します。右側のタブは計画、コース、調整、出力です。 \[出力\]タブでレンダリングを要求すると、結果が`renders/studio/<slug>/`になります。ドラッグするときは、端末でCtrl + Cを押します。

`Port 4317 is already in use`が出ると、他のスタジオがすでに浮いているのです。そのウィンドウを書くか、`npm run dev -- --port 4330`で表示して<http://127.0.0.1:4330>を開きます。

タブ固有の説明は[リファレンス/studio.md](reference/studio.md)にあります。

## 5. テンプレートで作品を作る {#5-템플릿으로-작품-만들기}

エンジンリポジトリに触れないように、外部フォルダにプロジェクトを作成します。

```sh
npm link                      # 엔진 저장소에서 한 번
frameforge init ~/my-films
cd ~/my-films
frameforge new demo-spot
```

期待される出力:

```text
/Users/you/my-films 를 만들었습니다. cd /Users/you/my-films && frameforge new <slug>
/Users/you/my-films/films/demo-spot 를 만들고 /Users/you/my-films/films/index.tsx 에 DemoSpot 를 등록했습니다.
```

`films/demo-spot/`に5つのファイルがあります。

| ファイル | 修正する内容 |
| --- | --- |
| `prompt.md` | 企画。まず書きます。目的の文、カラーネット、フォント2つ、シーンテーブル |
| `Spot.tsx` | フレーム関数画面と動き |
| `assets.tsx` | 直接描いた絵（必要なとき） |
| `audio.json` | 音楽の雰囲気、速い、区間、効果音 |
| `entry.tsx` | この作品のみ登録するエントリファイル |

ルールは[サンプル/ルール.md](samples/rules.md)、書き方は[ガイド/モーショングラフィックス.md](guides/motion-graphics.md)にあります。修理中はスタジオとして見てください。

```sh
frameforge score demo-spot
frameforge studio
```

## 6. レンダーと検査 {#6-렌더와-검사}

```sh
frameforge lint demo-spot
frameforge render demo-spot DemoSpot out.mp4
frameforge check out.mp4
```

`lint`は`"findings": []`ならパスです。テンプレートのままレンダリングすると、600フレームに約52秒かかりました。 `check`の期待出力（縮小）：

```text
out.mp4 1920x1080 600f (hold 60)
  coverage min ... median ...
  ...
  PASS
{
  ...
  "pass": true
}
```

前の部分は`frame-check`（空の画面、停止、中央の詰まり、小さな要素）、後の部分は`flash-check`（ちらつき）です。 `FAIL: static ...`は4秒以上止まった区間、`FAIL: thin share ...`はヘッドライン級要素のないフレームが多いという意味です。基準は[サンプル/ルール.md](samples/rules.md)の構成最小値です。 `frame-check`は映像一片全体を計る道具で、短く切った区間は失敗することがあります。

検査ツールの説明は[リファレンス/quality-checks.md](reference/quality-checks.md)にあります。

## 7. クリア {#7-지우기}

完全な順序と確認コマンドは[uninstall.md](uninstall.md)にあります。この文書のようにインストールした場合は、下に終了します。

```sh
npm unlink -g frameforge-local        # 엔진 저장소에서
rm -rf ~/my-films                     # 남길 작품은 먼저 옮깁니다
cd .. && rm -rf frameforge            # 생성된 소리, 그림, 캐시도 함께 지워집니다
which frameforge                      # 아무것도 출력하지 않으면 끝
```
