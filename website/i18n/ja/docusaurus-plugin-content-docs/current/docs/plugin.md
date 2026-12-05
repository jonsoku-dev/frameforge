# Frameforgeをエージェントプラグインに書き込む(2026-10-20) {#frameforge를-에이전트-플러그인으로-쓰기-2026-10-20}

Frameforgeはリポジトリ自体がポータブルエージェントプラグインです。基準エンジンの仕組み（公式文書 `docs/ai/claude-code-plugin`, `docs/ai/codex-plugin`、モノレポ `packages/agent-plugin`·`claude-code-plugin`の公開マニフェスト）に従った：ルート `plugin.json`(agent-plugins.org 스키마) + `skills/<이름>/SKILL.md` +ホスト別オーバーレイ（`.codex-plugin/plugin.json`, `.claude-plugin/plugin.json`）+マーケットプレイスファイル（`.claude-plugin/marketplace.json`, `.agents/plugins/marketplace.json`）。スキルを読むホストにはスキルが基本長だ。スキルを読めないホスト（Claude Desktop、claude.ai、ChatGPT、OpenAI Responses・Agents SDK）のために、2026-10-25からローカルMCPサーバー `frameforge mcp`を置く。ホスティングサーバーではなく、ユーザーのコンピュータでCLIを包み込む薄い層であり、スキル本体は `read_skill` ツールで同じ内容を与える。

## スキル {#스킬}

| スキル | 用途 |
| --- | --- |
| `frameforge-best-practices` | 完全な規則と参照文書（assets、motion、sound、checks、hosts）。他のスキルのエントリポイント |
| `frameforge-create` | 新作：ブリーフ→アセット→Spot→audio.json→登録 |
| `frameforge-motion` | モーショングラフィック（ショーリル、アイデント、ランチング、広報）：事件別情報・視覚的中心・読み込み時間を設計し、要求に合った媒体で実現 |
| `frameforge-assets` | モチーフキット、assets.json解決（ホストイメージスキル→作成→CC0→キット）、アセットシート |
| `frameforge-audio` | audio.json、生成・測定、動きから出る効果音 |
| `frameforge-render` | 렌더 옵션(フレーム範囲、同時実行性、パイプ、冪等) |
| `frameforge-studio` | スタジオ浮き・スチール撮影 |
| `frameforge-check` | 検査順序とクロスレビュー |
| `frameforge-blocks` | ブロックカタログ（文字、ロアサード、カード、チャート、コード、図）の共通契約と均等にする方法 |
| `frameforge-voice` | ナレーション まず: narration.json → voice.py → 測定された時間でシーン → 字幕オーバーレイ → narration-check |
| `frameforge-3d` | 3d.json → ヘッドレス Blender PNG シーケンス → ImageSequence, Poly Haven CC0 モデル, ThreeCanvas の Model |
| `frameforge-3d-modeling` | 被写体を選ぶ（スキャンバスト、builtin、Poly Haven、スクリプト）、順序付きsubject.ops、切り捨てられない自動フレーミング |
| `frameforge-3d-materials` | ルック、澄んだ・色ガラス（IOR、吸収、液体）、実測PBR値、スキャンノーマルマップ維持、view色管理 |
| `frameforge-3d-lighting` | three-point・product・rimリーグ、被写体別key:fill:rim比率、ソフトボックススタジオ |
| `frameforge-3d-animation` | カメラの動き、subject.keys、実際の動きのモーションブラー、scatter、レンズと移動ルール |
| `frameforge-3d-review` | 数字の先頭(--inspect) 図の次(--review 6 方向シート)、一度に変数 1 つ |
| `frameforge-generative` | アルゴリズム宣言文→生成背景システム→変数露出、色補正・LUT・ライトリーク・グレイン、手描き注釈 |

ユーザーが制作モデルを指定すると、ホストで実際に使用可能な承認されたモデルで企画・資産・演出・実装・修正を進める。モデルグレードだけではキットの使用を強制しません。要求された設定と確認されていない実際のランタイムIDを区別して報告します。画像・ベクトルツールは実際の可用性と権限を確認した後に使用し、`FRAMEFORGE_IMAGE_COMMAND`設定が別途有料サービスの使用を承認するものではない。

モーション制作は`frameforge-motion/visual-development`の代表シーンレビューを含む。全体のタイムライン前に実際の資産・タイポ・照明が入った場面を配信サイズで観察し、最大の視覚的弱点を修正した後、コア動作に拡張する。このステップは`/frameforge:make`、メーカーエージェント、MCP`make_motion_film`に接続されています。固定図形・色数や機械検査通過を審美的な完成度の基準としないで、ユーザー品質拒絶と検査PASSを別に記録する。

## インストール {#설치}

[ホスト固有のインストール文書](install.md)と[Grok Buildガイド](../website/docs/grok-build.md)でインストールと検証コマンドを確認してください。ローカルでClaude Codeプラグインを開発するときは、`claude --plugin-dir /path/to/frameforge`で開き、`claude plugin validate /path/to/frameforge`で調べます。

