# 맞춤형 렌더링: 런타임 도우미 {#bespoke-rendering-the-runtime-helpers}

모션 그래픽 필름은 자체 렌더링 코드를 작성합니다. Frameforge는 결정론적 렌더러, 시계, 사운드 및 검사입니다. 사진은 당신 것입니다. 이러한 도우미는 인프라일 뿐입니다. 각각은 렌더러가 요청하는 프레임에 대해 동기적으로 다시 칠하므로 동일한 프레임은 항상 동일한 픽셀을 제공합니다. 모두 `frameforge`에서 가져옵니다.

## 레이어 {#layers}

| 필요 | 도우미 | 계약 |
| --- | --- | --- |
| 프래그먼트 셰이더(레이마칭, 필드, 유체, 포스트) | `<Shader frag={src} width={W} height={H} uniforms={{u_x: 0.3, u_c: '#ff0000'}} palette={...} seed="..." />` | GLSL ES 3.00. `#version` 라인이 없으면 소스는 서곡을 얻습니다: `u_time` (s), `u_frame`, `u_resolution`, `u_seed`, 전달하고 선언하지 않은 모든 유니폼, `out vec4 fragColor`, `centred()`, `hash()`, `vnoise()`, `fbm()` (정수 해시, 모든 GPU에서 동일). 자체 `#version` 라인을 사용하면 작성된 대로 정확하게 컴파일됩니다. 유니폼: 숫자는 부동 소수점, 2-4개의 숫자는 vec, 16진수 문자열은 vec3 색상입니다. 컴파일 오류로 인해 소스의 행 이름이 지정됩니다. |
| 페인트하는 2D 캔버스(입자, 형상, 유형, 트레일) | `<Canvas2D width={W} height={H} draw={(ctx, frame, {width, height, fps, time}) => ...} />` | 캔버스는 `draw`마다, `pixelDensity`의 CSS 픽셀에서 지워지고 상태가 재설정됩니다. `draw`는 인수와 외부에서 만들어진 시드 값만 읽습니다. 첫 번째 페인트는 영화의 Google 글꼴을 기다립니다. |
| 조명이 켜진 3D 장면 | `<ThreeCanvas width={W} height={H} camera={{position: [0, 0, 5], fov: 40}}>...</ThreeCanvas>` 내부에 반응 3개 파이버 JSX 포함 | `frameloop="demand"`, 프레임당 하나의 동기식 진행. `useCurrentFrame()`부터 애니메이션을 적용하고 `useFrame` 타이밍 또는 `clock`를 사용하지 마세요. |
| 3D 장면에서 꽃 피우기 | `<Bloom strength={1.2} radius={0.4} threshold={0.8} />` 내부 `<ThreeCanvas>` | 각 진행마다 3개의 자체 EffectComposer(렌더링, UnrealBloom, 출력); 소품은 프레임마다 변경될 수 있습니다. |
| 유형 | 캔버스 위의 DOM 요소 | DOM 텍스트는 렌더링 감사에서 측정하는 것입니다(안전 영역, 크기, 겹침, 대비). |

절대 위치에 있는 형제로 레이어를 쌓습니다. 프레임에 의해 구동되는 CSS `mix-blend-mode` 및 `filter`와 이를 혼합합니다. Chrome은 약 16개의 라이브 WebGL 컨텍스트를 유지합니다. 여러 셰이더보다 여러 가지를 그리는 셰이더 하나를 선호하고, 남겨둔 샷을 마운트 해제합니다(`<Shader>`는 마운트 해제 시 컨텍스트를 다시 제공합니다).

제공되지 않음: 캔버스를 셰이더 텍스처로 업로드합니다. 셰이더 위에 캔버스를 겹쳐서 혼합하거나 셰이더 내부에 문자를 그립니다.

## 반복해야 하는 숫자 {#numbers-that-must-repeat}

