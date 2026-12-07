---
title: Frameforge
sidebar_label: 개요
slug: /
description: 명령줄 렌더러와 Grok Build 스킬을 제공하는 오픈소스 React 영상 엔진입니다.
---

Frameforge는 MIT 라이선스의 React 영상 엔진입니다. React와 TypeScript로 모션그래픽을 작성하고 Chrome과 FFmpeg로 출력합니다.

## 무엇을 만들 수 있나요?

- 프레임 번호에 따라 그리는 React 컴포지션으로 제품 소개 영상, 타이틀 시퀀스, 설명 영상을 만듭니다.
- 작품의 WAV 파일을 `<Audio>`로 연결합니다. Frameforge가 렌더 중 오디오를 믹스합니다.
- MP4나 PNG 프레임을 내보내고 텍스트 잘림, 빈 화면, 정지 구간, 화면 깜빡임을 검사합니다.

## 샘플 실행하기

[Cafe Morning](https://github.com/jonsoku-dev/frameforge/tree/main/examples/samples/cafe-morning)에는 React 컴포지션과 제작 브리프가 들어 있습니다. [빠른 시작](./quickstart.md)에서 90프레임을 렌더하고 MP4를 확인합니다.

## Grok Build에서 사용하기

저장소의 스킬에는 Grok Build가 브리프를 읽고 컴포지션을 편집한 뒤 결과를 검사하는 절차가 담겨 있습니다. [Grok Build 가이드](./grok-build.md)에서 연결 방법과 샘플 영상 렌더 프롬프트를 확인할 수 있습니다.

## 전체 문서 읽기

[문서 목록](https://github.com/jonsoku-dev/frameforge/blob/main/docs/README.md)에서 설치, API, 샘플, 스킬, 조사 기록을 찾을 수 있습니다. 언어 메뉴에서 한국어, 영어, 일본어 문서를 선택할 수 있습니다. 번역 갱신 중인 레퍼런스는 최신 원문으로 표시합니다.

Frameforge는 독립 구현입니다. 검증 범위는 [호환성 및 검증 기록](https://github.com/jonsoku-dev/frameforge/blob/main/docs/reference/verification.md)을 참고하세요.

[소스 코드](https://github.com/jonsoku-dev/frameforge) · [라이선스](https://github.com/jonsoku-dev/frameforge/blob/main/LICENSE) · [API 레퍼런스](https://github.com/jonsoku-dev/frameforge/blob/main/docs/reference/api.md)
