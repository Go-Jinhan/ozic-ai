# P3-answer-integration — 기본 Expo Go에 답변 렌더러 반영

- 상태: PR #5 main·Expo Go 반영 완료, 사용자 정상 표시 확인. 상세 양 플랫폼 검증 잔여.
- 담당 / 조정 담당: Codex
- 브랜치 / worktree: `feat/p3-answer-renderer` / `/Users/jinhanbae/develop/app-ozic-ai-p3-answer`
- 기준 커밋: main `6203a35`, 독립 P3 `3084659`
- 조정 담당의 배정 확인: 2026-10-16 사용자 즉시 반영 요청 및 D-014. COLLABORATION.md에 통합 범위 등록.
- 소유 파일·디렉터리: 기존 P3 파일, `src/features/chat/ChatScreen.tsx` 일반 답변 연결, `tests/run.mjs`, `tests/answer/`, 관련 AI_GUIDE 계획·인계·작업 문서, Git/Expo 통합.
- 참조 원본 / 커밋: [독립 구현](P3-answer-renderer.md)의 원본 근거 유지.
- 선행 작업: P2 main 통합 완료, 기본 main에서 기존 Expo Go 서버 8081 실행 중.

## 목표와 범위 밖

사용자가 기존 Expo Go 연결에서 마크다운 AI 답변을 바로 확인하도록 main에 통합한다. 현재 사용 경로는 main + 로컬 Metro 8081이며 별도 prod 브랜치/스토어 배포 연결은 없다. 이번 반영은 이 개발 앱 경로를 대상으로 한다(D-014).

P2 교회 특수 카드·연령/질문 로직, 서버·DB·배포 설정, 패키지/lockfile, 기존 main tsconfig 미커밋 변경은 보존한다. 자동 검사는 fixture/mock으로 수행하며 실서버 질문을 보내지 않는다.

## 구현 계획

1. 독립 P3 브랜치에 최신 main을 병합하고 일반 답변에만 `AnswerMarkdown`을 연결한다. 빈 답변 대기 문구·중단 안내·P2 프리셋 분기를 유지한다.
2. 출처 번호는 기존 원래 배열의 `buildSourceLink`와 `openExternalLink`에 연결하고 일반 링크에도 기존 검증·열기 처리를 사용한다.
3. 공용 `npm test`에서 P3 전용 테스트도 실행한다. 실제 ChatScreen을 fixture로 렌더하여 일반/프리셋 분기와 출처 시간 URL, 미완성/중단 본문을 검증한다.
4. check·test·양 플랫폼 export 후 PR 생성·CI 확인·main 통합. 기본 폴더를 fast-forward하고 8081 live 번들을 확인·reload 전송한다.
5. 결과와 사용자 확인 체크리스트를 기록한다. 실제 휴대폰 표시·터치 확인은 사용자에게 맡긴다.
6. 사용자 확인 응답을 받으면 이 작업 문서와 공용 계획·인계·배정표의 상태를 갱신한다. 보고되지 않은 기종·OS·개별 동작의 통과를 추정하지 않는다.

## 완료 기준·검증 계획

- `npm test`: P1/P2 + P3 + 채팅 연결 fixture 통과.
- `npm run check`, `npm run export:check`: 타입·린트·포맷 및 실제 채팅을 포함한 iOS/Android 번들 통과.
- PR CI 결과 확인 및 main 통합, 기본 폴더 main에 코드 존재. 아래 계획 변경대로 기존 main에서도 재현되는 의존성 최신 패치 권장 실패는 별도 추적한다.
- 기존 8081에서 새 P3 코드가 포함된 live bundle 제공과 reload 명령 확인.
- 기존 tsconfig 변경 보존, 의존성/서버 변경 없음.

## 계획 변경 이력

| 날짜       | 변경·이유                                                                                          | 영향받는 파일/작업                              | 결정 ID |
| ---------- | -------------------------------------------------------------------------------------------------- | ----------------------------------------------- | ------- |
| 2026-10-16 | 사용자 즉시 반영 요청으로 독립 구현 범위를 채팅 연결·테스트 통합·공용 인계·main/Expo 반영까지 확장 | P3-answer-renderer, ChatScreen, tests, AI_GUIDE | D-014   |

2026-10-16: CI의 최신 Expo 패치 권장 실패가 변경 전 main에서도 동일하게 재현됐다. 패키지·lockfile·CI 설정을 보존하며 check·41개 테스트·양 플랫폼 로컬 번들 통과 근거로 기존 개발 Expo 반영을 진행한다(D-014). 기존 의존성 업데이트는 별도 범위다.

## 결과와 인계

