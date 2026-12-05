# レンダリング {#렌더링}

READMEから移動したレンダラーリファレンスです。測定値と実行結果は書かれた日付の記録です。コマンドヘルプは`node scripts/render.mjs --help`で表示します。

## MP4 {#mp4}

独立 CLI `scripts/render.mjs` はインストールに依存せずに動作します。 Node 24の組み込み`WebSocket`でChrome DevTools Protocolに直接貼り付け、フレームごとに`renderFrame`を呼び出してPNGをキャプチャし、システムFFmpegでH.264を作成します。 `puppeteer-core`はもう必要ありません。 Chrome / ChromiumとFFmpegだけが必要です。サウンドのある作品は、レンダリング前にエントリファイルフォルダの`audio.json`からオーディオを生成するため、Python 3とnumpyも必要です。リポジトリにコミットされたオーディオはありません。

```sh
npm run render -- examples/samples/cafe-morning/entry.tsx CafeMorning renders/cafe-morning.mp4
npm run render -- examples/samples/kit-launch/entry.tsx KitLaunch renders/kit-launch.mp4
```

静止画検査用のコンタクトシートは、同じコマンドに`--frames`を付けます。画像の代わりにPNGが1枚出てきます。

```sh
npm run render -- examples/samples/cafe-morning/entry.tsx CafeMorning renders/cafe-morning-sheet.png --frames 30,120,240,360,480,570
```

2026-10-20 実行結果。以下の最初の測定対象である20秒のTVスポットは、実際のブランドを使って公開版から抜け、その数値は記録だけに残ります。そのスポットのMP4はH.264（bt709タグ、crf 18）＋AAC 48kHzステレオ、1920×1080、30fps、600フレーム、20秒、約48秒かかります。最終ミックス統合音量 -25.0 LKFS、トゥルーピーク -6.7 dBTP（国内テレビ基準 -24±2内部）。復号色検証：デコードしたフレームの緑が`[4,198,82]`（目標`#06C755`＝`[6,199,85]`）、紙`[242,242,239]`、黒`[16,16,16]`。タグなしでエンコードすると、同じ緑が`[0,172,81]`で暗くなります。放送フラッシュ検査`node scripts/flash-check.mjs <그 MP4>`通過（1秒ウィンドウ最大切り替え3回、許容6回）。 Ofcom指令の近似であり、Harding認証ではありません。 ffprobeで確認しました。レンダリング中に文字切り捨てチェックが1フレームでも失敗すると、エンコードなしで中断されます。

`CHROME_PATH`、`FFMPEG_PATH`でインストールパスを指定できます。レンダラーはループバックサーバー（4318、HMRオフ）と一時的なChromeプロファイルを使用し、フォント、画像、`delayRender`ハンドルを待ってからPNGフレームをH.264にエンコードします。既存の出力は上書きされません。成功したエンコードのみが最終ファイルに移動されます。オーディオミキシングは実装しました（定数ボリューム、前後カット、`Video`音の`atempo`倍速）。並列レンダリングについては、「結晶性リントと並列レンダリング」を参照してください。

音が含まれる出力では、モーション効果音の長さは`FFPROBE_PATH`（未指定時`ffprobe`）で確認します。実行失敗、`-v error`診断出力または長さが空であるか、0以下・例えない場合は、任意の長さに置き換えずにレンダリングが失敗します。終了コードがゼロであっても診断があると保守的に失敗するため、カスタムプローブも通常の実行時にstderrを空にする必要があります。 `--muted`、`--audio-codec none`とGIF・PNGのように音のない出力はモーション効果音の長さを確認したりミックスしません。長さチェックは完全なオーディオデコードチェックではなく、プローブが報告しない損傷まで検出することを保証しません。

部分レンダリングは、出力範囲より前のモーション履歴を収集しないため、範囲の開始前に発生したモーションエフェクトの尾が欠けている可能性があります。これを回復する完全な時間軸分析は、範囲外のメディアアクセスを安全に制限できるまでサポートされません。

## 既存のフルミックスで部分レンダリングする {#기존-전체-믹스로-부분-렌더하기}

