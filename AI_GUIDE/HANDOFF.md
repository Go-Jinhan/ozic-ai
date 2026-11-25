# 현재 상태와 인계

갱신: 2026-10-16 · 담당: Codex · 현재: P3 답변 표시 반영 완료, 다음 세션의 저장·백그라운드 답변·알림 계획 저장

## 새 세션 시작

사용자는 현재 앱이 거의 잘 동작한다고 보고했고, 앱 전환 중에도 답변 생성이 계속되고 완료 시 푸시 알림을 받는 흐름을 제안했다. 이어서 **이번에는 현황·계획을 문서로 저장하고 구현은 새 세션에서 시작**하도록 요청했다(D-015). 이번 작업은 문서만 수정했다.

1. 기본 폴더 `/Users/jinhanbae/develop/app-ozic-ai`의 Git 상태·브랜치와 `AGENTS.md`부터 확인한다. 문서 정리의 기준 main은 `8fef97b`이며 기존 `tsconfig.json` 미커밋 변경이 있다. 이를 되돌리거나 새 작업에 섞지 않는다.
2. [공용 계획](PLAN.md), [결정 기록](DECISIONS.md), [협업 배정](COLLABORATION.md), [후속 상세 계획](tasks/P3-background-recovery.md)을 읽는다. P1/P2와 P3 렌더러는 이미 main에 통합되어 있다.
3. 다음 작업 ID·범위를 등록한다. 우선 기존 Expo 권장 패치 불일치 정리와 저장/복구 계약을 준비한다. 기기 보관·삭제 정책 등 착수 단계의 필수 결정만 확인한다. 미결 답변과 무관한 조사·mock 준비는 진행할 수 있다.
4. 대화 저장/복구 → 기존 서버의 독립 생성 작업·조회/취소 → 앱 복귀 연결 → 개발 빌드·완료 알림 순서로 진행한다. 서버 기능은 원본 저장소의 별도 작업이며 현재 앱 작업에서 원본을 수정하지 않는다.
5. 개발 앱 변경은 검증 후 main·기존 Expo 개발 서버에 바로 반영한다(D-014). Expo Go에서 가능한 화면/저장 확인과 개발 빌드가 필요한 푸시 검증을 구분한다. 상세 계획에 공식 문서 근거와 수용 기준을 적었다.

새 세션 요청 예시:

> AI_GUIDE/HANDOFF.md와 AI_GUIDE/tasks/P3-background-recovery.md를 읽고 다음 작업을 시작해 줘. 이미 완료된 기능과 기존 변경을 보존하고, 후속 계획의 첫 단계부터 진행해 줘.

## 지금 가능한 것

- P3: 일반 AI 답변의 제목·굵게·목록·표·인용과 본문 출처 번호 링크. 표 가로 스크롤과 번호별 기존 출처 URL/YouTube 시작 시각 연결. P2 교회 특수 카드는 기존 분기 유지.
- P2: 5개 연령 모드 선택, 연령별 추천 질문 6개 순환·선택, 일반 모드의 교회 안내 6종 즉시 표시.
- 원본 프롬프트·질문·교리 문구 보존. 다른 연령에서는 현재 질문에만 해당 지침을 붙여 AI 전송, 이전 질문 표시와 문맥에는 지침 미포함.
- 교회 안내의 제목·강조·목록·내부 웹 링크, 5개 온라인 채널 카드, 목사 경력·저서·논문 펼침/탭 제공.
- 첫 정적 안내에는 전송 동의창 없이 표시하며, 첫 서버 전송에는 기존 안내를 유지.

- 준비 화면을 질문 입력창과 전송 버튼이 있는 채팅 화면으로 교체.
- expo/fetch 기반 POST /ozic/chat NDJSON 소비, 점진 답변·출처 카드·NotebookLM 링크.
- 중지·새 대화, AppState 이탈 시 중단, 정상 완료/취소/중단/오류 구분.
- 완료된 대화만 다음 질문의 문맥에 포함. 이전 요청의 늦은 이벤트 차단.
- 대화는 메모리에만 보관한다. 새 대화·앱 재시작 후 복원을 제공하지 않는다.
- 첫 질문 전송 시 기존 서버·외부 AI 전달/운영 로그 가능성 안내와 동의.

대화 영구 저장·재실행 복구·백그라운드 생성 지속·완료 알림은 **아직 구현하지 않았다**. 질문 편집·재생성·이어쓰기·답변 복사 등 P3 전체 대화 기능도 남아 있다. 현재 AppState 이탈 시 중단하는 코드는 그대로다.

## 실행과 연결

`npm run start:go -- --ios`로 iPhone 시뮬레이터를 함께 연다. 이미 Expo가 실행 중이면 해당 터미널에서 i를 누른다.

