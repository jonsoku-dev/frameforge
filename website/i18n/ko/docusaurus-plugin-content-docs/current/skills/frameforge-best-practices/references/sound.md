# 소리 {#sound}

`audio.json` (스키마와 분위기 `docs/audio-score.md`): `slug` = 폴더 이름, `durationSeconds`, `bpm`, `key`, `mood` (경쾌한, 차분한, 드라마틱한, 미니멀한, 테크, 따뜻한, 기업, 로피, 하우스, 힙합, 시네마틱, 앰비언트, 칩튠), `sections` 바 라인에 `energy` (마지막 2초 ≤ 0.15), `hits` (숫자 또는 `{at, weight, style: slam|lift|soft}`) 시각적 이벤트에 대해(모든 히트는 과도 현상을 전달하고 트랙의 나머지 부분을 이전 90ms와 이후 300ms에 걸쳐 6~10dB 더킹합니다. 히트 레이어는 침대의 리미터 천장 위로 최대 4dB까지 정점에 도달합니다. 생성은 두 번째 이전보다 1.5dB 미만이거나 이전 200ms보다 4dB 미만인 히트에서 실패합니다. 조밀한 히트는 최소 0.4의 가중치를 유지합니다. `score-report.py --spec` 인쇄물 `transient_db` 그리고 `over_before_db` 적중 당), `sfx[]` = `{name, intent, length, preset?}`, `seed`, `loudness {I: -24, TP: -2}`.

현장: 루트에서 `<Audio src="/audio/generated/<slug>/music.wav" volume={0.9} />`; `useMotionSound(key, value, {family: card|shape|text|wipe|camera, axis: x|y|scale|progress})` 또는 `<MotionProbe id value family axis />`를 사용하여 동작을 보고합니다. `<MotionSound src="/audio/generated/<slug>/<name>.wav" role="move|land|appear" families quiet={[hit frames]} />`를 선언합니다. 모션이 없는 이벤트의 경우에만 손으로 ​​배치 `<Sequence from={n} durationInFrames={30} layout="none"><Audio .../></Sequence>`; 렌더러는 0.5초 미만 또는 4초에 3개 이상의 효과를 거부합니다.

생성 및 측정: `npm run score -- <audio.json>` 이후 `python3 scripts/assets/score-report.py <music.wav> --spec <audio.json>`(I, LRA, 연속성 단계, 배열 점프, 적중당 수). 효과는 Openverse CC0 녹음 → 신디사이저 사전 설정을 해결합니다. 선택은 `public/audio/generated/<slug>/sfx.json`에 고정되어 있습니다.
