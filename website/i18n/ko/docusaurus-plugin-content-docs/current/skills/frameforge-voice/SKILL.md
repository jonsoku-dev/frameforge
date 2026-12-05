---
name: frameforge-voice
description: "Frameforge 엔진을 사용한 내레이션 우선 영화: 음성 대사 작성, 합성 및 측정(npm 실행 음성), 측정된 음성에서 장면 타이밍 파생(useNarration), 레일 오버레이 및 자막 포함, KaTeX 공식 그리기 및 내레이션 확인 실행. 영화에 음성 해설, 자막, 캡션 또는 음성 설명이 필요하거나 영상이 대사를 초과할 때 사용하세요."
---

# 프레임포지 목소리 {#frameforge-voice}

저장소 루트는 `package.json`와 `"name": "frameforge-local"`을 보유합니다. 전체 참고자료(한국어): `docs/reference/voice.md`. 캡션 교리: `skills/frameforge-best-practices/references/captions.md`. `skills/frameforge-best-practices/SKILL.md`의 다른 모든 규칙은 여전히 ​​적용됩니다.

## 작업 순서 {#order-of-work}

대사가 먼저, 음성이 두 번째, 타이밍이 세 번째, 장면이 마지막입니다. `narration.timing.json`이 존재하기 전에는 Spot을 작성하지 마십시오.

1. **라인** → `examples/samples/<slug>/narration.json`: `slug`, `language` (`ko` \| `en` \| `ja`), `voice {provider, name}`, 선택 사항 `rate`, `leadMs`, `gapMs` 및 `lines[] {id, text, pauseMs?, emphasis?[], embed?}`. 한 줄에 하나의 아이디어, 6~10단어, ID는 소문자입니다. 레일이 색칠하는 `emphasis` 문구를 표시하고 한 줄에 최대 하나의 `embed` 단어를 표시하세요. 두 개의 인접한 줄에는 표시하지 마세요.
2. **음성** → `npm run voice -- examples/samples/<slug>/narration.json`. `auto`에 대한 공급자 순서: `kokoro`(`pip install kokoro-onnx` 및 모델 파일, en 및 ja만 해당) → `say`(macOS; ko는 Yuna, ja는 Kyoko, en은 Samantha) → `silent`(예상 길이, 줄은 `estimated: true`로 표시). 라인은 해시로 캐시됩니다. `--force` 모든 것을 다시 말합니다. 출력: `public/audio/generated/<slug>/voice.wav`(48kHz 스테레오, −16 LUFS, 커밋되지 않음) 및 `narration.timing.json`(커밋됨).
3. **타이밍** → 읽기 `narration.timing.json`. `durationInFrames` = 프레임의 마지막 `endMs` + 60(여전히 2초), `entry.tsx` 및 `examples/samples/index.tsx`에서도 같은 숫자입니다. `audio.json` `durationSeconds` 해당 길이와 같습니다. 막대 라인의 섹션; 누군가가 말하는 동안 에너지는 0.45 이하입니다.
4. **장면** → `Spot.tsx`: `import timing from './narration.timing.json'`, `const n = useNarration(timing)`, 모든 장면을 `n.at('<id>')`에서 시작하고 다음 줄까지 유지합니다. 한 줄을 통한 진행은 `interpolate(frame, [n.line(id).startFrame, n.line(id).endFrame], [0, 1], clamp)`입니다. 루트에 `<Voiceover src="/audio/generated/<slug>/voice.wav" />`를 한 번 마운트하고 음악을 `<Audio volume={0.45}>` 이하로 유지합니다(아직 렌더러에 음성 더킹이 없음).
5. **캡션** → `<Subtitles timing fonts palette radius />` 루트의 마지막 자식(오버레이, 앞). `<Subtitles style="embed" />` 삽입 단어를 소유한 장면 내 주제 아래로 이동합니다. 실제 프레임 중앙의 중앙 장면; 하단 캡션 범위에서 작은 레이블을 유지하십시오. 수식은 `<Formula tex="..." draw highlight />`입니다. JSX 속성에 단일 백슬래시를 사용하여 TeX를 작성합니다.
6. **확인** → `npm run narration-check -- examples/samples/<slug> --prompt prompt.md`는 `PASS`를 인쇄해야 합니다(코드: `line_overlap`, `line_too_fast`, `line_past_end`, `scene_inside_line`, `embed_adjacent`, `voice_missing`). 그런 다음 일반적인 검사: 검사 프레임의 밀착 시트, `npx tsc --noEmit`, `npm test`, `npm run lint:video`, 렌더링합니다.

## 명령 {#commands}

| 필요 | 명령 |
| --- | --- |
| 말하고 측정하세요 | `npm run voice -- examples/samples/<slug>/narration.json` |
| 다른 곳에서 텍스트를 변경한 후 다시 말하기 | `npm run voice -- examples/samples/<slug>/narration.json --force` |
| 장면별 타이밍 확인 | `npm run narration-check -- examples/samples/<slug> --prompt prompt.md` 또는 `--scenes 0,121,253` |
| 기계가 읽을 수 있는 보고서 | `npm run narration-check -- examples/samples/<slug> --json` |
| 자막 파일 | `serializeSrt({lines: captionsFromTiming(timing).map(c => [c])})` |
| 발전기 자체 점검 | `python3 scripts/assets/voice.py --self-check` |

## 규칙 {#rules}

- 목소리는 시계이다. 라인 경계 또는 정지 시 시각적 변경; 절대로 선을 자르지 마십시오.
- 노선은 레일에서 그대로 음성으로 전달됩니다. 캡션을 다른 말로 표현하지 마세요.
- 모든 문구는 삭제, 레일 또는 삽입됩니다(captions.md 참조). 철도가 기본값입니다. 삽입이 부족합니다.
- 자막은 오버레이입니다. 장면의 어떤 것도 공간을 확보하기 위해 위로 이동하지 않습니다.
- `narration.timing.json`이 커밋되었습니다. `voice.wav` 및 라인 캐시는 그렇지 않습니다. 어떤 파일에도 API 키를 쓰지 마십시오.
- 확인 불합격 읽기율 : 한국어 8음절/초 이상, 영어 4단어/초 이상, 일본어 7자/초 이상. 선을 분할하거나 `rate` 아래로 나눕니다.
- 복사할 샘플: `examples/samples/narrated-explainer/` (한국어, 제공자 `say`, 7줄, 1임베드, 1수식).
