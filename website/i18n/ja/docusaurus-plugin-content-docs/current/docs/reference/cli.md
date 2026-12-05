# リポジトリ外プロジェクトCLI {#저장소-밖-프로젝트-cli}

`bin/frameforge.mjs`リファレンスです。設置は[../install.md](../install.md)、消去方法は[../uninstall.md](../uninstall.md)にあります。完全なコマンドは`frameforge help`で表示されます。

既存のミックス全体を部分レンダリングに書き込むスナップショットの準備条件と制限については、[rendering.md](rendering.md#기존-전체-믹스로-부분-렌더하기)を参照してください。

## リポジトリ外プロジェクトからの書き込み {#저장소-밖-프로젝트에서-쓰기}

`bin/frameforge.mjs`がエンジンリポジトリの外のフォルダから映像を作らせてくれる。エンジンリポジトリで`npm link`を一度すると`frameforge`がPATHに上がり、それとも`node <엔진>/bin/frameforge.mjs`と呼ばれる。

```sh
frameforge init ~/my-films && cd ~/my-films     # films/_template, films/index.tsx, frameforge.json, package.json, README.md
frameforge new demo-spot                         # films/demo-spot, 컴포지션 id DemoSpot, films/index.tsx에 등록
frameforge score demo-spot                       # 음악과 효과음
frameforge studio --port 4330                    # 스튜디오, 파일 열기 링크는 이 프로젝트 경로를 가리킨다
frameforge render demo-spot DemoSpot out.mp4 --frame-range 0-59
frameforge audio-snapshot-prepare snapshots/full.wav DemoSpot 30 300 --output snapshots/full.json
frameforge render demo-spot DemoSpot part.mov --frame-range 30-59 --audio-snapshot snapshots/full.wav --audio-snapshot-manifest snapshots/full.json
frameforge render demo-spot DemoSpot checked.mp4 --check-idempotent --idempotent-frames 0,30,59 # 지정한 전환 프레임 반복 캡처
frameforge render demo-spot DemoSpot out.webm --transparent     # .webm/.mov/.gif/폴더/ 는 rendering.md "출력 형식"
frameforge check out.mp4 --film demo-spot        # frame-check, flash-check, seam-check, narration-check를 한 표로
frameforge art demo-spot / frameforge lint demo-spot
frameforge voice demo-spot                       # narration.json → 음성 파일과 narration.timing.json (voice.md)
frameforge blender demo-spot --frames 0-1        # 3d.json의 샷을 헤드리스 Blender로 (three-d.md)
frameforge models demo-spot                      # models.json의 CC0 모델·HDRI
frameforge seam-check out.mp4.motion.json --prompt films/demo-spot/prompt.md
frameforge narration-check demo-spot --prompt films/demo-spot/prompt.md
frameforge mcp --project ~/my-films             # MCP 서버(stdio). --http --port 4319는 http://127.0.0.1:4319/mcp, --allow-host는 터널 호스트 허용
```

`check <video> [--fps 30] [--film <slug|폴더>] [--prompt prompt.md] [--json]`は、フレームチェック、フラッシュチェック、シームチェック、ナレーションチェック、ブリエフを順番に確認し、`검사  PASS|WARN|FAIL|SKIP  한 줄 요약`表を撮ります。 FAIL が 1 つあっても終了コード 1 であり、WARN と SKIP は終了コード 1 に置き換えません。 frame-checkとflash-checkは常に助けます。 seam-check はスクリプトと `<video>.motion.json` があるとき `--prompt` (ない場合は `--film` フォルダの prompt.md) とともに実行し、 narration-check はスクリプトと `--film` フォルダの `narration.timing.json` があるときに実行します。この時、明示した`--fps`と`--prompt`（なければ作品フォルダの`prompt.md`）を渡し、ナレーション途中のシーン切り替えと作品長さを同じ基準で検査します。シーン表がないとシーン境界チェックは行われず、数字判定は実際のリスニングや創作品質の受け入れを意味しません。必要なファイルがない場合は、SKIPと理由を書き留めてください。 seam-check が境界の動きを測定できなかった場合、または一部の境界がレンダリング範囲外の場合、WARN と元の finding コードが表示されます。カットを`Cuts: none`で指定した場合、またはすべての境界がレンダリング範囲外の場合はSKIP、カットが見つかりませんでしたが、カットなしが指定されていない場合はWARNです。測定した境界がすべて問題ない場合のみ PASS です。 `--json`は`[{check, status, detail}]`であり、フレーム検査の既存の判定基準はそのままです。

CLIはエンジンを磁気ファイルの位置で、プロジェクトを現在のフォルダから上に上げて見つけた`frameforge.json`（`{"engine", "films"}`）で探す。エンジンリポジトリ内（`frameforge.json`なし）では、slugが`examples/samples/<slug>`を意味し、残りはnpmスクリプトと同じです。プロジェクトモードでは、`FRAMEFORGE_PROJECT`がViteの`server.fs.allow`とスタジオAPI（`/api/project`、ファイルを開く）をプロジェクトに回す。生成オーディオのパブリックパスの衝突を防ぐために、外部プロジェクトの`score`・`voice`とパブリック生成オーディオの読み取りは一時的にブロックされます。プロジェクト`public/`に直接用意した非生成オーディオは使用できる。生成アセット（`public/assets/generated/<slug>`）とキャッシュ（`.cache`）はまだエンジンで共有されるため、slugの競合に注意する必要があります。スタジオレンダーの結果はプロジェクトの`renders/studio/`に書く。
