# 현재 상태와 인계

갱신: 2026-10-15 · 담당: Codex · 단계: P0-layout 완료 · 다음 단계: P1

## frontend/backend 구조 변경 (P0-layout)

- `frontend/`: 기존 Expo 앱 소스·자산·Expo/EAS/린트/TS 설정·환경변수 예제 이동.
- `backend/`: 서버 역할과 이식 계획을 기록한 README·준비용 npm package. 실행 가능한 서버나 서버 스크립트는 아직 없음.
- 루트 `package.json`·단일 `package-lock.json`으로 두 workspace를 관리. `npm ci`, `npm start`, `npm run start:go`, `npm run check`, `npm run export:check`는 루트에서 실행.
- 앱 환경변수 위치: `frontend/.env.local`. Expo/EAS 직접 명령은 frontend에서 실행.
- 검증: 새 worktree에서 `npm ci`, `npm run check`, `npm run deps:check`, doctor 21/21, iOS·Android 번들 통과. 기존 잠금 의존성 버전 유지 확인.
- Expo workspace 설정·아이콘 경로·production 필수값 차단·두 폴더의 환경 파일 Git 제외 확인.
- 백엔드를 독립 운영할지 기존 서버를 사용할지는 사용자에게 질문했고 답변 전. 서버 코드/DB/배포 변경 없음.
- 원격 검증: [PR #1](https://github.com/Go-Jinhan/ozic-ai/pull/1)의 [CI](https://github.com/Go-Jinhan/ozic-ai/actions/runs/38623257756) 통과.
- 작업 기록: [P0-layout](tasks/P0-layout.md). 아래 P0 검증은 최초 준비 시점의 이력이다.

## 준비한 내용

- 기존 웹·서버 원본 조사와 코드 기준 API/기능 목록.
- Expo/React Native/TypeScript 최소 앱, 안전 영역·라이트/다크 준비 화면.
- 환경변수 예제, API URL 설정, 요청·스트림 타입.
- AI 공통 지침, 단계별 계획, 작업 계획 양식, 충돌 방지·인계 규칙.
- CI, 타입·린트·포맷·양 플랫폼 번들 명령, EAS 프로필 초안.

## 아직 구현하지 않은 내용

채팅 전송·실제 API 연결, 스트림 parser, 대화 저장·복구, 연령 모드·프리셋 데이터, 출처/노트북 UI, 음성 입력, 완성 앱 아이콘, 로그인, 스토어 등록/제출.

## 검증

- `npm ci`: lockfile로 재설치 성공.
- `npm run check`: 타입·ESLint·Prettier 통과.
- `npx expo install --check`: SDK 호환 버전 확인 통과.
- `npx expo-doctor`: 21/21 통과.
- `npm run export:check`: iOS 1,081개 / Android 1,241개 모듈 번들 생성 성공.
- API URL 설정: 빈 값·잘못된 URL·인증정보·쿼리·fragment·운영 HTTP 차단 및 URL 정규화 9개 수동 단언 통과.
- GitHub: [Go-Jinhan/ozic-ai](https://github.com/Go-Jinhan/ozic-ai), PRIVATE, origin 연결 확인. main push 및 [원격 CI](https://github.com/Go-Jinhan/ozic-ai/actions/runs/38618488644) 성공 확인 (앱 기반 커밋 `946492b`).
- production 설정: 미확정 앱 식별자/EAS ID로 빌드 설정 진행 차단 확인.
- 문서 링크·환경/서명 파일 git 제외 설정 확인.
- 실제 기기 실행·Xcode/Gradle 컴파일·서명 빌드·실서버·스토어 검증은 미수행.

## 설치 시 남은 항목

`npm audit fix`의 호환 범위 업데이트 후에도 28개 알림(high 18, moderate 10)이 남는다. 주요 원인은 Metro의 braces, Expo 도구의 node-forge/uuid, Router의 decode-uri-component 및 이를 참조하는 패키지다. 일부는 앱 라우팅 경로와도 관련될 수 있으므로 모두 개발 전용 문제라고 간주하지 않는다. 강제 수정은 SDK를 44로 되돌리는 등 호환성을 깨는 제안을 포함해 실행하지 않았다. P1/P5에서 공식 패치·SDK 업데이트를 재평가한다.

SDK 57의 lint 구성에서 ESLint 9 사용 중 지원 종료 경고도 확인했다. 기본 앱 검사는 통과했으며, SDK/린트 도구 업그레이드는 호환성을 함께 검증한다. `npm audit` 통과 또는 취약점 0개로 보고하지 않는다.

## 다음 작업

1. 도착하는 사용자 답변을 `DECISIONS.md`에 반영한다. 현재 기본값은 Expo·비공개 저장소이며 서버 재사용은 제안 상태다.
2. 프론트·백엔드 담당/범위를 분리 배정한다. 서버 운영 방식이 확정되면 별도 서버 이식 계획과 P1 작업 문서를 작성한다.
3. 실제 사용할 서버·테스트 방식·배포 기준을 확인한다.
4. 웹 모바일 기준 화면·질문 fixture와 NDJSON mock을 준비한다.
5. 네이티브 스트리밍 소비·취소·reset을 먼저 검증하고 P2/P3로 진행한다.

원본 `backend`에는 미커밋 변경이 있고 `ozic-cache-prod`도 별도로 존재한다. 임의로 checkout·rebase·복사·배포하지 않는다.
