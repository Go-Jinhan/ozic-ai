# 오직 AI

한마음개혁교회 웹의 오직 AI를 iOS·Android용 React Native 앱으로 이식하는 프로젝트입니다.

**현재는 초기 준비 단계입니다.** 앱 준비 화면과 개발·협업 기반을 구성했습니다. 실제 AI 채팅 및 웹 모바일 기능 이식은 다음 단계에서 진행합니다.

## 폴더 구성

```text
ozic-ai/
  frontend/          React Native 앱·Expo/EAS 설정·앱 환경변수
  backend/           백엔드 준비 위치 (현재 실행 가능한 서버 없음)
  AI_GUIDE/          공용 계획·결정·협업 규칙·인계
  .github/           CI·PR 양식
  package.json       공용 실행 명령·npm workspaces
  package-lock.json  전체 의존성 잠금 파일
```

[프론트엔드 안내](frontend/README.md) · [백엔드 안내](backend/README.md)

## 시작하기

Node 24와 npm을 사용합니다.

```sh
npm ci
cp frontend/.env.example frontend/.env.local
npm run start:go
```

Expo SDK 57을 지원하는 Expo Go 또는 development build가 필요합니다. 개발 클라이언트로 실행할 때는 `npm start`, 시뮬레이터/에뮬레이터는 `npm run ios` / `npm run android`를 사용합니다. 최초 네이티브 클라이언트 생성은 [개발 환경 가이드](AI_GUIDE/ARCHITECTURE.md)를 참고하세요.

준비 화면은 API 설정 없이 실행됩니다. 채팅 이식 시 `EXPO_PUBLIC_API_URL`에 확인된 API 주소를 넣습니다. `EXPO_PUBLIC_*` 값은 공개되므로 서버 키를 넣으면 안 됩니다.

## 검사

```sh
npm run check
npm run deps:check
npm run doctor
npm run export:check
```

타입·린트·포맷·Expo 호환성·iOS/Android 번들을 확인합니다. 실제 기기 동작이나 스토어 빌드 검증은 별도로 필요합니다.

## 에이전트 작업 시작

[AGENTS.md](AGENTS.md) → [AI_GUIDE](AI_GUIDE/README.md) → [계획](AI_GUIDE/PLAN.md) → [인계](AI_GUIDE/HANDOFF.md)를 읽으세요. 구현 전 작업 계획과 소유 범위를 등록하고, 계획 변경은 코드 변경에 앞서 기록합니다. 각 작업은 별도 브랜치/worktree에서 진행합니다.

## 마이그레이션 기준

- 원본: `../hmchurch/frontend`와 `../hmchurch/backend` (읽기 참조).
- [원본 코드·API 분석](AI_GUIDE/SOURCE_MAP.md)
- [이식 주의사항과 기능 동등성](AI_GUIDE/MIGRATION.md)
- [확정·미결 사항](AI_GUIDE/DECISIONS.md)
- [출시 준비 목록](AI_GUIDE/RELEASE.md)

앱 식별자·EAS 계정·아이콘은 아직 출시용으로 확정하지 않았습니다. `frontend/eas.json`은 프로필 초안이며 원격 빌드·스토어 배포를 실행하지 않습니다. EAS·Expo 네이티브 명령은 `frontend/`에서 실행합니다.

기존 교회 서버를 계속 사용할지, 오직 AI 부분을 `backend/`에 분리해 별도 운영할지는 결정 전입니다. 현재 backend는 준비용 workspace이며 실행 명령과 서버 구현은 없습니다. 루트 검사는 프론트엔드 코드와 공용 문서를 대상으로 합니다.