外部プロジェクトの`public/`に用意したPNG・JPEG・WebP・AVIFも、`/assets/hero.png`のように該当フォルダ基準URLとして使用できます。実際のファイルが`public/assets/hero.png`にある場合は、同じURLのエンジンファイルよりも優先され、MIME形式とHEAD / Range応答が保存されます。シンボリックリンク・経路離脱は拒否します。このパスは、任意のHTML、スクリプト、SVGファイルをサービスする機能ではなく、資産の自動生成やファイルシステム全体の分離を提供しません。

外部プロジェクトの自動生成オーディオは、現在のパブリックエンジンパスのプロジェクト間の上書きと誤ったファイルの使用を防ぐためにブロックされています。 `audio.json`または`narration.json`があると、通常のレンダリングの自動生成も失敗します。ユーザーが直接準備した`<프로젝트>/public/music.wav`は`<Audio src="/music.wav" />`で指定でき、同じ名前のエンジンファイルよりも優先されます。プロジェクトメディアパスのシンボリックリンクは許可されません。チェックとオープンは別々の呼び出しであるため、同じユーザー権限の同時パスの交換までアトミックにブロックされません。明示的に準備したフルミックススナップショットを書き込む部分レンダリングは、自動生成を実行しません。これはプロジェクト固有の生成機能を実装したものではなく、一般的なプロジェクトメディアと任意のユーザーコード全体を分離する保証ではありません。画像・3D製品の公共経路はこのオーディオ保護範囲外です。

スナップショットのないオーディオを含む部分レンダリングは、範囲外のフレームを分析しないため、以前に開始したモーション効果音が落ちる可能性があります。この場合、結果とモーションサイドカーの`audioContext.status`は`NOT_VERIFIED`です。

部分区間前に開始した効果音の残響が必要な場合、すでに作成した全体作品のミックスを明示的に選択できます。以下は、プロジェクトルートで実行する例です。画像全体と構成が一致することを確認する責任はユーザーにあります。

```sh
mkdir -p snapshots
ffmpeg -n -i renders/full.mov -map 0:a:0 -c:a pcm_s16le -ar 48000 -ac 2 snapshots/full.wav
frameforge audio-snapshot-prepare snapshots/full.wav Demo 30 90 --output snapshots/full.json
frameforge render demo Demo renders/part.mov --frame-range 31-46 --audio-snapshot snapshots/full.wav --audio-snapshot-manifest snapshots/full.json
```

生成コマンドの数字は、コンポジション全体のfpsと総フレーム数です。すでに存在するWAVからSHA-256とユーザー指定の構成情報を記録し、マニフェストを新しいファイルとしてのみ生成します。同じディレクトリに一時ファイルを完成させ、新しい名前で公開し、既存のファイルを上書きしません。公開直後に開かれた一時ファイルと最終パスの inode・内容を確認します。同じユーザー権限のパスの置き換えを完全にアトミックにブロックすることはできません。別のファイルに変更した場合は、削除せずにエラーを報告します。 SIGTERM 中断時に生成中の一時マニフェストを整理しますが、SIGKILL・システム終了時には残ることがあります。実際の全体レンダーから来たのか、現在のソース・入力・アセットと同じかは自動的に証明しません。レンダリング結果は、スナップショットパス、SHA-256、設定情報と適用フレーム、`semanticMatch: NOT_VERIFIED`を報告します。手動でJSONを作成する必要はありません。

両方のパスはプロジェクトベースの相対パスでなければならず、シンボリックリンクまたはプロジェクト外のパスは拒否されます。 POSIX `openat`/`/dev/fd`、Python 3、FFmpeg、FFprobeが必要で、Windowsはサポートしていません。単一のPCM WAVストリーム、正確な構成ID、fps、全長、および包含区間を検査し、不一致または確認できないと失敗します。 WAVサイズは、ヘッダーを含めて512 MiB以下でなければなりません（48 kHzステレオ16ビットで約46.6分）。 WAV 全体を読み取って SHA を確認し、一時コピーを作成するため、時間とディスク容量が必要です。ステージングとプローブにはそれぞれ120秒と30秒の制限があります。プローブは完全な復号検査ではありません。スナップショットmuxはFFmpegのエラー診断またはエラー終了を失敗として扱いますが、選択区間でもデコーダが診断しない損傷は検出することを保証しません。

