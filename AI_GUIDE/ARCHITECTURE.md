# 앱 구조와 개발 환경

## 현재 구성

- Expo SDK 57, React Native 0.86, React 19, TypeScript strict.
- SDK 57의 정확한 호환 버전은 `package.json`과 `package-lock.json`에 기록한다. 설치일 기준 npm `latest`로 확인한 안정 계열이다.
- Expo Router를 화면 진입점으로 사용한다. Next.js 코드·서버 컴포넌트를 포함하지 않는다.
- Node 24 권장(`.nvmrc`), npm 단일 lockfile. `npm ci`로 재현한다.
- `ios/`, `android/`는 생성 결과로 취급한다. 네이티브 설정은 우선 app config/config plugin으로 관리한다.

```text
src/
  app/                 Expo Router 경로, 루트 레이아웃
  features/
    welcome/           현재 준비 화면
    chat/types.ts      확인한 서버 요청·응답 타입 (구현 전 계약)
  lib/config/env.ts    공개 API 주소 확인
  theme/               공용 색상
AI_GUIDE/              계획, 결정, 원본 조사, 작업 인계
.github/               CI, PR 양식
```

후속 채팅은 `features/chat` 안에서 UI·상태·도메인 로직을 나눈다. 네트워크·저장·음성 등 I/O는 `lib`의 어댑터로 분리한다. 실제 필요 전에 상태 관리 라이브러리나 모노레포를 추가하지 않는다.

## 로컬 실행

```sh
npm ci
cp .env.example .env.local
npm start
```

현재 준비 화면은 API 환경변수 없이 실행된다. API 이식 시 `.env.local`의 `EXPO_PUBLIC_API_URL`을 명시한다. 설정 변경 후 Metro를 다시 시작한다. 이 값과 모든 `EXPO_PUBLIC_*`는 공개 정보다.

개발 빌드 모듈을 설치했으므로 Metro의 기본 대상은 development build가 될 수 있다. 현재 화면을 Expo Go로 볼 때는 `npx expo start --go`를 사용한다. 해당 SDK를 지원하는 Expo Go 또는 직접 만든 development build가 필요하다.

```sh
npm run ios
npm run android
```

위 명령은 설치된 개발 클라이언트를 연다. 네이티브 클라이언트 자체를 처음 만들 때는 Xcode/Android SDK 환경에서 `npx expo run:ios` 또는 `npx expo run:android`를 사용한다. 생성된 native 폴더는 커밋하지 않는다.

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

`eas.json`은 development(개발 클라이언트), preview(내부 배포), production 프로필을 준비한다. EAS 계정 연결·서명·빌드·제출을 실행한 상태는 아니다. 개발용 임시 ID는 `com.example.ozicai.dev`다. production은 실제 두 앱 ID와 EAS project ID가 없으면 설정 평가에서 실패한다. 값 존재 검사만 하므로 제출 전 실제 소유권·형식·임시값 여부도 확인한다.

이 프로필은 환경별로 서로 다른 앱 ID를 자동 생성하지 않는다. 동시에 개발/운영 앱을 설치해야 하면 P5에서 suffix와 scheme 정책을 확정한다. 아이콘은 Expo 템플릿의 임시 자산이며 라이선스는 `assets/expo-template-LICENSE.txt`에 보존했다.

## 검증 명령

```sh
npm run check
npx expo install --check
npm run doctor
npm run export:check
```

`check`는 타입·ESLint·포맷 검사다. `export:check`는 설정된 iOS/Android용 JS와 자산 번들 검사다. Xcode/Gradle 컴파일, 서명 빌드, 기기 UI/네트워크 동작을 대신하지 않는다. P0에는 채팅 동작이 없으므로 명목상의 채팅 테스트를 만들지 않았다. P1 스트림 parser와 복구 상태가 도입될 때 회귀 fixture를 추가한다.

CI는 PR과 main push에서 설치·check·Expo 버전 호환·양 플랫폼 번들을 검사한다. 키·실서버·스토어 계정 없이 실행하며 앱 배포는 하지 않는다.

참고: [Expo 프로젝트 생성](https://docs.expo.dev/more/create-expo/), [src 경로](https://docs.expo.dev/router/reference/src-directory/), [EAS Build](https://docs.expo.dev/build/introduction/).
