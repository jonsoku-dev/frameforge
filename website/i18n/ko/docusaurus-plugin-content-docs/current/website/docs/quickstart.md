---
title: 첫 영상 렌더하기
sidebar_label: 빠른 시작
slug: /quickstart
---

`CafeMorning`의 처음 3초를 렌더하고 영상과 오디오 스트림을 확인합니다.

## 샘플 미리 보기

Node.js 24 이상, Chrome 또는 Chromium, FFmpeg와 `ffprobe`, NumPy가 설치된 Python 3이 필요합니다. 브라우저 경로와 환경 변수는 [설치 문서](https://github.com/jonsoku-dev/frameforge/blob/main/docs/install.md)에서 확인할 수 있습니다.

```sh
git clone https://github.com/jonsoku-dev/frameforge.git
cd frameforge
npm ci
npm run dev
```

[로컬 스튜디오](http://127.0.0.1:4317/)를 열고 샘플 목록에서 `cafe-morning`을 선택합니다. 컴포지션 ID는 `CafeMorning`입니다.

## MP4 내보내고 확인하기

두 번째 터미널을 열고 Frameforge 저장소에서 다음 명령을 실행합니다.

```sh
npm run render -- examples/samples/cafe-morning/entry.tsx CafeMorning renders/cafe-morning.mp4 --frame-range 0-89
ffprobe -v error -show_entries stream=codec_name,width,height,nb_frames -of csv=p=0 renders/cafe-morning.mp4
```

H.264 영상은 1920 × 1080의 90프레임이며, AAC 오디오 스트림이 함께 들어 있습니다. Frameforge는 기존 파일을 보호하므로 다시 실행할 때는 새 출력 경로를 지정합니다.

[샘플 소스](https://github.com/jonsoku-dev/frameforge/tree/main/examples/samples/cafe-morning) · [렌더링 레퍼런스](https://github.com/jonsoku-dev/frameforge/blob/main/docs/reference/rendering.md)
