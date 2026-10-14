# 원본 코드 조사

조사일: 2026-10-15. 원본 루트 기본값: `../hmchurch`. 다른 PC에서는 실제 checkout 경로로 바꿔 참조한다. 아래 내용은 로컬 소스 조사 결과이며 운영 배포 버전이나 화면 동작을 직접 검증한 결과는 아니다.

## 조사 기준

| 원본              | 브랜치·커밋                                                    | 상태                                           |
| ----------------- | -------------------------------------------------------------- | ---------------------------------------------- |
| `frontend`        | `dev` · `8314e76930c5786f170a425fb3ee5407fb5da563`             | 추적 파일 미커밋 변경 없음                     |
| `backend`         | `dev` · `351f7923a35c8eaf0010b612d888acf2ce6b3683`             | 인증·모니터링 등 미커밋 변경 존재. 그대로 보존 |
| `ozic-cache-prod` | `perf/ozic-cache` · `a770ba9eb998f50c342249a1457a379d31910124` | 별도 서버 작업 폴더. 배포 여부 미확인          |

`hmchurch/AI_GUIDE/ozic-agent-feature-plan.md`는 과거 계획이다. 현재 코드는 입력 길이, 이벤트, 저장·복구, 연령 모드 등이 확장되어 있으므로 최신 코드가 우선한다. 과거 문서의 main 배포 금지 등 원본 작업 지침을 새 저장소 초기화 규칙으로 잘못 가져오지 않는다.

## 기술·책임 경계

- 웹: Next.js 16, React 19, Tailwind, Framer Motion, DOM 기반 UI.
- 서버: NestJS, Prisma/PostgreSQL·pgvector, Gemini, 검색·RAG·재시도·캐시·모니터링.
- 앱: React Native 화면·대화 상태·스트림 소비·기기 저장·외부 링크·음성 입력.
- 서버 로직, 임베딩 코퍼스, DB, 모델 키를 앱에 복사하지 않는다.
- `/ozic` 페이지 및 채팅 API 경로에는 현재 코드상 로그인 요구가 없다. 교회 사이트의 OAuth를 앱 채팅에 임의로 추가하지 않는다.

## 기능과 파일

경로는 `frontend/` 기준이다. 아래 기능의 실제 네이티브 동등성은 아직 검증 전이다.

| 기능                               | 원본 경로                                                                                                                                   | 이식 방향                                                     |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| 진입 화면                          | `src/app/ozic/page.tsx`                                                                                                                     | Expo Router 경로와 네이티브 화면                              |
| 전송·중단·새 대화·복구·수정·재생성 | `src/components/ozic/OzicChat.tsx`                                                                                                          | 상태/네트워크/렌더링 책임 분리, 기존 흐름 보존                |
| 스트림·요청 정리·세션·출처 링크    | `src/lib/ozicApi.ts`                                                                                                                        | 순수 로직 보존, 전송·저장만 네이티브 어댑터                   |
| 입력·한글 조합·음성·키보드         | `src/components/ozic/ChatInput.tsx`, `src/hooks/useSpeechRecognition.ts`                                                                    | TextInput·기기 키보드·네이티브 STT 검증                       |
| 연령 모드                          | `src/lib/ozicAgeTiers.ts`, `src/components/ozic/ChatInputMenu.tsx`                                                                          | 5개 모드와 promptInstruction 그대로 이식                      |
| 신학 예시 질문                     | `src/data/ozic/theologyQuestions.ts`, `src/components/ozic/TheologyQuestions.tsx`                                                           | 연령별 질문과 순환·선택 동작 보존                             |
| 정적 교회 안내                     | `src/lib/presetAnswers.ts`                                                                                                                  | 일반 모드에서만 프리셋 사용하는 분기 보존                     |
| 마크다운·표·인용·복사·질문 편집    | `src/components/ozic/MessageBubble.tsx`                                                                                                     | 네이티브 렌더러, 인용 번호와 출처 매핑 유지                   |
| 출처 카드·타임스탬프               | `src/components/ozic/SourceCards.tsx`                                                                                                       | 네이티브 카드와 Linking                                       |
| NotebookLM 추천·폴백               | `src/lib/geminiNotebooksData.ts`, `NotebookCard.tsx`, `ErrorFallback.tsx`                                                                   | 데이터·분류 함수 재사용, 6개 노트북 외부 연결                 |
| 온라인 채널·목사 소개              | `OnlineChannelCards.tsx`, `PastorProfileDetail.tsx`, `src/data/churchLinks.ts`, `src/data/pastorBooks.ts`, `src/components/ChannelIcon.tsx` | 렌더링 전용 부분과 정적 데이터 분리                           |
| AI 주의사항                        | `src/components/ozic/AiNoticeModal.tsx`                                                                                                     | 네이티브 Modal, 기존 문구 변경은 결정 기록                    |
| 테마                               | `src/app/globals.css`, `src/hooks/useTheme.ts`                                                                                              | 실제 색상 기준 토큰·시스템 테마, CSS 이름만 보고 색 추정 금지 |

