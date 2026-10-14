# P1-streaming — 질문·실시간 답변·출처의 첫 네이티브 검증

- 상태: 대기 (계획만 작성, 구현·기기 검증 미수행)
- 담당 / 브랜치 / worktree / 기준 커밋: 착수 시 조정 담당이 배정
- 관련 결정: D-003, D-005, D-011
- 선행 작업: P0-rn-only 통합, 현재 원본 API 계약 재확인
- 예상 소유 범위: `src/features/chat/`, `src/lib/http/`, 이 작업 문서
- 공용 협의 범위: `src/app/index.tsx`, API 타입, package/lockfile, 테스트·CI 설정은 조정 담당이 단일 담당자에게 배정

## 목표

작은 네이티브 화면에서 질문 → POST /ozic/chat의 NDJSON 답변 → 출처 열기를 Android와 iPhone에서 검증한다. 공개 채팅에 로그인은 선행 조건이 아니다. 전체 웹 UI·저장·음성·인증 구현은 후속 단계로 둔다.

## 착수 시 확인

- 원본 최신 커밋과 [SOURCE_MAP](../SOURCE_MAP.md)의 차이, 실제 서버 URL·배포 버전·프록시 설정.
- 실서버 요청은 Discord 등에 원문을 전송할 수 있다. 테스트 데이터·환경·외부 전송 범위를 확인하기 전에는 mock/local fixture만 사용한다.
- 실제 기기·OS·Expo Go 또는 development build 버전과 사용 가능한 검증 환경.
- 저장 정책이 확정되지 않았다면 메모리 상태만 사용한다. 장기 저장·자동 재시도·기기 간 동기화를 암묵적으로 도입하지 않는다.

## 구현 순서

1. 개인정보 없는 대표 질문·웹 모바일 상태·출처 링크 fixture를 정한다.
2. `expo/fetch` 기반 전송 어댑터와 순수 NDJSON parser를 분리한다. 요청 메시지 role·history·길이 제한·세션 헤더를 원본과 맞춘다.
3. 이벤트를 런타임 검증하고 sources/delta/reset/notebook/done/error를 소비한다. legacy notebook.id와 선택적 ids를 처리한다.
4. 답변 상태를 `streaming / completed / interrupted / cancelled / error`로 구분한다. 정상 done만 completed로 전이하고, EOF·네트워크 단절은 interrupted, 사용자 중지는 cancelled로 기록한다.
5. 요청별 generation guard와 AbortController를 둬 새 대화 이후 늦은 이벤트가 새 상태를 덮지 못하게 한다. unmount와 AppState 변화 시 정리 정책을 명시한다.
6. 입력·전송·중단·부분 답변·오류 안내·출처 열기의 최소 화면을 연결한다. 출처 URL을 검증하고 원본의 시각·쿼리·fragment를 보존한다.
7. 자동 검사 후 실제 iPhone/Android에서 첫 delta·사용자 중단·출처 복귀와 아래 생명주기 사례를 확인한다.

백그라운드에서 계속 실행된다고 가정하지 않는다. P1 기본 검증 정책은 active 이탈 시 진행 요청을 정리하고 부분 답변을 interrupted로 남기는 방향이다. 잠금/강제 종료에서는 이벤트 전달도 보장되지 않으므로 이후 저장 계층은 복구된 streaming 상태를 interrupted로 변환해야 한다. 정책 변경 시 이유와 결과를 먼저 기록한다.

## 자동 검증

- 한글·이모지의 UTF-8 바이트 분할, 한 JSON의 여러 chunk, 한 chunk의 여러 JSON, CRLF, 마지막 개행 없음.
- 잘못된 JSON·알 수 없는 이벤트·누락 필드·콜백 오류의 구분.
- sources·연속 delta·reset 이후 본문과 큐 초기화·구버전 notebook.
- 정상 done, 서버 error, done 없는 EOF, 네트워크 예외, AbortSignal 취소.
- 중단/새 질문 후 이전 요청의 늦은 delta/finally가 새 요청에 영향 없음.
- 실제 전송/수신 또는 테스트 중 사용자 원문·키를 로그에 남기지 않음.
- `npm run check`, 새 parser/상태 테스트, `npm run export:check`. 자동 CI는 실서버를 호출하지 않는다.

## 실제 기기 수용 기준

| 시나리오                        | 기대 결과                                   | iPhone 근거 | Android 근거 |
| ------------------------------- | ------------------------------------------- | ----------- | ------------ |
| 질문·후속 질문·첫 delta         | 문맥 전달·점진 표시·중복 전송 방지          | 미검증      | 미검증       |
| 생성 중 사용자 중지             | 부분 본문 보존·cancelled·늦은 갱신 없음     | 미검증      | 미검증       |
| 생성 중 화면 잠금/앱 전환       | 정리 정책 적용·복귀 후 완료로 오인하지 않음 | 미검증      | 미검증       |
| 느린 통신·연결 단절·오프라인    | interrupted/error 안내·자동 중복 요청 없음  | 미검증      | 미검증       |
| reset·서버 오류·한도 응답       | 상태·본문·재시도 안내 정확                  | 미검증      | 미검증       |
| 출처 열기·앱 복귀               | 올바른 링크·대화 상태 유지                  | 미검증      | 미검증       |
| 키보드·큰 글자·긴 본문·뒤로가기 | 입력창 가림·강제 스크롤·상태 소실 없음      | 미검증      | 미검증       |

근거에는 기기·OS·앱 빌드·서버 버전·검사 날짜·결과를 적는다. 가능한 항목만 수행한 뒤 나머지를 통과로 표시하지 않는다. 양 플랫폼 실제 검증 전 P1 전체 완료로 처리하지 않는다.

## 인계

완료 시 parser/상태 계약과 실제 기기 결과, 미해결 서버 의존성, P2 데이터·P3 저장에 넘길 사항을 기록한다. 모델 문장 일치 대신 요청·분기·출처·표시 동작을 비교한다.

참고: [Expo SDK 57 fetch](https://docs.expo.dev/versions/v57.0.0/sdk/expo/).
