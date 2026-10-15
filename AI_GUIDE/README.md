# 오직 AI — AI 에이전트 가이드

사용자의 목표는 이미 잘 동작하는 한마음개혁교회 오직 AI 웹·모바일 기능을 React Native 앱으로 옮겨 Google Play와 App Store에 출시하는 것이다. 기존 NestJS API·DB를 재사용하며 이 저장소는 Expo RN 앱만 관리한다. P1 질문·스트리밍·출처 화면은 사용자가 Expo Go에서 정상 동작을 보고했고, P2 연령 모드·추천 질문·교회 안내와 P3 마크다운 답변·본문 출처 링크를 main·기존 Expo Go에 반영했다. 상세 양 플랫폼 기기 검증은 남아 있다. 전체 웹 기능 이식 완료를 의미하지 않는다.

2026-10-16: 사용자의 다음 세션 요청에 따라 현황과 [대화 복구·백그라운드 답변·완료 알림 계획](tasks/P3-background-recovery.md)을 저장했다(D-015). 이 기능들은 아직 미구현이다. 다음 구현은 인계의 시작 순서에 따른다.

## 읽는 순서

| 문서                                                      | 역할                                   |
| --------------------------------------------------------- | -------------------------------------- |
| [../AGENTS.md](../AGENTS.md)                              | 모든 에이전트의 공통 규칙              |
| [PLAN.md](PLAN.md)                                        | 단계별 계획과 현재 진척                |
| [HANDOFF.md](HANDOFF.md)                                  | 현재 상태, 검증, 다음 행동             |
| [DECISIONS.md](DECISIONS.md)                              | 확정·제안·미결 사항                    |
| [COLLABORATION.md](COLLABORATION.md)                      | 작업 소유권·브랜치·충돌 처리           |
| [P3-background-recovery](tasks/P3-background-recovery.md) | 다음 작업의 순서·서버 의존성·검증 기준 |
| [SOURCE_MAP.md](SOURCE_MAP.md)                            | 실제 원본 코드와 기능·API 분석         |
| [MIGRATION.md](MIGRATION.md)                              | 네이티브 이식 주의사항·동등성 검증     |
| [ARCHITECTURE.md](ARCHITECTURE.md)                        | 앱 구조·환경·개발 실행                 |
| [RELEASE.md](RELEASE.md)                                  | 출시 전에 확정·검증할 항목             |
| [tasks/TEMPLATE.md](tasks/TEMPLATE.md)                    | 구현 전 작성하는 작업 계획 양식        |

## 상태의 의미

- **완료**: 문서에 실제 검증 근거가 있다.
- **진행 중**: 담당자와 범위가 등록되어 있다.
- **대기**: 아직 착수하지 않았다.
- **결정 필요**: 사용자의 제품·운영 선택이 필요하다. 무관한 작업은 계속한다.

계획 변경 시 기존 내용을 조용히 덮어쓰지 말고 변경 이력과 영향받는 작업을 남긴다. 실서버 배포 버전, UI 동등성, 실제 기기 동작은 코드 조사만으로 확인했다고 쓰지 않는다.