## MCPサーバーとホスト別接続 {#mcp-서버와-호스트별-연결}

| ファイル | ホスト | すること |
| --- | --- | --- |
| `mcp/server.mjs` | みんな | ツール16個とプロンプト2個。 stdio基本、`--http --port`は127.0.0.1のStreamable HTTP（`/mcp`）、Hostチェック、`--allow-host`はトンネル用（`FRAMEFORGE_MCP_TOKEN`必須） |
| `.claude-plugin/plugin.json`の`mcpServers` | クロード・コード | `node ${CLAUDE_PLUGIN_ROOT}/bin/frameforge.mjs mcp`、基本プロジェクトは`CLAUDE_PROJECT_DIR`。ルート`.mcp.json`は置かない（このリポジトリを開いたセッションがプロジェクトMCPに読み込まれる） |
| `commands/make.md`, `check.md`, `studio.md` | クロード・コード | `/frameforge:make`, `/frameforge:check`, `/frameforge:studio` |
| `agents/frameforge-maker.md` | クロード・コード | MCPツールだけで作品一つを最後まで作るサブエージェント |
| `mcpb/manifest.json`, `mcpb/server/index.mjs` | クロードデスクトップ | `npm run pack:mcpb`→`dist/frameforge.mcpb`。設定値はエンジンフォルダ（必須）、プロジェクトフォルダ、Chromeパス |
| `.codex-plugin/mcp.json` | コーデックス | プラグインフォルダから`node ./bin/frameforge.mjs mcp`、`tool_timeout_sec`900 |
| `mcp.json` | agent-plugins.orgポータブルホスト | `type: stdio`, `${PLUGIN_ROOT}` |
| `examples/agents/openai-agents.py` | OpenAI エージェント SDK | stdioでサーバーを浮かべ、プロンプトをディレクティブとして使って作品一つを作ります。キーは環境変数`OPENAI_API_KEY`のみ |

