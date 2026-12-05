---
name: frameforge-render
description: "프레임 범위, 병렬 청크, 파이프 인코딩 및 멱등성 검사를 사용하여 Frameforge 구성을 MP4 또는 밀착 시트로 렌더링합니다. 사용자가 렌더링, 내보내기 또는 스틸 만들기를 요청할 때 사용합니다."
---

# 렌더링 {#render}

저장소 루트에서: `npm run render -- <entry.tsx> <CompositionId> <out.mp4>`(밀착 인화지 PNG의 경우 옵션 `--frames 30,120`, `--frame-range a-b`, `--concurrency N`, `--pipe`, `--check-idempotent`). 출력 및 관찰을 승인된 범위로 제한합니다. 렌더러는 렌더링하기 전에 자산 또는 오디오 생성을 실행할 수 있습니다. 해당 입력과 승인을 확인하세요. 잘린 텍스트, 손으로 배치한 조밀한 효과 또는 혼합된 프레임 크기에서는 실패하며 기존 출력 덮어쓰기를 거부합니다. 렌더링 후 `npm run frame-check -- <out.mp4>` 및 `node scripts/flash-check.mjs <out.mp4>`를 실행합니다. 부분적인 결과는 전체 영화의 상태를 확립하지 않습니다.

비디오 렌더링 중에 선택한 전환을 확인하려면 `--check-idempotent --idempotent-frames 0,30,120`를 추가하세요. 결과에는 실제로 비교된 프레임이 나열됩니다. 확인되지 않은 프레임과 광고 품질은 이 테스트에서 확인되지 않은 상태로 유지됩니다.

POSIX에서는 부분 비디오의 경우 명시적으로 선택된 프로젝트 관련 WAV 스냅샷과 일치하는 버전 1 매니페스트(composition, fps, DurationInFrames, sha256)가 `--audio-snapshot <file.wav> --audio-snapshot-manifest <file.json> --frame-range a-b`와 함께 제공될 수 있습니다. 경로와 부분 프레임 범위가 모두 필요합니다. 이 모드는 무음 또는 밀착 인화와 결합할 수 없습니다. 스냅샷을 자동으로 선택하거나 누락된 스냅샷을 자동으로 교체하지 마십시오. 요약에서 실제 오디오 소스와 범위를 보고합니다. 스냅샷의 전류 소스 동등성과 인지적 청취는 별도의 증거 없이는 검증되지 않은 상태로 유지됩니다. 이 모드는 절대적인 오프라인 또는 바이트 액세스 보장을 설정하지 않습니다.
