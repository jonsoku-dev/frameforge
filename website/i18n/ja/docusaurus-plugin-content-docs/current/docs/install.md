# インストール {#설치}

このページでは、Frameforgeのインストール方法と各手順の確認コマンドを説明します。削除方法は[アンインストール](uninstall.md)を参照してください。

インストール前に[要件](#요구-사항)を確認してください。OS別のセットアップコマンドは[手順ガイド](manual.md#1-필요한-프로그램-설치)にあります。

| 方法 | 用途 |
| --- | --- |
| [1. リポジトリの入手](#1-저장소-받기) | すべての手順でこのクローンを使用します。 |
| [2. グローバル `frameforge` コマンド](#2-전역-frameforge-명령) | リポジトリの外にあるフォルダーで動画を作る場合 |
| [3. Claude Codeプラグイン](#3-claude-code-플러그인) | Claude Codeでスキルとして使う場合 |
| [4. Codexプラグイン](#4-codex-플러그인) | Codex CLIまたはChatGPTデスクトップで使う場合 |
| [5. Cursor](#5-cursor) | Cursorで使う場合 |
| [6. スキルフォルダのみを読むホスト](#6-스킬-폴더만-읽는-호스트) | Grok Buildのようにプラグインなしでスキルフォルダを読むホスト |
| [7. MCPサーバー](#7-mcp-서버) | Claude Desktop, claude.ai, ChatGPT, OpenAI Responses・Agents SDKのようにスキルの代わりにMCPツールでエンジンを呼ぶとき。 Claude CodeとCodexプラグインもこのサーバーを一緒に起動します。 |

## 要件 {#요구-사항}

| アイテム | 必要に応じて | 内容 |
| --- | --- | --- |
| Node.js | いつも | 24以上。レンダラーはNode.js組み込みの`WebSocket`でChromeに接続します。 `package.json`に`engines`フィールドはありません。 Node 24.20.0、npm 11.19.0で確認しました。 |
| ChromeまたはChromium | レンダリング | 以下のパスを順に探します。 `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`、`/Applications/Chromium.app/Contents/MacOS/Chromium`、`/usr/bin/chromium`、`/usr/bin/chromium-browser`、`/usr/bin/google-chrome`。別の場所にインストール済みの場合は、`CHROME_PATH`を指定します。 Chrome 155で確認しました。 |
| FFmpeg、ffprobe | レンダリング、検査、`<Video>` | `PATH`にあるか、`FFMPEG_PATH`、`FFPROBE_PATH`で指定します。 FFmpeg 7.1.1で確認しました。 |
| Python 3、numpy | 音のある作品、アセット解決 | `scripts/assets/score.py`がnumpyで音楽と効果音を合成します。 Python 3.14.4、numpy 2.4.4で確認しました。 |
| vtracer | 任意 | `FRAMEFORGE_IMAGE_COMMAND`で作成したPNGをSVGに置き換えたときのみ書き込みます。なければ、`art.py`は`pip install --user vtracer==0.6.15`を一度試み、失敗した場合はPNGをそのまま書き込みます。 |
| ネットワーク | 選択 | `googleFont()`はGoogle Fontsからフォントを受け取ります。 Openverse検索とhttpsメディアのダウンロードもネットワークを書き込みます。 |

環境変数の完全なリストとデフォルト値は[環境変数](#환경-변수)にあります。

## 1. リポジトリの入手 {#1-저장소-받기}

1. リポジトリをクローンします。

   ```sh
   git clone https://github.com/jonsoku-dev/frameforge.git
   cd frameforge
   ```

2. 依存関係をインストールします。 `package-lock.json`に固定されたバージョンをそのまま受け取るには、`npm ci`を書き込みます。

   ```sh
   npm ci
   ```

3. ツールが表示されていることを確認してください。

   ```sh
   node --version        # v24 이상
   ffmpeg -version | head -1
   ffprobe -version | head -1
   python3 -c "import numpy; print(numpy.__version__)"
   ```

4. エンジンが動作していることを確認してください。

   ```sh
   npx tsc --noEmit
   npm test
   npm run dev           # http://127.0.0.1:4317 에서 스튜디오가 열리면 성공. Ctrl+C로 끕니다.
   ```

5. レンダーになることを確認してください。 Chromeが見つからないと、`Set CHROME_PATH to your installed Chrome/Chromium executable.`エラーが発生します。

   ```sh
   npm run render -- examples/samples/cafe-morning/entry.tsx CafeMorning renders/cafe-morning.mp4 --frame-range 0-89
   ffprobe -v error -show_entries stream=codec_name,width,height -of csv=p=0 renders/cafe-morning.mp4
   ```

   `h264,1920,1080`と`aac`行が出れば成功です。

## 2. グローバル `frameforge` コマンド {#2-전역-frameforge-명령}

`bin/frameforge.mjs`はエンジンリポジトリの外のフォルダから映像を作成するCLIです。 `npm link`で`PATH`に上げます。

1. エンジンリポジトリからリンクします。グローバルパッケージ名は`frameforge-local`、コマンド名は`frameforge`です。

   ```sh
   npm link
   ```

2. 確認してください。

   ```sh
   which frameforge
   npm ls -g --depth=0 | grep frameforge-local
   frameforge help
   ```

   `frameforge-local@0.1.0 -> <엔진 경로>`が表示され、`frameforge help`がコマンドリストを出力すると成功です。

3. プロジェクトを作成します。

   ```sh
   frameforge init ~/my-films
   cd ~/my-films
   frameforge new demo-spot
   frameforge lint demo-spot
   ```

   `init`は`films/_template/`、`films/index.tsx`、`frameforge.json`、`package.json`、`README.md`を作成します。 `new demo-spot`は`films/demo-spot/`を作成し、`films/index.tsx`に`DemoSpot`を登録します。 `lint`が`"findings": []`を含むJSONを出力すると成功です。

`npm link`を書き込まない場合は、すべてのコマンドを`node <엔진 경로>/bin/frameforge.mjs <명령>`と呼びます。 CLIがエンジンとプロジェクトを見つける方法は[参照/cli.md](reference/cli.md)にあります。

## 3. Claude Codeプラグイン {#3-claude-code-플러그인}

リポジトリルートの`.claude-plugin/marketplace.json`が`frameforge`というマーケットプレイスを宣言し、その中に`frameforge`プラグインが一つあります。

1. マーケットプレイスを追加します。 GitHub `owner/repo`やローカルクローンパスを与えます。

   ```sh
   claude plugin marketplace add jonsoku-dev/frameforge
   # 또는 로컬 클론
   claude plugin marketplace add /path/to/frameforge
   ```

2. プラグインをインストールします。

   ```sh
   claude plugin install frameforge@frameforge
   ```

   インタラクティブにインストールするには、Claude Codeセッションで`/plugin`を開き、`frameforge`マーケットプレイスから選択します。

3. 確認してください。

   ```sh
   claude plugin marketplace list     # frameforge, 로컬 클론이면 Source: Folder (<경로>)
   claude plugin list                 # frameforge@frameforge, Status: enabled
   claude plugin validate /path/to/frameforge   # 로컬 클론이 있을 때
   ```

   新しいセッションで`/frameforge:frameforge-create 20초 제품 소개 모션그래픽`を入力してスキルが浮かぶかどうかを確認します。

開発中は、インストールせずに1つのセッションにのみ呼び出すことができます。

```sh
claude --plugin-dir /path/to/frameforge
```

## 4. Codexプラグイン {#4-codex-플러그인}

ストレージルートの`.agents/plugins/marketplace.json`がCodex用の`frameforge`マーケットプレイスで、`.codex-plugin/plugin.json`がプラグインマニフェストです。

1. マーケットプレイスを追加します。 `owner/repo[@ref]`、Git URL、ローカルパスを受け取ります。

   ```sh
   codex plugin marketplace add jonsoku-dev/frameforge
   # 또는 로컬 클론
   codex plugin marketplace add /path/to/frameforge
   ```

2. プラグインをインストールします。どちらかを書いてください。

   ```sh
   codex plugin add frameforge@frameforge
   ```

   または、`codex`セッションで`/plugins`を開き、`frameforge`をインストールします。

3. 確認してください。

   ```sh
   codex plugin marketplace list       # frameforge  <경로>
   codex plugin list | grep frameforge # frameforge@frameforge 줄의 상태가 not installed가 아님
   grep -n frameforge ~/.codex/config.toml
   ```

   `~/.codex/config.toml`に`[marketplaces.frameforge]`ブロックができます。新しいセッションで`$frameforge-create 20초 제품 소개 모션그래픽`でスキルを呼びます。

### インストールされたコードの確認とキャッシュの保存 {#설치된-코드-확인과-캐시-보존}

マーケットプレイスソースを更新しても、すでに実行されているMCPサーバーまたはインストールキャッシュが同じコードであると仮定しないでください。 `codex plugin marketplace list`でソースパスを確認し、インストールキャッシュのバージョンフォルダも確認します。デフォルトのCodexホームでバージョンが`0.1.0`の例：

```sh
ls ~/.codex/plugins/cache/frameforge/frameforge/
frameforge_cache=~/.codex/plugins/cache/frameforge/frameforge/0.1.0
if [ -e "$frameforge_cache/.git" ]; then
  git -C "$frameforge_cache" status --short --branch
  git -C "$frameforge_cache" rev-parse HEAD
fi
```

バージョンが異なる場合は、パスを物理フォルダに合わせて置き換えます。 Git情報がないと、このコマンドでソースリビジョンを確認できません。 `git status`は無視された生成ファイルを表示しないため、保存するファイルは別々に確認します。

`codex plugin remove`はインストールキャッシュも削除します。キャッシュに変更したファイルまたは保存する製品がある場合は、まず別々に保存し、削除する内容を確認してから削除します。 `codex plugin marketplace upgrade`はGitマーケットプレイスのスナップショットを更新するコマンドで、ローカルマーケットプレイスの作業ツリーを更新しません。インストールまたは更新後、新しいセッションで必要なツールの実際の動作を再確認してください。

## 5. カーソル {#5-cursor}

Cursorは、ローカルプラグインフォルダにリポジトリをクローンして再起動する方法です。

```sh
git clone https://github.com/jonsoku-dev/frameforge.git ~/.cursor/plugins/local/frameforge
cd ~/.cursor/plugins/local/frameforge
npm ci
```

カーソルを再起動して確認します。

```sh
ls ~/.cursor/plugins/local/frameforge/skills    # frameforge-* 폴더 11개
```

この経路は`docs/plugin.md`の案内を移したものです。 Cursorでプラグインが実際にロードされているかどうかは、この記事を書くときに確認しませんでした。 Cursorがスキルフォルダ（`~/.cursor/skills`）を読むなら6回の方法にもなります。

## 6. スキルフォルダのみを読むホスト {#6-스킬-폴더만-읽는-호스트}

Grok Buildのように、プラグインマニフェストなしでスキルフォルダを読み取るホストにスキルをシンボリックリンクします。

```sh
npm run skill:install
```

このコマンドは、`~/.claude/skills`、`~/.codex/skills`、`~/.cursor/skills`、`~/.grok/skills`のうち既にあるフォルダにのみ`skills/frameforge-*`11個をリンクします。ないフォルダは`skip <경로> (no such folder)`にスキップします。ターゲットに同じ名前が既にある場合は消去して再リンクするため、同じ名前の自分で作成したフォルダがある場合は最初に移動します。

確認してください。

```sh
ls -l ~/.grok/skills | grep frameforge     # frameforge-* -> <엔진 경로>/skills/frameforge-*
npm run skill:uninstall -- --dry-run       # 지울 링크 목록만 출력, 아무것도 지우지 않음
```

## 7. MCPサーバー {#7-mcp-서버}

`frameforge mcp`は、CLIコマンドをMCPツールとして発行するサーバーです（`mcp/server.mjs`）。エンジンロジックはなく、ツールごとに決まった引数で`bin/frameforge.mjs`をシェルなしで実行します。エンジンはローカルで回転し、キーは必要ありません。 OpenAI または Anthropic モデル呼び出しはユーザーのホストが行います。

| ツール | すること |
| --- | --- |
| `project_init` | プロジェクトフォルダを作成し、それ以降の呼び出しのデフォルトプロジェクトにする |
| `film_new`, `film_list` | テンプレートから作品を作る、作品リストとコンポジションid |
| `film_files` | `films/<slug>/`の中のファイル一覧・読み込み・書き込み。絶対パス、`..`、シンボリックリンクは拒否 |
| `brief_check`, `lint` | ブリーフ検査、結晶性リント |
| `score` | `audio.json`で音楽と効果音を生成 |
| `audio_snapshot_prepare` | 指定されたプロジェクトWAV全体を読み、明示した新しいマニフェストを満たします（POSIXのみ、ソースと現在のソース一致は未検証） |
| `render` | 全体やフレーム区間を`<프로젝트>/renders/`のMP4で。パスとレンダラーJSONの要約を返し、進捗通知を送信します。基本60分後に中断 |
| `contact_sheet`, `still` | 複数フレームシート、1フレーム（基本0.5倍）をPNG画像に返す |
| `video_frames` | プロジェクトの保存されたMP4でフレームとオリジナルSHA・タイムスタンプを返す（POSIX専用、再生・リスニングではない） |
| `check` | `frameforge check --json`の表 |
| `studio_start`, `studio_stop` | スタジオを127.0.0.1に浮かべ、URLを返し、起動中もオフ。開始要求をキャンセルすると、起動中のスタジオをオフにします。ポートが使用中であるか、すでに別のプロジェクト・ポートのスタジオがあると失敗する |
| `read_skill` | スキルや参考文書（`frameforge-motion`、`frameforge-best-practices/bespoke`など）を名前で読みます。名前なしで呼ぶならリスト |

プロンプト`make_motion_film`、`make_explainer`はリクエスト原文を受けて、ブリーフ→コンセプト→`film_files`で直接書いたコード→`score`→`contact_sheet`→第2トリム→`render`→`check`の順番をモデルにします。

共通の準備は[1. リポジトリの入手](#1-저장소-받기)です（`npm ci`がMCP SDKも設置）。プロジェクトは`--project <폴더>`、環境変数`FRAMEFORGE_PROJECT_DIR`、現在のフォルダ順に決め、`frameforge.json`がなければエンジンの`examples/samples`を書き込みます。ツールごとに`project`（絶対パス）引数に置き換えることもできます。

```sh
node bin/frameforge.mjs mcp --help          # 이 클론에서. npm run mcp, npx frameforge mcp도 같음
frameforge mcp --project ~/my-films         # npm link 뒤 어디서나(stdio)
frameforge mcp --http --port 4319           # http://127.0.0.1:4319/mcp
```

`npx frameforge-local mcp`はnpmレジストリにパッケージがないため、`npm link`でグローバルにアップロードされたクローンを呼び出します。リンクしたクローンがこのバージョンより古い場合は、`모르는 명령: mcp`が表示されるので、そのクローンを更新または再リンクします。

HTTPモードは127.0.0.1でのみ開き、`Host`ヘッダーが`127.0.0.1:<포트>`または`localhost:<포트>`でない場合は403でブロックします（DNSリバインディング防御）。トンネルを書くと、`--allow-host <터널 호스트>`を追加し、環境変数`FRAMEFORGE_MCP_TOKEN`に16文字以上の任意の文字列を含める必要があります（存在しないとサーバーは起動しません）。すべてのリクエストは`Authorization: Bearer <토큰>`ヘッダーを送信するか、ヘッダーを送信しないホストの場合は`/mcp/<토큰>`パスを書き込みます。トークンをファイルに書き込まないでください。書き込み時にのみトンネルを開いて、終了すると閉じます。

### クロード・コード {#claude-code}

[3. Claude Codeプラグイン](#3-claude-code-플러그인)を設置すると、`.claude-plugin/plugin.json`の`mcpServers`が`node ${CLAUDE_PLUGIN_ROOT}/bin/frameforge.mjs mcp`を浮かせます。デフォルトプロジェクトはセッションのプロジェクトフォルダ（`CLAUDE_PROJECT_DIR`）です。サーバーにはプラグインフォルダの`node_modules`が必要なので、ローカルクローンをマーケットプレイスとして追加する方法（`claude plugin marketplace add /path/to/frameforge`、クローンから`npm ci`）をお勧めします。 GitHubからインストールした場合は、`claude plugin list`が指示するインストールパスで`npm ci`を一度実行します。

プラグインが一緒に載せること：

- `/frameforge:make <요청>` 作品一つを最後まで作って報告書を返す（サブエージェント`frameforge-maker`に任せる）
- `/frameforge:check <video.mp4> [slug]`検査表と失敗ごとに修正する点
- `/frameforge:studio [port|stop]`スタジオURL

確認してください。

```sh
claude plugin validate /path/to/frameforge     # Validation passed (CLAUDE.md 경고 하나는 기존 그대로)
claude --plugin-dir /path/to/frameforge mcp list   # plugin:frameforge:frameforge: node .../bin/frameforge.mjs mcp - ✔ Connected
```

レンダーが長い場合は、ツールの時間制限にかかることがあります。 `MCP_TOOL_TIMEOUT=1800000 claude`のようにミリ秒に増やします。

プラグインなしでサーバーのみを貼り付けるには`claude mcp add frameforge -- node /path/to/frameforge/bin/frameforge.mjs mcp --project ~/my-films`です。

### クロード デスクトップ (.mcpb 확장) {#claude-desktop-mcpb-확장}

1. 拡張を作成します。パッカー（`@anthropic-ai/mcpb`2.1.2）は`npx`が受け取ります。

   ```sh
   npm run pack:mcpb        # dist/frameforge.mcpb (약 2 kB)
   ```

2. Claude Desktopの設定→拡張機能で`dist/frameforge.mcpb`を開くか、ウィンドウにドラッグアンドドロップします。
3. 設定値を入れます。 `Frameforge engine folder`（必須）は`npm ci`を終えたクローン、`Project folder`は`frameforge init`で作成したフォルダ（空にするとエンジンの`examples/samples`）、`Chrome executable`はChromeがデフォルト位置にないときのみ入れます。

拡張にはマニフェストとエントリファイルのみが含まれています。エンジン（Node依存性、Chrome、ffmpeg、Python、およびnumpy）は拡張に含まれず、エントリファイルが設定したクローンの`mcp/server.mjs`を呼び出します。クローンを更新すると、拡張を再作成する必要はありません。

### クロード・アイ (웹) {#claudeai-웹}

claude.aiのカスタムコネクタは、AnthropicサーバーがMCP URLに接続するため、公開HTTPSアドレスが必要です。このサーバーは、レンダーにローカルのChromeとファイルが必要なため、ローカル専用です。書き込むには、`frameforge mcp --http --port 4319 --allow-host <터널 호스트>`とユーザーが直接表示したトンネル（例：`cloudflared tunnel --url http://127.0.0.1:4319`）で`https://<터널 호스트>/mcp`をコネクタに入れます。上記の認証なし警告がそのまま適用されます。また、このリポジトリには最上位`bin/`フォルダがあり、claude.aiとCoworkのプラグインのインストール対象にはなりません。ローカルでは Claude Desktop 拡張機能を書き込みます。

### コーデックス {#codex}

[4. Codexプラグイン](#4-codex-플러그인)をインストールすると、`.codex-plugin/plugin.json`の`mcpServers`（`.codex-plugin/mcp.json`）がプラグインフォルダに`node ./bin/frameforge.mjs mcp`を表示し、ツールタイムアウトを900秒にします。プラグインフォルダが作業フォルダなので、プロジェクトは`FRAMEFORGE_PROJECT_DIR`（Codexが環境から渡された）やツールの`project`引数として与えます。スキルはそのまま一緒に載せられます。

プロジェクトが指定されておらず、プラグインフォルダとその親フォルダで`frameforge.json`が見つからない場合、エンジンの`examples/samples`はデフォルトのターゲットです。インストールされているプラ​​グインでは、このパスはユーザーの作業フォルダではなくインストールキャッシュになる可能性があります。ファイルを作成または置き換える前に、`film_list`の`project`パスを確認してください。目的のプロジェクトでない場合は、新しい空のフォルダに`project_init`を書き込むか、`frameforge.json`を持つプロジェクトの絶対パスをツールの`project`引数として指定します。

プラグインなしでサーバーのみを取り付けます。

```sh
codex mcp add frameforge -- npx frameforge-local mcp --project ~/my-films   # npm link 뒤
# 또는
codex mcp add frameforge -- node /path/to/frameforge/bin/frameforge.mjs mcp --project ~/my-films
codex mcp list                                                              # frameforge 줄이 보이면 성공
```

長いレンダーは`~/.codex/config.toml`の`[mcp_servers.frameforge]`に`tool_timeout_sec = 1800`を加えます。

### ChatGPT開発者モード {#chatgpt-개발자-모드}

ChatGPTもOpenAIサーバーがURLに接続するので、claude.aiのようなトンネルが必要です。

1. `FRAMEFORGE_MCP_TOKEN=<임의 문자열> frameforge mcp --http --port 4319 --allow-host <터널 호스트>`とトンネルを浮かせます。
2. ChatGPT設定→アプリとコネクタ→詳細設定で開発者モードをオンにし、コネクタ作成でURL`https://<터널 호스트>/mcp/<토큰>`、認証なしを選択します（トークンがパスに含まれています）。
3. 会話でそのコネクタをオンにし、`make_motion_film`順に要求します。

ツールには`readOnlyHint`、`destructiveHint`、`idempotentHint`、`openWorldHint`の表示が付いており、ChatGPTが書き込みツール（`film_files`、`render`など）のみ確認を求めます。ウィジェット（出力テンプレート）はありません。画像はMCP画像コンテンツに戻ります。

### OpenAI レスポンス API {#openai-responses-api}

Responses APIの`mcp`ツールもOpenAI側から接続するため、公開URL（トンネル）が必要です。

```python
import os
from openai import OpenAI
client = OpenAI()   # OPENAI_API_KEY는 환경 변수에서
response = client.responses.create(
    model="<모델>",
    tools=[{"type": "mcp", "server_label": "frameforge", "server_url": "https://<터널 호스트>/mcp",
            "headers": {"Authorization": f"Bearer {os.environ['FRAMEFORGE_MCP_TOKEN']}"}}],
    input="read_skill로 frameforge-motion을 읽고 8초 아이덴트를 만들어 줘",
)
```

`require_approval`を指定しないと、ツール呼び出しごとに承認を求められます。 `"never"`のままにすると書き込みツールも問わず実行しますので、最初はデフォルト値で書き込みます。

### OpenAI エージェント SDK {#openai-agents-sdk}

Agents SDK はローカルプロセスとしてサーバーを起動するため、トンネルは不要です。 `examples/agents/openai-agents.py`がstdioでサーバーを起動し、要求に合ったプロンプト（`make_motion_film`または`make_explainer`）をディレクティブとして受け取り、作品を最後まで作成します。

```sh
python3 -m pip install openai-agents
export OPENAI_API_KEY=...        # 셸에서만. 파일에 적지 않습니다
python3 examples/agents/openai-agents.py ~/my-films "12초 제품 런칭 모션그래픽, 마지막에 이름"
```

## 環境変数 {#환경-변수}

すべて選択です。値がない場合はデフォルト値を書き込みます。

| 変数 | デフォルト | 読む場所 | 意味 |
| --- | --- | --- | --- |
| `FRAMEFORGE_PORT` | `4318` | `scripts/render.mjs` | `npm run render`が表示されるViteサーバーポート。レンダーを同時に複数回回すと入れ替えます。スタジオポート（4317）とスタジオ出力タブのレンダリングポート（4318固定）は変更されません。 |
| `FRAMEFORGE_MCP_TOKEN` | なし | `mcp/server.mjs` | HTTP MCPサーバーのアクセストークン（16文字以上）。 `--allow-host`（トンネル）を書くときに必須です。リクエストは`Authorization: Bearer <토큰>`または`/mcp/<토큰>`パスに送信されます。ファイルに書き込まれません。 |
| `FRAMEFORGE_PROJECT` | なし | `vite.config.ts` | リポジトリ外のプロジェクトルート。そのフォルダに`frameforge.json`が必要です。 `frameforge` CLIがプロジェクト内で実行されると自動的に挿入されます。 |
| `FRAMEFORGE_PROJECT_DIR` | 現在のフォルダ | `mcp/server.mjs` | MCPサーバーのデフォルトプロジェクト（`frameforge.json`のあるフォルダ）。 `--project`が先です。プロジェクトでなければ、エンジンの`examples/samples`を書き込みます。 |
| `FRAMEFORGE_ENGINE` | `mcp/`の上のフォルダ | `mcp/server.mjs`, `mcpb/server/index.mjs` | MCPサーバーが書き込むエンジンクローン。 Desktop 拡張が設定値になります。 |
| `VIDEO_ENTRY` | `examples/samples/index.tsx` | `vite.config.ts` | スタジオとレンダーが読み込むエントリファイル。 `npm run render`は最初の引数としてこの値を決定します。 |
| `CHROME_PATH` | 以下のリストに最初にあるもの | `scripts/render.mjs` | Chrome実行可能ファイル。デフォルトのリストは、macOSのGoogle Chrome、Chromiumアプリと`/usr/bin/chromium`、`/usr/bin/chromium-browser`、`/usr/bin/google-chrome`です。 |
| `FFMPEG_PATH` | `ffmpeg` | レンダラー、スタジオ検査、検査スクリプト、`score.py`、`art.py` | FFmpeg実行ファイル |
| `FFMPEG` | `ffmpeg` | `score.py`, `score-report.py` | `FFMPEG_PATH`がないときだけ見る古い名前 |
| `FFPROBE_PATH` | `ffprobe` | Viteミドルウェア、スタジオチェック、`art.py`、`frame-check.mjs`、`snapshot-diff.mjs`、レンダラーのモーション効果音長チェック | ffprobe 実行可能ファイル。 `frame-check.mjs`と`snapshot-diff.mjs`は、値がない場合は、`FFMPEG_PATH`の`ffmpeg`を`ffprobe`に変更したパスを書き込みます。 |
| `FRAMEFORGE_SFX_LICENSES` | `cc0` | `scripts/assets/sfx.py` | Openverse効果音の許可ライセンス（カンマリスト）。 `cc0,by`でCC BYを許可すると、`CREDITS.md`が発生します。 |
| `FRAMEFORGE_IMAGE_COMMAND` | なし | `scripts/assets/art.py` | ホストのイメージ生成ツールを呼び出すシェルコマンドテンプレート。 `{prompt}`とオプションで`{out}`を入れます。シェルとして実行されます。 |
| `OPENVERSE_URL` | `sfx.py`: `https://api.openverse.org/v1/audio/`, `art.py`: `https://api.openverse.org/v1/images/` | `sfx.py`, `art.py` | Openverse 検索エンドポイント。両方のスクリプトが同じ名前を異なる意味で書き込みます。 1つに合わせて設定するともう1つが間違ったエンドポイントを呼び出すので、設定するときはそのスクリプトを実行するコマンドにのみ付けます。 |

イメージコマンドに入れるトークンなどの秘密の値は、シェルプロファイルまたは実行コマンドの前に置きます。リポジトリ内のファイルには少なくありません。 `art.py`はイメージコマンドを記録するとき、名前に`KEY`、`TOKEN`、`SECRET`、`PASSWORD`が入った環境変数の値を`<redacted>`で隠します。
