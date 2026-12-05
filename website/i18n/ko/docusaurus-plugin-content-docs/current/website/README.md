# Frameforge 문서 사이트

Node.js 24 이상으로 `website/`에서 다음 명령을 실행합니다.

```sh
npm ci
npm run build
npm run serve
```

`http://localhost:3000/frameforge/`에서 배포용 빌드를 열고 한국어, 영어, 일본어를 선택할 수 있습니다. 편집 중인 언어를 바로 미리 보려면 `npm start -- --locale ko`를 실행합니다. 다른 언어를 보려면 `ko`를 해당 언어 코드로 바꿉니다.

## 문서 편집 {#edit-documentation}

저장소 안의 Markdown 원본을 편집합니다. 사이트는 `docs/`, `skills/`, `examples/`, 저장소 루트의 정책 문서를 직접 읽습니다. 영어 개요, 빠른 시작, Grok Build 가이드는 `website/docs/`에 있습니다. 번역문은 `website/i18n/<locale>/docusaurus-plugin-content-docs/current/` 아래에서 원본 경로를 따릅니다. 문서를 고칠 때는 번역문도 수정하고, 공개된 제목 ID를 보존합니다. 번역 검사는 빠진 언어 파일을 찾습니다.

저장소 파일 사이에는 상대 Markdown 링크를 씁니다. 사이트는 공개 문서를 내부에서 연결하고 코드, 라이선스 파일, 샘플 디렉터리는 GitHub로 연결합니다. 문서 디렉터리를 추가하면 `repository-docs.mjs`와 사이드바를 수정합니다.

`npm test`로 언어 파일과 링크 변환을 확인합니다. Markdown이나 사이트 소스를 변경하는 풀 리퀘스트에서 GitHub Actions가 사이트를 빌드합니다. 해당 변경이 `main`에 푸시되면 결과를 GitHub Pages에 배포합니다.
