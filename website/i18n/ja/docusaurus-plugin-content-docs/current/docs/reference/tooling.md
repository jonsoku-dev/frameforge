# 拍子格子、レイアウト監査、無音検出 {#박자-격자-레이아웃-감사-무음-검출}

3つのツールのリファレンスです。出力形式（webm、mov、gif、PNGシーケンス、アルファ、倍率）は[rendering.md](rendering.md)、`frameforge check`表は[cli.md](cli.md)にあります。

## 拍子格子(`beatGrid`、`beatsFromSpec`、`loadBeats`) {#박자-격자-beatgrid-beatsfromspec-loadbeats}

`src/packages/beats.ts`、`frameforge`から取得します。フレーム値は正確な間違いです（110 BPMの1泊あたり16.36フレーム）。カットのように整数が必要なところで丸めます。

```ts
import {beatsFromSpec, useCurrentFrame, useVideoConfig} from 'frameforge';
import spec from './audio.json';

const grid = beatsFromSpec(spec, 30);           // 모듈 수준에서 한 번
const cuts = grid.bars(0, 599).map(Math.round);  // 마디선에 컷
export function Spot() {
  const frame = useCurrentFrame();
  const kick = grid.pulse(frame, 8);             // 박마다 1에서 8프레임에 걸쳐 0으로
  const bar = grid.barAt(frame);                 // 몇 번째 마디인가
  return <div style={{transform: `scale(${1 + 0.04 * kick})`}}>…</div>;
}
```

| 機能 | 意味 |
| --- | --- |
| `beatGrid({bpm, fps, offsetFrames = 0, beatsPerBar = 4})` | ルールグリッド。 `framesPerBeat = fps × 60 / bpm` |
| `beatAt(frame)` / `nextBeat(frame)` | 直前（同じフレームを含む）泊と次の泊のフレーム |
| `beatIndex(frame)` / `barAt(frame)` | 直前の泊数（最初の泊が0、その前は負の数）とその泊った節番号 |
| `phase(frame)` | 公園内の位置0..1 |
| `pulse(frame, decayFrames)` | 泊から1、`decayFrames`の後0まで直線で |
| `onBeat(frame, toleranceFrames = 0)` | 泊で許容枠内 |
| `bars(fromFrame, toFrame)` | 区間内の節点フレーム一覧 |
| `beatsFromSpec(audioSpec, fps, beatsPerBar = 4)` | `audio.json`オブジェクトの`bpm`でグリッドを作成します。 `offsetMs`があればその位相、なければ下の「節線位相」 |
| `loadBeats(json, fps, beatsPerBar = 4)` | `beats.py`が書いた`{bpm, offsetMs, beats: ms[]}`。パクリストをそのまま書いて（不規則でもよい）前後は平均間隔で増やす。リストがない場合は、ルールグリッド |

節の位相。 `scripts/assets/score.py`は編成（どの楽器が演奏するか）を節線のみで変え、その節線の位相は`hits`（重み2）とセクション開始（重み1）が節線に最も近づくように選びます。 `beatsFromSpec`は同じ規則（`barPhaseSeconds`）で位相を計算するため、Spotの`bars()`が音楽の組み合わせ変化と同じフレームに落ちます。たとえば、120 BPMで`hits: [2.5, 12.5]`の場合、節は0.5秒から、30fpsでは`bars(0, 120)`は`[15, 75]`です。 kit-launch（`hits: [3, 14]`）は位相0であり、`[0, 60, 120, …]`です。 `audio.json`の`offsetMs`を書くとその値が勝ちます。

`hits`との関係。 `hits`は音楽が自分で打つ打撃の秒単位の時刻であり、`audio.json`に少ない。打撃自体は節線で引かれずに書かれた席から飛びます。それで大きな登場は`hits`のフレーム（`Math.round(hit × fps)`）に置き、その前後半秒には`MotionSound`の`quiet`で導出効果音を空にします（[audio-score.md](../audio-score.md)）。一晩ごとに繰り返される小さな動き（少し大きく、明るさ、揺れ）は`pulse`で、シーンの切り替えは`bars()`に合わせると、カットが音楽の組み合わせ変化とともに来ます。テンポが変わる音楽や外部音源は`npm run beats -- <파일> --out beats.json`で拍を検出し、`loadBeats`で読みます。