실제 전송에는 루트 `.env.local`의 `EXPO_PUBLIC_API_URL`을 설정한다. 기존 웹 기본 주소 `https://hmchurch-be.up.railway.app`를 로컬 개발 설정에 적용했다. 앱 소스에는 운영 fallback이 없고 환경 파일은 커밋하지 않는다. 사용자 제공 테스트 주소가 도착하면 해당 값으로 변경한다.

직접 실서버 시험 질문 전송 범위는 사용자 답변 대기다. 서버 코드상 질문/답변/IP를 Discord로 전송할 수 있어 자동 검사는 mock/fixture만 사용한다. 개발 주소 적용을 실제 배포·로그 설정 확인이나 실서버 검증 완료로 간주하지 않는다.

## P2 구현·검증 근거

- 작업: [P2-content](tasks/P2-content.md), 브랜치 `feat/p2-content`, worktree `.worktrees/p2-content`, 기준 `bdc22c4`, 구현 커밋 `f9ca1d4`, [PR #4](https://github.com/Go-Jinhan/ozic-ai/pull/4) 통합 완료(`93972c1`).
- 사용자가 Expo Go 설치 후 정상 동작을 보고해 다음 단계 진행. 기종·OS·검증 항목은 특정되지 않아 P1 상세 양 플랫폼 검증을 모두 완료 처리하지 않음.
- `npm test` 23개 통과: 기존 15개 + 원본 8개 데이터 export 지문 비교, 모드별 전송·프리셋·문맥·입력 한도·순환·카드·링크 8개 회귀 검사.
- `npm run check` 및 iOS/Android export 통과. 의존성/lockfile·원본 웹/서버 변경 없음.
- iPhone 17 Pro / iOS 26.2 시뮬레이터 Expo Go에서 새 추천 질문·연령 선택 버튼·입력창 표시 확인(`/tmp/ozic-p2-ios.png`, 임시 로컬 근거).
- P2의 실제 기기 터치·모달 선택·출처 복귀·Android 런타임·서명 빌드는 미검증. 실서버 자동 요청 없음.
- 보조 웹 UI 시험은 앱 설정의 네이티브 플랫폼 범위에서 UI를 로드하지 못해 통과 근거로 사용하지 않음.

## P1 구현·검증 근거

- 작업: [P1-streaming](tasks/P1-streaming.md), 브랜치 `feat/p1-chat`, 기준 `94d8cde`.
- 원본 frontend `8314e769` / backend `351f7923` 재확인. 원본 서버·DB·웹 변경 없음.
- 요청·이벤트·출처 시간 링크와 NotebookLM ID/URL/문구 데이터 이식.
- `npm test`: 실제 순수 구현을 임시 디렉터리에 컴파일해 Node 내장 runner로 15개 fixture 통과. 외부 API/네이티브 모듈 불필요.
- 타입·ESLint·Prettier 검사, iOS/Android JS·자산 export 통과.
- iPhone 17 Pro / iOS 26.2 시뮬레이터, Expo Go에서 입력창·전송 버튼 표시를 스크린샷으로 확인.
- 실제 서버 답변 수신·키보드 상호작용·잠금/복귀·Android 런타임·실제 기기·서명 빌드는 미검증. P1 전체 완료로 기록하지 않음.
- PR CI에 `npm test`를 추가. 원격 통합/CI는 해당 브랜치 PR에서 확인.

## 아직 필요한 것

1. 기존 온라인 `deps:check` 실패 해소. 당시 권장 패치: `@expo/ui` 57.0.24→57.0.25, `expo` 57.0.29→57.0.30, `expo-router` 57.0.27→57.0.28. 다음 작업에서 현재 호환 목록을 다시 확인한다.
2. [P3-background-recovery](tasks/P3-background-recovery.md)의 저장 정책·계약·앱 구현 및 기존 서버 별도 작업. 알림은 서버 결과 저장 뒤 발송하고, 알림이 없어도 복귀 시 결과를 조회하도록 계획했다.
3. 양 플랫폼의 스트리밍·중지·EOF/오프라인·잠금/복귀·키보드·모드/질문·프리셋·출처 링크 실제 동작 검증. 실서버 호출은 별도로 범위를 정한다.
4. P3 마크다운·표·본문 출처 링크의 실기기 터치·큰 글자·스크린리더·스크롤 확인. [사용자 체크리스트](tasks/P3-answer-integration.md#사용자-확인-체크리스트). 사용자 정상 동작 보고를 개별 항목 전체 통과로 확대하지 않는다.
5. 나머지 P3 편집/재생성/이어쓰기/복사·오류 폴백 동등성, P4 음성·신고·설정·접근성·필요 시 로그인. 기기 간 동기화는 요구 확정 후 별도 계획한다.
6. 서버 로깅/보관·AI 공유 안내, 신고 접수·한도·비용·스토어 정책/계정·실제 서명 빌드/출시 검증. 푸시용 개발 빌드 준비는 앞당기되 출시 완료와 구분한다.

## 기존 준비와 작업 보존

D-011에 따라 루트 단일 Expo RN 앱이며 기존 NestJS API·DB를 공유한다. P0-rn-only는 [PR #2](https://github.com/Go-Jinhan/ozic-ai/pull/2)로 통합됐다. 비공개 [Go-Jinhan/ozic-ai](https://github.com/Go-Jinhan/ozic-ai), CI·AI 협업 규칙·EAS 프로필 초안이 있다.

main에 기존 `tsconfig.json` 미커밋 변경이 있다(Expo 시작 시 include/포맷 갱신과 동일). 이번 문서 작업에서도 보존했으며 이후 작업에 섞지 않는다. 다른 에이전트의 변경을 일괄 되돌리지 않는다.

과거 검사에서 audit 28개(high 18, moderate 10)와 ESLint 9 지원 종료 경고가 기록됐다. 이번 문서 작업에서 재검사한 수치는 아니다. 의존성 추가/업그레이드·강제 audit fix를 하지 않았으며 향후 공식 패치·SDK 호환성을 함께 재평가한다.

## 개발 반영 방식과 최근 검증

기본 폴더에서 기존 8081 서버를 재사용한다. 실행 중이 아니라면 `npm run start:go`로 시작한다. P3는 PR #5(`5e6730c`)로 통합했고 당시 iOS·Android live bundle에 새 렌더러/연결 코드 포함 및 연결 클라이언트 2개에 reload 전송·Metro 수락을 확인했다. 다음 세션의 서버 실행 여부는 다시 확인한다. 입력창 위 `📖 일반 모드 ▾`와 추천 질문·교회 안내는 P2, 새 AI 답변의 서식·본문 출처 번호는 P3 확인 지점이다. 별도 8082/worktree 연결을 사용자에게 요구하지 않는다.

D-014: 사용자는 개발 단계의 즉시 반영을 승인했다. 앞으로 구현·검증을 마치면 기본 main에 통합하고 기존 Expo Go에 반영한다. PR 승인이나 별도 작업 폴더 실행을 사용자에게 넘기지 않는다. 기존 미커밋 변경을 보존하며 서버·DB/스토어 배포는 별도 범위다.

P3 저장 기능 전에 앱 종료 후 유지·보관 기간·삭제·복원 정책을 결정한다. [P3-answer-integration](tasks/P3-answer-integration.md)에 반영 결과와 사용자 체크리스트를 기록했다. 기본 main에서 `npm test` 41개, `npm run check`, 양 플랫폼 export 재통과. 2026-10-16 사용자가 “일단 다 잘 나오는 거 같아 확인했어”라고 정상 표시를 보고했다. 기종·OS·개별 동작은 특정되지 않아 양 플랫폼 상세 검증은 별도로 유지한다.

기존 의존성 확인: 온라인 `deps:check`는 Expo 권장 패치 3개 때문에 CI에서 실패했고 변경 전 main에서도 재현됐다. 패키지·lockfile·CI 설정은 보존했다. 설치·정적 검사·41개 테스트는 CI에서도 통과했으며, CI export는 앞 단계 실패로 미실행, 로컬 양 플랫폼 export는 통과했다. 패치 업데이트는 별도 범위다.

위 앱 검사 결과는 P3 통합 당시 근거다. 이번에는 문서만 변경하여 문서 포맷·내부 링크·diff만 검사하며 앱 테스트·번들·실기기·서명 빌드를 재실행하지 않는다. 문서 검사 결과는 [PLAN-next-session](tasks/PLAN-next-session.md)에 기록한다.

## TestFlight 1차 준비 (2026-11-26)

작업 기록: [REL-testflight-prep](tasks/REL-testflight-prep.md). 로고·아이콘·스플래시, 번들 ID `kr.or.reformedchurch.ozicai`, iOS 암호화 플래그·사진 권한 문구, eas.json production env/submit 자리를 반영했다. 테스트·타입·export는 통과, doctor는 기존 패치 불일치 1건만 실패. 서명 빌드·업로드·실기기 확인은 하지 않았다.

사용자가 할 일(순서대로, 루트에서 실행):

1. `npx eas-cli login`
2. `npx eas-cli init` — 프로젝트 ID가 발급된다. `eas.json`의 `build.production.env`에 `"OZIC_EAS_PROJECT_ID": "<발급된 ID>"`를 추가한다(없으면 프로덕션 설정 가드가 실패). 이 ID는 비밀이 아니다.
3. Apple Developer 계정에서 App Store Connect에 앱 레코드 생성(번들 ID 동일). 인증서·프로비저닝은 EAS가 안내에 따라 관리한다.
4. `npx eas-cli build -p ios --profile production`
5. `npx eas-cli submit -p ios --profile production` — `eas.json`의 `submit.production.ios`에 `ascAppId` 등을 채우거나 프롬프트로 입력. Apple ID·앱 암호·API 키를 파일에 커밋하지 않는다.
6. App Store Connect > TestFlight에서 테스터 추가, 수출 규정·개인정보(AI 데이터 전송 안내) 항목 확인.
