---
name: frameforge-3d
description: "Frameforge 영화에 렌더링된 3D 추가: 헤드리스 블렌더를 통해 <ImageSequence>가 재생하는 PNG 시퀀스로 렌더링된 3d.json 샷 사양(내장된 조각된 히어로 피사체, 광택, 유리, 크롬, 스캔라인에서 광택 스윕으로 스캔라인, 블룸, 피사계 심도, 완화된 궤도, 푸시인 및 크레인 이동과 같은 프리미엄 룩), Model.json을 사용하여 Poly Haven에서 가져온 CC0 모델 및 HDRI <ThreeCanvas> 내부의 <모델>/<턴테이블>/<StudioLights>. 브리핑에서 3D 영웅, 빛이 나거나 광택이 나는 피사체, 제품 턴테이블, 돌리 또는 궤도 샷, 회전하는 프리미티브 대신 실제 모델을 요구할 때 사용합니다."
---

# 프레임포지 3D {#frameforge-3d}

번들로 제공되는 Blender 경로는 Spot 옆에 있는 사양 파일과 멱등성 스크립트를 사용합니다. 별도로 제작된 로컬 장면도 프로덕션 선택으로 지원됩니다. 출처와 검증은 별도로 기록해야 합니다. 두 경로 모두 라이브 블렌더 소켓이나 서버가 필요하지 않습니다. 전체 참조: `docs/reference/three-d.md`.

장면을 제작하려면 `frameforge-3d-modeling`(주제, 작업, 프레이밍), `frameforge-3d-materials`(외관, 유리, 보기), `frameforge-3d-lighting`(리그, 비율, 소프트박스 세계), `frameforge-3d-animation`(카메라, 키, 모션 블러, 분산) 및 `frameforge-3d-review`(`--inspect`, `--review`, 시각적 및 기술적 검토).

## 샷의 피사체와 렌더링 경로를 선택하세요. {#choose-the-subject-and-rendering-route-for-the-shot}

차원 영웅의 경우 의도한 실루엣과 표현에 맞게 저작된 주제, 적합한 라이센스 모델 또는 기본 제공을 선택합니다. 블렌더는 기하학, 재료, 접촉 그림자 및 카메라 깊이를 `<ImageSequence>`로 렌더링할 수 있습니다. ThreeCanvas 또는 제작된 셰이더도 개요를 제공할 수 있습니다. 사전 설정 이름이나 3D로 전환해도 마무리가 설정되지 않습니다. 모션을 확장하기 전에 실제 대표 사진을 관찰된 참조 사진과 비교하세요.

다음은 우선순위가 아닌 사용 가능한 경로입니다.
1. 내장된 영웅: `head`(CC0 스캔된 클래식 흉상, 한 번 가져와서 공유, 오프라인 또는 `subject.scan: false` 눈꺼풀, 홍채, 입술 및 접힌 발바닥에 짧은 컬이 있는 조각된 흉상), `bottle`(금색 캡이 달린 세럼 병), `gem`(둥근 브릴리언트), `knot`(꼬인(2, 3) 토러스 매듭) 둥근 삼각형 프로필), `plush` (귀와 윤기 나는 검은 눈을 가진 부드럽고 둥근 마스코트).
2. 간략하게 실제 물체의 이름을 지정하는 경우 `models.json`까지의 Poly Haven CC0 모델(`marble_bust_01`은 스캔한 고전 흉상, `horse_statue_01` 도자기 말, `rubber_duck_toy`, `vintage_pocket_watch`)을 `"subject": {"kind": "glb", "src": "models/<name>/<name>.gltf"}`로 지정합니다. A `look` 해당 재질을 재정의합니다. 스캔된 텍스처를 유지하려면 `look`를 생략하세요.
3. `subject.kind: "script"` 내장된 기능이 존재하지만 실루엣, 표현 또는 구조가 맞지 않는 경우를 포함하여 작성된 형상 또는 스테이징의 경우. 별도로 제작된 로컬 블렌더 장면은 샷에 이 사양 외부의 리그나 장면 제어가 필요한 경우에도 옵션이 됩니다. 해당 명령, 소스, 시드, 버전 및 프로젝트 소유 출력 경로를 기록합니다. 공유 생성 자산을 덮어쓰지 마십시오. 사양 렌더러의 매니페스트, 검사 명령 및 결정성 테스트는 별도의 스크립트를 자동으로 다루지 않습니다. 즉, 동등한 로컬 출처를 기록하고 실제 프레임 출력 및 Frameforge 재생을 확인합니다.

