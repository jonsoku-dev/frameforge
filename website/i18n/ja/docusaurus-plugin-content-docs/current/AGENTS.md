# AGENTS.md {#agentsmd}

このファイルは、このリポジトリで動作するコーディングエージェント（Codex、Cursor、Grock Build、Claude Codeなど）のガイドラインです。人が読むインストール文書は[docs/manual.md](docs/manual.md)と[docs/install.md](docs/install.md)です。

## このリポジトリ {#이-저장소}

- FrameforgeはReactでビデオを作成するMITエンジンです。 Remotionと提携していない独立した実装です。
- パッケージ名は`frameforge-local`、リポジトリは<https://github.com/jonsoku-dev/frameforge>です。
- 作品は`examples/samples/<slug>/`にあります。新作は`examples/samples/_template/`から始まります。
- 作品を作るときは`skills/frameforge-create/SKILL.md`、検査は`skills/frameforge-check/SKILL.md`に従います。全体のルールは`skills/frameforge-best-practices/SKILL.md`です。
- Remotion 実装ファイルを開いたり移動したりしません。ルールは[CONTRIBUTING.md](CONTRIBUTING.md)の「独立実装ルール」です。

## クローンから最初のレンダーとスタジオまで {#클론부터-첫-렌더와-스튜디오까지}

順番に実行します。各ステップの「成功」条件を確認してから、次のステップに進みます。失敗した場合は、以下の「失敗したとき」の表を見てください。

### 1. 必要なプログラムの確認 {#1-필요한-프로그램-확인}

```sh
node -v                                   # 성공: v24 이상
ffmpeg -version | head -1                 # 성공: ffmpeg version ...
ffprobe -version | head -1                # 성공: ffprobe version ...
python3 -c "import numpy; print(numpy.__version__)"   # 성공: 버전 숫자
```

Chromeのパスを見つけます。レンダラーは以下のパスを順番に見て、なければ`CHROME_PATH`を要求します。

```sh
# macOS
ls "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" "/Applications/Chromium.app/Contents/MacOS/Chromium" 2>/dev/null
# Linux
ls /usr/bin/chromium /usr/bin/chromium-browser /usr/bin/google-chrome 2>/dev/null
```

1つも表示されない場合は、インストールされているChrome実行可能ファイルのパスを見つけて`export CHROME_PATH=<경로>`と指定します。たとえば、Linuxの`google-chrome-stable`やWindowsの`chrome.exe`はデフォルトのリストにありません。

### 2. クローンと依存性 {#2-클론과-의존성}

```sh
git clone https://github.com/jonsoku-dev/frameforge.git
cd frameforge
npm install
```

成功：`node_modules/`が発生し、エラーなしで終了します。すでにクローン内にある場合は、`git clone`と`cd`はスキップされます。

### 3. スモークテスト {#3-스모크-테스트}

```sh
npm test
```

成功：最後の要約に`fail 0`が表示されます。

### 4. 最初のレンダー {#4-첫-렌더}

```sh
npm run render -- examples/samples/cafe-morning/entry.tsx CafeMorning renders/samples/first.mp4 --frame-range 0-89
```

成功：最後に`"frames": 90`と`"seconds"`のJSONが出力され、`renders/samples/first.mp4`が発生します。音楽と効果音は、このコマンドが最初に`public/audio/generated/cafe-morning/`に作成されます。同じファイルがすでに存在する場合、レンダラーは`Output already exists`で停止するため、別の名前を書き込むか既存のファイルを消去します。

確認してください。

```sh
ffprobe -v error -show_entries stream=codec_name,width,height,nb_frames -of csv=p=0 renders/samples/first.mp4
```

成功：`h264,1920,1080,90`と`aac`行が出ます。

### 5. 画面構成の確認 {#5-화면-구성-검사}

```sh
npm run frame-check -- renders/samples/first.mp4
```

`frame-check`は完成した映像を片付けるツールです。最後の1秒（30fpsから30フレーム、`--hold`に切り替わる）を終了停止で見て抜いてジャンプします。時間基準は、ビデオのfpsを読み取り、秒単位で調整します。 3秒間の区間レンダーは導入部の空画面のため`FAIL: thin share ...`が出るのが正常です。このステップの成功条件は、ツールが実行され、`coverage`、`empty`、`static`、`motion share`、`huddled share`、`thin`行を出力することです。

作品全体で確認するには`kit-launch`を最後までレンダリングします（約46秒かかりました）。 kit-launchは凍った区間基準（1秒）ができる前に作られ、今は`FAIL: frozen ...`が出てきます。旧基準の停止指標だけを見ると通過します（`docs/research/benchmark-loop.md`）。