このオプションはオーディオリカバリのために出力範囲外のReactフレームを追加評価しません。score・voice・artの自動生成とViteの要求時に自動生成をオフにします。範囲内に必要な資産は事前に準備する必要があります。一般レンダで実行する範囲内のユーザコードが行うファイル・ネットワーク要求と既存のビデオフレームの選抜は制御または検査しません。 WAVのフルバイトはハッシュとコピーのために読み込まれます。同じユーザー権限の他のプロセスが、ステージングされた開かれたファイルの内容をエンコード中に置き換え、スキャン前に復元するまでブロックしません。 snapshotレンダリングがSIGTERMを受信すると、開いたディレクトリから確認されたスナップショットファイルを消去し、空のディレクトリのみを削除します。身元を確認できない場合、またはパスが変更された場合は、残してエラーを報告します。同じユーザーによるinodeの確認とunlinkとの間の極端な競争まで原子的に阻止することはできません。 SIGKILL・システム終了または整理失敗時に一時コピーが残ることがあります。

CLIレンダラーは、SIGTERMを受信すると、終了前に自分が起動し、まだ追跡しているChromeプロセスに終了信号を送信します。 MCPキャンセルは、要求ごとのプロセスグループにもSIGTERMを送信します。これは、レンダラー自体がSIGKILLを受信または突然中断された場合、別々のセッションに移動した子孫、Chromeセカンダリプロセス、通常のレンダリング一時ディレクトリまですべてクリーンアップされるという保証ではありません。

このオプションは、部分`--frame-range`とオーディオ付きの出力でのみ使用できます。 `--muted`、`--audio-codec none`、GIF・PNG・フレームシートおよび全範囲と組み合わせることができず、失敗時に通常のミックスに置き換えません。 FFmpegは区間を切り捨てて出力コーデックに再エンコードするため、サンプルレート変換、時間丸め、損失コーデックの違いが生じる可能性があります。実際のリスニングと現在の構成との意味的な一致は別々に確認する必要があります。

## 出力形式、アルファ、倍率 {#출력-형식-알파-배율}

出力パスの拡張子がコンテナを設定し、`--codec`がコーデックを置き換えます。すべての形式で`--frame-range`、`--concurrency`、`--pipe`、`--frames`シート、`--check-idempotent`、`<출력>.motion.json`が一緒に動作します（gifとPNGシーケンスは1チャンクでレンダリングし、`--concurrency`・`--pipe`を無視する

| 出力 | 動画 | 音の基本 | `--transparent`ピクセル形式 | チャンク |
| --- | --- | --- | --- | --- |
| `.mp4` | libx264 crf 18(デフォルト、以前と同じ) | aac192k | 不可（エラー） | 連結 `-c copy` |
| `.webm` | libvpx-vp9 `-b:v 0 -crf 32 -row-mt 1` | リボパス160k | ゆば420p (`-auto-alt-ref 0`) | 連結 `-c copy` |
| `.mov` | prores\_ks プロファイル 4(4444) yuv444p10le | pcm_s16le | yuva444p10le | 連結 `-c copy` |
| `.gif` | palettegen → paletteuse(bayer), `--gif-fps N`にフレームレートを制限 | なし | パレットの透明なマス | ワンチャンク |
| `.m3u8` | HLS VOD: libx264 crf 18、4秒ごとにキーフレーム(`-force_key_frames expr:gte(t,n_forced*4)`)、`-f hls -hls_time 4 -hls_playlist_type vod`、彫刻はプレイリストの横`<이름>_%03d.ts` | aac192k | 不可（エラー） | ワンチャンク |
| `폴더/`または`…/%05d.png` | PNGのまま（エンコードなし）、フレーム番号で名前 | なし | rgba | ワンチャンク |