사진을 찍을 재료, 조명, 카메라를 함께 선택하세요. 고정 카메라가 유효합니다. API 구성 예(비주얼 템플릿 아님):

```json
{"name": "reveal", "frames": 90, "fps": 30, "width": 1920, "height": 1080, "samples": 32,
 "camera": {"preset": "orbit", "from": -40, "to": 28, "ease": "inout", "radius": 9, "radiusTo": 7.4, "height": 1.6, "heightTo": 0.8, "target": 0.3, "fov": 30},
 "subject": {"kind": "builtin", "builtin": "head"},
 "look": "scanline", "sweep": {"to": "glossy", "from": 18, "until": 72},
 "material": {"base": "#D8D0C4", "accent": "#7FE8FF", "scroll": 0.04}, "dof": 4, "background": "#05060A"}
```

| `look` | 그것은 무엇입니까 | `material`부터 읽습니다. |
| --- | --- | --- |
| `glossy` | 투명 코팅 래커, 부드러운 스튜디오 반사 | `base` |
| `glass` | 소프트박스 스튜디오를 굴절시키는 선명한 전송; 병은 `subject.liquid` 옵션이 있는 속이 빈 껍질입니다. 사이클에서 최고 | `ior` (1.45; 보석 2.4), `absorption` 색조, `density`, `frost` |
| `chrome` | 스튜디오 룸을 반사하는 거울 금속 | `base` 틴트 |
| `plush` | 부드러운 매트 위에 빛나는 퍼즈, 미세한 노이즈 범프 | `base` |
| `toon` | 세 개의 평면 조명 밴드, 선명한 강조 표시, 잉크 윤곽선(EEVEE에만 해당) | `base` |
| `scanline` | 거의 검은 몸체 위의 수평 방출 슬라이스, 주광이 떨어지는 곳은 더 밝음 | `accent`, `lines`(단위당, 36), `width`(0.16), `glow`(5), `scroll`(프레임당 라인) |
| `wireframe` | 어두운 몸체 위의 리메시된 복사본의 균일한 방출 격자 | `accent`, `glow` |
| `holographic` | 무지개 프레넬 테두리가 있는 검정색 래커에 얇은 필름 무지개빛 | `base`, `glow` |

- `sweep: {to, from, until}`는 해당 프레임 사이에서 샷의 `look`을 `to`로, 아래에서 위로, 경계의 `accent`에 밝은 솔기를 사용하여 닦아냅니다. 클래식: `scanline` ~ `glossy`.
- `bloom` (기본값 0.5(모양 있음), 0 없음): 합성기가 흰색보다 더 밝은 픽셀에서 빛나므로 스캔 선, 이음새 및 하이라이트가 빛나고 배경은 16진수(정확히 1080p 프레임 모서리에 있음)를 유지합니다. 블룸에는 불투명한 배경을 사용하세요. 투명한 필름은 피사체 외부의 후광을 잃습니다.
- `dof`: f-스톱(예: 4); 초점은 관찰 지점을 따릅니다. `motionBlur`(프레임의 셔터): 카메라와 `subject.keys`는 모든 프레임에 키가 지정되므로 블러를 통해 실제 움직임을 볼 수 있습니다.
- 카메라: `ease` (`linear`, `inout`, `out`) 모양 궤도, 돌리 및 움직임; `radiusTo` 밀어넣기, `heightTo` 크레인, `target` 은 카메라가 바라보는 높이(머리: 0.3)입니다. 세 가지 모두 어떤 사전 설정과도 결합됩니다.
- HDRI가 없는 외관을 갖춘 조명은 히어로 리그(소프트 키, 2개의 스트립 림, 상단)와 반사 및 굴절을 위한 절차적 소프트박스 스튜디오입니다. `light.preset` `three-point`, `product` 및 `rim`는 주제별 키:채우기:테마 비율(`light.ratio`)이 있는 리그입니다. `view`는 `standard`(정확한 16진수), `agx` 또는 `neutral`입니다. `light.hdri` 또한 묶음 이름을 사용합니다: `studio`, `city`, `courtyard`, `forest`, `interior`, `night`, `sunrise`, `sunset` 및 `light.rotate`는 각도를 바꿉니다.
- 속도(Apple M 시리즈 Mac, EEVEE, 32개 샘플, 1080p): 스윕, 피사계 심도 및 블룸이 있는 머리의 경우 프레임당 약 0.9초, 일회성 15~20초 후 `detail` 300(다른 내장의 경우 2~3초)에서 머리를 조각합니다. 90프레임 영웅 샷에는 103초가 걸렸습니다. 960x540에서 렌더링하고 부드러운 모양(광택, 플러시, 툰, 크롬)에 대해서만 `<ImageSequence fit="cover">` 크기를 조정합니다. 프레임당 약 0.4초로 렌더링되는데, 이는 대략 절반의 시간이지만, 크기를 늘리면 스캔 라인과 와이어프레임이 부드럽고 반짝거리게 되므로 1080p로 유지하세요.

