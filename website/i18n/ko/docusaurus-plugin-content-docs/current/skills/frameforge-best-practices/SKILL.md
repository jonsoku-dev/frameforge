---
name: frameforge-best-practices
description: "Frameforge 엔진(React 프레임 기능, 맞춤형 WebGL, 캔버스 및 three.js 렌더링, 생성된 음악, 모션 파생 사운드 효과, 결정론적 렌더러 및 검사)을 사용하여 결정론적 모션 그래픽 및 설명 동영상을 만드세요. 사용자가 비디오, 스팟, 광고, 소개, 설명, 릴, ID 또는 캡션 영화를 요청하거나 영화를 렌더링, 확인, 수정 또는 조정하도록 요청할 때 사용합니다. Claude Code, Codex, Cursor 및 Grok Build에서 동일하게 작동합니다."
---


# 프레임포지 모범 사례 {#frameforge-best-practices}

모션 그래픽 영화(showreel, ident, launch, promo, "show off")는 `../frameforge-motion/SKILL.md`에만 해당됩니다. 아래 규칙은 설명, 프로세스, 캡션, 차트 및 데이터 필름에 대한 것입니다.

작업 기술(`frameforge-create`, `frameforge-assets`, `frameforge-audio`, `frameforge-render`, `frameforge-studio`, `frameforge-check`)과 지렛대 기술(`frameforge-blocks`, `frameforge-voice`, `frameforge-3d`, `frameforge-generative`)은 작업 흐름과 참조를 제공합니다. 저장소 루트는 이 파일 위의 두 폴더입니다.

저장소 루트는 `package.json`와 `"name": "frameforge-local"`을 포함하는 폴더입니다. 아래의 모든 것은 그것과 관련이 있습니다. 단계에 필요한 참조 파일만 읽으세요.

## 하나의 워크플로우 {#the-one-workflow}

1. **엔진 개요** → 새 영화인 경우 컨셉 앞에 `examples/samples/<slug>/brief.md`를 채워주세요. 수정하려면 먼저 기존 개요, 계획 및 소스를 읽어보세요. 영화를 다시 만들지 않고도 새로운 요구 사항과 결정을 병합하면서 원래 요청과 기록을 보존합니다. 사용자가 이전 조건을 명시적으로 대체하는 경우를 기록하고 최신 지침을 따릅니다. 개요에는 `## Request` 축어적, `## Intent ledger`(절당 한 행, 요청에 포함된 모든 단어: 인용문, 종류 `must`/`forbid`/`taste`/`implied`, 엔진 의미, 확인된 경우), `## Engine translation`(엔진 어휘의 영화, 세부 사항을 추가하고 절대 모순되지 않거나 약화 또는 삭제하지 않음 활성 필수 또는 금지; 열기 `Decision:`로 표시된 선택) 및 `## Gaps`(엔진이 수행할 수 없는 작업과 대체 작업, 비어 있는 경우 `None.`). `node bin/frameforge.mjs brief-check <slug>`를 실행하고 해결되지 않은 충돌을 보고하세요. 사용자의 의도는 원장입니다. 이후의 모든 단계는 번역을 따릅니다.
2. **계획** → 새 영화의 경우 엔진 번역에서 `examples/samples/<slug>/prompt.md`를 작성하세요. 개정의 경우 기존 계획을 유지하고 필요한 것만 업데이트합니다. 템플릿은 입력, 방향(첫 번째 `Concept:` 단락: 단일 아이디어, 세계, 한 명의 반복되는 영웅, 개념에서 파생된 팔레트, 시그니처 이동 및 각각을 만드는 코드, 모션이 각 복사본 줄을 실행하는 방법, 그런 다음 `Banned:` 줄), 구조(BPM, 막대, 비트당 하나의 행 또는 절대 프레임의 막대), 빌드(렌더링 계획: 레이어, 기술, 카메라, 글꼴), 두 번째 패스, 문제를 다룹니다. 코드 앞에 구조 테이블을 표시합니다. 규칙: `docs/samples/rules.md`는 구속력을 갖습니다. 템플릿: `examples/samples/_template/`. 이 저장소의 문서나 예제에는 재사용할 장면, 팔레트 또는 라인이 없습니다. 장면 목록을 변경하지 않고 다른 프롬프트의 필름에 붙여넣을 수 있다면 다시 시작하세요.
3. **영화 종류별 빌드** →
   - 모션 그래픽(showreel, reel, ident, 출시, 프로모션, 브랜드 영화, "과시"): `../frameforge-motion/SKILL.md`을 팔로우하세요. 컨셉에 맞는 타이포그래피, 미디어, 렌더링 기술을 선택하세요. 도우미와 계약서는 `references/bespoke.md`에 있습니다.
   - 요청에서 요구하는 설명, 프로세스, 캡션, 차트, 데이터 또는 잔잔한 영화: 유틸리티 부록(`references/utilities.md`: 블록, 모티프 키트 및 `assets.json`, 셰이더 사전 설정, 생성 배경, 포스트 효과, 내레이션, 렌더링된 3D 영웅). 표현적 적합성과 권한에 따라 자산을 선택한 다음 실제 통합을 검사합니다. 자세한 내용은 `references/assets.md`를 참조하세요.
