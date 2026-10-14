# 현재 상태와 인계

갱신: 2026-10-15 · 담당: Codex · 단계: P0-rn-only 구현·로컬 검증 완료 · 다음 단계: P1

## 현재 구조와 확정 방향

- D-011: 기존 hmchurch 웹과 새 Expo RN 앱이 기존 NestJS API·DB를 공유한다.
- 이 저장소는 루트의 단일 RN 앱이다. 준비용 backend와 npm workspaces를 제거했다.
- 소스·자산·Expo/EAS/TS/린트 설정·환경변수 예제는 루트 기준이다. 명령은 루트에서 실행하며 앱 공개 설정은 `.env.local`에 둔다.
- 기존 의존성 버전을 유지한다. 원본 웹·서버·DB·배포 설정에는 변경이 없다.
- P0-layout의 frontend/backend 구조는 과거 기록이다. [PR #1](https://github.com/Go-Jinhan/ozic-ai/pull/1)과 [작업 기록](tasks/P0-layout.md)은 D-011로 대체됐다.
- 현재 작업 기록: [P0-rn-only](tasks/P0-rn-only.md). 통합 여부는 작업 브랜치의 PR 상태를 확인한다.

## 준비한 내용

- 기존 웹·서버의 코드 기준 API·기능·브라우저 의존성 분석.
- Expo/RN/TypeScript 최소 앱, 안전 영역·라이트/다크 준비 화면.
- API URL 설정·환경변수 예제·요청과 스트림 타입.
- AI 공통 지침·공용 계획·결정·소유 범위·별도 worktree·계획 변경·인계 규칙.
- CI·타입·린트·포맷·양 플랫폼 번들 명령, EAS 프로필 초안.
- 사용자 제시 여섯 기준을 MIGRATION/PLAN/RELEASE에 반영하고 [P1-streaming](tasks/P1-streaming.md) 구현·기기 검증 계획 작성.
- [Go-Jinhan/ozic-ai](https://github.com/Go-Jinhan/ozic-ai) 비공개 저장소와 origin 연결.

## 아직 구현하지 않은 내용

실제 채팅 전송·스트림 parser·출처 UI, 대화 저장/복구, 연령 모드·프리셋 데이터, 음성 입력, 신고·설정, 로그인, 완성 아이콘, 스토어 등록/제출.

기존 공개 채팅은 로그인 없이 사용할 수 있다. 로그인은 첫 스트리밍 검증의 선행 조건이 아니다. 기기 저장·동기화·로그인 범위는 해당 단계 전에 확정한다.

## 이번 구조 변경 검증

- 새 worktree의 `npm ci`: 성공, 기존 잠금 의존성의 버전·메타데이터 전부 유지 확인.
- `npm run check`: TypeScript·ESLint·Prettier 통과.
- `npm run deps:check`: Expo 호환성 통과. `npm run doctor`: 21/21 통과.
- `npm run export:check`: iOS 1,103개 / Android 1,241개 모듈 번들 생성 성공.
- 이동한 소스·자산·앱 설정의 바이트 동일성, 문서 상대 링크, 루트 Expo 설정/아이콘 경로 확인.
- production 필수 식별자 차단, 환경/서명/native/worktree Git 제외 확인. 루트 린트·타입 검사도 `.worktrees`를 제외.
- 원격 통합·CI 상태는 `chore/rn-only`의 PR을 확인한다. 로컬 검사와 구분한다.

실제 기기 실행·Xcode/Gradle 컴파일·서명 빌드·실서버 호출·스토어 검증은 미수행이다. 번들 검사만으로 P1 스트리밍 검증이 완료되지는 않는다.

## 남은 의존성 항목

설치 시 기존과 같은 audit 28개(high 18, moderate 10)가 남는다. 주요 경로는 Metro의 braces, Expo 도구의 node-forge/uuid, Router의 decode-uri-component다. 앱 경로에 관련될 수 있어 모두 개발 전용으로 분류하지 않는다. 강제 수정은 SDK 호환성을 깨는 제안을 포함해 실행하지 않았다. P1/P5에서 공식 패치·SDK 호환성을 함께 재평가한다.

ESLint 9 지원 종료 경고도 확인했다. 구조 변경을 이유로 도구 버전을 일괄 올리지 않았다. audit 통과 또는 취약점 0개로 보고하지 않는다.

## 다음 작업

1. P0-rn-only PR 통합 후 P1 담당·브랜치·파일 범위를 배정한다.
2. 개인정보 없는 mock/fixture와 웹 모바일 비교 기준을 준비한다.
3. 실서버 호출 전에 실제 API 주소·배포 커밋·테스트 데이터·외부 로깅 범위를 확인한다.
4. 질문 → NDJSON 실시간 답변 → 출처 열기를 구현하고 Android·iPhone에서 중단·잠금·앱 전환·연결 끊김을 검증한다.
5. P2/P3 데이터·UI·저장, P4 신고·설정·음성·필요 시 로그인으로 진행한다. 서버 비용·로깅·신고 접수·스토어 계정 일정은 병행 확인한다.

원본 backend에는 미커밋 변경이 있고 ozic-cache-prod도 별도로 존재한다. 임의로 checkout·rebase·복사·배포하지 않는다.
