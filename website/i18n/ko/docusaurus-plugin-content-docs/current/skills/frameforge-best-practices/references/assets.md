# 자산 {#assets}

품질 기준: 읽기 쉽고 독특한 실루엣, 적절한 포즈/표현, 일관된 소재/조명, 유형 및 장면과의 의도적인 관계. 실제 사진은 배송 사이즈로 확인하세요. 모양 수, 균일한 윤곽선 또는 평평한 채우기는 특정 아이콘 세트를 설명할 수 있습니다. 이는 보편적인 자산 요건이 아닙니다. 라이센스가 부여된 래스터, 제작된 벡터, 로컬 3D 및 절차적 미디어가 모두 옵션입니다. 영화의 경우 `../../frameforge-motion/references/visual-development.md`를 따르세요.

간략하고 실제 승인된 도구를 위해 선택된 사용 가능한 경로:
1. **키트**: `import {Cup, Phone, Pin} from '@/assets'`. 모든 자산에는 `{size, ink, accent, soft, paper, stroke?, radius?, draw?, parts?, style?}`가 소요됩니다. `draw` 0..1 획을 그립니다. `parts`에는 조립 그룹이 순서대로 표시됩니다. 태그가 있는 카탈로그는 `src/assets/catalog.ts`입니다. 시트는 `src/assets/Sheet.tsx`에서 렌더링됩니다.
2. **리졸버**: `examples/samples/<slug>/assets.json` = `{"slug", "palette": {"ink","accent","soft","paper"}, "assets": [{"name", "intent", "source"?: "auto|host|image-command|library|kit", "recolor"?: true}]}` → `npm run art -- <that file>`는 `public/assets/generated/<slug>/<name>.svg`, 매니페스트 및 `CREDITS.md`를 작성합니다. 제공자: 직접 배치한 파일(`host`), `FRAMEFORGE_IMAGE_COMMAND`(PNG → 벡터화)을 통한 나만의 이미지 스킬, Openverse CC0 SVG, 키트. `<Art src="/assets/generated/<slug>/<name>.svg" size draw ink accent soft paper />`로 플레이하세요.
3. **나만의 그림**: 영화의 `assets.tsx`에 재사용 가능한 아트워크를 넣습니다. 애니메이션을 확장하기 전에 실루엣, 표정이 풍부한 포즈, 장면 통합을 검사하세요. 의도한 그림에 필요한 만큼의 세부 사항을 사용하십시오.

프로세스 영화 소품은 자신의 정체성과 행동을 명확하게 밝혀야 합니다. 일러스트레이션, 적절한 아이콘, 라이선스가 부여된 미디어 및 3D가 이러한 목표를 달성할 수 있습니다. 실제 구성을 확인해보세요. 병이 기울어져 목에서 쏟아지는 것이 하나의 예입니다. 이를 위한 키트 API: `<Bottle size label="GIN" tilt={deg}>`, `bottleNeck({size, tilt, x, y})` 으로 `<Stream from>` 포인트, 그리고 `<Glass size fill={0..1} liquid={colour} ice={0..3}>` 와 `glassLevel(fill)` 온스 라벨의 표면 높이입니다.

실제 화면(설명자): 제공되거나 승인된 캡처를 사용합니다(저장소에서는 아무것도 제공하지 않음). 수정하지 않은 상태로 `public/` 아래의 폴더에 넣고 해당 폴더를 `.gitignore`에 추가하세요. `prompt.md`에 DOM으로 측정된 직사각형을 기록합니다. `lucide-react` 마커와 같은 아이콘에는 적절한 권한이 필요하고 구성 요소에 시각적으로 적합해야 합니다.

3D의 경우 저작되었거나 적절한 라이선스를 받은 모델과 적절한 도구(`frameforge-3d` 또는 `bespoke.md`의 ThreeCanvas 계약)를 선택하세요. 빌트인 블렌더 주제와 폴리 헤이븐 모델은 선택 사항이며 필수 시각적 아이덴티티는 아닙니다. `planet`, `sun`, `sliced` 및 `orbits`와 같은 셰이더 사전 설정은 적절한 경우 피사체나 배경을 제공할 수 있습니다. 그들의 존재는 품질을 확립하지 않습니다. 유니폼은 `docs/reference/generative.md` 입니다.
