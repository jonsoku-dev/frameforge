---
description: "このプロジェクトの Frameforge スタジオを開き、その 127.0.0.1 URL を指定します (または「stop」で停止します)。"
argument-hint: [port | stop]
---

引数: $ARGUMENTS

- `stop`: `frameforge` MCP ツール `studio_stop` を呼び出し、停止したと言います。
- それ以外の場合は、`studio_start` (ポートが指定されている場合はそのポートを使用、デフォルトは 4317) を呼び出し、返される URL をユーザーに渡します。スタジオではすべての映画を音声付きでプレビューし、制作プロセスを示し、レンダリングをリクエストできます。 `studio_stop` まで、またはセッションが終了するまで実行され続けます。
