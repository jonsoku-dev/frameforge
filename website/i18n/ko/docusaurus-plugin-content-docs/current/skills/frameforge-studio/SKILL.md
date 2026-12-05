---
name: frameforge-studio
description: "Frameforge 스튜디오를 열어 사운드가 포함된 컴포지션을 미리 보고, 제작 과정을 확인하고, 선언된 변수를 조정하고, 렌더링을 요청하세요. 사용자가 영화를 보거나 수정하고 싶을 때 사용합니다."
---

# 스튜디오 {#studio}

저장소 루트에서: `VIDEO_ENTRY=examples/samples/index.tsx npm run dev` 그런 다음 <http://127.0.0.1:4317>를 엽니다(다른 항목 파일도 작동합니다). 레일에는 작곡이 나열되어 있습니다. 무대는 사운드와 함께 재생됩니다(파생 효과 포함). 검사관은 개요, 프로세스 로그(`process.json`), 재정의가 포함된 조정 가능 `variables` 및 렌더링 작업을 표시합니다. 완료되면 서버를 중지합니다. 스튜디오가 없는 스틸: `npm run render -- <entry.tsx> <Id> <sheet.png> --frames 30,120,240` (다른 렌더가 실행 중일 때 `FRAMEFORGE_PORT`를 빈 포트로 설정)
