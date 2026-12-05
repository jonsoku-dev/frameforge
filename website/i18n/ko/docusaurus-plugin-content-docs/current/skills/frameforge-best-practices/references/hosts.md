# 호스트 {#hosts}

스킬은 저장소에 있는 7개의 `skills/frameforge-*/` 폴더입니다. 플러그인으로서 저장소(`docs/plugin.md`)와 함께 설치됩니다. 일반 기술로 에이전트가 보이는 각 폴더를 연결합니다.

| 대리인 | 개인 | 프로젝트 |
| --- | --- | --- |
| 클로드 코드 | `~/.claude/skills/frameforge-*` | `.claude/skills/frameforge-*` |
| 코덱스 | `~/.codex/skills/frameforge-*` | `.agents/skills/frameforge-*` |
| 커서 | `~/.cursor/skills/frameforge-*` | `.cursor/skills/frameforge-*` |
| 그록 빌드 | `~/.grok/skills/frameforge-*` | `.grok/skills/frameforge-*` |

`npm run skill:install` 모든 `frameforge-*` 폴더를 존재하는 각 개인 위치에 심볼릭 링크하고 나머지는 건너뜁니다. 요청한 경우에만 설치하십시오. 호스트가 실제로 노출한 모델을 사용하여 사용자의 제작 모델 선호도를 존중합니다. 방향, 자산, 애니메이션 구현 및 수정 모두 창의적인 판단이 필요합니다. 가정된 계층을 기반으로 모델을 키트로 제한하지 마십시오. 호스트가 노출하지 않는 런타임 ID와 별도로 요청된 모델 설정을 기록합니다. 인증된 이미지/벡터 명령을 이미 사용할 수 있는 경우 `FRAMEFORGE_IMAGE_COMMAND`는 PNG 경로 또는 JSON `{paths: [...]}`를 인쇄하는 `{prompt}`가 포함된 템플릿을 허용합니다. 가용성이 새로운 유료 서비스를 승인하지 않습니다.
