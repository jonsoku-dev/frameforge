# 지도 블록 {#map-blocks}

`src/blocks/maps.tsx`의 지도 블록에 대한 참조입니다. `import {MapOutline, RouteMap, Markers} from '@/blocks'`로 가져오세요. 그들은 `SKILL.md` (`frame`, `at`, `out`, `duration`, `fps`, `palette`, `fonts`, `size`, `stroke`, `radius`, `x`, `y`, `width`, `height`, `id`); 모든 소품의 한국어 참조는 `docs/reference/blocks-maps.md`이고 `examples/samples/map-story/Spot.tsx`는 세 가지를 모두 사용합니다.

## 지도 데이터 {#map-data}

`examples/samples/<slug>/geo.json` = `{"slug", "items": [{"name", "source": "natural-earth", "layer": "countries|land|coastline|lakes", "scale": "110m|50m", "filter"?: {"iso_a3": ["KOR"]}, "simplify"?: degrees}]}`를 선언하고 `npm run geo -- examples/samples/<slug>/geo.json`를 실행합니다. 공개 도메인 Natural Earth GeoJSON을 가져오고, 필터링하고, 단순화하고(Douglas-Peucker), `public/assets/generated/<slug>/geo/<name>.geojson`를 쓰고 `geo.lock.json`에 URL, sha256 및 라이센스를 고정합니다. 일치하는 잠금은 가져오기를 건너뜁니다. 한 국가가 프레임을 채우는 경우에는 `50m`를 사용하고, 세계관만 보려면 `110m`를 사용하세요. `iso_a3`가 `-99`인 일부 국가에 대해 `adm0_a3`로 필터링합니다. 자가 점검: `python3 scripts/assets/geo.py --self-check`.

## 공유 지도 소품 {#shared-map-props}

`src`(GeoJSON 경로, `delayRender`에서 한 번 가져옴) 또는 `data`(FeatureCollection; 레이어링을 위해 빈 경로는 기본 맵을 그리지 않음), `projection` `equirectangular`(기본값) 또는 `mercator`(±85°로 고정됨), `fit` `'bounds'`(기본값) 또는 `{center: [lon, lat], zoom}`(상자 전체에서 1 = 360° 확대, 카메라 이동을 위해 프레임당 애니메이션 적용), `highlight` 값 `highlightKey`(기본값 `iso_a3`). 기본값: `size` 38(라벨 플레이트), `stroke` `size × 0.12`, 상자 `size × 40` x `size × 22`.

색상은 팔레트에서만 제공됩니다. 30%의 랜드 `soft`, 윤곽선 `soft`, 하이라이트, 루트 및 핀 `accent`, 플레이트 `ink`(`paper` 텍스트 포함). 암시야 패스에서 `{...palette, ink: palette.paper, paper: palette.ink}`. `at` 이전에는 숨겨지고(`null` 반환) `out` 이전에는 8프레임 이상 페이드됩니다.

| 블록 | 나만의 소품 | 모션 | 언제 사용하나요? |
| --- | --- | --- | --- |
| `MapOutline` | `duration` 60, `draw?` | 매립 동안 `duration × 0.7` 이상의 경로 길이로 윤곽선을 그립니다. `highlight` 기능은 `at + duration × 0.6`에서 `accent`를 채웁니다. 프로브 `shape`/`progress` | 세계나 지역에 이야기를 담아 몇몇 나라를 밝히다 |
| `RouteMap` | `route: [lon, lat][]`, `stops?: {at, label}[]`, `lead` 20, `duration` 90 | 밑면이 `lead` 위에 그려지면 점이 뒤에 선 그리기와 함께 대원 경로를 이동합니다. 점이 지나갈 때마다 각 정류장과 그 판이 튀어 나옵니다. 프로브 `shape`/`x` | 장소 간 여행 |
| `Markers` | `points: {at, label, value?}[]`, `unit?`, `lead` 20 | 8프레임 스태거로 핀이 터집니다. 값이 지정된 포인트는 해당 영역이 값을 따르고 해당 플레이트에서 값을 계산하는 액센트 버블을 증가시킵니다. 프로브 `card`/`scale` | 각각 번호가 있는 여러 장소 |

테스트 및 사용자 정의 장면을 위한 순수 도우미: `project`, `bounds`, `fitBounds`, `fitCenter`, `toPixel`, `geoPath`, `greatCircle`. 카탈로그: `MAP_BLOCKS`(가족 `map`, `sample: 'map-story'`) 피드 `CATALOG`.

## 샘플의 레이어링 패턴 {#layering-pattern-from-the-sample}

하나의 `camera(frame)`는 모든 지도 블록이 차지하는 `fit`를 반환하므로 모든 레이어가 정렬됩니다. 하나의 세계 `MapOutline`는 전체 영화에 유지되고, 두 번째 `MapOutline`는 동일한 축척의 필터링된 복사본에서 줌이 착륙한 후 국가를 비춥니다(동일한 기하학, 윤곽선 추적). 그리고 `RouteMap` 및 `Markers`는 비어 있는 `data`를 얻어 그림을 그립니다. 2루 지도가 없습니다. 로그 스케일로 확대/축소를 보간하고 중심을 확대/축소 앞으로 이동하고, 필름당 하나의 투영을 유지하고, 가까운 지점의 플레이트를 서로 떨어뜨려 유지합니다(플레이트는 해당 지점의 오른쪽에 위치함). 테스트: `npx tsx --test tests/blocks-maps.test.tsx`.
