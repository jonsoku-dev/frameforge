# 完全にクリア {#완전히-지우기}

このドキュメントは、Frameforgeが残したものをすべて消去する順序です。 [install.md](install.md)の逆順に進みます。エンジンクローンは最後に消去されます。前のステップのスクリプト（`npm run skill:uninstall`）がクローン内にあるからです。

各ステップの最後に確認コマンドがあります。確認コマンドが何も出力しない場合、そのステップは終了です。ステップをスキップすると、何が残るのかと一緒に書かれました。

インストールしていないパスはスキップされます。

## 1. スキルシンボリックリンク {#1-스킬-심볼릭-링크}

`npm run skill:install`で作成したリンクを消去します。エンジンストアで実行します。

```sh
npm run skill:uninstall -- --dry-run    # 지울 링크만 출력
npm run skill:uninstall
```

このスクリプトは、`~/.claude/skills`、`~/.codex/skills`、`~/.cursor/skills`、`~/.grok/skills`から名前が`frameforge-`で始まり、このクローン内を指すシンボリックリンクのみを消去します。実際のフォルダとは別の場所を指すリンクは、`keep ...`で出力して残します。スキルオリジナル（`skills/`）は触れません。

確認してください。

```sh
ls -l ~/.claude/skills ~/.codex/skills ~/.cursor/skills ~/.grok/skills 2>/dev/null | grep frameforge
```

スキップするとリンクが残ります。クローンをクリアした後は壊れたリンクになり、ホスト起動時にスキルが見つからないという警告を出すことができます。その時は`rm ~/.grok/skills/frameforge-*`のように直接消去します。

## 2. カーソル {#2-cursor}

```sh
rm -rf ~/.cursor/plugins/local/frameforge
```

カーソルを再起動して確認します。

```sh
ls ~/.cursor/plugins/local | grep frameforge
```

スキップすると、カーソルはプラグインを読み続けます。このフォルダはエンジンクローンとは別の2番目のクローンなので、その中で作成された製品（ステップ5のフォルダ）も一緒に消去されます。

## 3. コーデックス {#3-codex}

1. プラグインを消去します。このコマンドはプラグインのローカルキャッシュも消去します。

   ```sh
   codex plugin remove frameforge@frameforge
   ```

2. マーケットプレイスを消去します。

   ```sh
   codex plugin marketplace remove frameforge
   ```

3. `~/.codex/config.toml`に残ったブロックを確認し、あればそのブロックを消去します。

   ```sh
   grep -n -A3 'frameforge' ~/.codex/config.toml
   ```

   残りのブロックは2つです。

   ```toml
   [marketplaces.frameforge]
   source_type = "local"
   source = "/path/to/frameforge"

   [plugins."frameforge@frameforge"]
   enabled = true
   ```

4. 確認してください。

   ```sh
   codex plugin marketplace list | grep frameforge
   codex plugin list | grep frameforge
   ls ~/.codex/plugins/cache ~/.codex/plugins/data 2>/dev/null | grep frameforge
   ```

スキップすると、Codexはセッションごとにマーケットプレイスのパスを読み取ろうとします。クローンをクリアした後、そのパスがないというエラーが発生する可能性があります。

## 4. クロード・コード {#4-claude-code}

1. プラグインを消去します。プラグインデータフォルダ（`~/.claude/plugins/data/`以下）も消去されます。残すには`--keep-data`を貼ります。プロジェクト範囲で設置した場合は、`-s project`や`-s local`を貼り付けます。

   ```sh
   claude plugin uninstall frameforge@frameforge
   ```

2. マーケットプレイスを消去します。

   ```sh
   claude plugin marketplace remove frameforge
   ```

3. 確認してください。

   ```sh
   claude plugin list | grep frameforge
   claude plugin marketplace list | grep frameforge
   ls ~/.claude/plugins/cache ~/.claude/plugins/data 2>/dev/null | grep frameforge
   grep -n frameforge ~/.claude/settings.json ~/.claude/plugins/known_marketplaces.json ~/.claude/plugins/installed_plugins.json
   ```

   設置状態では、`~/.claude/plugins/cache/frameforge/frameforge/0.1.0/`、`settings.json`の`enabledPlugins`と`extraKnownMarketplaces`の項目、`known_marketplaces.json`と`installed_plugins.json`の項目があります。両方のコマンドの後に残りがある場合は、その項目のみを消去します。