## 3D를 사용해야 하는 경우 {#when-to-use-3d}

- 스튜디오 촬영처럼 회전하거나 조명을 받거나 움직이는 카메라에서 보여야 하는 주요 피사체, 제품 또는 개체: 블렌더로 렌더링하고 PNG를 재생합니다. 영화는 순수한 프레임 기능을 유지합니다. 사진은 파일이에요.
- 장면에는 프레임(제목 뒤의 꽃병)과 함께 실시간으로 회전하는 실제 모델이 필요합니다: `<Model>` 내부 `<ThreeCanvas>`.
- 평면 도면이 이미 의도한 작업을 수행한 경우 이를 유지하십시오. 고정된 수의 모션 제품군 없이 간단한 기술과 동작을 선택하세요.

## 루프: 사양 → 렌더링 → 재생 {#the-loop-spec--render--play}

1. `examples/samples/<slug>/3d.json`(복사 `examples/samples/turntable-spot/3d.json`)라고 씁니다. 샷당 하나의 항목: `name`, `frames`, `fps`, `width`, `height`, `engine`(샷당 초의 경우 `eevee`, 분의 경우 `cycles`), `samples`, `seed`, `camera` {`preset`: `turntable` \| `orbit` \| `dolly` \| `static`, `radius`, `height`, `fov` (가로, 도), `from`, `to`}, `subject` {`kind`: `builtin` \| `primitive` \| `glb` \| `script`, `builtin`: `head` \| `bottle` \| `gem` \| `knot` \| `plush`, `detail`(복셀, 64–512, 기본값 256), `primitive`: `cube` \| `sphere` \| `torus` \| `monkey` \| `cylinder`, `src`, `script`, `scale`, `rotation` (도)}, `look`, `sweep`, `bloom`, `dof` (위), `material` {`base` #rrggbb, `metallic`, `roughness`, `emission`}, `light` {`preset`: `studio` \| `sunset` \| `hdri`, `hdri`, `strength`}, `background` (#rrggbb 또는 `transparent`), `shadowCatcher`. 16진수 색상은 작성된 대로 나타납니다(표준 보기 변환). 프리미티브는 가로가 2단위입니다. glTF는 2 × `scale`로 정규화됩니다. `radius` 및 `fov`로 피사체 프레임을 지정합니다. 반경 13 및 fov 40에서 2.3단위 토러스가 프레임 높이의 약 58%를 채웁니다.
2. 간단히 살펴보기: `npm run blender -- examples/samples/<slug>/3d.json --frames 0-1`, 읽기 `public/assets/generated/<slug>/3d/<shot>/0000.png`. 사양을 조정하고 반복합니다(렌더러만 변경된 경우 `--force`).
3. 전체 렌더링: `npm run blender -- examples/samples/<slug>/3d.json`(EEVEE 1080p: 프레임당 약 1초, 2~3분 안에 150프레임 영웅, 위의 속도 세부정보). 폴더는 `manifest.json`(`frames`, `fps`, `width`, `height`, `specHash`, `blender`, `seconds`)가 됩니다. 동일한 사양으로 두 번째 실행을 건너뜁니다.
4. 플레이해 보세요: `<Sequence from={at} layout="none"><ImageSequence src="/assets/generated/<slug>/3d/<shot>" frames={150} fps={30} /></Sequence>`. 매니페스트에서 `frames` 및 `fps`를 전달합니다. 렌더링은 결코 그것을 가져오지 않습니다. 끝을 지나면 마지막 이미지가 유지됩니다(`loop` 래핑). 투명한 샷이 필름의 종이 색상 위에 합성됩니다. 모든 장면에서와 마찬가지로 키트 모티프와 글리프 제목을 주위에 배치합니다.
5. 편집 종료 및 읽기 시간을 선택합니다. `<ImageSequence>`는 마지막 프레임 이후에 유지됩니다. a `<Turntable>` 계속 회전합니다. 의도한 보류에만 `<Freeze frame={hold - 1} active={frame >= hold}>`를 사용하고 상태를 변경하지 않고 진단 충돌을 보고하세요.

결정성: 샷당 하나의 블렌더 프로세스, 공장 설정, 순수 기능으로 모든 프레임에 키잉된 카메라 및 피사체, 프레임당 스윕 레벨 및 스캔 라인 스크롤 세트, 고정 시드에서 분산, 고정 필드에서 구축된 내장 메시, 고정 샘플 및 시드, 적응형 샘플링 없음, 스탬프 및 PNG 텍스트 청크가 꺼지므로 동일한 사양이 동일한 시스템에서 바이트와 동일한 PNG를 제공하고 사이클 노이즈 제거 및 모션 블러가 포함됩니다(테스트에서 입증됨). 16진수 배경 픽셀은 `tests/three-d.test.tsx`로 표시됩니다.

## CC0 모델 및 HDRI {#cc0-models-and-hdris}

1. `examples/samples/<slug>/models.json`: `{"slug", "items": [{"name": "vase", "kind": "model" | "hdri" | "texture", "query": "ceramic vase", "id"?: "ceramic_vase_01", "resolution": "1k"}]}`라고 씁니다. Poly Haven에는 검색이 없습니다. 스크립트는 모든 쿼리 단어를 포함하는 첫 번째 카탈로그 ID를 선택한 다음 이름/태그를 선택합니다. 원하는 것이 무엇인지 알고 나면 `id`(자산 페이지 URL의 마지막 부분)을 입력하세요.
2. `npm run models -- examples/samples/<slug>/models.json`는 `public/assets/generated/<slug>/models/vase/vase.gltf`(+ `.bin` 및 `textures/`; Poly Haven은 `.glb`를 제공하지 않음) 또는 `models/<name>.hdr`를 쓰고 사양(id, 작성자, CC0, 모든 파일의 URL 및 md5) 옆에 `models.lock.json`에 선택 항목을 고정합니다. 잠금을 커밋하고 파일은 커밋하지 마십시오. 오프라인 또는 일치 항목 없음: 항목 이름으로 1번을 종료하세요.
3. `<Model src="/assets/generated/<slug>/models/vase/vase.gltf" scale={6} />` `<ThreeCanvas>` 내부(`<StudioLights />` 및 `<Turntable speed={0.12}>` 포함) 또는 3d.json에서 `"subject": {"kind": "glb", "src": "models/vase/vase.gltf"}` 및 `"light": {"preset": "hdri", "hdri": "models/sky.hdr"}`로 사용하세요.

Poly Haven은 CC0이므로 신용 한도가 필요하지 않습니다. `CREDITS.md` 다른 라이센스가 자물쇠에 들어간 경우에만 나타납니다.

## Prompt.md에 무엇을 넣을지 {#what-to-put-in-promptmd}

- 어떤 장면이 블렌더 샷(샷 이름, 프레임, 엔진, 샘플, 소요 시간)이고 라이브인지 `<ThreeCanvas>`.
- 사용된 Poly Haven ID는 CC0입니다. 다운로드가 실패한 경우 취한 대체(모델을 대신하는 기본 요소라고 분명히 말함).
- 렌더링 명령과 살펴 본 빠른 보기 프레임 체크 프레임은 모든 `<ImageSequence>` 장면 내부에 배치되어야 합니다.
- 검증되지 않은 것(풀렌더, 이것 이외의 GPU)

## 블렌더가 없을 때 {#when-blender-is-absent}

`npm run blender`는 `Blender not found: install Blender 4.2+ or set BLENDER_PATH`로 중지됩니다. 그런 다음:
- PNG가 이미 존재하는 경우(팀원이 렌더링했거나 사양이 변경되지 않은 경우) 아무것도 필요하지 않습니다. 렌더러는 파일만 읽습니다.
- 그렇지 않은 경우 라이브 ThreeCanvas, 제작된 일러스트레이션 또는 라이센스가 부여된 자산과 같이 샷을 제공할 수 있는 사용 가능한 승인된 경로를 선택하십시오. 사용하기 전에 실제 대체품을 검사하십시오. 사전 설정은 자동으로 동일하지 않습니다. 원래 사양을 보존하고 대체 및 해결되지 않은 공백을 기록합니다. 스틸을 렌더링된 모션 시퀀스로 표시하지 마십시오.

## 수표 {#checks}

`python3 scripts/assets/blender.py --self-check`, `python3 scripts/assets/models.py --self-check`, `npx tsx --test tests/three-d.test.tsx`, 그 다음은 일반적인 밀착 시트(`FRAMEFORGE_PORT=<port> npm run render -- <entry.tsx> <Id> <sheet.png> --frames …`), `npx tsc --noEmit`, `npm test`, `npm run lint:video -- <entry.tsx>`입니다.
