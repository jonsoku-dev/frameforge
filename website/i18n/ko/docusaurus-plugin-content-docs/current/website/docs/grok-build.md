---
title: Grok Build에서 Frameforge 사용하기
sidebar_label: Grok Build
slug: /grok-build
---

Frameforge의 스킬에는 Grok Build가 제작 브리프를 React 컴포지션으로 만들고, 렌더하고, 결과를 검토하는 절차가 담겨 있습니다. 실제 렌더는 Frameforge가 로컬에서 실행합니다.

## Frameforge 스킬 등록하기

[Grok Build CLI](https://x.ai/build)를 설치하고 [Frameforge 빠른 시작](./quickstart.md)을 따라 합니다. 새로 클론한 Frameforge 저장소에서 POSIX 셸로 다음 명령을 한 번 실행합니다.

```sh
mkdir -p .grok/skills
for skill in skills/frameforge-*; do
  ln -s "../../$skill" ".grok/skills/${skill##*/}"
done
grok inspect
```

이 링크는 현재 저장소에 스킬을 등록합니다. `grok inspect` 출력에서 `frameforge-create`, `frameforge-render`, `frameforge-check`를 찾습니다.

## Grok Build로 샘플 렌더하기

Frameforge 저장소에서 Grok Build 세션을 시작하고 다음 프롬프트를 입력합니다.

```text
frameforge-render와 frameforge-check 스킬을 사용해 줘.
examples/samples/cafe-morning/entry.tsx의 CafeMorning 컴포지션에서
0~89프레임을 renders/cafe-morning-grok.mp4에 렌더해 줘.
ffprobe로 영상 코덱, 해상도, 프레임 수, 오디오 코덱을 확인해 알려 줘.
샘플 소스는 그대로 둬.
```

지정한 경로에서 MP4를 열고, 보고된 스트림 정보를 [빠른 시작의 예상 결과](./quickstart.md)와 비교합니다. 이 프롬프트는 렌더와 스트림 확인을 다룹니다. 장면을 직접 만들어 보려면 새 세션에서 `frameforge-create` 스킬로 시작합니다.

[Frameforge 스킬 소스](https://github.com/jonsoku-dev/frameforge/tree/main/skills) · [Grok Build CLI 스킬 확인 방법](https://github.com/xai-org/grok-build/blob/main/crates/codegen/xai-grok-pager/docs/user-guide/08-skills.md#viewing-skill-details)
