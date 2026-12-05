# 모션 {#motion}

- 간략한 내용을 위한 모션 디자인: 변경 사항, 눈에 보이는 부분, 관심이 이동하는 위치를 설정합니다. 보류는 읽기에 도움이 될 수 있습니다. 진단을 만족시키기 위해서만 드리프트를 추가하지 마십시오. 검토에는 `showreel.md`를 사용하고 도우미 렌더링에는 `bespoke.md`를 사용하세요.
- 프레임 기능: `const frame = useCurrentFrame()` 루트에서 한 번; 자신만의 타이밍 도우미를 프레임의 순수 기능으로 작성합니다(0..1 범위 완화). `interpolate` 와 `Easing`, a `spring`, 의 썩어가는 발차기 `beats.pulse`).
- 문법: 변화를 전달할 때 연속적인 변형, 결합된 장면 또는 의도적인 컷을 사용하십시오. 연속성은 형태, 위치, 방향, 색상 또는 의미에서 나올 수 있습니다. 동일한 객체일 필요는 없습니다.
- 대상 변경된 값: `springTrack({frame, fps, from, keys: [{at, to}], config})`는 변경당 하나의 스프링을 합산하므로 모든 비트에서 이동하는 값은 프레임의 순수한 기능으로 유지됩니다. 신축성 표시기: 서로 다른 스프링의 앞쪽 가장자리와 뒤쪽 가장자리.
- 모션 블러가 장면을 제공하는 경우 `<CameraMotionBlur shutterAngle={180} samples={4}>`는 옵션입니다. `MotionProbe`, `Audio` 및 `MotionSound`를 외부에 유지하세요(고정된 복사본은 아무 것도 보고하지 않음).
- 글리프 라이즈 마스크: `@/blocks`에서 `blockMask` 및 `MASK_DROP`(위 0.1em, 아래 0.4em, 각 글리프 옆 0.3em, 레이아웃 높이는 변경되지 않음)을 사용하고 공백은 `'\u00A0'`로 사용합니다. 클립이 블록 이름과 수정 사항으로 인해 렌더링에 실패합니다.
- 읽기 간격 동안 의미 있고 읽을 수 있는 텍스트를 유지합니다. 입구와 출구 동작으로 인해 해당 간격이 가려져서는 안 됩니다. `GlyphRise`, `Typewriter`, `ZoomSwap`는 옵션이며 허용되는 유일한 안무는 아닙니다. 실제 글리프와 고정된 단어를 검사합니다.
- 진단 크기 및 마진 지침을 출발점으로 사용한 다음 배송 크기를 검사하십시오. 실제 감사 결과 및 고의적인 충돌을 보고합니다. 백분율을 가독성이나 구성 품질의 증거로 취급하지 마십시오.
- 요청한 분위기와 정보에 맞게 오프닝을 형성하세요. 배송 사이즈로 검사하세요.
- 희소 프레임은 의도적일 수 있습니다. 목적과 실제 읽는 시간을 비교하여 검사하십시오.
- 샷에 도움이 될 때만 보조 모션을 추가하세요. 프레임 검사가 임계값을 초과하는 고정 실행에 실패합니다. 플래그가 지정된 간격을 검사하고 결과에 레이블을 다시 지정하지 않고 의도적인 보류 또는 해결되지 않은 충돌을 보고합니다.
- 프로세스(레시피, 작동 방식, 조립, 데이터 흐름)는 각 원인과 그 결과를 동시에 보여줍니다. 병이 기울고, 물줄기가 쏟아지고(`<Stream from={lip} to={surface} progress={p} width={14} color={ink} wobble={3} frame={frame} />`, `[tail, head]` 진행하면 멈추고 떨어지게 됩니다), 레벨은 동일한 프레임에 표시된 표시를 넘어 상승합니다. 타설의 첫 번째 프레임에서 레벨과 개수는 모두 스트림이 보이는 동안 이동합니다. 눈에 보이는 스트림에서는 수량을 0으로 읽지 않습니다. 피사체 전체를 프레임에 유지하고 `data-subject`로 표시합니다(감사에서는 텍스트가 잘렸거나 덮힌 것으로 표시). `data-subject` 요소 내부의 개체에 수량 라벨을 붙입니다.
- 프로세스 필름은 각 단계가 변경됨에 따라 카메라, 추적기, 피사체 또는 레이아웃을 발전시킬 수 있습니다. 관련 없는 내용을 반복하기보다는 원인과 결과를 명확히 하세요.
- 전환: `@/packages/transitions`에서 `TransitionSeries`(페이드, 슬라이드, 와이프, 플립, clockWipe, 아이리스, 선형 타이밍/스프링 타이밍).
- 모양, 경로, 노이즈, 흐림: `makeStar/makePolygon/...`, `getPointAtLength/evolvePath/interpolatePath`, `noise2D/3D`, `<Trail>`/`<CameraMotionBlur>` 모두 `frameforge`에서 가져옵니다.
- 미디어: `<Video src trimBefore volume playbackRate>`, `<AnimatedImage>`, `<Lottie src>`, `<Img>`; `parseSrt` + `createTikTokStyleCaptions`를 통한 캡션.
- 기존 애니메이션 코드만 해당: `<Seekable animate={el => el.animate(keyframes, {duration, fill: 'both'})}>` 또는 `useSeekable(ref, factory)`는 프레임당(`docs/reference/seekable.md`) 검색합니다. 새로운 모션은 프레임 기능을 유지합니다.
- 전체 가이드: `docs/guides/motion-graphics.md`; 설명자: `docs/guides/product-explainer.md`.
