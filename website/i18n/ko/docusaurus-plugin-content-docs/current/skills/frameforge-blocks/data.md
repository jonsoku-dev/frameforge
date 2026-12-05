# 데이터, 코드 및 다이어그램 블록 {#data-code-and-diagram-blocks}

`src/blocks/{charts,code,diagrams}.tsx`의 차트, 코드 및 다이어그램 블록에 대한 참조입니다. `import {BarChart} from '@/blocks'`로 가져오세요. 그들은 `SKILL.md` (`frame`, `at`, `out`, `duration`, `fps`, `palette`, `fonts`, `size`, `stroke`, `radius`, `x`, `y`, `width`, `height`, `id`); 모든 소품의 한국어 참조는 `docs/reference/blocks-data.md`이고 `examples/samples/data-reel/Spot.tsx`는 모두 사용합니다.

이러한 블록의 규칙은 이미 유지되므로 다음을 수행할 필요가 없습니다. `at` 이전에 숨겨짐(`null` 반환), `interpolate`/`spring`/`Easing`의 모든 동작, 하나의 `evolvePath`로 그린 선 `stroke`(기본값 `size × 1.5/3.5`) 및 하나의 `radius`(기본값) `size × 0.4`), 표 형식의 숫자, `size`의 레이블(짧은 변의 3.5% 이상, 1080에서 38픽셀의 `size` 유지), 클리핑 상자 외부의 텍스트, 막대 및 경로의 경우 `MotionProbe` 계열 보고서 `shape`, 패널 및 행의 경우 `card`. 차트에는 기본적으로 예시 알약이 표시됩니다(`example={false}`는 이 기능을 끕니다). 실제 인물은 금지되어 있으므로 한국 영화에서는 계속 사용하십시오.

| 블록 | 자체 소품(계약 외) | 모션 | 언제 사용하나요? |
| --- | --- | --- | --- |
| `BarChart` | `data: {label, value}[]`, `max?`, `target?`, `unit?`, `duration` 60 | 막대는 기준선에서 엇갈리게 늘어나고, 카운터는 증가하며, 막대가 닿은 후 목표 선이 그려지고 오른쪽에 레이블 열이 유지됩니다. | 소수의 카테고리나 월을 비교하세요. 카운터는 빠른 속도로 값을 읽을 수 있게 해줍니다. |
| `LineChart` | `data: {label, value}[]`, `max?`, `min?` 0, `area?` 참, `unit?`, `duration` 60 | 축이 먼저 그려지고, 선행 점이 있는 길이에 따라 선이 그려지며, 영역이 페이드 인되고, 마지막 값이 점 위로 계산됩니다. | 시간 경과에 따른 추세를 보여줍니다. 그리는 선은 마지막 값으로 시선을 이끈다 |
| `BarChartRace` | `snapshots: {label, values: Record<string, number>}[]`, `top?`, `unit?`, `duration` 90 | 인접한 스냅샷 사이의 순위 및 너비 보간, 라벨이 함께 이동, 스냅샷 라벨이 중간점에서 교체됨 | 스냅샷(월, 라운드, 버전) 간 순위 변경 |
| `Donut` | `value`, `max?` 100, `unit?` '%', `label?`, `thickness?` `size × 0.8`, `duration` 45 | `makePie` 링이 해당 값으로 스윕되고 가운데 숫자가 증가하며 라벨이 따라옵니다. | 전체 비트에 합당한 하나의 공유 또는 완료율 |
| `Heatmap` | `rows: number[][]`, `rowLabels?`, `colLabels?`, `order?` '행' 또는 '시드', `seed?`, `max?`, `duration` 60 | 셀은 행 우선 또는 시드 순서(`random(seed-k)`)로 표시되고, 알파는 값 ¼ 최대값을 따릅니다. | 숫자보다 패턴이 더 중요한 2축 밀도 |
| `Sparkline` | `data: number[]`, `dot?` true, 기본 상자 `size × 8` by `size × 2`, `duration` 30 | 선이 그려지고 점이 끝 부분에 표시됩니다. 축 없음, 레이블 없음 | 카드 안이나 숫자 옆에 있는 작은 추세 |
| `CodeBlock` | `code`, `lang?` ts/js/python/json/bash/plain, `mode?` 입력/강조 표시/차이점/스크롤, `highlight?: [from, to]`, `charsPerFrame?` 2, `scrollTo?`, `lines?`, `lineNumbers?` true, `fonts.mono?` | 잉크 패널이 올라갑니다. 입력하면 캐럿이 있는 문자가 표시되고, 강조 표시는 줄 위의 악센트 막대를 스윕하고 나머지를 0.3으로 어둡게 하며, `ink`에서 혼합된 녹색/빨간색 색조의 슬라이드 +/- 줄을 비교하고, 스크롤하면 `lines` 높이의 창(`data-clip="allow"`로 표시)을 `scrollTo`로 이동합니다. | 소스 표시: 소스를 입력하고, 라인을 강조 표시하고, 차이점을 표시하거나, 라인으로 스크롤합니다. 높이 ≥ `lines × 1.5 × size + 1.6 × size`; 줄이 줄바꿈되지 않았습니다. |
| `Flowchart` | `nodes: {id, label, shape?: 'rect' or 'pill'}[]`, `edges?: [from, to][]` (기본값은 체인), `direction?` '행' 또는 '열' | 노드가 비틀거리며 나타납니다. 각 커넥터와 해당 화살촉은 양쪽 끝이 닿은 후 하나의 경로로 그려집니다. | 2~6개의 명명된 단계로 구성된 파이프라인 또는 결정 경로 |
| `ProcessSteps` | `steps: string[]`, `active?` (0 기반), `duration` 60 | 채우기는 트랙을 따라 활성 단계까지 실행되며, 가장 가까운 단계는 1.3배로 확대됩니다. `active` 없이 비트는 모든 단계를 통과합니다. | 번호가 매겨진 단계의 온보딩 또는 작동 방식 |
| `Timeline` | `items: {date, label}[]`, `duration` 60 | 마커가 규칙을 따라 이동하고, 통과할 때 이정표가 표시되고, 레이블이 위와 아래로 번갈아 표시됩니다. | 하나의 수평 규칙에 날짜가 표시된 이정표 |
| `Compare` | `columns: [string, string]`, `rows: {label, a, b}[]`(`boolean` 또는 `string` 셀 포함) | 행이 동기화되어 올라가고(6프레임 스태거), 행이 착지하면 체크(악센트)와 십자 표시(잉크)가 그려지고, 문자열이 인쇄됩니다. | 동일한 행에 대한 두 가지 계획 또는 옵션 |

카탈로그: `CHART_BLOCKS`, `CODE_BLOCKS`, `DIAGRAM_BLOCKS`(`BlockEntry[]` with `id`, `title`, `family`, `props`, `when`, `sample: 'data-reel'`) 피드 `CATALOG`. 토크나이저는 테스트 및 사용자 정의 렌더링을 위해 `tokenize(code, lang)`로 내보내집니다.

샘플의 배치 패턴: 소프트 필드의 필름당 하나의 종이 스테이지 카드(1920×1080의 `x: 160, y: 240, width: 1600, height: 760` 블록, 5% 안전 영역 내부; 카드의 여백은 `frame-check`의 모든 프레임에서 헤드라인 크기의 밴드를 유지함), 그 위에 108px 헤드라인, 다음 장면의 각 블록 `at` 장면 시작 + 4 및 `out` 시작하면 블록이 마지막 8개 프레임에 걸쳐 페이드되고 다음 헤드라인이 제자리에 표시됩니다.