- `--audio-codec aac|opus|pcm|none`はサウンドコーデックを変更し、`--muted`はミックスをスキップします。 `--crf N`はh264とvp9の品質です。すべてのコーデックにbt709タグと変換が付いています。
- `--transparent`はページの背景を空にし（CDP`Emulation.setDefaultBackgroundColorOverride`{0,0,0,0}と`html`/`body`背景 transparent）PNGをアルファ番目にキャプチャします。ルートに不透明な背景がある作品は、当然不透明に出てきます。 `Experimental.Null`フレームも透明なRGBAで作成します。
- `--scale S`はChromeのデバイス倍率をSで置き、S倍サイズでキャプチャし（1920×1080に2面3840×2160）、ffmpegに同じサイズの`scale`を前に付けます。アスペクトが整数でない場合は、h264とvp9で奇数面エラーです。 frame-checkとflash-checkはサイズを読み、そのまま動作します。
- PNG シーケンスの motion.json はそのフォルダ内の`motion.json`です。
- `.m3u8`はプレイリストを1つ使うので、gifのように1チャンクでレンダリングし、`--concurrency`と`--pipe`は無視すると警告します。プレイリストはフラグメントをパスなしで名前（`kit_000.ts`）で少ないので、フォルダー目に移動しても再生されます。パブリッシュは同じファイルシステムのハードリンクになり、最初にフラグメントをかけてプレイリストを最後にします。同じ名前のファイルがすでに存在する場合、上書きせずに失敗します。
- 純粋関数`outputFormat(output, options)`、`videoArgs(format, count, size?)`、`encodeArgs(...)`、`AUDIO`をエクスポートし、`tests/render-outputs.test.tsx`がチェックします。

2026-10-24実行結果（`tests/fixtures/tooling` Translucent 640×360、ルートに背景なし、 `--frame-range 0-29 --transparent`): `.webm` → ffプローブ `codec_name=vp9 … pix_fmt=yuv420p TAG:alpha_mode=1`（このビルドのデフォルトのVP9デコーダはアルファプレーンを開かず、yuv420pとして報告し、アルファはMatroska `alpha_mode` タグとは別のストリームにあります）。 `.mov` → `codec_name=prores profile=4444 pix_fmt=yuva444p12le nb_frames=30`（デコーダが12ビットに上げてみて、エンコード入力はyuva444p10le）、アルファプレーン `alphaextract,signalstats` YMIN 256（完全透明） YMAX 3773（不透明）YAVG 570。 `.gif --gif-fps 15` → `codec_name=gif pix_fmt=bgra r_frame_rate=15/1`、15フレーム。 `폴더/` → `00000.png`–`00029.png` + `motion.json`, `pix_fmt=rgba`、15フレームアルファYMIN 0 YMAX 255。 `--scale 2` →1280×720vp9。キット起動 0-59 `.mov --pipe` →prores 4444 60フレーム+ pcm\_s16le 48 kHzステレオ、10.0秒。キットランチ0-119 `.webm --concurrency 2` →チャンク2、vp9 120フレーム+ opus 48 kHz、4.008秒、26.0秒かかります。レイアウト監査（`{"audit": [...]}`）は [tooling.md](tooling.md)にあります。

## 結晶性リントと並列レンダリング {#결정성-린트와-병렬-렌더}

