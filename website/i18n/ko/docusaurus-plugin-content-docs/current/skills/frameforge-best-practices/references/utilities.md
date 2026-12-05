# 유틸리티(선택적 부록) {#utilities-optional-appendix}

차분한 설명, 캡션, 차트 또는 데이터 필름에 필요할 때 사용할 수 있는 유틸리티입니다. 이는 모션 그래픽 영화(`showreel.md`, `bespoke.md`)의 경로가 아니며 재사용할 수 있는 장면, 팔레트 또는 모양이 아닙니다. 아래의 모든 매개변수는 영화 자체의 선택입니다.

| 필요 | 유틸리티 | 참고자료 |
| --- | --- | --- |
| 제목, 하단 1/3, 카운터, 카드, 티커, 차트, 코드 패널, 다이어그램, 지도 | `import {...} from '@/blocks'` | `../../frameforge-blocks/SKILL.md` |
| 키네틱 블록(필드의 비트당 한 단어, 단어를 통해 그려진 실, 빽빽한 텍스트의 선, 장면 간 채찍, 타일 모자이크, 토글) | `WordBeat`, `Thread`, `TextField`, `WhipPan`, `BauhausMosaic`, `Toggle` `@/blocks`부터 | `docs/reference/blocks-text.md`; 각각은 `frame`, `at`, `palette` 및 영화 자체 사본을 가져옵니다. |
| 설명자를 위한 그려진 소품과 아이콘 | 모티브 키트(`import {Cup, Card, Pin} from '@/assets'`) 또는 `assets.json` + `npm run art` | `assets.md` |
| 셰이더 텍스처 사전 설정 | `<Shader frag={shaders.<name>}>`: `iris`, `tunnel`, `liquid`, `grainField`, `gradientMesh`, `streaks`, `cubeField`, `planet`, `sun`, `sliced`, `orbits` | `docs/reference/generative.md` |
| 알고리즘 배경 | `<Generative system="...">` | `../../frameforge-generative/SKILL.md` |
| DOM 포스트 효과 | `<Glow>`, `<ChromaticShift>`, `<Scanlines>`, `<VhsGlitch>`, `<Extrude>`, `grainEffect`, `vignetteEffect` | `docs/reference/effects.md` |
| 장면 사이의 이음새 | `<Seam>`, `cutTheCurve`, `zoomThrough`, `inverseZoom` | `seams.md` |
| 렌더링된 3D 영웅 또는 턴테이블 | `3d.json` + `npm run blender` + `<ImageSequence>` | `../../frameforge-3d/SKILL.md` |
| 내레이션 및 캡션 | `narration.json`, `npm run voice`, `<Voiceover>`, `<Subtitles>` | `../../frameforge-voice/SKILL.md`, `captions.md` |
| 원인과 결과를 보여주는 과정 | `<Stream>` (입술에서 붓는 소리), `data-subject` 요소 내부에 라벨 표시 | `motion.md` |
| 전환 | `TransitionSeries` `@/packages/transitions`에서 | `motion.md` |

유틸리티와 맞춤형 코드를 결합하는 것은 괜찮습니다. 블록 차트 아래 맞춤형 세계, 셰이더 위의 블록 하위 1/3입니다.
