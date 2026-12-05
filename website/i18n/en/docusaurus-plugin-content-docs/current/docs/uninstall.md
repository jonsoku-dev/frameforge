# Uninstall Frameforge {#완전히-지우기}

Follow the [installation steps](install.md) in reverse to remove Frameforge. Delete the engine clone last because it contains the `npm run skill:uninstall` script.

There is a confirmation command at the end of each step. If the confirmation command outputs nothing, you are done with that step. I also wrote down what would be left over if I skip a step.

Paths that are not installed will be skipped.

## 1. Skill symbolic link {#1-스킬-심볼릭-링크}

Delete the link created with `npm run skill:install`. Run from engine repository.

```sh
npm run skill:uninstall -- --dry-run    # 지울 링크만 출력
npm run skill:uninstall
```

This script only removes symbolic links from `~/.claude/skills`, `~/.codex/skills`, `~/.cursor/skills`, `~/.grok/skills` whose names start with `frameforge-` and that point into this clone. The script prints `keep ...` for real directories and for links that point outside the clone, then leaves them in place. The original skill (`skills/`) is not touched.

Confirm.

```sh
ls -l ~/.claude/skills ~/.codex/skills ~/.cursor/skills ~/.grok/skills 2>/dev/null | grep frameforge
```

If you skip it, the link will remain. After deleting the clone, it will have broken links and the host may issue a warning at startup about the skill not being found. In that case, erase it directly like `rm ~/.grok/skills/frameforge-*`.

## 2. Cursor {#2-cursor}

```sh
rm -rf ~/.cursor/plugins/local/frameforge
```

Restart Cursor and check.

```sh
ls ~/.cursor/plugins/local | grep frameforge
```

If skipped, Cursor will continue to read plugins. Since this folder is a second clone, separate from the engine clone, any creations created within it (folders from step 5) will also be deleted.

## 3. Codex {#3-codex}

1. Delete the plugin. This command also clears the plugin's local cache.

   ```sh
   codex plugin remove frameforge@frameforge
   ```

2. Clear the marketplace.

   ```sh
   codex plugin marketplace remove frameforge
   ```

3. Check the remaining blocks at `~/.codex/config.toml`, and if there are any, erase them.

   ```sh
   grep -n -A3 'frameforge' ~/.codex/config.toml
   ```

   There are two blocks left.

   ```toml
   [marketplaces.frameforge]
   source_type = "local"
   source = "/path/to/frameforge"

   [plugins."frameforge@frameforge"]
   enabled = true
   ```

4. Confirm.

   ```sh
   codex plugin marketplace list | grep frameforge
   codex plugin list | grep frameforge
   ls ~/.codex/plugins/cache ~/.codex/plugins/data 2>/dev/null | grep frameforge
   ```

If skipped, Codex will attempt to read the marketplace path per session. After deleting the clone, you may receive an error saying that the path does not exist.

## 4. Claude Code {#4-claude-code}

1. Delete the plugin. The plugin data folder (under `~/.claude/plugins/data/`) will also be cleared. To leave, add `--keep-data`. If you installed it as a project scope, add `-s project` or `-s local`.

   ```sh
   claude plugin uninstall frameforge@frameforge
   ```

2. Clear the marketplace.

   ```sh
   claude plugin marketplace remove frameforge
   ```

3. Confirm.

   ```sh
   claude plugin list | grep frameforge
   claude plugin marketplace list | grep frameforge
   ls ~/.claude/plugins/cache ~/.claude/plugins/data 2>/dev/null | grep frameforge
   grep -n frameforge ~/.claude/settings.json ~/.claude/plugins/known_marketplaces.json ~/.claude/plugins/installed_plugins.json
   ```

   In the installed state, there are items `~/.claude/plugins/cache/frameforge/frameforge/0.1.0/`, `settings.json`, items `enabledPlugins` and `extraKnownMarketplaces`, and items `known_marketplaces.json` and `installed_plugins.json`. If there is anything left after the two commands, it clears only that entry.

If you only wrote `claude --plugin-dir`, there is nothing to erase. It is loaded only for that session.

If you skip it, Claude Code will still load the skill and give you a warning that it won't find the marketplace path after clearing the clone.

## 5. Global `frameforge` command and outside project {#5-전역-frameforge-명령과-밖-프로젝트}

1. Clear global links.

   ```sh
   npm unlink -g frameforge-local
   ```

   If you add `--dry-run`, `removed 1 package` is output without erasing it. This output does not mean that it was actually erased.

2. Confirm.

   ```sh
   npm ls -g --depth=0 | grep frameforge-local
   which frameforge
   ```

3. Delete the project folder created with `frameforge init`. Since `films/` in it is the original work, the work to be left is moved first.

   ```sh
   rm -rf ~/my-films
   ```

   `init` makes `films/_template/`, `films/index.tsx`, `frameforge.json`, `package.json`, and `README.md`. This is followed by `films/<slug>/` (artwork, including `overrides.json`, `process.json`) and `renders/studio/` (studio render result). The music, assets, and cache of project works are stored in the engine, not the project, so delete them in step 6.

If skipped, the `frameforge` command will remain in your PATH. After deleting the clone, it becomes a broken link and gives an error saying that `command not found` or module cannot be found.

## 6. Products in the engine {#6-엔진-안의-생성물}

This step is also used when deleting only the creation, leaving the clone behind. Run from engine repository.

```sh
rm -rf public/audio/generated public/assets/generated .cache dist
find renders -mindepth 1 ! -name .gitkeep -exec rm -rf {} +
rm -rf node_modules/.vite node_modules/.vite-*
```

| path | something |
| --- | --- |
| `public/audio/generated/<slug>/` | Music, sound effects, `sfx.json`, `CREDITS.md` created by `score.py`. Some of the outside project work is also here. |
| `public/assets/generated/<slug>/` | SVG, PNG, manifest, host source solved by `art.py` (`.host/`) |
| `.cache/video-frames/`, `.cache/remote/` | `<Video>` Frame PNG, downloaded https media |
| `renders/` | Render results. Studio render is `renders/studio/<slug>/` |
| `node_modules/.vite`, `node_modules/.vite-render-<포트>`, `node_modules/.vite-temp` | Vite Dependency Cache |
| `dist/` | `npm run build` Result |

If you force a process to end during a render, temporary folders may remain. The renderer clears this folder on normal shutdown.

```sh
ls -d "${TMPDIR:-/tmp}"/frameforge-* 2>/dev/null      # 렌더용 Chrome 프로필, snapshot-diff의 frameforge-psnr-*
rm -rf "${TMPDIR:-/tmp}"/frameforge-*
find . -name '.frameforge-*' -prune -print          # 출력 파일 옆의 인코딩 준비 폴더
```

Confirm.

```sh
ls public/audio/generated public/assets/generated .cache dist 2>/dev/null
ls renders
ls -d node_modules/.vite* 2>/dev/null
```

`ls renders` outputs nothing because only `.gitkeep` remains.

If you skip it, the sound, picture, and video cache you create will remain on disk. If you delete the clone in step 7, it will be deleted as well.

## 7. Clones {#7-클론}

```sh
cd ..
rm -rf frameforge
```

Confirm.

```sh
ls -d frameforge 2>/dev/null
```

All that's left are the Node, Chrome, FFmpeg, Python, and numpy that you installed yourself, as well as `vtracer`, which `art.py` may have installed. `vtracer` is erased with `python3 -m pip uninstall vtracer`.
