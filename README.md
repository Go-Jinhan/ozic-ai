# 오직 AI

한마음개혁교회 웹의 오직 AI를 iOS·Android용 Expo React Native 앱으로 이식하는 프로젝트입니다. **이 저장소는 RN 프론트만 관리하며 기존 NestJS API·DB를 재사용합니다.**

```text
기존 hmchurch 웹 ─┐
                  ├─ 기존 NestJS API ─ AI 검색·답변 생성·DB
새 오직 AI RN 앱 ─┘
```

질문 입력·전송·실시간 답변·중지·새 대화·출처/NotebookLM 링크를 구현했습니다. 기존 API 계약을 사용하며 대화는 앱 실행 중 메모리에만 보관합니다. 전체 웹 기능 이식과 양 플랫폼 실제 기기 검증은 계속 진행합니다.

## 폴더 구성

```text
ozic-ai/
  src/app/          Expo Router 경로
  src/features/     화면·기능·채팅 계약 타입
  src/lib/          환경설정·향후 네트워크/저장/음성 어댑터
  src/theme/        공용 테마
  assets/           앱 자산
  AI_GUIDE/         공용 계획·결정·협업 규칙·인계
  .github/          CI·PR 양식
  app.config.ts     Expo 앱 설정
  eas.json          빌드 프로필 초안
  package.json      단일 앱 명령·의존성
```

## 시작하기

Node 24와 npm을 사용하며 명령은 모두 저장소 루트에서 실행합니다.

```sh
npm ci
cp .env.example .env.local
npm run start:go
```

Expo SDK 57을 지원하는 Expo Go 또는 development build가 필요합니다. 개발 클라이언트로 실행할 때는 `npm start`, 시뮬레이터/에뮬레이터는 `npm run ios` / `npm run android`를 사용합니다. 최초 네이티브 클라이언트 생성은 [개발 환경 가이드](AI_GUIDE/ARCHITECTURE.md)를 참고하세요.

질문창은 API 설정 없이도 표시됩니다. 실제 전송에는 `.env.local`의 `EXPO_PUBLIC_API_URL`이 필요합니다. 기존 웹 소스의 기본 운영 주소는 `https://hmchurch-be.up.railway.app`이며 사용 환경을 확인해 설정합니다. 서버는 설정에 따라 대화 원문을 외부 로그로 보낼 수 있습니다. 자동 검사는 실서버를 호출하지 않습니다. `EXPO_PUBLIC_*`에는 서버 키를 넣으면 안 됩니다.

iPhone 시뮬레이터까지 함께 열려면 `npm run start:go -- --ios`를 사용합니다. 첫 전송 시 데이터 전달 안내를 확인합니다. 아직 대화 영구 저장·웹 동기화·연령 모드·음성·신고·로그인·전체 마크다운 표시는 구현 전입니다.

## 검사

```sh
npm run check
npm test
npm run deps:check
npm run doctor
npm run export:check
```

타입·린트·포맷·스트림/상태 fixture·Expo 호환성·iOS/Android 번들을 확인합니다. `npm test`는 기존 TypeScript와 Node 내장 runner를 사용하며 네트워크를 호출하지 않습니다. 실제 기기 동작이나 서명 빌드는 별도 검증합니다.

## 에이전트 작업 시작

[AGENTS.md](AGENTS.md) → [AI_GUIDE](AI_GUIDE/README.md) → [계획](AI_GUIDE/PLAN.md) → [인계](AI_GUIDE/HANDOFF.md)를 읽으세요. 구현 전에 작업 계획과 소유 범위를 등록하고, 계획 변경은 코드 변경에 앞서 기록합니다. 각 작업은 별도 브랜치/worktree에서 진행합니다.

- [원본 코드·API 분석](AI_GUIDE/SOURCE_MAP.md)
- [이식 주의사항과 기능 동등성](AI_GUIDE/MIGRATION.md)
- [확정·미결 사항](AI_GUIDE/DECISIONS.md)
- [첫 스트리밍 구현 계획](AI_GUIDE/tasks/P1-streaming.md)
- [출시 준비 목록](AI_GUIDE/RELEASE.md)

번들 ID(`kr.or.reformedchurch.ozicai`)·아이콘·스플래시는 TestFlight용으로 반영했습니다. EAS 프로젝트 ID는 `eas init` 후 `eas.json`의 production env `OZIC_EAS_PROJECT_ID`에 직접 채워야 하며 절차는 [HANDOFF](AI_GUIDE/HANDOFF.md)에 있습니다. 원격 빌드·스토어 배포는 아직 실행하지 않았습니다. 기존 교회 서버 변경이 필요한 항목은 별도 작업으로 관리합니다.