- `rng(seed)`: 시드 스트림; 각 호출은 \[0, 1)의 다음 값을 반환합니다. 시드(모듈 수준 또는 `useMemo`)당 한 번 만들고 고정된 순서로 그리므로 입자 `i`는 모든 프레임과 모든 렌더링에서 동일한 입자입니다.
- `random(seed)`: 시드당 하나의 값(`random(\`star-${i}\`)\`).
- `noise2D(seed, x, y)`, `noise3D(seed, x, y, z)`, `noise4D(...)`: -1..1의 단순 잡음. 반복되지 않고 점프하지 않는 동작을 위해서는 시간을 축(`noise3D('drift', x, y, frame / 90)`)으로 사용하세요.
- 영화의 `Math.random`, `Date.now`, `performance.now`, `requestAnimationFrame`, 타이머 또는 CSS 애니메이션이 절대 실패하지 않습니다. `npm run lint:video`가 실패합니다.
- 입자 시스템은 프레임(`position = start + velocity * t + noise`)의 닫힌 형태이거나 프레임 0부터 `draw` 내부의 현재 프레임까지 단계별로 시뮬레이션됩니다. 페인트 사이에 상태가 전달되지 않음: 렌더러가 프레임 사이를 이동하고 청크를 병렬로 렌더링합니다.

## 시간과 비트 {#time-and-the-beat}

- `useCurrentFrame()`, `useVideoConfig()` 루트; `frame`를 아래로 통과하세요.
- `beatsFromSpec(spec, fps)` 영화의 `audio.json`: `beatAt`, `nextBeat`, `barAt`, `bars(from, to)`, `phase(frame)`(비트에 따라 0에서 1로) 및 `pulse(frame, decay)`(비트에서 1로, 0으로 떨어짐). 바 라인 절단; 비트와 사양의 `hits`에 악센트를 줍니다.
- 이징: `interpolate(frame, [a, b], [x, y], {easing: Easing.bezier(...), extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})`, `spring({frame, fps, delay, durationInFrames})`, `springTrack` 여러 비트에서 대상이 변경된 값입니다. 여러분의 곡선은 프레임의 순수한 기능일 때 괜찮습니다.
- 엔진이 음향 효과를 파생할 수 있도록 루트(모션 블러 외부)에 `<MotionProbe id value family axis />`를 사용하여 큰 움직임을 보고하고 `<MotionSound role src quiet />`(`sound.md`)를 선언합니다.

## 글꼴 {#fonts}

`const display = googleFont('Family Name', {weights: [800]})` 모듈 수준에서는 CSS 계열 문자열을 반환합니다. DOM 스타일과 캔버스에서 사용하세요: `ctx.font = \`800 ${px}px ${display}\` `. The renderer waits for every requested Google Font before it captures a frame, and `<Canvas2D>` paints only after they load. Google Fonts can access the network; use them only when authorized. A licensed local font can avoid that request. A system face can differ per machine, so report variability or substitutions. Call `googleFont\` 구성 요소 내부가 아닌 모듈 수준에서(글꼴이 확정된 후 처음 요청한 계열은 캔버스에서 기다리지 않습니다).

## 감사에서 볼 수 없는 텍스트 {#text-the-audit-cannot-see}

- 캔버스나 셰이더에 그려진 텍스트는 DOM 텍스트가 아닙니다. 렌더링 감사에서는 이를 측정하지 않습니다. 승인된 관찰 방법을 사용하여 크기(제목은 짧은 쪽의 10% 이상, 라벨은 3.5%), 여백(5%) 및 대비를 검사합니다. 밀착 인화나 스틸을 렌더링하기 전에 자산 생성, 네트워크 요청 및 기타 범위를 벗어난 효과가 허용되는지 확인하십시오. 프레임 선택만으로는 이를 방지할 수 없습니다. 관찰된 범위를 보고하고 적절한 허용 방법을 사용할 수 없는 경우 관찰 내용을 확인되지 않음으로 표시합니다.
- DOM 유형의 반음계 분할 또는 에코(다른 색상의 동일한 단어의 오프셋 사본)는 사본을 `aria-hidden="true"` 또는 `data-fx="ghost"`로 표시합니다. 그런 다음 감사에서는 이를 무시하고 동일한 사본은 겹치는 텍스트로 간주되지 않습니다.
- 0.3초 미만 동안 안전 여백을 가로지르는 문자는 동작이지 결함이 아닙니다. 한 번에 0.3초 동안 여백 밖에 있는 단어가 보고됩니다.

## 다른 것 로드 중 {#loading-anything-else}

준비가 되면 `const h = delayRender('why')` 및 `continueRender(h)`로 무언가가 로드되는 동안 프레임을 잡고 있습니다(실패 시 `cancelRender(error)`). 디코딩되면 이미지가 준비됩니다. 모델, 글꼴 파일(`loadFont`) 또는 구문 분석된 데이터.

## 결말과 포스터 {#the-end-and-the-poster}

- 간략한 내용에 맞는 결말을 선택하세요. 고정된 락업, 의도적인 홀드 또는 라이브 모션이 모두 작동할 수 있습니다. 프레임 확인은 마지막 2초 동안 낮은 동작을 표시할 수 있습니다. 목적에 따라 간격을 평가하고 실제 결과와 충돌을 보고합니다. 루프는 시작된 곳에서 끝날 수 있습니다(`--hold 0`).
- 포스터나 썸네일은 인증된 프레임 하나(`npm run render -- <entry.tsx> <Id> poster.png --frames <n>`)의 스틸 렌더링일 수 있습니다. 브리핑에 맞으면 홀드 엔드도 제공될 수 있습니다.