4. **모션** → 새 영화의 경우 `Spot.tsx`을 `useCurrentFrame()`의 순수 함수로 씁니다. 개정의 경우 기본적으로 `Spot.tsx`을 바꾸는 대신 기존 관련 파일에 필요한 사항만 변경하세요. 모션, 컷, 고정된 읽기 시간을 요약에 맞추세요. 각 장면이 무엇을 추가하는지, 관심이 어디로 이동하는지, 결말이 메시지를 전달하는 방법을 계획하세요. 편집을 제공할 때 `references/seams.md` 및 악보를 사용하세요. 읽을 수 있는 단어를 전체적으로 대조하여 유지하세요. 유용할 경우 DOM 주제를 `data-subject`로 표시하세요. 프레임 확인은 고정된 임계값에 대한 홀드, 희소 프레임 및 모션 종료를 측정합니다. 의도한 샷과 비교하여 각 결과를 검토하고 진단 결과를 변경하지 않고 충돌을 보고합니다. **두 번째 패스** → 승인된 범위 내에서 해당 상태와 마지막으로 요청한 프레임을 검사합니다. 밀착 인화 또는 스틸을 렌더링하기 전에 자산 생성, 네트워크 요청 또는 기타 범위를 벗어난 효과가 허용되는지 확인하십시오. 프레임 선택만으로는 이를 방지할 수 없습니다. 이 경로가 허용되지 않거나 평가할 수 없는 경우 승인된 관찰 방법을 사용하거나 영향을 받는 관찰이 확인되지 않음으로 표시됩니다. 장면의 목적을 비판하고 약한 구성, 동작 또는 타이밍을 수정합니다. 승인된 방법으로 개정판을 검사합니다.
5. **소리** → 요청한 오디오 또는 무음을 유지합니다. 요약에 적합하고 출처가 승인된 경우에만 점수를 생성합니다. 스냅샷 모드 외부에서는 `audio.json`이 존재할 때마다 렌더러가 점수를 생성합니다. 사용하지 않는 오디오 파일을 제거하고 새로 복사한 템플릿에서 가져온 경우에만 가져옵니다. 사용자 소유 파일을 보존하고 도구가 정리를 수행할 수 없는 경우 제한 사항을 보고합니다. 생성된 사운드의 경우 Spot 옆에 있는 `audio.json`를 사용하여 섹션, 히트 및 `sfx[]` 인텐트를 지정할 수 있습니다. `references/sound.md`는 모션 파생 효과를 설명합니다. 음성 영화는 내레이션 우선입니다. `narration.json` → `npm run voice` → `narration.timing.json` → `useNarration`, `<Voiceover>` 및 `<Subtitles>`(`frameforge-voice`, `references/captions.md`) 장면입니다.
6. **확인** → 두 번째 통과 후 허용된 방법을 사용하여 승인된 체크 프레임을 검사합니다. `npx tsc --noEmit`; `npm test`; `npm run lint:video -- examples/samples/<slug>/entry.tsx`; 그런 다음 요청된 범위 또는 승인된 경우 전체 영화를 렌더링하기 전에 렌더의 가능한 효과와 승인을 확인하고 `node bin/frameforge.mjs check renders/samples/<slug>.mp4 --film <slug>`(프레임 확인, 플래시 확인, 렌더의 `.motion.json`에 대한 심 확인, 영화가 말할 때 내레이션 확인, 요약)를 실행합니다. 부분 렌더링은 전체 영화 상태를 설정하지 않습니다. 증거와 함께 각각의 필수 및 금지 조항을 MET, UNMET 또는 NOT VERIFIED로 보고하고 모든 간격을 반복합니다. 실제 기술 점검 상태를 유지합니다. 가능한 경우 재생 속도로 승인된 최종 출력을 검토하고 믹스를 들어보세요. 시트와 측정값은 재생이나 청취를 설정하지 않습니다. `references/checks.md`.
7. **스튜디오** → `VIDEO_ENTRY=examples/samples/index.tsx npm run dev`(포트 4317)은 프로세스 로그, 튜닝 변수 및 렌더와 함께 등록된 모든 구성을 표시합니다. `examples/samples/index.tsx`에 새 영화를 등록하세요.

