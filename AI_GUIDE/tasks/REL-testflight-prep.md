# REL-testflight-prep — TestFlight 1차 릴리즈 준비

- 상태: 완료(코드·설정). 실제 EAS 빌드·TestFlight 업로드는 미수행
- 담당: Claude Code (사용자 요청)
- 브랜치 / worktree: main / 기본 폴더
- 기준 커밋: `ed14f60`
- 소유 파일: `app.config.ts`, `eas.json`, `assets/`, `src/features/brand/`, ChatScreen·WelcomeScreen 로고 배치, `package.json`·lockfile(expo-splash-screen), 가이드 문서
- 참조: 웹 로고 `hmchurch-fe/public/images/ozic-ring-3d.png`(읽기 전용, 수정 없음)

## 변경

- 로고: `assets/ozic-ring-3d.png`(원본 복사), `icon.png`(1024 RGB, 알파 없음, 다크브라운 `#302016` + 골드 글로우), `adaptive-icon.png`(투명 전경), `splash-icon.png` 생성(Pillow). `RingLogo` 컴포넌트를 ChatScreen 빈 상태 제목 위와 WelcomeScreen에 배치.
- `app.config.ts`: 기본 ID `kr.or.reformedchurch.ozicai`(iOS/Android), `buildNumber: '1'`, `ITSAppUsesNonExemptEncryption=false`, 사진 보관함 문구(실제 사용 권한만; 카메라·마이크 미사용으로 expo-image-picker 플러그인에서 끔), splash·adaptive icon. 프로덕션 가드는 유지(`OZIC_EAS_PROJECT_ID` 필수).
- `eas.json`: production env에 `OZIC_APP_VARIANT`, `OZIC_IOS_BUNDLE_IDENTIFIER`, `OZIC_ANDROID_PACKAGE` 추가, `submit.production.ios` 빈 자리(자격증명 없음).
- 의존성: `expo-splash-screen ~57.0.12` 추가(`npx expo install`). lockfile에 전이 의존성 갱신이 함께 반영됨.

## 검증 결과

| 명령                             | 결과                                                                        |
| -------------------------------- | --------------------------------------------------------------------------- |
| `npm test`                       | 통과(23 + 18). 채팅 통합 테스트에 RingLogo mock 추가                        |
| `npx tsc --noEmit`               | 통과                                                                        |
| `npm run lint`                   | 통과                                                                        |
| `npx expo export --platform ios` | 통과(iOS 번들 2.5MB)                                                        |
| `npx expo-doctor`                | 21개 중 20개 통과. 실패 1: Expo 패치 버전 불일치(기존 문제, 이번 변경 무관) |
| `npm run format:check`           | `src/features/chat/session.ts` 경고(이번에 수정하지 않은 기존 파일)         |

실기기·시뮬레이터 화면 확인, 서명 빌드, TestFlight 업로드는 하지 않았다.

## 알려진 제한

- 원본 PNG가 256px이고 링이 프레임 좌우에서 잘려 있어 아이콘에서 좌우가 평평하게 보이고 확대 시 흐림. 고해상도·여백 있는 원본(또는 glb 렌더)을 받으면 `assets/ozic-ring-3d.png`와 생성 이미지를 교체.
- 스플래시는 다크/라이트 모두 다크브라운 배경.