ツールリスト、ホスト固有のインストールと確認、トンネル警告（claude.ai、ChatGPT開発者モード、レスポンスAPIには公開URLが必要で、サーバーには認証がありません）は[install.md 7번](install.md#7-mcp-서버)にあります。

## 使用 {#사용}

新しいセッションで`/frameforge:frameforge-create 20초 제품 소개 모션그래픽`（Claude）または`$frameforge-create ...`（Codex）。作品はプラグインリポジトリの`examples/samples/<slug>/`に作られ、スタジオは`frameforge-studio`に浮かぶ。

モーショングラフィックは`frameforge-motion`で各事件の前後情報、維持要素、注目対象と読書時間を計画する。 Claudeの`/frameforge:make`は実際のレンダーとブリーフを検討し、根拠のある欠陥を製作者に戻して修正・見直す。別途レビューアーを書いたかどうか、実際の再生・聴取可否を区分して報告する。ストップフレームやオーディオ波形は通常の速度の再生とリスニングに代わるものではなく、不可能な評価は未確認のままです。 MCPの`make_motion_film`プロンプトとCodexの同じスキルもこの計画・検討経路に従う。技術検査で意図した読み取り区間が指摘された場合、実際の状態と衝突を報告し、警告を消去するための装飾的な動きを入れない。

MCP`render`に`idempotent_frames: [0, 30, 59]`のように出力に含まれるフレーム番号を指定すると、各フレームを2回キャプチャして比較します。成功時に返却`summary.idempotentFrames`に実際に検査した番号が出る。省略すると、従来と同様に繰り返し検査を実行しない。このチェックは選択されたフレームのみをカバーし、フレーム全体の決定性を保証しません。

MCP`render`の`frame_range`は、両端を含む2つのゼロ以上の整数`[시작, 끝]`であり、開始が終了より大きくすることはできません。省略すると全体の映像をレンダリングする。

外部プロジェクトでは、`score`、`voice`、一般レンダリングの自動音響生成は、他のプロジェクトと共有するエンジンパスに上書きされないように一時的に失敗します。パブリック生成音を読む経路もブロックします。プロジェクト別生成機能が実装されたわけではなく、生成画像・3Dの共用経路は別途の未解決問題だ。指定されたスナップショットを書き込む部分レンダでは、自動生成は実行されません。

POSIX環境の部分レンダリングで、ユーザーが選択したプロジェクト相対パスWAVとバージョン1マニフェスト（composition、fps、durationInFrames、sha256）を`audio_snapshot`、`audio_snapshot_manifest`と一緒に指定できます。両方の要因は部分`frame_range`と一緒に必要であり、無音またはシート出力と組み合わせることはできません。最新のスナップショットを自動的に選択しないでください。返されたsummaryの実際の音源と範囲を報告する。スナップショットを使用するだけで、現在のソースとの一致、実際のリスニング、完全なオフライン実行、または範囲外のバイト未接近が証明されない。

`audio_snapshot_prepare`は明示したプロジェクト相手経路WAV全体を読み、指定されたcomposition・fps・durationとSHA-256で新しいマニフェストを作る。既存のファイルは上書きされません。呼び出し元が提供したメタデータとWAVソース、現在のソースとの一致は検証しない。

新しい作品は`film_new`にして、既存作品の修正は元のbrief・plan・ソースと指定された保存結果を先に読み続けて進める。基準映像があればアクセス可能な範囲で同じ事件の前・中・後シーン、事実状態と画面の注目対象を照合し、修正した区間を再確認する。基準の事実エラーをそのままコピーしないでください。接近または観察されなかった比較はNOT VERIFIEDで記録されます。

実際の状態検証の例：ユーザー入力がAチームの1次戦2-0勝利と2次戦A 3ゴール、B 2ゴールであれば、A基準の合計は5-2です。二次戦のスコアをB-A順に表示する場合は2-3、合計をA-B順に表示する場合は5-2であることをそれぞれ指定します。得点前後もチームの順番と累積状態を確認する。実際の作業では、この例よりもユーザーの事実と意図が優先されます。基準と結果のうち接近できなかった方は比較したと書かず、サンプルフレームや波形だけで再生とリスニングを確認したと書かない。

MCP`render`に区間を指定すると、結果の`requestedFrameRange`に要求されたcompositionフレーム範囲が含まれます。 `video_frames`の番号は、保存されたMP4内部で0から始まります。例えば、`[300, 359]`をレンダリングした場合、保存映像0番はcomposition 300番だ。範囲がわからないと推測しない。互いにfpsが異なる映像はフレーム番号ではなく、事象や時間で対応させる。

MCP`video_frames`はプロジェクト内の既存MP4から最大8フレームを0から始まる番号で抽出する。重複番号を削除して昇順に返します。元のパス・SHA-256と各フレームの実際の presentation timestamp（不明な場合は`null`）をイメージとともに返します。 `still`と`contact_sheet`は現在のコードを再レンダリングするので、コード修正前にすでに保存されている映像を確認するときは`video_frames`を使用する。抽出物は通常の速度の再生やリスニングではありません。ソースとパスのシンボリックリンクは許可されません。 Python 3、FFmpeg、ffprobe、POSIX `openat`、`/dev/fd`が必要で、Windowsはサポートしていません。

プロジェクトのルートとファイルのinodeは、開いたときと結果が返される直前に確認されます。 2つのチェックの間にパスが変更された復元または返却後に変更されなかったまでは保証されないため、SHA-256を実際に観察されたファイルの識別子として使用します。パスに`..`コンポーネントがある場合は、正規化せずに拒否します。

MCP`check`の`pass`は、すべての検査行がPASSの場合にのみ`true`です。 `noFailures`はFAILなしで命令が終了したかどうかを示すため、WARNやSKIPがあっても`true`となる。例えば、`Cuts: none`で継ぎ目検査を意図的にスキップした場合、`noFailures: true`、`pass: false`であり、品質失敗を意味しない。 WARN・SKIPは正常なツール応答であり、実際のFAILはツールエラーとして返されます。各行と観察範囲を一緒に確認してください。

## まだない {#아직-아닌-것}

- npmディストリビューション：エンジンはまだnpmレジストリにアップロードされていません。リポジトリ外プロジェクトは`bin/frameforge.mjs`（`frameforge init/new/studio/render/score/art/lint/check`）で作ることができ、`npm link`でPATHに上げる（`docs/reference/cli.md`、設置は`docs/install.md`）。 `npx frameforge`のように設置なしで呼ぶ道と製品をプロジェクト側に置くことは残った。
- Codexプラグインはローカルマーケットプレイスで検証し、ChatGPTディレクトリ登録はしませんでした。
- MCPサーバーはstdio（テストと実際のレンダーセッション）とHTTP（curl）で確認しました。 Claude Desktopに.mcpbを実際にインストールすること、ChatGPT開発者モード・Responses APIのトンネル接続、Agents SDKの例実行(キー必要)は確認しなかった。
- HTTPモードには認証がありません。トンネルは書くときだけ開く。

### 検査コマンドのレビュー範囲 {#검사-명령의-검토-범위}

`/frameforge:check`はまず`frameforge-check`スキルを読み、数値検査結果とは別に保存映像の演出・情報配信を検討します。すべての数値がPASSであっても、このレビューは省略されません。現在のソースで再作成したスチールを既存のMP4の証拠に代わらず、アクセスできない映像・ブリーフ・再生・リスニングはNOT VERIFIEDとして残します。検査要求だけでは、新しいアセットの作成や再レンダーが承認されたとは見なされません。既存のユーザー品質の拒否は、数値PASSや自己レビューでは解除されません。
