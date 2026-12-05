# TODO-slug {#todo-slug}

이 폴더를 `examples/samples/<slug>/`에 복사하세요. `template.audio.json`의 이름을 `audio.json`로 바꾸고 `slug`를 `<slug>`로 설정합니다. `Spot.tsx`에서는 `./template.audio.json`을 `./audio.json`로, `/audio/generated/template/`를 `/audio/generated/<slug>/`로 변경합니다. `TemplateSpot`의 이름을 바꾸고 `entry.tsx`의 컴포지션 ID를 바꿉니다. 아래 및 코드의 모든 TODO를 바꾸십시오.

`brief.md`를 먼저 채우세요(문자 그대로 요청, 의도 원장, 엔진 번역, 공백, `node bin/frameforge.mjs brief-check <slug>`는 통과해야 함). 이 계획은 엔진 번역을 따르며 필수 또는 금지 행을 삭제하지 않습니다. 섹션은 `docs/samples/rules.md` "기획구조"를 따릅니다. 모션 그래픽 필름은 맞춤형입니다. 렌더링 코드(`skills/frameforge-best-practices/references/bespoke.md`)를 작성하고 바에 고정합니다(`skills/frameforge-best-practices/references/showreel.md`). 이 저장소의 문서나 예제에는 재사용할 장면, 팔레트 또는 선이 없습니다.

## 입력 {#inputs}

- 목적: 시청하는 사람과 시청한 후에 무엇을 느끼거나 해야 하는지 TODO.
- 가상 이름: TODO(타당함, 구체적, 여기서는 가상으로 명시됨).
- Palette : 개념에서 파생된 역할별 TODO 색상; 피사체에 필요한 범위를 선택하세요.
- 글꼴: TODO 사용 가능한 승인된 서체(필요한 경우 디스플레이 및 UI); 재현 가능한 라이선스 로컬 글꼴을 선호하고 대체 글꼴을 기록하세요.
- 음악: TODO BPM, 막대 라인 섹션, 가장 큰 변화가 발생했습니다(`audio.json`).

## 방향 {#direction}

개념: TODO 한 문단, 구조 테이블 앞에 작성됨: 단일 아이디어; 그것이 일어나는 세상; 상태를 반복하고 변경하는 영웅; 팔레트와 그것이 적합한 이유; 서명 이동과 각각을 만드는 코드; 모션이 각 카피 라인을 어떻게 구현하는지. 자체 확인: 이 장면 목록을 다른 프롬프트의 영화에 변경 없이 붙여넣을 수 있으면 다시 시작하세요.

금지됨: 이 영화가 속하게 될 진부한 표현을 이름으로 TODO하세요. 미디어 또는 작품에 대한 보편적인 금지가 아닌 이 요약에 대한 제외를 선택하세요. 아이디어를 전달할 때 의도적인 읽기 보류, 조용한 카메라 또는 안정된 결말을 ​​유지하십시오. 의도하지 않은 모호한 카피나 피사체의 시선을 분산시키는 장식적인 움직임을 피하세요.

## 구조 {#structure}

TODO BPM, TODO 바; 1비트 = 60 / BPM s = TODO 프레임.

| 프레임 | 비트 | 세상과 카메라 | 영웅은 된다 | 유형 및 해당 모션의 기능 | 기술(코드) |
|---|---|---|---|---|---|
| 0-TODO | TODO | TODO 시작 초점과 의도된 동작 또는 고요함 | TODO | TODO | TODO |
| TODO | TODO | TODO | TODO | TODO | TODO |
| TODO-end | TODO | TODO 종료 상태 및 충분한 독서 시간 | TODO | TODO | TODO |

컷: 실제 컷의 프레임을 TODO하거나 연속 영화의 경우 `none`입니다. 내러티브 이벤트(`skills/frameforge-best-practices/references/seams.md`)에 대한 컷, 매치 또는 홀드를 선택하세요.

## 빌드 {#build}

- 형식: TODO 1920x1080, TODO fps, TODO 프레임, 구성 ID `TODO`.
- 레이어: 선택한 렌더링 미디어와 해당 역할을 수행합니다. 셰이더, 캔버스, DOM, 이미지 또는 3D는 필수 레이어가 아닌 옵션입니다.
- 카메라: 각 샷에 대한 TODO 프레이밍, 이동 또는 의도적인 홀드.
- 결정성: `rng(seed)`에서 한 번 생성된 시드 값; 프레임의 닫힌 형태인 입자; 페인트 사이에는 상태가 없습니다.
- 크기: 헤드라인은 짧은 쪽의 최소 10%, 라벨은 3.5%, 여백은 5%입니다. 캔버스 및 셰이더 텍스트는 감사가 아닌 밀착 인화지에서 확인됩니다.
- 사운드: `audio.json`의 음악; `<MotionProbe>` 큰 움직임에 효과가 파생됩니다.
- 확인: `node bin/frameforge.mjs check renders/samples/<slug>.mp4 --film <slug>`; 각각의 실제 진단 상태를 기록하고 브리핑과 비교하여 표시된 간격을 검사합니다. PASS를 강제하기 위해 모션을 추가하지 마십시오.

## 두 번째 패스 {#second-pass}

TODO 타임라인을 연장하기 전에 실제 자산과 유형을 사용하여 대표 샷을 제작하세요. 배송 시 및 작은 크기로 저장된 출력을 검사하고, 가장 큰 증거 약점을 식별하고, 동일한 이벤트를 수정 및 비교합니다. 관찰된 간격과 확인되지 않은 재생/청취를 별도로 기록합니다. 기술적 점검과 자체 검토는 사용자 승인을 확립하지 않습니다.

## 문제 {#gotchas}

- TODO 이 영화를 만드는 동안 문제가 발생했습니다.

## 시작 {#start}

`Spot.tsx`를 작성하기 전에 구조 테이블을 기록하세요. 사용자가 자율생산을 승인한 경우 별도의 승인게이트 없이 진행합니다. 필수적인 누락 정보나 완전히 새로운 허가만 요청하세요.
