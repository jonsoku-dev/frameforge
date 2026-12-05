---
description: "이 프로젝트에 대한 Frameforge 스튜디오를 열고 127.0.0.1 URL을 제공합니다(또는 \"stop\"으로 중지)."
argument-hint: [port | stop]
---

인수: $ARGUMENTS

- `stop`: `frameforge` MCP 도구 `studio_stop`를 호출하고 중지되었다고 말합니다.
- 그렇지 않은 경우 `studio_start`(포트가 제공되면 기본값은 4317)를 호출하고 반환되는 URL을 사용자에게 제공합니다. 스튜디오에서는 모든 영화를 사운드와 함께 미리 보고, 제작 과정을 보여주고, 렌더링을 요청할 수 있습니다. `studio_stop` 또는 세션이 종료될 때까지 계속 실행됩니다.
