---
name: frameforge-audio
description: "Frameforge 영화의 음악 및 사운드: audio.json 사양(분위기, bpm, 섹션, 조회수, sfx 의도), 생성, 측정, 모션 파생 사운드 효과, 더킹. 사운드가 누락되거나, 연결되어 있거나, 너무 조밀하거나 튜닝이 필요한 경우에 사용합니다."
---

# 오디오 {#audio}

`../frameforge-best-practices/references/sound.md` 및 `docs/audio-score.md`를 읽어보세요. 장면 테이블에서 `audio.json`를 작성하고(막대 라인의 섹션, 필요할 경우 가중치/스타일이 있는 시각적 이벤트 적중, 길이가 있는 sfx 인텐트) `npm run score -- examples/samples/<slug>/audio.json`를 실행하고 `scripts/assets/score-report.py`로 측정하고 엔진이 모션 프로브의 효과를 배치하도록 합니다(`useMotionSound`, `<MotionProbe>`, `<MotionSound>`). 효과 제공자: Openverse CC0 → 신디사이저; 선택은 `sfx.json`에 고정되어 있습니다.

외부 프로젝트의 경우 다른 프로젝트의 파일을 믹싱하거나 덮어쓰는 것을 방지하기 위해 자동 악보 및 음성 생성과 엔진의 공유 생성 오디오 읽기가 일시적으로 차단됩니다. 기존 `audio.json` 또는 `narration.json`로 인해 일반 렌더링 프리플라이트도 실패합니다. 승인되면 명시적으로 제공된 프로젝트 `public/` WAV를 `/music.wav`로 사용할 수 있습니다. 오류를 해결하기 위해 사용자 소유 사양을 삭제하거나 교체하지 마십시오. 명시적인 전체 혼합 스냅샷은 부분 렌더링을 제공할 수 있습니다. 사운드트랙이 존재한다고 주장하는 대신 사용할 수 없는 오디오가 있으면 신고하세요. 생성된 아트 및 3D 자산은 공유된 상태로 유지되며 이 오디오 보호가 적용되지 않습니다.