```sh
npm run render -- examples/samples/kit-launch/entry.tsx KitLaunch renders/samples/kit-launch-check.mp4
npm run frame-check -- renders/samples/kit-launch-check.mp4     # 성공: frozen 외의 실패 없음
```

### 6. スタジオ {#6-스튜디오}

```sh
VIDEO_ENTRY=examples/samples/cafe-morning/entry.tsx npm run dev
```

成功：<http://127.0.0.1:4317>が応答します。確認は`curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:4317/`が`200`を出力することです。ユーザーにこの URL を通知します。サーバーは127.0.0.1でのみ開きます。 `VIDEO_ENTRY`なしで`npm run dev`で浮かせると、サンプル全体（`examples/samples/index.tsx`）が開きます。サーバーは引き続き実行されるため、バックグラウンドで表示され、作業が終了するとオフになります。

### 7. プラグインやスキルのインストール（選択） {#7-플러그인이나-스킬-설치선택}

ユーザーが必要なときにのみ行います。今実行しているホストに合ったものを選びます。

| ホスト | コマンド | 確認 |
| --- | --- | --- |
| クロード・コード | `claude plugin marketplace add jonsoku-dev/frameforge`次 `claude plugin install frameforge@frameforge` | `claude plugin list`に`frameforge@frameforge`、`Status: ✔ enabled` |
| コーデックス | `codex plugin marketplace add jonsoku-dev/frameforge`次 `codex plugin add frameforge@frameforge` | `codex plugin list`の`frameforge@frameforge`行に`not installed`がない |
| カーソル | `git clone https://github.com/jonsoku-dev/frameforge.git ~/.cursor/plugins/local/frameforge`後再起動 | `ls ~/.cursor/plugins/local/frameforge/skills` |
| Grok Build、スキルフォルダのみを読むホスト | このクローンから`npm run skill:install` | \`ls -l ~/.grok/skills | grep フレームフォージ\` |

ローカルクローンをマーケットプレイスに書き込むには、`jonsoku-dev/frameforge`の代わりにクローンパスを与えます。インストールしたスキルは新しいセッションで見えます。詳細は[docs/install.md](docs/install.md)です。

## 失敗したとき {#실패했을-때}

| 症状 | 原因 | やるべきこと |
| --- | --- | --- |
| `Set CHROME_PATH to your installed Chrome/Chromium executable.` | デフォルトパスにChromeがありません | Chrome実行可能ファイルのパスを見つけて`CHROME_PATH=<경로> npm run render -- ...`でやり直す |
| レンダリング中 `Port 4318 is already in use` | 他のレンダーやスタジオ出力タブは4318です | `FRAMEFORGE_PORT=4319 npm run render -- ...`のように別のポートで実行 |
| スタジオで`Port 4317 is already in use` | 他のスタジオが実行中 | そのサーバーを書くか、`npm run dev -- --port 4330`で表示し、そのURLを教えてください |
| `ModuleNotFoundError: No module named 'numpy'` | Pythonにnumpyなし | `python3 -m pip install --user numpy`後再度実行。 Homebrew Pythonがこれを妨げると`brew install numpy` |
| `ffmpeg`や`ffprobe`が見つかりません | PATHにはありません | インストールするか、`FFMPEG_PATH`、`FFPROBE_PATH`で指定 |
| ファイル操作で`EPERM`、`EBUSY` | 他のプロセス（スタジオ、エディタ、同期ツール）がファイルを保持している | 数秒待った同じコマンドを再実行します。続行すると、そのファイルを書き込むプロセスをユーザーに通知します |
| `Output already exists: ...` | 出力ファイルがすでに存在する | 別の出力名を書き込むか、既存のファイルを消去 |
| `Clipped text: ...` | 文字がマスクから切り取られる | 作品のマスク余裕を増やす。 `docs/reference/quality-checks.md`参考 |
| `Sound effects ... apart`または`Four sound effects within 4 s` | 効果音が高すぎる | `audio.json`の効果音間隔を0.5秒以上、4秒に3以下に固定 |

## 作業ルール {#작업-규칙}

- 確認コマンド。タイプは`npx tsc --noEmit`、テストは`npm test`、作品の決定性は`npm run lint:video -- <entry.tsx>`です。
- レンダリング結果は`renders/`、生成された音と絵は`public/audio/generated/`、`public/assets/generated/`に積み上げられます。すべてgitignoreターゲットであり、コミットしません。
- 秘密値（トークン、パスワード）はファイルに書き込まれません。環境変数のリストは[docs/install.md](docs/install.md#환경-변수)です。
- 除去は[docs/uninstall.md](docs/uninstall.md)の順序に従います。
