# 오직 AI 작업 규칙

## 시작 순서

1. `git status --short --branch`와 현재 브랜치·작업 폴더를 확인한다.
2. [AI 가이드](AI_GUIDE/README.md), [공용 계획](AI_GUIDE/PLAN.md), [인계](AI_GUIDE/HANDOFF.md), [결정 기록](AI_GUIDE/DECISIONS.md)을 읽는다.
3. [협업 규칙](AI_GUIDE/COLLABORATION.md)에 따라 작업 ID와 수정 범위를 등록한다.
4. `AI_GUIDE/tasks/TEMPLATE.md`로 작업 계획을 작성한 후 구현한다. 범위·구조가 바뀌면 계획을 먼저 갱신한다.

## 목적

기존 한마음개혁교회 웹 `/ozic`의 기능과 모바일 사용 흐름을 React Native로 옮긴다. 기능을 임의로 축소하거나 프롬프트·RAG·교리 문구를 재설계하지 않는다. 이번 준비 단계와 전체 이식 완료를 구분한다.

## 작업 경계

- `../hmchurch`는 원본 참조용이다. 이 앱 작업을 위해 원본 웹·서버·DB·배포 설정을 수정하지 않는다. 필요하면 별도 작업으로 계획한다.
- 원본의 `.env`, DB 덤프, 쿠키, 서비스 계정, 사용자 대화, 서버 키를 복사하지 않는다.
- 앱은 기존 오직 AI API 계약을 보존한다. 서버 재사용/독립 운영 방식은 `DECISIONS.md`를 확인한다. Gemini·DB·Discord 관련 비밀은 서버에만 둔다. `EXPO_PUBLIC_*`는 앱에 공개된다.
- 브라우저 UI를 그대로 복사하지 않는다. `window`, DOM, CSS, Web Speech, `sessionStorage` 의존성은 네이티브 방식으로 대체한다.
- 근거는 [소스 분석](AI_GUIDE/SOURCE_MAP.md)과 현재 코드다. 원본의 오래된 계획서는 현재 동작보다 우선하지 않는다.
- 담당 밖의 파일, 공용 설정, lockfile을 수정하기 전에 조정 담당과 범위를 합의한다. 기존 변경을 되돌리거나 덮어쓰지 않는다.
- 일반 작업은 별도 branch/worktree에서 수행한다. 공유 폴더에서 `checkout`, `reset --hard`, `clean`, 강제 push를 하지 않는다.

## 구현·검증

- `frontend/`는 React Native 앱, `backend/`는 서버 코드 위치다. `AI_GUIDE/`와 공용 설정은 루트에서 관리한다. 앱이 서버 모듈을 직접 import하지 않는다.
- TypeScript strict와 npm workspaces를 사용한다. 설치는 루트 `npm ci`, lockfile은 루트 `package-lock.json` 하나만 둔다. Expo 패키지는 `frontend/`에서 `npx expo install`로 호환 버전을 설치한다.
- 화면 경로는 `frontend/src/app`, 기능은 `frontend/src/features`, 플랫폼 I/O는 `frontend/src/lib`, 테마는 `frontend/src/theme`에 둔다.
- 스트림 프로토콜은 POST NDJSON이다. `reset`, 취소, 조각난 UTF-8, 종료 없는 연결 끊김을 검증한다.
- 원본 서버는 요청에 따라 외부 모니터링으로 대화 내용을 전송할 수 있다. 자동 검사에는 mock/local fixture를 사용하고 실서버 호출은 연동 검증 범위를 합의한 뒤 수행한다.
- 완료 전 `npm run check`, 영향받는 플랫폼 번들 검사, 필요한 동작 검증을 실행한다. 문서만 수정한 경우 해당 문서 검사만 한다.
- 실제 기기·서명 빌드·스토어 검증을 수행하지 않았다면 명확히 기록한다.
- 완료 시 작업 문서에 변경·검증·남은 일·인계 내용을 기록한다. 공용 계획/인계는 조정 담당이 통합한다.
- 커밋은 Conventional Commits, 한국어 제목을 권장한다. PR에 작업 계획 링크와 검증 결과를 포함한다.
