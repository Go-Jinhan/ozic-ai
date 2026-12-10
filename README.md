<div align="center">

# 오직 AI (Ozic AI)

**한마음개혁교회 신학 AI 「오직」을 iOS · Android · Web 으로 옮긴 Expo React Native 앱**

질문하면 출처와 함께 답변이 **실시간으로 흘러나옵니다.**

![Expo SDK](https://img.shields.io/badge/Expo_SDK-58-000020?logo=expo&logoColor=white&labelColor=000020)
![React Native](https://img.shields.io/badge/React_Native-0.88-61DAFB?logo=react&logoColor=black&labelColor=61DAFB)
![React](https://img.shields.io/badge/React-19.3-149ECA?logo=react&logoColor=white&labelColor=149ECA)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white&labelColor=3178C6)
![Expo Router](https://img.shields.io/badge/Expo_Router-file--based-4630EB?logo=expo&logoColor=white&labelColor=4630EB)
![Node](https://img.shields.io/badge/Node-%E2%89%A522.13_%3C25-5FA04E?logo=nodedotjs&logoColor=white&labelColor=5FA04E)
![Platforms](https://img.shields.io/badge/platform-iOS%20%7C%20Android%20%7C%20Web-lightgrey?labelColor=4A5568)
![Stream](https://img.shields.io/badge/stream-POST%20NDJSON-orange?labelColor=EA580C)
![CI](https://img.shields.io/badge/CI-GitHub_Actions-2088FF?logo=githubactions&logoColor=white&labelColor=2088FF)
![License](https://img.shields.io/badge/license-UNLICENSED-red?labelColor=DC2626)

<br />

<img src="docs/images/app-preview.png" alt="오직 AI 앱 화면 (질문 시작 · 참고 자료 확인)" width="680" />

</div>

---

## 목차

1. [프로젝트 개요](#1-프로젝트-개요)
2. [아키텍처](#2-아키텍처)
3. [스트리밍 프로토콜 (POST NDJSON)](#3-스트리밍-프로토콜-post-ndjson)
4. [주요 기능](#4-주요-기능)
5. [기술 스택](#5-기술-스택)
6. [폴더 구조](#6-폴더-구조)
7. [로컬 실행](#7-로컬-실행)
8. [검사 및 테스트](#8-검사-및-테스트)
9. [빌드 및 배포](#9-빌드-및-배포)
10. [설계 원칙과 현재 한계](#10-설계-원칙과-현재-한계)
11. [AI_GUIDE 문서](#11-ai_guide-문서)

---

## 1. 프로젝트 개요

**오직 AI**는 한마음개혁교회 웹(`/ozic`)에서 제공하던 신학 Q&A 서비스를 모바일 사용 흐름에 맞춰 React Native로 이식한 앱입니다.
정통 개혁주의 신학 자료를 바탕으로 질문에 답하고, 답변에 사용된 **출처(YouTube 강해·문서)와 NotebookLM 링크**를 함께 보여 줍니다.

- **프론트엔드 전용 저장소** — 기존 NestJS API·AI 검색/답변 생성·DB를 웹과 **그대로 공유**합니다. 서버 코드와 비밀 값은 이 저장소에 없습니다.
- **실시간 답변** — 서버가 보내는 NDJSON 이벤트를 읽는 즉시 화면에 그립니다.
- **견고한 스트림 처리** — 취소, 조각난 UTF-8, `done` 없이 끊긴 연결, `reset` 이벤트를 명시적으로 처리하고 테스트합니다.
- **기기 내 대화 보관** — 대화는 기기에만 저장하고 OS 백업에서 제외합니다.

```text
기존 hmchurch 웹 ─┐
                  ├─ 기존 NestJS API ─ AI 검색 · 답변 생성 · DB
오직 AI RN 앱  ───┘
```

---

## 2. 아키텍처

UI, 상태, 전송, 프로토콜 검증을 계층으로 분리했습니다. 상태 관리(`ChatSession`)는 React와 네이티브 모듈에 의존하지 않는 순수 TypeScript라 Node만으로 테스트할 수 있습니다.

```mermaid
flowchart TB
    subgraph UI["화면 (src/app, src/features)"]
        Router["Expo Router<br/>src/app"]
        Chat["ChatScreen<br/>입력 · 연령 선택 · 출처 카드"]
        Answer["AnswerMarkdown<br/>네이티브 마크다운 렌더러"]
    end

    subgraph State["상태 (순수 TS)"]
        Hook["useChat<br/>useSyncExternalStore + AppState"]
        Store["ChatHistoryStore<br/>대화 목록 · 비공개 모드 · 복원"]
        Session["ChatSession<br/>요청 소유권 · 취소 · 재생성 · 이어쓰기"]
    end

    subgraph Net["전송 · 검증"]
        Stream["stream.ts<br/>streamChat (fetch 주입)"]
        Request["request.ts<br/>이력 10개 · 3MB 제한 · 이미지 ≤ 10"]
        Protocol["protocol.ts<br/>이벤트 런타임 검증 · URL 검사"]
        Ndjson["lib/http/ndjson.ts<br/>줄 단위 파서 · UTF-8 조각 처리"]
    end

    subgraph Device["기기 I/O (src/lib)"]
        FS["storage/localHistory<br/>Documents/ozic-history"]
        Env["config/env.ts<br/>EXPO_PUBLIC_API_URL 검증"]
        Err["errors/<br/>클라이언트 오류 보고"]
        Link["links/<br/>외부 링크 열기"]
    end

    Server[("기존 NestJS API<br/>POST /ozic/chat")]

    Router --> Chat --> Hook --> Store --> Session
    Chat --> Answer
    Session --> Stream
    Stream --> Request
    Stream --> Ndjson --> Protocol
    Stream -- "expo/fetch" --> Server
    Store --> FS
    Stream --> Env
    Chat --> Link
    Err -- "POST /ozic/client-error" --> Server
```

| 계층       | 책임                                     | 위치                                  |
| ---------- | ---------------------------------------- | ------------------------------------- |
| 화면       | 질문 입력, 답변·출처 표시, 접근성        | `src/app`, `src/features/*`           |
| 상태       | 메모리 상태, 요청 소유권, 이력 저장/복원 | `session.ts`, `recovery/store.ts`     |
| 전송       | 요청 직렬화, 스트림 소비, 오류 매핑      | `stream.ts`, `request.ts`, `lib/http` |
| 검증       | 이벤트 스키마와 외부 URL 검사            | `protocol.ts`                         |
| 플랫폼 I/O | 파일 저장, 환경설정, 링크, 오류 보고     | `src/lib`                             |

---

## 3. 스트리밍 프로토콜 (POST NDJSON)

브라우저의 `EventSource`는 POST 본문을 보낼 수 없으므로, **`POST /ozic/chat` 응답을 줄 단위 JSON(NDJSON)으로 읽는 방식**을 사용합니다. 네이티브에서는 `expo/fetch`의 스트리밍 본문을 사용합니다.

### 요청

```http
POST {EXPO_PUBLIC_API_URL}/ozic/chat
Content-Type: application/json
Accept: application/x-ndjson
x-session-id: <sessionId>

{ "messages": [{ "role": "user", "content": "..." }], "sessionId": "...", "images": [...] }
```

### 이벤트 종류

| `type`          | 페이로드              | 앱 동작                                                 |
| --------------- | --------------------- | ------------------------------------------------------- |
| `sources`       | `items: OzicSource[]` | 출처 카드 갱신                                          |
| `delta`         | `text: string`        | 답변 끝에 이어 붙임                                     |
| `reset`         | –                     | 답변·NotebookLM 목록을 비우고 다시 시작                 |
| `notebook`      | `id`, `ids?`          | NotebookLM 링크 갱신                                    |
| `done`          | –                     | **정상 완료** — 이 이벤트가 있어야만 `completed`로 저장 |
| `error`         | `message`, `code?`    | 오류 처리 (메시지 1000자 제한)                          |
| 알 수 없는 type | –                     | 무시 (서버 확장에 대한 전방 호환)                       |

### 시퀀스 다이어그램

```mermaid
sequenceDiagram
    autonumber
    actor User as 사용자
    participant UI as ChatScreen
    participant S as ChatSession
    participant T as streamChat
    participant P as consumeNdjson / protocol
    participant API as NestJS API

    User->>UI: 질문 입력 · 전송
    UI->>S: send(question, age, images)
    S->>S: 프리셋 답변 확인 → 없으면 turn 생성 (status: streaming)
    S->>T: transport({messages, sessionId, signal})
    T->>API: POST /ozic/chat (Accept: application/x-ndjson)

    alt HTTP 오류
        API-->>T: 413 / 429 / 5xx
        T-->>S: 사용자용 오류 메시지 → status: error
    else 스트림 시작
        API-->>T: 200 + chunked body
        loop 청크 수신
            API-->>P: bytes (UTF-8이 중간에 끊길 수 있음)
            P->>P: TextDecoder(stream: true) → '\n' 단위로 분리
            P->>P: JSON.parse → parseOzicEvent 검증
            P-->>S: onEvent(sources | delta | reset | notebook)
            S-->>UI: 새 snapshot → 점진적 렌더링
        end
        API-->>P: {"type":"done"}
        P-->>S: onEvent(done)
        S-->>UI: status: completed
    end

    opt 사용자가 중지
        User->>UI: 중지 버튼
        UI->>S: stop()
        S->>T: AbortController.abort()
        T->>API: 연결 종료 (reader.cancel)
        S-->>UI: status: cancelled (받은 내용 유지)
    end

    opt done 없이 연결 끊김 / 앱이 백그라운드로 전환
        P-->>S: StreamInterruptedError
        S-->>UI: status: interrupted
        Note over S,UI: 앱 복귀 시 regenerate(resume)로<br/>끊긴 지점부터 이어 쓰기
    end
```

### 설계 포인트

- **`done` 없는 종료는 완료가 아닙니다.** 본문이 정상 종료돼도 `done`이 없으면 `StreamInterruptedError`로 처리하고 `interrupted`로 남깁니다.
- **조각난 UTF-8 안전** — `TextDecoder`를 `stream: true`로 사용해 한글 등 멀티바이트 문자가 청크 경계에서 깨지지 않습니다.
- **요청 소유권(ownership)** — 모든 이벤트와 완료 처리는 현재 활성 요청의 `AbortController`와 일치할 때만 반영합니다. 취소·재생성 뒤 늦게 도착한 이벤트는 버립니다.
- **크기 제한** — 한 줄 1MB 초과 시 오류, 요청 본문 3MB 제한(오래된 이력부터 잘라 냄), 이미지 최대 10장, 질문 10,000자.
- **이어 쓰기** — 중단된 답변이 있으면 앞부분을 문맥으로 주고 이어질 내용만 요청합니다.
- **오류 분리** — 읽기 실패만 `StreamInterruptedError`로 바꾸고, 파싱·콜백 오류는 그대로 오류로 전달합니다.

---

## 4. 주요 기능

| 구분      | 기능                 | 설명                                                                                |
| --------- | -------------------- | ----------------------------------------------------------------------------------- |
| 질문·답변 | 실시간 스트리밍 답변 | POST NDJSON을 읽으며 토큰 단위로 표시, 중지·재생성 지원                             |
|           | 이어 쓰기            | 연결이 끊기거나 앱이 백그라운드로 가면 `interrupted`로 보존하고 복귀 시 이어서 생성 |
|           | 사진 첨부 질문       | 갤러리에서 최대 10장 선택해 첨부 (카메라·마이크 권한 없음)                          |
|           | 연령 모드            | 일반 / 어린이 / 청소년 눈높이에 맞춘 답변 지시문 적용                               |
|           | 프리셋 답변          | 교회 안내·목사님 소개 등 고정 질문은 서버 호출 없이 즉시 응답                       |
| 출처      | 출처 카드            | YouTube 강해는 시작 시각(`?t=`)을 포함한 링크로 열기                                |
|           | NotebookLM 연결      | 성경강해(구약·신약) 등 노트북 링크 제공                                             |
|           | 안전한 링크          | `http(s)`만 허용, 계정 정보가 포함된 URL 차단                                       |
| 표시      | 네이티브 마크다운    | 제목·목록·표·인용·코드·하이라이트·각주형 인용 번호를 HTML 없이 렌더링               |
|           | 글래스 UI            | `expo-glass-effect`, 그라디언트, 다크 테마, 접근성 라벨                             |
| 저장      | 기기 내 대화 이력    | `Documents/ozic-history`에 스냅샷 저장·복원·삭제, 손상/미지원 버전 감지             |
|           | 비공개 대화          | 저장하지 않는 대화 모드                                                             |
|           | 백업 제외            | iOS/Android 백업·기기 이전 대상에서 이력 폴더를 제외하는 Config Plugin              |
| 운영      | 클라이언트 오류 보고 | 세션당 횟수 제한·중복 제거 후 `/ozic/client-error`로 전송 (`__DEV__`에서는 비활성)  |
|           | AI 데이터 안내       | 첫 전송 시 데이터 전달 안내 모달                                                    |

---

## 5. 기술 스택

| 분류       | 사용 기술                                                                                                                          | 비고                                                        |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| 프레임워크 | Expo SDK `~58.1`, React Native `0.88.1`, React `19.3.0`                                                                            |                                                             |
| 언어       | TypeScript `~6.0` (strict)                                                                                                         | 경로 별칭 `@/*` → `src/*`                                   |
| 라우팅     | `expo-router` `~58.0`                                                                                                              | 파일 기반 라우팅, `scheme: ozic-ai`                         |
| 네트워크   | `expo/fetch`, `AbortController`, `TextDecoder`                                                                                     | 스트리밍 본문 읽기                                          |
| 저장소     | `expo-file-system`                                                                                                                 | 네이티브 `Documents`, 웹은 별도 구현(`localHistory.web.ts`) |
| UI · 효과  | `@expo/ui`, `expo-glass-effect`, `expo-linear-gradient`, `expo-symbols`, `react-native-reanimated`, `react-native-gesture-handler` |                                                             |
| 미디어     | `expo-image-picker`, `expo-image-manipulator`                                                                                      | 사진 첨부                                                   |
| 기타       | `expo-clipboard`, `expo-crypto`, `expo-linking`, `react-native-webview`, `react-native-web`                                        |                                                             |
| 품질       | ESLint 9 (`eslint-config-expo`), Prettier 3, `tsc --noEmit`                                                                        | `npm run check`                                             |
| 테스트     | Node 내장 test runner + `tsc` 컴파일 fixture                                                                                       | 네트워크·네이티브 모듈 미사용                               |
| CI/CD      | GitHub Actions, EAS Build / Submit                                                                                                 | 아래 [빌드 및 배포](#9-빌드-및-배포) 참고                   |

---

## 6. 폴더 구조

```text
ozic-ai/
├── src/
│   ├── app/                    # Expo Router 경로 (_layout.tsx, index.tsx)
│   ├── components/             # 공용 컴포넌트 (GlassButton)
│   ├── features/
│   │   ├── answer/             # 네이티브 마크다운 파서·렌더러, 출처 로고
│   │   ├── brand/              # 링 로고
│   │   ├── chat/
│   │   │   ├── ChatScreen.tsx  # 채팅 화면
│   │   │   ├── useChat.ts      # React 연결 (expo/fetch, AppState)
│   │   │   ├── session.ts      # 순수 TS 대화 상태 (요청 소유권·취소·재생성)
│   │   │   ├── stream.ts       # POST /ozic/chat + NDJSON 소비
│   │   │   ├── request.ts      # 요청 본문 구성·크기 제한
│   │   │   ├── protocol.ts     # 이벤트 검증·출처 링크 생성
│   │   │   ├── recovery/       # 대화 이력 저장소·스냅샷 스키마
│   │   │   └── content/        # 연령 모드, 프리셋 답변, 추천 질문
│   │   └── welcome/            # 시작 화면
│   ├── lib/
│   │   ├── config/             # env.ts — API 주소 검증
│   │   ├── errors/             # 오류 보고기
│   │   ├── http/               # ndjson.ts — 범용 NDJSON 소비기
│   │   ├── links/              # 외부 링크 열기
│   │   └── storage/            # 로컬 이력 저장 (native / web)
│   └── theme/                  # 색상 토큰
├── tests/                      # 스트림·상태·복구·콘텐츠·렌더링 테스트
├── plugins/
│   └── withLocalHistoryBackup.cjs   # 이력 폴더 백업 제외 Config Plugin
├── assets/                     # 아이콘·스플래시·출처 로고
├── AI_GUIDE/                   # 계획·결정·인계·원본 분석 문서
├── .github/workflows/ci.yml    # CI
├── app.config.ts               # Expo 앱 설정
├── eas.json                    # EAS 빌드·제출 프로필
└── package.json
```

---

## 7. 로컬 실행

### 사전 준비

- Node.js `>=22.13.0 <25` (`.nvmrc`: 24), npm
- iOS 시뮬레이터(Xcode) 또는 Android 에뮬레이터(Android Studio), 혹은 Expo SDK 58을 지원하는 Expo Go
- 모든 명령은 **저장소 루트**에서 실행합니다. 패키지 설치는 `npm ci`, Expo 패키지 추가는 `npx expo install <패키지>`를 사용합니다.

### 실행

```sh
npm ci
cp .env.example .env.local     # EXPO_PUBLIC_API_URL 설정
npm run start:go               # Expo Go 로 실행
```

| 명령                              | 용도                                                |
| --------------------------------- | --------------------------------------------------- |
| `npm run start:go`                | Expo Go로 개발 서버 실행                            |
| `npm start`                       | development build 대상으로 실행                     |
| `npm run ios` / `npm run android` | 설치된 개발 클라이언트로 시뮬레이터/에뮬레이터 실행 |
| `npm run start:go -- --ios`       | Expo Go + iOS 시뮬레이터                            |

### 환경 변수

| 변수                         | 설명                                     | 비고                                                                              |
| ---------------------------- | ---------------------------------------- | --------------------------------------------------------------------------------- |
| `EXPO_PUBLIC_API_URL`        | 기존 NestJS API base URL                 | **공개 값**. 서버 키 금지. 쿼리·계정 정보 없는 URL만 허용, 배포 빌드는 HTTPS 필수 |
| `OZIC_IOS_BUNDLE_IDENTIFIER` | iOS 번들 ID                              | 기본값 `kr.or.reformedchurch.ozicai`                                              |
| `OZIC_ANDROID_PACKAGE`       | Android 패키지명                         | 기본값 `kr.or.reformedchurch.ozicai`                                              |
| `OZIC_EAS_PROJECT_ID`        | EAS 프로젝트 ID                          |                                                                                   |
| `OZIC_APP_VARIANT`           | `development` / `preview` / `production` | production은 위 세 값이 없으면 설정 평가에서 실패                                 |

> 질문 화면은 API 설정 없이도 열리지만, 실제 전송에는 `EXPO_PUBLIC_API_URL`이 필요합니다. 값을 바꾼 뒤에는 Metro를 다시 시작하세요.
> 실제 기기의 `localhost`는 개발 머신이 아닙니다. Android 에뮬레이터는 보통 `10.0.2.2`, 실제 기기는 LAN 주소나 HTTPS 테스트 주소를 사용하세요.

---

## 8. 검사 및 테스트

```sh
npm run check         # typecheck + lint(--max-warnings=0) + prettier 검사
npm test              # 스트림 · 상태 · 복구 · 콘텐츠 · 답변 렌더링 fixture
npm run deps:check    # Expo SDK 호환 의존성 검사
npm run doctor        # expo-doctor
npm run export:check  # iOS · Android · Web 번들 export 검증
```

- `npm test`는 순수 TypeScript 그래프만 컴파일해 Node 내장 runner로 실행하며 **네트워크를 호출하지 않습니다.** 서버가 대화 내용을 외부 모니터링으로 보낼 수 있으므로 자동 검사는 mock/fixture만 사용합니다.
- 주요 테스트: `chat.test.cjs`(스트림·취소·`reset`·끊김), `recovery.test.cjs`, `history-store.test.cjs`, `content.test.cjs`, `client-error.test.cjs`, `tests/answer/*`(마크다운·렌더·채팅 통합)
- CI(GitHub Actions)는 PR과 `main` push마다 `npm ci → check → test → deps:check → export:check`를 실행합니다.

---

## 9. 빌드 및 배포

`eas.json`에 세 가지 EAS 빌드 프로필이 있습니다.

| 프로필        | 배포 방식 | 설명                                      |
| ------------- | --------- | ----------------------------------------- |
| `development` | internal  | development client 포함                   |
| `preview`     | internal  | 내부 테스트용                             |
| `production`  | store     | `autoIncrement`, 운영 API URL·식별자 주입 |

```sh
# 최초 네이티브 개발 클라이언트 (Xcode / Android SDK 필요)
npx expo run:ios
npx expo run:android

# EAS 빌드
npx eas-cli build --profile development --platform ios
npx eas-cli build --profile production --platform ios

# TestFlight 제출
npx eas-cli submit --profile production --platform ios
```

> 빌드·제출 명령은 Expo 계정 로그인과 서명 자격 증명이 필요합니다. TestFlight용 번들 ID·아이콘·스플래시는 설정에 반영돼 있지만, **원격 서명 빌드·스토어 배포·실제 기기 전체 검증은 아직 수행하지 않았습니다.** 자세한 절차와 체크리스트는 [`AI_GUIDE/RELEASE.md`](AI_GUIDE/RELEASE.md), [`AI_GUIDE/HANDOFF.md`](AI_GUIDE/HANDOFF.md)를 참고하세요.

---

## 10. 설계 원칙과 현재 한계

**설계 원칙**

- 원본 웹의 **프롬프트·RAG·교리 문구를 재설계하지 않고** 기능을 그대로 이식합니다.
- 브라우저 UI를 복사하지 않고 `window`, DOM, CSS, Web Speech, `sessionStorage` 의존을 네이티브 방식으로 대체합니다.
- 서버 비밀(Gemini·DB·Discord 등)은 서버에만 두고 `EXPO_PUBLIC_*`에는 공개 가능한 값만 둡니다.
- 공개 채팅에 로그인을 임의로 필수화하지 않습니다.

**현재 한계**

- 전체 웹 기능 이식은 진행 중입니다. 음성 입력, 답변 신고, 로그인, 웹과의 대화 동기화는 아직 구현되지 않았습니다.
- 앱의 버튼 제한만으로 서버 사용량 제한이 구현됐다고 보지 않습니다. 사용자별 한도·동시성 제어는 서버 영역입니다.
- 서버는 설정에 따라 질문·답변을 외부 로그로 전송할 수 있어 첫 전송 시 안내를 표시합니다.
- 양 플랫폼의 실제 기기·서명 빌드·스토어 검증 결과는 `AI_GUIDE` 문서에 별도로 기록합니다.

---

## 11. AI_GUIDE 문서

이 저장소는 사람과 AI 에이전트가 함께 작업하도록 계획·결정 기록을 `AI_GUIDE/`에 둡니다. 작업 규칙의 단일 원본은 [`AGENTS.md`](AGENTS.md)입니다.

| 문서                                                                     | 내용                                                                       |
| ------------------------------------------------------------------------ | -------------------------------------------------------------------------- |
| [AI_GUIDE/README.md](AI_GUIDE/README.md)                                 | 가이드 목차                                                                |
| [AI_GUIDE/ARCHITECTURE.md](AI_GUIDE/ARCHITECTURE.md)                     | 앱 구조·개발 환경·서버와의 책임 분리                                       |
| [AI_GUIDE/SOURCE_MAP.md](AI_GUIDE/SOURCE_MAP.md)                         | 원본 코드·API 분석                                                         |
| [AI_GUIDE/MIGRATION.md](AI_GUIDE/MIGRATION.md)                           | 이식 주의사항과 기능 동등성                                                |
| [AI_GUIDE/DECISIONS.md](AI_GUIDE/DECISIONS.md)                           | 확정·미결 결정 사항                                                        |
| [AI_GUIDE/PLAN.md](AI_GUIDE/PLAN.md) · [HANDOFF.md](AI_GUIDE/HANDOFF.md) | 공용 계획 · 인계                                                           |
| [AI_GUIDE/RELEASE.md](AI_GUIDE/RELEASE.md)                               | 출시 준비 목록                                                             |
| [AI_GUIDE/tasks/](AI_GUIDE/tasks)                                        | 작업별 계획·검증 기록 (예: [P1-streaming](AI_GUIDE/tasks/P1-streaming.md)) |
