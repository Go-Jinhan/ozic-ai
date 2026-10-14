# 프론트엔드·백엔드 구조와 개발 환경

## 현재 구성

- Expo SDK 57, React Native 0.86, React 19, TypeScript strict.
- SDK 57의 정확한 호환 버전은 `package.json`과 `package-lock.json`에 기록한다. 설치일 기준 npm `latest`로 확인한 안정 계열이다.
- Expo Router를 화면 진입점으로 사용한다. Next.js 코드·서버 컴포넌트를 포함하지 않는다.
- Node 24 권장(`.nvmrc`), npm workspaces와 루트 단일 lockfile. 루트 `npm ci`로 두 workspace를 설치한다.
- `frontend/ios/`, `frontend/android/`는 생성 결과로 취급한다. 네이티브 설정은 우선 app config/config plugin으로 관리한다.

```text
frontend/
  src/
    app/               Expo Router 경로·루트 레이아웃
    features/          welcome 준비 화면·chat/types.ts API 계약
    lib/config/env.ts  공개 API 주소 확인
    theme/             앱 색상
  app.config.ts        Expo 앱 설정
  eas.json             EAS 빌드 프로필
  .env.example         앱 공개 설정 예제
  assets/              앱 자산
  package.json         @ozic-ai/frontend
backend/
  README.md            서버 역할·이식 순서·미결 사항
  package.json         @ozic-ai/backend (현재 구현·실행 스크립트 없음)
AI_GUIDE/              공용 계획·결정·원본 조사·인계
.github/               CI·PR 양식
package.json           공용 명령·workspaces
package-lock.json      전체 workspace의 단일 lockfile
```

후속 앱 채팅은 `frontend/src/features/chat` 안에서 UI·상태·도메인 로직을 나눈다. 네트워크·저장·음성 등 I/O는 `frontend/src/lib`의 어댑터로 분리한다. 사용자 요청으로 앱과 서버를 함께 관리하는 구조를 도입했다. 추가 빌드 도구나 공용 패키지는 실제 필요할 때만 추가한다.

`backend/`는 npm workspace 위치를 준비한 상태다. 실행 가능한 서버는 아직 없다. 기존 서버 유지 또는 독립 서버 운영은 [결정 기록](DECISIONS.md)에 따라 별도 확정한다. 앱에서 서버 모듈을 직접 import하지 않는다.

## 로컬 실행

```sh
npm ci
cp frontend/.env.example frontend/.env.local
npm start
```

위 명령은 저장소 루트에서 실행한다. 현재 준비 화면은 API 환경변수 없이 실행된다. API 이식 시 `frontend/.env.local`의 `EXPO_PUBLIC_API_URL`을 명시한다. 설정 변경 후 Metro를 다시 시작한다. 이 값과 모든 `EXPO_PUBLIC_*`는 공개 정보다.

개발 빌드 모듈을 설치했으므로 Metro의 기본 대상은 development build가 될 수 있다. 현재 화면을 Expo Go로 볼 때는 루트 `npm run start:go`를 사용한다. 해당 SDK를 지원하는 Expo Go 또는 직접 만든 development build가 필요하다.

```sh
npm run ios
npm run android
```

위 명령은 설치된 개발 클라이언트를 연다. 네이티브 클라이언트 자체를 처음 만들 때는 **frontend 디렉터리에서** Xcode/Android SDK 환경으로 `npx expo run:ios` 또는 `npx expo run:android`를 사용한다. 생성된 native 폴더는 커밋하지 않는다.

Expo 의존성 추가·Expo CLI 직접 실행·EAS 명령은 frontend에서 수행한다. 루트에는 Expo 앱 설정이 없다. 앱 의존성은 `frontend/package.json`, 공용 도구는 루트 `package.json`에 선언하며 lockfile은 항상 루트 하나다. 앱 환경변수는 `frontend/.env.local`에 두고 서버 비밀을 섞지 않는다.

개발 서버 연결 주의:

- iOS 시뮬레이터의 `localhost`와 실제 기기의 `localhost`는 다르다.
- Android 에뮬레이터에서 호스트 서버는 보통 `10.0.2.2`; 실제 기기는 개발 머신의 LAN 주소나 HTTPS 테스트 주소를 사용한다.
- 운영·preview 빌드는 HTTPS API를 사용한다. 개발 HTTP 예외가 필요한 경우 별도 개발 설정으로 한정하고 운영 보안 설정을 전체 해제하지 않는다.
- 원본 서버는 8282 포트를 기본 사용한다. 서버 실행/변경은 앱 초기 설정과 별도다.

## 환경·빌드 프로필

| 항목                         | 역할                                                |
| ---------------------------- | --------------------------------------------------- |
| `EXPO_PUBLIC_API_URL`        | 명시적인 API base URL, 비밀 아님                    |
| `OZIC_IOS_BUNDLE_IDENTIFIER` | 최종 iOS 앱 식별자, 현재 미확정                     |
| `OZIC_ANDROID_PACKAGE`       | 최종 Android 앱 식별자, 현재 미확정                 |
| `OZIC_EAS_PROJECT_ID`        | 사용자 소유 Expo 프로젝트 연결 후 입력              |
| `OZIC_APP_VARIANT`           | EAS profile에서 development/preview/production 설정 |

`frontend/eas.json`은 development(개발 클라이언트), preview(내부 배포), production 프로필을 준비한다. EAS 계정 연결·서명·빌드·제출을 실행한 상태는 아니다. 개발용 임시 ID는 `com.example.ozicai.dev`다. production은 실제 두 앱 ID와 EAS project ID가 없으면 설정 평가에서 실패한다. 값 존재 검사만 하므로 제출 전 실제 소유권·형식·임시값 여부도 확인한다.

이 프로필은 환경별로 서로 다른 앱 ID를 자동 생성하지 않는다. 동시에 개발/운영 앱을 설치해야 하면 P5에서 suffix와 scheme 정책을 확정한다. 아이콘은 Expo 템플릿의 임시 자산이며 라이선스는 `frontend/assets/expo-template-LICENSE.txt`에 보존했다.

## 검증 명령

```sh
npm run check
npm run deps:check
npm run doctor
npm run export:check
```

`check`는 타입·ESLint·포맷 검사다. `export:check`는 설정된 iOS/Android용 JS와 자산 번들 검사다. Xcode/Gradle 컴파일, 서명 빌드, 기기 UI/네트워크 동작을 대신하지 않는다. P0에는 채팅 동작이 없으므로 명목상의 채팅 테스트를 만들지 않았다. P1 스트림 parser와 복구 상태가 도입될 때 회귀 fixture를 추가한다.

현재 루트 check는 프론트엔드 코드와 공용 문서를 검사한다. 서버 구현 후 백엔드 검사 스크립트와 CI를 별도 추가한다.

CI는 PR과 main push에서 설치·check·Expo 버전 호환·양 플랫폼 번들을 검사한다. 키·실서버·스토어 계정 없이 실행하며 앱 배포는 하지 않는다.

참고: [Expo monorepo](https://docs.expo.dev/guides/monorepos/), [EAS monorepo](https://docs.expo.dev/build-reference/build-with-monorepos/), [Expo 프로젝트 생성](https://docs.expo.dev/more/create-expo/), [src 경로](https://docs.expo.dev/router/reference/src-directory/), [EAS Build](https://docs.expo.dev/build/introduction/).