`scripts/assets/beats.py <파일> [--out beats.json]`。 numpyだけを書き込みます（ファイルのデコードはffmpeg）。 1024窓・256ホップのSTFTで対数スペクトルフラックスを求め、1秒窓の平均と偏差を超えるピークをオンセットで選んで（50ms間隔）、自己相関で60～200BPMの間の周期を選びます（120BPM側に弱く重み、半分、半分）補間）。最初の夜間フェーズは、櫛形フィルタでオンセットエネルギーを最も集める場所であり、各箔は、1/8の箔内に検出されたオンセットがあればグリーでつきます。出力は`{"bpm", "offsetMs", "beats": [ms], "onsets": [ms]}`。 `--self-check`は120・93・150 BPMクリックトラックを合成してBPM 1内、オフセット25ms内、泊30ms内を確認します。制限：4/4固定、スイングとビートの変化はオンセットスナップでのみ従います。

## レイアウト監査(`findLayoutFaults`) {#레이아웃-감사-findlayoutfaults}

`src/studio/audit.ts`。レンダーはフレームごとに `window.__FRAMEFORGE__.audit()`を呼び出して文字を切り取る（`Clipped text`、そのフレームはすぐに失敗）と下の7つを集め、レンダリングの最後に1行 `{"audit": [...]}`で撮ります（`code`+`text`として重複排除、最初のフレーム `frame`とボーンフレーム数 `frames`）。映像レンダーでは、0.3秒（30fpsで9フレーム）未満と見えた指摘は、動き（文字が入っている間、ディゾルブ）と見てしまいます。 `text_outside_safe`は一度に続いて0.3秒以上外にあるときだけ切ります（文字が余白を横切って差し込まれて後でまた通り過ぎることは指摘ではありません）。コンタクトシートはすべてのフレームを報告します。 `--strict-audit`を与えると指摘が一つでもあればレンダリングが失敗します。 `<CameraMotionBlur>`秋 `plus-lighter`で重ねた静止コピーは、一番上の1枚だけを表示します（残りを数えると、すべての文字が自分自身と重なると出てきます）。色収差や残像で同じ文字を重ねたコピーは `aria-hidden="true"`私 `data-fx="ghost"`を付けると感謝から抜け、表示がなくても文字が同じ2つのボックスは重なりで数えません。キャンバスとWebGLに描かれた文字はDOM文字ではなく、感謝の気持ちではありません。その文字のサイズ、余白、コントラストはコンタクトシートで確認します。

| コード | 条件 | 修正する方法 |
| --- | --- | --- |
| `text_outside_safe` | 見える文字（不透明度0.05超、`visibility` visible、画面内）のボックスが縦横5％セーフ領域を外れる | 中に移したり、わざわざあふれる帯に`data-clip="allow"` |
| `text_overlap` | 2文字ボックスの重なりが小さい側の広さの20％を超える | 時間や席を置く |
| `contrast_low` | 文字と背景のWCAGコントラストが38px以上で3:1、その下で4.5:1未満。背景は文字ボックス中心の下に塗られた要素（`elementsFromPoint`、ワイプやカードのような兄弟レイヤーを含む）で初めて会う不透明`background-color`、なければページの背景。不透明度0.05以下に消えたり、`visibility: hidden`の要素は塗られないのでスキップ（退場した状態のカードが背景に取れないよう）。グラデーション・イメージ・半透明の背景は不明でスキップ | 文字や背景を明るくしたり暗くしたりする |
| `text_too_small` | 画面上の文字サイズが短い辺の3.5％未満（1080基準38px）。 CSSサイズに先祖transformの倍率を掛けて計るので、カメラが1.3倍に拡大した30px文字は39pxで通過 | 育てたり、法的告知のような行に`data-size="allow"` |
| `element_cropped` | `data-subject`要素（主人公、過程が起こる物体）が見えている間、自分の箱の2％以上フレーム外にある。完全に外にいると見えないのでスキップ | 構図を取り戻すか減らす。わざわざフレーム外から入ると`data-clip="allow"` |
| `subject_overlaps_text` | `data-subject` 要素の箱が文字箱の広さの20％以上覆われる。その要素内の文字（オブジェクトに付いた目盛、ラベル）は数えない | 文字やオブジェクトを移動します。オブジェクトのラベルはその要素の中に置く |
| `corner_hud` | 小さな文字（短辺の6％未満）がフレームの2辺の8％内（角）にあります。文字ではなく角（`top-right`など）で囲んで数えるので、毎フレーム変わるタイムコードも一指摘され、レンダリングしたフレームの半分を超えて見えるときだけ報告する | エッジの数値（タイムコード、フレームカウンタ、シーン番号、BPM、REC）をクリアします。コンセプトが本当にカメラや放送なら、先祖に`data-hud="allow"`をつけて`prompt.md`に理由を書く |