- 변경 사항 / 커밋: 독립 P3 렌더러를 일반 AI 답변에 연결. 원래 sources 배열의 번호와 기존 안전한 URL/YouTube 시간 링크 열기를 사용한다. P2 프리셋과 빈 본문 대기 문구·중단 안내를 보존한다. 공용 `npm test`에 P3 검사도 연결했다.
- 반영 완료: [PR #5](https://github.com/Go-Jinhan/ozic-ai/pull/5)를 `5e6730c`로 main에 병합하고 기본 `/Users/jinhanbae/develop/app-ozic-ai`를 fast-forward했다. 기본 폴더에서 check·41개 테스트·iOS/Android export 재통과. 원격/기본 main의 구현이 일치한다.
- Expo Go: 기존 8081 서버의 iOS·Android live bundle HTTP 200. 두 번들에서 `AnswerMarkdown`, `parseAnswerMarkdown`, `onSourcePress`, `PresetAnswer` 포함 확인. `/message` protocol v2의 연결 클라이언트 2개를 확인하고 reload broadcast를 전송하여 Metro 수락 응답을 받았다. 사용자 휴대폰의 화면·터치까지 확인한 것은 아니다.
- 보존 확인: 기존 main `tsconfig.json`의 반영 전/후 SHA-256이 같음을 확인했다. P2 특수 카드·질문·연령 데이터와 패키지·lockfile·CI 설정 및 서버·DB는 수정하지 않았다.
- 검사 명령과 실제 결과: `npm test` 총 41개(P1/P2 23 + P3 15 + 실제 ChatScreen 연결 mock 3) 통과. `npm run check` 통과. `CI=1 EXPO_NO_TELEMETRY=1 npm run export:check` iOS 1,125개 / Android 1,263개 모듈 통과. 실서버 호출 없음.
- [PR #5](https://github.com/Go-Jinhan/ozic-ai/pull/5)의 [CI 실행](https://github.com/Go-Jinhan/ozic-ai/actions/runs/38793273193): 설치·check·41개 테스트 통과. `deps:check`는 `@expo/ui` 57.0.24→57.0.25, `expo` 57.0.29→57.0.30, `expo-router` 57.0.27→57.0.28 권장으로 실패했고 후속 CI export는 실행되지 않았다. 동일 명령이 변경 전 main `6203a35`에서도 동일하게 실패함을 확인했다. 패키지·lockfile·CI workflow diff는 없다. 로컬 양 플랫폼 export는 통과했다. offline 검사는 보조 확인만 했으며 온라인 CI 통과로 간주하거나 CI 설정을 약화하지 않았다.
- 사용자 확인 (2026-10-16): “일단 다 잘 나오는 거 같아 확인했어”라고 보고했다. 현재 사용하는 Expo Go에서 P3 표시가 정상이라는 사용자 확인으로 기록한다. 기종·OS 및 링크 탭·중지·접근성 등 개별 항목의 결과는 특정되지 않았으므로 아래 체크박스와 상세 양 플랫폼 검증은 일괄 완료 처리하지 않는다. 에이전트의 직접 실기기·서명 빌드·스토어 검증은 미실행.
- 남은 일·알려진 제한: 앱 재시작 시 대화가 초기화되는 기존 메모리 보관 방식 유지. Expo 권장 패치 업데이트와 온라인 `deps:check` 해소는 패키지/lockfile 담당의 별도 작업으로 남는다.
- 다음 담당: Codex 후속 작업. 기종별 상세 동작 검증은 별도 진행.

## 사용자 확인 체크리스트

기존 Expo Go의 오직 AI 프로젝트를 연다. 화면이 갱신되지 않으면 개발 메뉴의 Reload를 누른다. 새로고침 시 현재 대화가 초기화될 수 있다.

확인용 질문 예시: `칭의와 성화의 차이를 설명해 줘. 제목, 굵은 핵심어, 번호 목록, 비교 표, 인용문을 사용하고 참고한 자료의 출처 번호도 붙여 줘.` AI 답변은 매번 달라 모든 서식이 한 번에 나오지 않을 수 있다. 출처 열기는 답변 완료 후 확인한다.

- [ ] 답변이 들어오는 동안 화면 오류 없이 글자가 점차 표시된다.
- [ ] 제목 크기, 굵은 글씨, 불릿/번호 목록, 들여쓰기, 인용문이 구분되어 읽힌다.
- [ ] 비교 표를 좌우로 밀어 모든 열을 볼 수 있고 긴 한글 문장이 잘리지 않는다.
- [ ] 본문 `[1]`, `[2]`를 누르면 같은 번호의 하단 자료가 열린다. 여러 번호가 붙어 있어도 각각 누를 수 있다.
- [ ] YouTube 출처는 제공된 시작 시각으로 이동한다. 외부 화면에서 앱으로 돌아오면 답변이 남아 있다.
- [ ] 답변 도중 `중지`를 누르면 받은 본문과 중단 안내가 남는다. 이후 새 질문이 정상 동작한다.
- [ ] 위쪽 답변을 읽는 중 새 글이 들어와도 강제로 맨 아래로 이동하지 않는다. `최신 답변으로 이동`은 동작한다.
- [ ] 일반 모드의 교회 안내·온라인 채널·목사 소개 카드는 기존처럼 표시·열기·펼치기가 된다.
- [ ] 휴대폰 다크 모드와 큰 글자 설정에서 본문·표·링크가 겹치거나 잘리지 않는다.
- [ ] 가능하면 VoiceOver/TalkBack으로 제목과 `출처 번호·자료 제목` 링크에 접근할 수 있다.

문제가 있으면 기종·OS, 확인 항목, 입력 질문과 어떤 동작에서 문제가 났는지 함께 기록한다.