- 静的リント： `npm run lint:video -- <entry.tsx>`(`scripts/lint.mjs`）はエントリファイルと相対パスにインポートされます `.ts`/`.tsx`/`.css`を読む `{entry, files, findings: [{code, severity, file, line, message, fixHint}]}` JSONを発行します。 `error`1つでも終了コード1です。コードは `unseeded_random`(`Math.random(`), `wall_clock`(`Date.now(`、因子なし `new Date()`, `performance.now(`, `requestAnimationFrame(`, `setInterval(`はエラー、 `setTimeout(`銀 `delayRender`と一緒に書くことが多く、警告）、 `css_time_animation`（スタイルオブジェクトまたはCSS `transition`/`animation` 系列属性、 `@keyframes`、値 `none`裏面通過）、 `effect_driven_state`(`useEffect`/`useLayoutEffect` 中 `useState` 設定関数を呼ぶ `delayRender`/`continueRender`なし、警告）。コメントは無視します。 `frameforge`, `@/`、パッケージはエンジンとライブラリとは続きません。コンポーネントの内外を覆わずにファイル全体を表示します。 `examples/samples/*/entry.tsx` 44個はすべて指摘0件です（2026-10-20）。
- ランタイムの冪等性: `--check-idempotent`はレンダー前に別途Chromeから出力する最初・中央・最後のフレームを2回ずつキャプチャしてPNGバイトを比較し、異なる場合は`frame_not_idempotent: frame N ...`で停止します。イベントまたはコンバージョンフレームを確認するには、`--check-idempotent --idempotent-frames 0,30,120,240`を使用します。このオプションは、出力するフレームの中でチェックするリストを変更し、画像の代わりにシートを作成しません。 `renderMedia({checkIdempotent: true, idempotentFrames: [0, 30, 120, 240]})`も同じです。重複は削除して入力シーケンスを維持し、空のリスト・間違った数字・出力範囲外のフレームはエラーです。成功 JSONの`idempotentFrames`が実際に確認したフレームです。サンプル以外のフレームは検査されず、サンプルが多いほど、キャプチャ時間が長くなります。不一致の原因は、状態依存の値だけでなく、リソースの準備やサブピクセルのラスタライズである可能性があるため、そのフレームを調べます。
- 範囲と並列：`--frame-range a-b`（含まれている区間）と`--concurrency N`（チャンクがChromeの問題で失敗した場合は、新しいブラウザで一度再試行し、作品エラーは再試行しません）（基本1）。 `renderMedia({frameRange: [a, b], concurrency})`も同じです。 Nが2以上の場合、区間を2秒以上の連続チャンク最大N個に分けて(長さ差最大1フレーム)、チャンクごとに自己プロファイルのヘッドレスChromeが1つのViteサーバーを共有してPNGを撮り、同じ設定でチャンクMP4をエンコードした後、concat demuxerで再エンコードなしで続けます。オーディオはチャンクごとに集めたクリップ区間をキーと最初・端フレームにつなぎ、全長に一度混ぜます。動きから出る音は完全なフレームシーケンスを必要とするので、最初のチャンクのChromeが自分のチャンクを終えた後、残りのフレームをキャプチャせずに再描画して計算します（並列ゲインのかなりの部分をここに書き込みます）。
- ストリーミングエンコード：`--pipe`は、PNGをディスクに書き込むのではなく、ffmpeg stdin（`image2pipe`）に送信します。デフォルトはディスクパスです。
- 静止フレーム：キャプチャしたPNGのSHA-1が直前のフレームと同じ場合、ディスクは書き換えることなくハードリンクします。キャプチャは常にします。結果JSONに`identicalFrames`、`identicalShare`が表示されます。
- 対照：`node scripts/snapshot-diff.mjs --against <old.mp4> <new.mp4> [--threshold 40]`はffmpeg`psnr`フィルタでフレーム別PSNRの最小・中央・平均、同じフレーム数、基準の下の最初のフレームをJSONに出し、基準の下のフレームがあるかフレーム数が異なる場合は終了コード1です。
- 他のレンダーと同時に回すときは、`FRAMEFORGE_PORT=4319`のようにViteポートを置き換えます（デフォルト4318）。
- 測定（2026-10-20、 `examples/samples/cafe-morning` 600フレーム1080p、他のレンダリング作業とCPUを分けて書いているので負荷平均5～9）：同時性1ディスク48.7秒・48.4秒、同時性1 `--pipe` 45.0秒、同時実行3ディスク35.6秒、同時実行3 `--pipe` 34.1秒。 4つの結果すべて600フレーム、20.000秒、AAC 938パケット。同時性1対比同時性3のフレーム別PSNRは最小45.96dB・平均57.84dB（同じフレーム279個）、音ストリームはバイトまで同じです。同じ設定2回（同時実行1）は、少なくとも52.32dBのキャプチャ自体が実行ごとに少し異なります。同じフレームレート0.488。 `--frame-range 300-419` 出力は、レンダリング全体の同じ区間と少なくとも53.96dBです。