표에서 파일명만 적힌 컴포넌트는 `src/components/ozic/`에 있다. `presetAnswers` → `theologyQuestions` → `ozicAgeTiers`, `MessageBubble` → 카드·목사 소개·채널 데이터의 의존성까지 함께 살핀다. 전체 교회 사이트를 통째로 복사할 필요는 없다.

## API 계약

근거: `frontend/src/lib/ozicApi.ts`, `backend/src/ozic/ozic.controller.ts`, `ozic.types.ts`, `ozic.service.ts`, `backend/src/main.ts`.

- `POST /ozic/chat`, `Content-Type: application/json`.
- 요청: `{ messages: [{ role: 'user' | 'model', content: string }], sessionId?: string }`.
- 웹은 같은 sessionId를 `x-session-id` 헤더에도 전송한다.
- 응답: `application/x-ndjson; charset=utf-8`. SSE/EventSource가 아니다.
- 기본 이벤트: `sources` → `delta` 반복 → `notebook` → `done`. 재생성 시 `reset`, 실패 시 `error`가 올 수 있다. 모든 경로에 sources/notebook이 있다고 가정하지 않는다.
- `sources.items`: `title`, `source`, `url`, `category`, `startTime`, `endTime`, `similarity`.
- `notebook`: `id`와 `ids`. 구버전 서버는 `id`만 보낼 수 있으므로 웹의 `ids ?? [id]` 호환성을 유지한다.
- `reset`: 화면에 표시한 답변과 아직 표시하지 않은 delta 큐를 모두 비운다.
- 오류: HTTP 오류와 200 응답 안의 `error` 이벤트를 둘 다 처리한다. controller는 `RATE_LIMIT_EXCEEDED`/`INTERNAL_ERROR` code를 보낼 수 있다.
- `POST /ozic/search`는 개발 검색 검증용이며 앱의 사용자 기능으로 노출하지 않는다.

| 제한                      | 현재 코드                                                             |
| ------------------------- | --------------------------------------------------------------------- |
| 입력 UI                   | 10,000자                                                              |
| 웹이 전송하는 최근 메시지 | 최대 10개                                                             |
| 서버 검증                 | 비어 있지 않은 messages ≤20개, 각 content ≤20,000자, 마지막 role=user |
| 서버 대화 문맥            | 최근 6개 기준                                                         |
| JSON body                 | 3 MiB, 웹은 약 90%에서 오래된 이력을 줄임                             |

연령 프롬프트를 붙인 **실제 요청 문자열**로 제한을 확인한다. `user`/`model`을 임의로 `assistant`로 바꾸지 않는다. 입력 제한과 UTF-8 바이트 제한은 다르다.

## 저장·복구·렌더링

- 세션 ID: `localStorage.OZIC_SESSION_ID`. 새 대화에서 교체한다.
- 대화와 진행 플래그: `sessionStorage.OZIC_CHAT_TURNS`, `OZIC_CHAT_IS_STREAMING`.
- 새로고침 후 중단 답변 이어쓰기/프리셋 복구 로직이 있다. 앱의 종료·백그라운드·재실행은 브라우저 새로고침과 다르므로 저장 수명과 자동 재요청 정책을 결정해야 한다.
- 델타를 큐에 쌓아 프레임당 표시하고, 바닥 근처에서만 자동 스크롤한다.
- 일부 답변이 있으면 오류가 전체 내용을 덮지 않도록 보존하는 분기가 있다. 출처/노트북 상속과 신학·비신학 질문 분류도 보존 대상이다.

## 서버 주소·운영 확인

웹 소스 `src/lib/api.ts`에 개발 주소 `http://localhost:8282`, 운영 기본값 `https://hmchurch-be.up.railway.app`가 있다. 실제 운영 환경변수나 배포 연결을 확인한 것은 아니다. 앱은 `EXPO_PUBLIC_API_URL`을 명시하도록 하고 운영 fallback을 넣지 않았다.

현재 controller는 대화 후 `reportOzicChat`을 호출한다. 서버 설정에 따라 질문·답변·세션·IP·기기 정보가 Discord로 전송될 수 있다. 앱 개인정보 안내와 운영자가 원하는 로깅 정책을 실제 배포 기준으로 확인해야 한다. 초기 준비에서는 실서버 POST를 호출하지 않았다.
