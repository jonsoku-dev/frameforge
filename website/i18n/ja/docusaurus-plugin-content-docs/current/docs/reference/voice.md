# ナレーションと字幕 {#내레이션과-자막}

言葉のある作品は**セリフを先に**書く。セリフを読んで長さを在庫、シーンはその長さから出る。順番はセリフ→声→タイミング→シーンだ。字幕はシーンの上に乗るオーバーレイであり、シーンが代謝の途中で変わると検査が妨げられる。

## ファイル {#파일}

| ファイル | 役割 | コミット |
| --- | --- | --- |
| `examples/samples/<slug>/narration.json` | 代謝仕様 | する |
| `examples/samples/<slug>/narration.timing.json` | `npm run voice`がジャム結果。 Spotが`import timing from './narration.timing.json'`で読む | する（小さい） |
| `public/audio/generated/<slug>/voice.wav` | つながった声。 48 kHzステレオ、−16 LUFS | しない |
| `public/audio/generated/<slug>/voice/<hash>.wav`, `manifest.json` | 行単位のキャッシュと生成履歴 | しない |

## 仕様 `narration.json` {#사양-narrationjson}

```json
{
  "slug": "narrated-explainer",
  "language": "ko",
  "voice": {"provider": "auto", "name": "Yuna"},
  "rate": 1.0,
  "leadMs": 600,
  "gapMs": 420,
  "lines": [
    {"id": "hook", "text": "하루에 쓰는 시간을 숫자 하나로 볼 수 있을까요?", "emphasis": ["숫자 하나로"]},
    {"id": "define", "text": "예시 지수는 집중한 시간을 전체 시간으로 나눈 값입니다.", "embed": "집중", "pauseMs": 700}
  ]
}
```

| フィールド | 意味 |
| --- | --- |
| `slug` | フォルダ名と同じでなければなりません |
| `language` | `ko`、`en`、`ja`。基本声と無音推定速度を決める |
| `voice.provider` | `auto`（基本）、`kokoro`、`say`、`silent`。 `auto`は以下の順序で初めてなるものを使う。一つを指定すればそれだけ書いて、ダメなら理由を言って止める |
| `voice.name` | 選択。 `say`の声名、kokoroのvoice id |
| `rate` | 選択。速度倍数0.5–2。 `say`は毎分180語×レート、ココロは`speed` |
| `leadMs` | 選択。最初の行の前の無音（基本0） |
| `gapMs` | 選択。行間のデフォルトの休止（デフォルト400） |
| `lines[].id` | 小文字のスラグ。 Spotで`at('hook')`と呼ぶ |
| `lines[].text` | 読む文章そのまま。字幕にもそのまま出る |
| `lines[].pauseMs` | 選択。この行の後に休み（`gapMs`の代わりに） |
| `lines[].emphasis` | 選択。字幕でアクセント下線で強調するフレーズ（本文にある必要があります） |
| `lines[].embed` | 選択。被写体の後ろに大きく浮かぶ単語。行ごとに1つまで、隣の行につけておかない |

## ジェネレータ `npm run voice -- examples/samples/<slug>/narration.json` {#생성기-npm-run-voice----examplessamplesslugnarrationjson}

`scripts/assets/voice.py`。一度実行でジェネレータを1つ選ぶ。

| 注文 | ジェネレータ | 条件 | 備考 |
| --- | --- | --- | --- |
| 1 | `kokoro` | `pip install kokoro-onnx`とモデルファイル（`KOKORO_MODEL`、`KOKORO_VOICES`、基本`~/.cache/frameforge/kokoro/`） | 英語と日本語のみ。韓国語はスキップしました |
| 2 | `say` | macOS | `say -v <voice> -o line.wav --data-format=LEF32@48000`。基本声 ja yuna, ja Kyoko, en Samantha.一覧は`say -v '?'` |
| 3 | `silent` | いつも | 書き込みの長さで眠る無音。韓国語5音節/秒、英語2.5単語/秒、日本語6文字/秒。タイミングで`estimated: true` |

行ごとに`(생성기, 목소리, 언어, rate, 본문)`のハッシュで`voice/<hash>.wav`をキャッシュする。変更されていない行は再度読みません。 `--force`はすべて再び読む。行は−45dB下の前後に無音を切り、60msずつ残し、長さはffprobeで計った。 `leadMs`、行、休止順につなぎ、ピーク−3dBFSに合わせた後、ffmpeg loudnormで−16 LUFS(TP −3)に合わせ、サンプル数を`totalMs`に固定する。無音発生器の結果は正規化されません。

このMacでは、`say`は同じ文に同じバイトを2回出しました。他のmacOS版では数msが変わることがあるので、`--force`の後には`narration.timing.json`の変化を確認する。

`--self-check`は無音ジェネレータで仮仕様を回して開始・終了・合計が合うか、`voice.wav`長さが`totalMs`か、2回目の実行がすべてキャッシュヒットか、`--force`が再作成するか確認する。

## 結果`narration.timing.json` {#결과-narrationtimingjson}

```json
{"slug": "narrated-explainer", "provider": "say", "voice": "Yuna", "totalMs": 26299,
 "lines": [{"id": "hook", "text": "…", "startMs": 600, "endMs": 3615, "estimated": false, "emphasis": ["숫자 하나로"]}]}
```