`claude --plugin-dir`で書いただけで消すことはありません。そのセッションだけに呼んだのです。

スキップすると、Claude Codeがスキルを継続し、クローンをクリアした後にマーケットプレイスのパスが見つからないという警告を出します。

## 5. グローバル`frameforge` コマンドとアウトプロジェクト {#5-전역-frameforge-명령과-밖-프로젝트}

1. グローバルリンクを消去します。

   ```sh
   npm unlink -g frameforge-local
   ```

   `--dry-run`を付けると消去せずに`removed 1 package`を出力します。この出力は実際に消去したという意味ではありません。

2. 確認してください。

   ```sh
   npm ls -g --depth=0 | grep frameforge-local
   which frameforge
   ```

3. `frameforge init`で作成したプロジェクトフォルダを消去します。その中の`films/`が作品オリジナルなので残す作品は先に移します。

   ```sh
   rm -rf ~/my-films
   ```

   `init`が作るのは`films/_template/`、`films/index.tsx`、`frameforge.json`、`package.json`、`README.md`です。その後に`films/<slug>/`（作品、`overrides.json`、`process.json`含む）と`renders/studio/`（スタジオレンダリング結果）ができます。プロジェクト作品の音楽、アセット、キャッシュはプロジェクトではなくエンジンに積み重ねられるので、6段階でクリアします。

スキップすると、`frameforge`コマンドがPATHに残ります。クローンをクリアした後は壊れたリンクになり、`command not found`やモジュールが見つからないというエラーを出します。

## 6. エンジン内の製品 {#6-엔진-안의-생성물}

クローンを残して生成物のみを消去するときも、このステップを書きます。エンジンストアで実行します。

```sh
rm -rf public/audio/generated public/assets/generated .cache dist
find renders -mindepth 1 ! -name .gitkeep -exec rm -rf {} +
rm -rf node_modules/.vite node_modules/.vite-*
```

| パス | 何か |
| --- | --- |
| `public/audio/generated/<slug>/` | `score.py`が作った音楽、効果音、`sfx.json`、`CREDITS.md`。外のプロジェクト作品のものもここにあります。 |
| `public/assets/generated/<slug>/` | `art.py`が解決したSVGとPNG、マニフェスト、ホストソース（`.host/`） |
| `.cache/video-frames/`, `.cache/remote/` | `<Video>`フレームPNG、ダウンロードしたhttpsメディア |
| `renders/` | レンダリング結果。スタジオレンダーは`renders/studio/<slug>/` |
| `node_modules/.vite`, `node_modules/.vite-render-<포트>`, `node_modules/.vite-temp` | Vite依存キャッシュ |
| `dist/` | `npm run build`結果 |

レンダリング中にプロセスを強制終了すると、一時フォルダが残ることがあります。レンダラーは、正常終了時にこのフォルダを消去します。

```sh
ls -d "${TMPDIR:-/tmp}"/frameforge-* 2>/dev/null      # 렌더용 Chrome 프로필, snapshot-diff의 frameforge-psnr-*
rm -rf "${TMPDIR:-/tmp}"/frameforge-*
find . -name '.frameforge-*' -prune -print          # 출력 파일 옆의 인코딩 준비 폴더
```

確認してください。

```sh
ls public/audio/generated public/assets/generated .cache dist 2>/dev/null
ls renders
ls -d node_modules/.vite* 2>/dev/null
```

`ls renders`は`.gitkeep`だけ残るので何も出力しません。

スキップすると、作成した音や画像、ビデオキャッシュがディスクに残ります。ステップ7でクローンをクリアすると一緒に消えます。

## 7. クローン {#7-클론}

```sh
cd ..
rm -rf frameforge
```

確認してください。

```sh
ls -d frameforge 2>/dev/null
```

残るのは、直接インストールしたNode、Chrome、FFmpeg、Python、numpyと`art.py`がインストールした可能性がある`vtracer`だけです。 `vtracer`は`python3 -m pip uninstall vtracer`でクリアします。