## 엄격한 규칙 {#hard-rules}

- 결정적 프레임만 해당: `Math.random` 없음, 벽시계, 타이머, CSS 애니메이션, 페인트 간에 전달되는 상태 없음. `random(seed)`, `rng(seed)` 스트림 및 `noise2D/3D/4D`(`references/bespoke.md`)를 사용하세요.
- 개요의 언어로 복사하세요. 그럴듯하고 구체적인 이름을 가진 가상의 브랜드("클라이언트 A"가 아님) 영화 언어로 한 번 작게 표시된 샘플 번호("샘플 데이터", "샌프르데이타", "샘플 데이터", 블록은 `lang` 또는 해당 복사본에서 단어 선택) `prompt.md`에 상표 표시가 있는 수정되지 않은 설명자에만 실제 화면이 있습니다.
- 커밋된 공유 오디오 또는 자산 파일이 없습니다. `public/audio/generated/` 및 `public/assets/generated/` 아래의 모든 파일은 사양에 따라 요청 시 생성됩니다.
- 텍스트를 읽는 동안 왜곡된 중간 상태로 텍스트를 표시하지 마십시오. 전체 글리프, 스크램블 없음, 절반 지워진 스왑 없음. 들어오거나 나가는 빠른 글리프 모션(슬램, 흩어짐)은 읽기가 아닌 모션입니다.
- 필수 텍스트를 읽기 쉽고 장식 위에 유지하세요. 불필요한 기술 라벨과 코너 HUD를 피하세요(영화가 `data-hud="allow"` 및 이유를 선택하지 않는 한 감사 보고서 `corner_hud`). 렌더링 감사에 포함되지 않으므로 승인된 관찰 방법을 사용하여 캔버스 및 셰이더 텍스트를 검사합니다. 적합한 방법을 사용할 수 없는 경우 확인되지 않음으로 보고하세요. 요약 및 문서 권리와 대체를 위한 타이포그래피와 시각적 소스를 선택하세요.
- 확인하지 못한 내용을 `prompt.md` 및 신고서에 기재해 주세요. 요청 절을 자동으로 삭제하지 마십시오. 원장 행이거나 간격입니다.

## 명령 {#commands}

| 필요 | 명령 |
| --- | --- |
| 하나의 영화에 대한 음악 + 효과 | `npm run score -- examples/samples/<slug>/audio.json` |
| 한 영화의 자산 | `npm run art -- examples/samples/<slug>/assets.json` |
| 음악을 측정하다 | `python3 scripts/assets/score-report.py public/audio/generated/<slug>/music.wav --spec examples/samples/<slug>/audio.json` |
| 렌더링 | `npm run render -- <entry.tsx> <Id> <out.mp4> [--frames 30,60] [--concurrency 3] [--frame-range a-b] [--pipe] [--check-idempotent]` |
| 밀착 인화지 | `npm run render -- <entry.tsx> <Id> <sheet.png> --frames 30,120,240` |
| 린트 | `npm run lint:video -- <entry.tsx>` |
| 구성 확인 | `npm run frame-check -- <out.mp4>` |
| 플래시 체크 | `node scripts/flash-check.mjs <out.mp4>` |
| 두 렌더 비교 | `node scripts/snapshot-diff.mjs --against old.mp4 new.mp4 [--threshold 40]` |
| 나레이션 영화의 목소리 | `npm run voice -- examples/samples/<slug>/narration.json` 그럼 `npm run narration-check -- examples/samples/<slug> --prompt examples/samples/<slug>/prompt.md` |
| 렌더링의 이음새 | `npm run seam-check -- renders/samples/<slug>.mp4.motion.json --prompt examples/samples/<slug>/prompt.md` |
| 3D 샷 및 CC0 모델 | `npm run blender -- examples/samples/<slug>/3d.json [--frames 0-1]`, `npm run models -- examples/samples/<slug>/models.json` |
| 외부 트랙의 비트 | `npm run beats -- <audio file> --out beats.json` |
| 영화의 의도 원장 | `node bin/frameforge.mjs brief-check <slug>` |
| 하나의 테이블에 모든 체크인 | `node bin/frameforge.mjs check <out.mp4> --film <slug>` |
| 기타 용기 | `npm run render -- <entry.tsx> <Id> out.webm\|out.mov\|out.gif\|frames/ [--transparent] [--scale 2] [--crf 18]` |
| 스킬을 상담원 폴더에 연결 | `npm run skill:install` |
