---
title: Frameforge
sidebar_label: 개요
slug: /
description: 로컬 스튜디오, 명령줄 렌더러, Grok Build 스킬을 제공하는 오픈소스 React 영상 엔진입니다.
---

Frameforge는 MIT 라이선스로 공개된 React 영상 엔진입니다. React와 TypeScript로 모션그래픽을 만들고, 로컬 스튜디오에서 프레임별로 확인한 뒤 Chrome과 FFmpeg로 영상을 내보냅니다.

## 무엇을 만들 수 있나요?

- 프레임 번호에 따라 그리는 React 컴포지션으로 제품 소개 영상, 타이틀 시퀀스, 설명 영상을 만듭니다.
- 장면 코드와 함께 `audio.json`을 관리합니다. Frameforge는 이 사양에 맞춰 렌더 시 음악과 효과음을 합성할 수 있습니다.
- MP4나 PNG 프레임을 내보내고 텍스트 잘림, 빈 화면, 정지 구간, 화면 깜빡임을 검사합니다.

## 샘플 실행하기

[Cafe Morning](https://github.com/jonsoku-dev/frameforge/tree/main/examples/samples/cafe-morning)에는 React 컴포지션, 오디오 사양, 제작 브리프가 들어 있습니다. [빠른 시작](./quickstart.md)에서 처음 90프레임을 렌더하고 MP4를 확인할 수 있습니다.

## Grok Build에서 사용하기

저장소의 스킬에는 Grok Build가 브리프를 읽고 컴포지션을 편집한 뒤 결과를 검사하는 절차가 담겨 있습니다. [Grok Build 가이드](./grok-build.md)에서 연결 방법과 샘플 영상 렌더 프롬프트를 확인할 수 있습니다.

## 전체 문서 읽기

[문서 목록](https://github.com/jonsoku-dev/frameforge/blob/main/docs/README.md)에서 설치, API, 샘플, 스킬, 조사 기록을 찾을 수 있습니다. 개요, 빠른 시작, Grok Build 가이드는 세 언어로 제공하며 상세 문서는 원문 언어로 표시합니다.

Frameforge는 독립 구현 엔진입니다. 부분 호환 프로토타입의 검증 범위는 [호환성과 검증 기록](https://github.com/jonsoku-dev/frameforge/blob/main/docs/reference/verification.md)에 있습니다.

[소스 코드](https://github.com/jonsoku-dev/frameforge) · [라이선스](https://github.com/jonsoku-dev/frameforge/blob/main/LICENSE) · [API 레퍼런스](https://github.com/jonsoku-dev/frameforge/blob/main/docs/reference/api.md)