生成時刻は入れない。同じ仕様は同じファイルを生成します。 `emphasis`と`embed`は字幕が読むように仕様からそのまま移す。

## Spotで書く(`frameforge`から取る) {#spot에서-쓰기-frameforge에서-가져온다}

```tsx
import timing from './narration.timing.json';
const n = useNarration(timing);
const at = {define: n.at('define'), formula: n.at('formula')};
<Voiceover src="/audio/generated/<slug>/voice.wav" />
<Subtitles timing={timing} fonts={{display, ui}} palette={{ink, paper, accent}} radius={18} />
```

| 名前 | すること |
| --- | --- |
| `NarrationTiming`, `NarrationLine` | timing.json の機能 |
| `narrationFrames(timing, fps)` | 行ごとに`startFrame`、`endFrame`、`durationInFrames`と`total` |
| `useNarration(timing)` | `useVideoConfig`のfpsと`useCurrentFrame`で`{lines, total, current, index, progress, at(id), line(id)}`。 `at`はスタートフレーム、`line`はライン全体。ないidエラー |
| `<Voiceover src volume />` | `voice.wav`の`<Audio>`。ルートに一つ |
| `<Subtitles timing style="rail"｜"embed" position maxChars fonts palette size radius />` | `rail`（基本）：セリフをそのままに、80％タイトルセーフボックス内下の真ん中に、単語が行の前60％の間に順番に現れ（版はあらわれた単語だけ包み、中央に並んで）、`emphasis`は82:18で混ぜた不透明色、角は`radius`。 `maxChars`（基本24）を超えると中央近い浮き書きで2行。次の行が来る前の0.5秒まで残り、最後の行は声と共に消えます。 `embed`：現在行の`embed`単語一つを非常に大きく（基本短辺の46％）の中に、10フレーム入って8フレームに出る。被写体**下**にマウントする |
| `<SubtitleLine line reveal fonts palette size radius maxChars />` | 位置のないレールの一行。直接配置するとき |
| `captionsFromTiming(timing)` | 行ごとに`Caption`一つ。 `serializeSrt({lines: captions.map(c => [c])})`へ.srt |

字幕はオーバーレイです。シーンはフレーム中央にそのまま置き、字幕席を空けようとしない。小さな文字（ラベル）だけの下の字幕の帯（2つ減らすと縦76％から）から引く。原則は`skills/frameforge-best-practices/references/captions.md`。

## 式 `<Formula>` {#수식-formula}

`<Formula tex display size color draw highlight highlightColor />`はKaTeXで描く。 `draw`0–1は左から現れ(`clip-path`)、`highlight`は`tex`内の部分文字列を`\htmlClass`で包み、`highlightColor`で塗ります。解析エラーは`Formula could not parse "<tex>": …`にスローされ、レンダーが停止します。ブラウザでは、KaTeXスタイルシートを一度読み込み、KaTeXフォントがすべてロードされるまで`delayRender`でフレームをキャッチします。 JSX属性文字列はエスケープを解釈しないので、`tex="\frac{a}{b}"`のようにバックスラッシュ一つとして書く。

## 検査`npm run narration-check -- examples/samples/<slug> [--scenes 0,121,253 | --prompt prompt.md] [--fps 30] [--rate-ko 8] [--json]` {#검사-npm-run-narration-check----examplessamplesslug---scenes-0121253----prompt-promptmd---fps-30---rate-ko-8---json}

`narration.timing.json`を読んで失敗すると終了コード 1. 言語は`narration.json`で、長さは`entry.tsx`の`durationInFrames={…}`から読む。 `--prompt`は`prompt.md`の表で、各行の最初の整数欄（`120`または`120–240`の120）をシーンの先頭に読みます。

| コード | 条件 | 修正 |
| --- | --- | --- |
| `line_overlap` | 次の行が前の行が終わる前に開始 | `npm run voice`をもう一度回すか、`gapMs`を上げる |
| `line_too_fast` | 読み取り速度を超えています。韓国語8音節/秒、英語4単語/秒、日本語7文字/秒(`--rate-<lang>`) | 行を分割するか、`rate`を1下に |
| `line_past_end` | 線がコンポジションの長さの後に終わる | `durationInFrames`を終了+60以上に |
| `scene_inside_line` | シーンが行の始まりではなく中間から始まる | `at(id)`から始めるか、次の行まで維持 |
| `embed_adjacent` | 隣り合う2行がすべて`embed` | 一つを引く |
| `voice_missing` | タイミングは測定値ですが、`voice.wav`はありません | レンダリング前に`npm run voice` |
| `line_empty` | 終わりが始まる前 | 本文を埋めて再生成 |

## まだないこと {#아직-없는-것}

- レンダラー（`scripts/render.mjs`）と開発サーバーは`audio.json`のみ自動生成します。 `voice.wav`はレンダーとスタジオの前に`npm run voice`で作らなければならない。
- レンダラーは、ゼロフレームで始まるすべてのクリップを音楽にまとめてエフェクト音の下にダッキングします。声の下で音楽を減らすダックはまだないので、サンプルは音楽`<Audio volume={0.45}>`に下げておく。
