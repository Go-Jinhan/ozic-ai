# P0-layout — frontend/backend 구조 분리

> 과거 작업 기록. 이후 사용자 결정 D-011에 따라 [P0-rn-only](P0-rn-only.md)가 구조와 운영 방향을 대체한다. 아래 경로·미결 사항은 이 작업 당시의 기록이다.

- 상태: 완료 (구현·로컬 및 원격 CI 검증)
- 담당 및 조정 담당: Codex
- 브랜치: `chore/frontend-backend-layout`
- worktree: `.worktrees/frontend-backend-layout`
- 기준 커밋: `bd88370`
- 배정: 현재 진행 중인 다른 작업 없음. 이번 구조 변경의 공용 파일은 Codex가 통합 관리.
- 소유 범위: 루트/앱 package·lockfile·실행 설정·CI, `frontend/**`, `backend/README.md`·package, 공용 가이드·계획·인계.
- 원본 교회 프로젝트: 읽기 참조만 유지.

## 목표와 범위 밖

사용자 요청에 따라 루트에 `frontend/`와 `backend/`를 분리한다. 현재 Expo 앱을 frontend로 이동하고 루트에서 설치·실행·검증할 수 있게 한다. backend에는 후속 서버 코드를 둘 위치와 계약·운영 결정 사항을 명시한다.

백엔드 코드를 기존 서버와 동기화할지, 오직 AI 전용으로 분리해 배포할지는 사용자에게 질문했다. 응답 전에는 새 서버·DB·배포나 원본 코드 복사를 하지 않는다.

## 구현 계획

1. D-010에 폴더 분리 요구와 npm workspace 선택을 기록한다.
2. 앱 소스·자산·Expo/EAS/TS/린트 설정·환경변수 예제를 frontend로 이동한다.
3. 루트 단일 lockfile과 npm workspaces로 설치를 통합한다. 기존 의존성 버전과 앱 동작은 유지한다.
4. backend 위치·역할을 문서화하고 사용자 응답에 맞춰 서버 이식 범위를 정한다.
5. CI·실행 명령·AGENTS·협업 소유 경로·계획·인계를 갱신한다.
6. 깨끗한 설치, 타입·린트·포맷·Expo 진단·iOS/Android 번들·환경설정 경로를 확인한다.
7. 변경을 검토하고 PR/CI 후 main에 통합한다.

## 완료 기준

- 앱 관련 파일이 frontend 안에 있고 backend 폴더가 추적된다.
- 루트 `npm ci`, `npm start`, `npm run check`, `npm run export:check` 경로가 올바르다.
- 원본 프로젝트·서버·DB는 변경하지 않는다.
- 백엔드 구현 여부와 운영 방식의 미결 상태를 명확히 기록한다.

## 변경 이력

- 2026-10-15: 사용자 요청으로 루트 앱 구조를 frontend/backend 구조로 변경. 백엔드 운영 방식은 별도 질문.

## 검증·인계

- 깨끗한 worktree에서 루트 `npm ci` 성공.
- 루트 `npm run check`: 타입·린트·공용 포맷 검사 통과.
- `npm run deps:check`, doctor 21/21 통과.
- iOS 1,103개 / Android 1,241개 모듈 번들 생성 성공.
- 기존 lockfile의 모든 설치 패키지 버전 유지 확인.
- workspace Expo config·아이콘 상대 경로·production 필수값 guard 통과.
- frontend/backend 환경 파일과 앱 빌드 산출물 Git 제외 확인.
- 앱 기능 변경·실서버 호출·서버 코드/DB 복사·기기/서명 빌드는 없음.
- backend 운영 방식 답변은 아직 없으므로 실제 서버 구현 없이 준비 폴더로 인계.
- 소스/자산은 이동만 하고 root 실행 명령과 CI를 workspace 기준으로 갱신.
- [PR #1](https://github.com/Go-Jinhan/ozic-ai/pull/1)에서 통합 상태 추적. [원격 CI](https://github.com/Go-Jinhan/ozic-ai/actions/runs/38623257756)도 설치·타입·린트·포맷·호환성·양 플랫폼 번들 성공.
