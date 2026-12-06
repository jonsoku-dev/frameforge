# 보안

Frameforge는 사용자의 컴퓨터에서만 도는 개발 도구입니다. 렌더 서버는 로컬에서만 엽니다.

## 지원 버전

| 버전 | 보안 수정 |
| --- | --- |
| 0.1.x | 받음 |

## 설계상 보호 장치

- **로컬 렌더 서버.** 렌더러는 `127.0.0.1`에 바인딩하며 기본 포트는 4318입니다. `FRAMEFORGE_PORT`로 포트를 바꿀 수 있습니다. 렌더러는 loopback이 아닌 `serveUrl`을 거부합니다.
- **프로젝트 경로 보호.** 외부 프로젝트는 미디어 경로로 엔진의 `public/audio/`, `public/assets/generated/`, `public/assets/host/`를 읽을 수 없습니다. `art`는 사양 소유자의 쓰기 경계를 확인하고 호스트 래스터를 해당 프로젝트 안에서만 읽습니다. `raster-sheet`는 프로젝트 내부의 상대 경로에서 원본·미리보기 배경 PNG를 읽고 같은 프로젝트의 `public/assets/host/` 아래 새 폴더에 씁니다. 경로 이탈과 심볼릭 링크를 거부합니다. `film_files`는 작품 폴더 밖의 경로와 심볼릭 링크를 거부합니다. POSIX의 `media_info`, `video_frames`, `check`는 프로젝트 내부 MP4를 확인하고 `..`와 프로젝트 내부 심볼릭 링크를 거부합니다.
- **원격 미디어는 https만.** `<Video>`, `<AnimatedImage>`, `getVideoMetadata`의 원격 주소는 `https://`만 받고, 리다이렉트가 https를 벗어나면 다운로드를 멈춥니다(`scripts/video-frames.mjs`). 내려받은 파일은 `.cache/remote/<sha256>`에 둡니다.
- **SVG 정리.** `art.py`는 받거나 생성한 SVG에서 스크립트, `foreignObject`, 외부 네임스페이스, 이벤트 속성, 외부 참조를 지우고 3 MB를 넘는 파일을 거부합니다.
- **비밀값 가리기.** `art.py`는 이미지 명령을 기록할 때 이름에 `KEY`, `TOKEN`, `SECRET`, `PASSWORD`가 들어간 환경 변수 값을 `<redacted>`로 바꿉니다.

## 사용자가 알아야 할 위험

- `FRAMEFORGE_IMAGE_COMMAND`는 셸로 실행됩니다. 믿을 수 있는 명령만 넣습니다. 프롬프트 문자열에서는 셸 메타 문자를 지우지만, 템플릿 자체는 그대로 실행합니다.
- `art.py`는 `vtracer`가 없어도 `pip install`을 자동 실행하지 않으며, 안내 명령(`python3 -m pip install --user vtracer==0.6.15`)만 출력하고 PNG를 래스터로 유지합니다. 벡터화가 필요해 직접 설치할 때는 패키지 출처와 버전을 확인합니다.
- 작품 코드(`Spot.tsx`)는 Chrome 안에서 실행되는 일반 JavaScript입니다. 남이 준 작품은 코드를 읽은 뒤 렌더합니다.
- 이미지 명령에 쓰는 토큰 같은 비밀 값은 환경 변수로만 넘깁니다. 저장소 파일, `assets.json`에 쓰지 않습니다.

## 취약점 신고

공개 이슈에 취약점 세부를 올리지 않습니다. GitHub 저장소 https://github.com/jonsoku-dev/frameforge 의 **Security** 탭에서 "Report a vulnerability"(비공개 보안 권고)로 신고합니다. 이 기능이 꺼져 있으면 세부 없이 "보안 신고 연락처 요청"이라는 제목으로 이슈를 열어 주세요. 관리자가 비공개 연락 방법을 알려 드립니다.

신고에 넣어 주세요.

- 영향받는 버전이나 파일
- 재현 단계와 기대한 동작, 실제 동작
- 가능하면 영향 범위(예: 로컬 파일 읽기, 원격 요청 위조)

관리자는 확인되는 대로 답하고, 고친 버전과 함께 공개합니다. 응답 기한은 약속하지 않습니다. 개인이 관리하는 프로젝트입니다.