文字ボックスはテキストノードの `Range` 四角形（要素ごとの和集合）で、変換（transform）が適用された桁です。透明レンダー（`--transparent`）ではページの背景がわからず、背景のない文字のコントラストは検査しません。純粋関数 `contrastRatio`, `parseCssColor`(`#hex`, `rgb()`/`rgba()`, `transparent`のみ）、 `effectiveBackground`（先祖のみ見る版）、 `paintedBackground`, `rectsOverlap`, `insideSafeArea`, `outsideShare`, `coveredShare`, `over`をエクスポート `tests/render-outputs.test.tsx`が調べます。 `tests/fixtures/tooling/`のTranslucentコンポジションは7つを一つずつわざわざ持っている(`data-hud="allow"`で許可されたエッジ文字は数えないかも見る）（物体の中のラベルは隠しで数えないかも見る） レンダー一度に感謝が回るのか見ます。

## 無音検出(`scripts/silence-detect.mjs`) {#무음-검출-scriptssilence-detectmjs}

```sh
node scripts/silence-detect.mjs <media> [--min 0.5] [--fps 30] [--json]
```

二度通りです。まず`loudnorm=print_format=json`で入力のゲートしきい値`input_thresh`（統合音量より約10LU以下）を在庫し、その値を`silencedetect`の雑音底`n`で書いて`--min`秒以上続く無音を探します。だから音声の下のルームトンや音楽の尾は音で打つ。出力は、前の無音（秒と開始フレーム）、後の無音（秒と終わりのフレーム）、区間リスト（秒とフレームの範囲）、および音の部分だけを残す`--frame-range`提案です。 `silencedetect`の境界は実際のカットで数msずれているため、フレーム換算に10ms余裕を置きます。 `--json`は同じ内容を`{duration, loudness: {integrated, truePeak}, noiseFloorDb, leading, trailing, segments, trim}`にします。全体が無音の場合、底は-60 dBです。

2026-10-24測定。 1秒の無音+ 2秒440 Hz + 1秒の無音（4秒）ファイルの底面-32.57 dB、前の無音1 s（フレーム30）、後の無音1 s（終了フレーム89）、区間`0-1 s (frames 0-29), 3-4 s (frames 90-119)`、提案`--frame-range 30-89`。

## 音声字幕（`scripts/transcribe.mjs`） {#음성-자막-scriptstranscribemjs}

```sh
npm run transcribe -- <media> [--model base|small] [--language ko|en|ja|auto] [--out captions.srt] [--json]
node scripts/transcribe.mjs --self-check
```

whisper.cppで末尾の音を字幕に置き換えます。 `WHISPER_CLI`があればそのパスを、なければPATHの`whisper-cli`または`whisper-cpp`を書き込みます（macOS：`brew install whisper-cpp`）。モデルは`.cache/whisper/ggml-<model>.bin`にあればそのまま使い、なければ`https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-<model>.bin`で一度受け取ります（base約148MB、small約488MB、`.part`で受け取ったあとサイズが合ったときだけ名前を変える）。メディアはffmpegで16kHzのモノラルwavになり、whisperはトークン別時間が入った完全なJSON(`-ojf`)を出します。

- 空白で始まるトークンが新しい単語を開き、残りのトークン（調査、文章符号）は前の単語に付けられます。 `[_BEG_]`のような特殊トークンは捨てます。結果はエンジンの`Caption`（`{text, startMs, endMs, timestampMs, confidence}`）であり、`text`は前の空白を維持し、`confidence`は単語内トークン確率の最低値です。 whisper区間の最後の単語に`pageBreakAfter`がつきます。
- SRT は whisper 区間ごとに 1 つのキューであり、`parseSrt` で再度読み込まれます。 `--out`がない場合は、メディアの隣の`<이름>.srt`に書き込みます。 `--json`は単語`Caption[]`を標準出力にします。
- バイナリやモデルがない、モデル・言語名が間違っている、またはffmpegがメディアを読み取れない場合は、インストール方法や許容値を含むエラーで終わります。 `--self-check`は`tests/fixtures/transcribe/yuna.json`（実際のwhisper出力）で変換をチェックします。

2026-10-24 実行結果。 `say -v Yuna -o /tmp/t.aiff "하루결은 하루를 한 결로 모읍니다"`後`--language ko`（baseモデル）のSRTです。

```
1
00:00:00,050 --> 00:00:02,000
하루결은 하루를 한 결로 모읍니다.
```
