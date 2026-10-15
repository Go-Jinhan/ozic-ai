# P3-answer-renderer — 독립 네이티브 마크다운 답변 렌더러

- 상태: 독립 구현·로컬 검증 완료. 2026-10-16 [채팅·Expo 통합](P3-answer-integration.md)도 PR #5로 main·기존 Expo Go에 반영 완료. 아래는 독립 구현 당시의 기록이다.
- 담당: Codex (P3 답변 렌더러)
- 브랜치 / worktree: `feat/p3-answer-renderer` / `/Users/jinhanbae/develop/app-ozic-ai-p3-answer`
- 기준 커밋: `bdc22c4` (P1 PR #3 통합)
- 조정 담당의 배정 확인: 2026-10-15 사용자 지시로 P3와 아래 범위를 배정받음. 공용 배정표 갱신은 조정 담당에게 인계한다.
- 소유 파일·디렉터리: `src/features/answer/`, `tests/answer/`, `AI_GUIDE/tasks/P3-answer-renderer.md`
- 참조 원본 / 커밋: `hmchurch/frontend/src/components/ozic/MessageBubble.tsx` / `8314e76930c5786f170a425fb3ee5407fb5da563` (읽기 전용)
- 선행 작업: P1 계약·테마를 확인. P2 구현과 무관하게 개발하며 채팅 화면 연결은 통합 담당 소유.

## 목표와 범위 밖

제목·굵게·목록과 하위 설명·표·인용문·출처 번호를 React Native `Text`/`View`/`ScrollView`로 표시한다. 스트리밍 중 미완성 문법도 본문을 잃지 않고 표시한다. 출처 번호는 원본처럼 1부터 시작하며 원래 sources 배열의 위치를 유지한다.

`src/features/chat/`, 교회 안내 특수 카드, 공용 계획·설정·테마·lockfile, 원본 웹·서버는 수정하지 않는다. 채팅 연결·전송 상태·저장·복사·애니메이션·실서버 호출은 이번 범위 밖이다. 새 패키지를 추가하지 않는다.

## 구현 계획

1. 원본 `renderInline`/`renderMarkdown`/인용 번호 동작과 기존 네이티브 테마를 읽기 참조한다.
2. `markdown.ts`에 순수 파서와 문서 타입을 두고 `AnswerMarkdown.tsx`에서 네이티브 요소로 표시한다. `index.ts`로 통합 API를 제공한다.
3. 렌더러는 `content`, `sources`, `onSourcePress(sourceNumber)`, `onLinkPress(url)`를 받는다. 플랫폼 I/O는 수행하지 않는다. 통합 담당이 기존 `buildSourceLink`/링크 오류 처리를 연결한다. 미등록 출처나 잘못된 URL은 번호/본문만 보존한다.
4. 제목(`#`~`####`, 목록 앞 제목 정규화), `**굵게**`, `OZic`, 불릿/번호 목록·하위 설명, 인용문, 표 정렬, 구분선, 인라인 코드·줄바꿈·일반 HTTP(S) 링크를 지원한다. 교회 카드 토큰/이미지는 텍스트를 보존하며 P2로 인계한다.
5. 표는 가로 스크롤과 줄바꿈으로 표시하며 텍스트 크기 접근성 설정을 유지한다. 다중 출처는 웹의 호버 생략 표시 대신 각 번호를 터치할 수 있게 표시한다.
6. 전용 runner와 mock/fixture를 `tests/answer/`에 추가한다. 공용 test runner 변경은 통합 담당에게 인계한다.

## 완료 기준·검증 계획

- fixture: 한국어·이모지, 모든 지원 서식, 목록 전환/빈 줄/하위 설명, 표 정렬·이스케이프된 파이프, 단일/다중/범위 밖 출처, 안전하지 않은 URL, 미완성 문법의 모든 스트리밍 접두사와 빈 문자열 reset.
- 컴포넌트 검증: React와 네이티브 mock으로 실제 렌더 함수를 실행해 제목·표 스크롤·링크 접근성과 콜백 번호를 확인한다. 네이티브 런타임 검증과 구분한다.
- `node tests/answer/run.mjs`, 기존 `npm test`, `npm run check`를 실행한다.
- 루트에서 Expo iOS/Android 번들을 검사한다. 앱에 미연결된 렌더러를 포함하는 전용 fixture 진입점으로 별도 번들도 검사한다.
- 실제 기기·서명 빌드·스토어 검증을 수행하지 않았다면 명시한다.

## 계획 변경 이력

| 날짜       | 변경·이유                                                                                  | 영향받는 파일/작업                                | 결정 ID    |
| ---------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------- | ---------- |
| 2026-10-15 | 사용자 배정에 따라 독립 렌더러와 테스트만 착수. 공용 배정표·채팅 통합은 조정 담당에게 인계 | P3 전용 범위, P2 충돌 없음                        | D-011 유지 |
| 2026-10-16 | 사용자 즉시 반영 요청으로 별도 통합 작업 승인. 아래 독립 구현 당시 인계 기록은 보존        | [P3-answer-integration](P3-answer-integration.md) | D-014      |

## 결과와 인계

- 변경 사항: `markdown.ts` 순수 파서, `AnswerMarkdown.tsx` 네이티브 렌더러, `index.ts` 공개 컴포넌트·props·출처 타입. `tests/answer/`에는 fixture·파서/React 렌더 테스트·전용 runner·플랫폼 번들 진입점만 추가했다.
- 커밋: `feat/p3-answer-renderer`에서 문서(`docs: P3 렌더러 작업 계획과 통합 인계 기록`) → 구현(`feat(answer): 독립 마크다운 답변 렌더러 구현`) → 전용 검증(`test(answer): 마크다운과 출처 링크 fixture 검증`) 순서로 인계. 원격 push/PR/병합은 수행하지 않는다.
- 패키지 추가 없음. `npm ci --no-audit --no-fund`로 기존 lockfile 설치만 수행했다. `src/features/chat/`, 공용 문서·설정·lockfile의 diff 없음. main의 기존 `AI_GUIDE/COLLABORATION.md`, `tsconfig.json` 변경을 보존했다.
- 실제 기기·시뮬레이터 런타임·서명 빌드·스토어 검증: 미실행. 번들 및 네이티브 mock 검증을 기기 동작 검증으로 간주하지 않는다.
- 실서버 호출: 없음. `.env`/사용자 대화/서버 비밀 복사 없음. 모든 자동 테스트는 로컬 fixture와 네이티브 host mock 사용.

### 실행한 검증 (2026-10-15)

| 명령                                            | 결과                                                                                                                                                               |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `node tests/answer/run.mjs`                     | 15/15 통과. 순수 파서 10개, 실제 React 컴포넌트+네이티브 host mock 5개. fixture의 모든 문자열 접두사를 파싱·렌더링하고 출처 콜백·잘못된 URL·빈 본문·긴 본문을 검증 |
| `npm test`                                      | 기존 15/15 회귀 테스트 통과. 출처 URL의 YouTube 시작 시간·쿼리·fragment 보존 검사 포함                                                                             |
| `npm run check`                                 | TypeScript strict·ESLint·Prettier 통과                                                                                                                             |
| `CI=1 EXPO_NO_TELEMETRY=1 npm run export:check` | 기존 앱 iOS 1,062개 / Android 1,250개 모듈 export 통과                                                                                                             |
| 아래 fixture 번들 명령                          | P3 포함 iOS 583개 / Android 581개 모듈 통과. 양쪽 소스맵에 `answer/index.ts`, `AnswerMarkdown.tsx`, `markdown.ts` 포함 확인                                        |
| `git diff --check` 및 범위 점검                 | 공백 오류 없음. P3 소유 경로만 변경                                                                                                                                |

루트에서 각 플랫폼에 대해 실행한 fixture 번들 명령:

```sh
CI=1 EXPO_NO_TELEMETRY=1 npx expo export:embed --entry-file tests/answer/bundle-entry.tsx --platform ios --dev false --max-workers 2 --bundle-output dist/answer-fixture/ios.js --sourcemap-output dist/answer-fixture/ios.js.map --assets-dest dist/answer-fixture/ios-assets
CI=1 EXPO_NO_TELEMETRY=1 npx expo export:embed --entry-file tests/answer/bundle-entry.tsx --platform android --dev false --max-workers 2 --bundle-output dist/answer-fixture/android.js --sourcemap-output dist/answer-fixture/android.js.map --assets-dest dist/answer-fixture/android-assets
```

`dist/`는 기존 ignore 대상이며 검증 산출물은 커밋하지 않는다. export 중 `NO_COLOR`/`FORCE_COLOR` 경고가 있었으나 실패는 없었다.

### 통합 담당 연결 계약

```tsx
import { AnswerMarkdown } from '@/features/answer';

// 기존 일반 답변 본문 자리에 연결하는 예시. 이 작업에서는 ChatScreen을 수정하지 않았다.
<AnswerMarkdown
  content={turn.answer}
  sources={turn.sources}
  palette={palette}
  onSourcePress={(number) =>
    openSource(() => buildSourceLink(turn.sources[number - 1]))
  }
  onLinkPress={(url) => openSource(() => safeExternalUrl(url))}
/>;
```

- `sources`는 기존 `OzicSource[]`를 그대로 전달한다. 필터·정렬·중복 제거 없이 원래 번호를 유지한다. `onSourcePress`는 **1부터 시작하는 번호**를 전달한다. 타임스탬프 생성과 `Linking`/오류 알림은 기존 통합 계층에서 처리한다.
- `onSourcePress`/`onLinkPress`를 생략하면 눌러도 동작하지 않는 링크 UI를 만들지 않는다. 없는 출처·범위 밖 번호·안전하지 않은 출처 URL은 번호 텍스트를 유지하며 콜백이 없다. 렌더링만으로 URL을 열거나 네트워크를 호출하지 않는다.
- `content`에는 누적된 현재 답변을 전달한다. `reset`은 빈 문자열로 갱신하면 된다. 대기 문구, 전송 상태, 완료/중단 저장 판단은 기존 채팅 계층에서 유지한다.
- 원본의 목록·제목 정규화, 목록의 빈 줄 없는 하위 설명, 1부터 다시 매기는 순서 목록, `<br/>`, 인라인 코드 표시를 유지한다. 추가로 혼합 하위 목록과 표 셀의 이스케이프된/코드 내부 파이프를 보존한다.
- 표 셀 너비는 180pt이며 세로 높이는 본문·글자 크기에 맞춰 늘어난다. 모든 열은 가로 스크롤로 접근한다. 텍스트 최대 줄 수나 글자 크기 확대 제한을 설정하지 않았다.
- 웹 호버 툴팁·다중 출처 생략 배지는 각 번호를 직접 누르는 네이티브 표현으로 바꿨다. `accessibilityRole="link"`와 출처 번호·제목 레이블을 제공한다.
- 전체 CommonMark/HTML 렌더러가 아니다. 원본이 지원한 답변 서식 부분집합을 대상으로 한다. 복사 버튼·토큰 애니메이션·이미지/교회 특수 카드는 구현하지 않았다. 특수 카드 토큰은 텍스트로 보존하며 P2 카드 분기를 먼저 적용해야 한다.

### 남은 일과 다음 담당

1. 통합 담당: P2 완료 후 일반 답변에 위 컴포넌트 연결. P2 교회 특수 카드는 P2의 분기로 처리. 기존 출처 카드/NotebookLM/안내/재시도 동작 유지.
2. 조정 담당: 공용 배정표·계획·인계 통합. 전용 테스트는 공용 `npm test`에 자동 포함되지 않으므로 CI 또는 공용 runner에서 `node tests/answer/run.mjs`를 별도로 연결.
3. 통합 담당: 양 플랫폼 실제 기기에서 출처 탭(YouTube 시작 시간 포함), 긴 표 스크롤, 큰 글자·화면 방향·다크 모드, 스크린리더의 본문 속 링크 접근, 텍스트 선택과 링크 터치 간섭 확인.
4. 통합 담당: 채팅에 연결한 상태에서 긴 스트리밍 답변의 스크롤·성능, reset·중지·오류 본문 유지와 출처 복귀 검증. 현재 완료 범위는 독립 렌더러 구현이며 P3 전체 이식 완료가 아니다.
