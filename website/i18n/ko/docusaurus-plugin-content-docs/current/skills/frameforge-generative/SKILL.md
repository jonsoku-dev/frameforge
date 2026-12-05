---
name: frameforge-generative
description: "Frameforge 영화용 생성 배경, WebGL 셰이더 텍스처, 포스트 효과, 색상 및 필름 효과, 그려진 텍스트 주석. 영화에 알고리즘 배경(유동장, 오로라, 메시 그라데이션, 하프톤, 잔물결, 보로노이, 스타필드, 입자, 노이즈 라인), 코드로 만든 이미지 같은 텍스처(매크로 아이, 터널, 액체, 그레인, 광속 줄무늬, 아이소메트릭 큐브), 광선, 색수차, 스캔라인, VHS 글리치, 돌출 유형, 빛 누출, 그레인, 비네팅, 색상 등급 또는 LUT 또는 손으로 그린 하이라이트가 필요할 때 사용합니다. 텍스트의 원, 밑줄, 상자 또는 대괄호."
---

# 프레임포지 생성 {#frameforge-generative}

여기의 모든 것은 틀과 씨앗의 순수한 기능입니다. 동일한 프레임과 시드, 동일한 픽셀; 프레임 전체에 아무것도 누적되지 않습니다. 참고: `docs/reference/generative.md` 및 `docs/reference/effects.md`(한국어). 실제 예: `examples/samples/generative-ident/`.

## 작업 흐름 {#workflow}

1. **먼저 철학.** 시스템을 선택하기 전에 시스템 상단에 세 개의 짧은 단락을 작성하십시오. `prompt.md`: 배경이 표현하는 것(브랜드의 아이디어와 연결된 한 문장), 배경의 규칙(의 폐쇄적 기능) `(seed, t)`, 영화의 네 가지 색상만, 텍스트와 경쟁하지 않음) 및 거부하는 것(먼지 입자, 붙여넣은 아이콘, 스톡 이미지, 프레임당 무작위 시드, 최종 텍스트를 숨기는 효과). 철학은 시스템을 선택합니다. 시스템은 철학을 선택하지 않습니다.
2. **시스템을 선택하세요.** `GENERATIVE_SYSTEMS`에는 `flowField`, `particles`, `starfield`, `meshGradient`, `halftone`, `ripples`, `voronoi`, `noiseLines`, `aurora` 등 9개가 나열됩니다. 기하학이 아이디어인 것을 선택하세요(currents → flowField, a sky → aurora, Soft color → meshGradient). `meshGradient` 또는 `aurora`는 영화의 그라데이션 중 하나입니다. 영화에는 CSS 그래디언트와 두 가지가 모두 없습니다. `particles` 먼지가 아닌 큰 디스크를 그립니다. `starfield` 텍스트가 없는 장면에서만 가능합니다.
3. **그것을 놓습니다.** `<Generative system="aurora" seed="<slug>" width={W} height={H} fit="fill" palette={{ink, paper, accent, soft}} params={{...}} />` 장면 아래의 절대 레이어로 사용됩니다. 현장에서 시간이 시작되어야 할 때 `<Sequence from={sceneStart}>`로 포장하세요. 배경은 텍스트와 경쟁하지 않습니다. 헤드라인이 올라가 있는 동안에는 줄이 가늘고 알파가 낮으며 악센트는 텍스트에 속합니다(텍스트 아래 줄 시스템에 `palette={{...palette, accent: soft}}`를 전달). 3b. **이미지 같은 질감: `<Shader>`.** 매크로, 액체, 터널 또는 그레인의 경우 셰이더 사전 설정을 사용하고 절대로 스톡 이미지를 사용하지 마십시오: `<Shader frag={shaders.iris} width={W} height={H} palette={{ink, paper, accent, soft}} seed="<slug>" uniforms={{u_dilate: p}} />` (`import {Shader, shaders} from 'frameforge'`). 사전 설정: `iris`(매크로 눈, `u_dilate`), `tunnel`(뒤틀린 카메라 터널, `u_speed`), `liquid`(마블링, `u_flow`), `grainField`(필름 그레인 하프톤, `u_cell`), `gradientMesh`, `streaks` (광속, `u_speed`), `cubeField` (비트에 맞춰 점프하는 아이소메트릭 큐브, 비트당 `u_beat` 초, `u_cells`). 자신의 `frag`은 `u_time`, `u_frame`, `u_resolution`, `u_seed`, 모든 사용자 유니폼(숫자, 2-4 배열, vec3의 16진수 색상), `fragColor` 및 `hash`/`vnoise`/`fbm`/`centred()`; 정수 `hash`를 사용하고, 절대로 `fract(sin(...))`를 사용하지 마세요. 컴파일 오류로 인해 GLSL 로그가 있는 프레임이 실패합니다. 3c. **DOM에 대한 사후 효과.** 랩 유형 또는 레이어: `<Glow radius intensity color>`(프레임에서 블룸, 펄스 `intensity`), `<ChromaticShift amount angle>`, `<Scanlines density opacity roll frame>`, `<VhsGlitch seed amount frame>`, `<Extrude depth color angle>`. 각각은 하위 항목을 한 번 래핑하므로 감사에서는 텍스트를 한 번 읽습니다.
4. **변수를 노출합니다.** 시드(`type: 'string'`)와 시스템 자체에서 확산된 두 개의 매개변수 `schema`를 사용하여 Spot에서 `export const variables`를 선언합니다(각 항목에는 이미 `type, default, min, max, step`가 있습니다. 키 이름을 바꾸고 `group`를 추가합니다). 항목의 `<Composition>`에 `variables={variables}`를 전달하고 기본값을 사용하여 Spot 소품으로 읽습니다. 그러면 스튜디오 조정 탭에서 배경이 실시간으로 변경됩니다.
5. **Effects.** `effects`를 `Solid`, `CanvasImage`, `AnimatedImage`, `HtmlInCanvas` 또는 `Generative`에 추가하세요. 텍스트나 DOM 위에 투명한 `<Solid width height effects={[...]} />`를 맨 위에 놓습니다. 이음새에는 `lightLeakEffect({seed, progress})`(진행 0과 1에는 아무것도 없음), 전체 영화에 `vignetteEffect` 및 `grainEffect({seed, frame})`를 추가합니다. 그레인은 최종 잠금을 유지합니다. `colorCorrectionEffect` 기본값은 ID입니다. `lutEffect`는 `parseCubeLut(text)`이 소요됩니다.
6. **주석은 붙여넣는 것이 아니라 그려지는 것입니다.** `<Highlight>`, `<Encircle>`, `<Underline>`, `<StrikeThrough>`, `<Box>`, `<Bracket side>` 텍스트를 감싸고 시드 `roughness`로 `progress` (0..1)만큼 그립니다. 영화의 여유를 이용해 `progress`에 애니메이션을 적용하세요. `<MotionProbe family="text" axis="progress" />`로 보고하면 소리가 스트로크에 맞춰 표시됩니다. 제목 줄당 하나의 주석; 절대로 손으로 그린 ​​SVG 낙서가 아닙니다.
7. **Check.** 일반적인 검사(`skills/frameforge-check`)와 추가: `npx tsx --test tests/generative.test.tsx tests/effects.test.tsx`; 배경이 여러 장면에 걸쳐 하나의 아이디어로 읽혀지는 밀착 인화지; 배경이 있는 모든 프레임에서 텍스트를 읽을 수 있습니다. 최종 락업은 여전히 ​​움직이고 있습니다(글로우 펄스, 드리프트 또는 그레인).

## 규칙 {#rules}

- 레이어 깊이: 질감이 있는 배경(셰이더 또는 생성), 유형, 유형에 대한 효과.
- 배경은 결코 텍스트와 경쟁하지 않습니다.
- 붙여넣기가 아닌 그린 주석입니다.
- 시드는 영화에 대해 고정된 영화 이름을 딴 문자열(`<slug>-flow`)입니다. 시간은 `t`로 입력되며 프레임당 시드로 입력되지 않습니다.
- 통합(flowField)이 필요한 시스템은 시드당 한 번씩 전체 경로를 계산하고 `t`에 대한 접두사를 그립니다. 이전 프레임에서 앞으로 나가지 마십시오.
- 페인터에는 `requestAnimationFrame`, 타이머 또는 반응 상태가 없습니다. 캔버스는 `Solid`처럼 `useCurrentFrame()`에서 `useLayoutEffect`로 칠해져 있습니다.
