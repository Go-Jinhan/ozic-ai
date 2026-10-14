# 앱 구조와 개발 환경

## 현재 구성

이 저장소에는 Expo RN 앱만 둔다. 기존 hmchurch 웹과 앱은 기존 NestJS API·AI 검색/답변·DB를 공유한다(D-011). 서버 구현, 데이터베이스, 서버 비밀은 이 저장소로 복제하지 않는다.

- Expo SDK 57, React Native 0.86, React 19, TypeScript strict, Expo Router.
- 정확한 호환 버전은 `package.json`과 `package-lock.json`에 기록한다. 이번 구조 변경에서 기존 잠금 버전을 유지한다.
- Node 24(`.nvmrc`), npm 단일 앱·단일 lockfile. 설치·Expo/EAS 명령은 루트에서 실행한다.
- 생성되는 `ios/`, `android/`는 커밋하지 않는다. 네이티브 설정은 우선 app config/config plugin으로 관리한다.

```text
src/
  app/               Expo Router 경로·루트 레이아웃
  features/chat/     질문 UI·스트림 계약/전송·메모리 대화·출처
  lib/http/          NDJSON 스트림 소비·취소
  lib/config/env.ts  공개 API 주소 확인
  theme/             앱 색상
assets/              앱 자산
app.config.ts        Expo 앱 설정
eas.json             EAS 빌드 프로필
.env.example         앱 공개 설정 예제
AI_GUIDE/            공용 계획·결정·원본 조사·인계
.github/             CI·PR 양식
package.json         단일 Expo 앱
package-lock.json    의존성 잠금 파일
```

채팅은 `src/features/chat`에서 UI·상태·계약·전송을 나눈다. `session.ts`는 UI와 독립적인 메모리 상태 및 요청 소유권을 관리한다. `stream.ts`는 fetch를 주입받고 `useChat.ts`가 expo/fetch와 AppState를 연결한다. 범용 NDJSON I/O는 `src/lib/http`에 둔다. 서버 모듈을 import하지 않는다. 검증 범위는 [P1-streaming](tasks/P1-streaming.md)에 기록한다.

## 로컬 실행

```sh
npm ci
cp .env.example .env.local
npm run start:go
```

질문창은 API 환경변수 없이도 표시되지만 실제 전송에는 `.env.local`의 `EXPO_PUBLIC_API_URL`이 필요하다. 설정 후 Metro를 다시 시작한다. 이 값과 모든 `EXPO_PUBLIC_*`는 공개 정보다.

현재 화면은 해당 SDK를 지원하는 Expo Go로 실행할 수 있다. 개발 클라이언트 모듈을 설치했으므로 `npm start`는 development build를 대상으로 할 수 있다. `npm run ios` / `npm run android`는 설치된 클라이언트를 연다. 최초 네이티브 클라이언트는 Xcode/Android SDK 환경에서 루트의 `npx expo run:ios` / `npx expo run:android`로 생성한다.

Expo 의존성 추가는 루트에서 `npx expo install <패키지>`로 진행한다. EAS 명령도 루트에서 실행한다. 개별 폴더에 package/lockfile을 추가하지 않는다.

서버 연결 주의:

- 실제 기기의 `localhost`는 개발 머신을 가리키지 않는다. Android 에뮬레이터의 호스트 주소는 보통 `10.0.2.2`이며, 실제 기기에는 LAN 주소 또는 HTTPS 테스트 주소가 필요하다.
- 운영·preview 빌드는 HTTPS API를 사용한다. 개발 HTTP 예외는 개발 설정으로 한정한다.
- 원본 서버 기본 포트는 8282다. 실제 배포 주소·커밋·로깅 설정은 P1 연동 전에 확인한다.
- 서버의 질문·답변 Discord 전송 가능성을 고려해 자동 검사에는 mock/fixture를 사용한다.

## 환경·빌드 프로필

| 항목                         | 역할                                   |
| ---------------------------- | -------------------------------------- |
| `EXPO_PUBLIC_API_URL`        | 명시적인 기존 API base URL, 비밀 아님  |
| `OZIC_IOS_BUNDLE_IDENTIFIER` | 최종 iOS 식별자, 미확정                |
| `OZIC_ANDROID_PACKAGE`       | 최종 Android 식별자, 미확정            |
| `OZIC_EAS_PROJECT_ID`        | 사용자 소유 Expo 프로젝트 연결 후 입력 |
| `OZIC_APP_VARIANT`           | development/preview/production 설정    |

`eas.json`은 development(개발 클라이언트), preview(내부 배포), production 프로필 초안이다. EAS 계정 연결·서명·빌드·제출은 아직 수행하지 않았다. 개발용 임시 ID는 `com.example.ozicai.dev`다. production은 두 앱 ID와 EAS project ID가 없으면 설정 평가에서 실패한다. 값 존재 검사이므로 실제 소유권·형식·임시값 여부는 출시 전에 확인한다.

프로필별 앱 ID를 자동 생성하지 않는다. 개발/운영 앱을 동시에 설치하려면 P5에서 suffix와 scheme을 확정한다. 임시 아이콘은 Expo 템플릿 자산이며 라이선스는 `assets/expo-template-LICENSE.txt`에 보존했다.

## 앱과 기존 서버의 책임

| 앱에서 구현                             | 기존 서버에서 확인하거나 별도 작업할 내용      |
| --------------------------------------- | ---------------------------------------------- |
| NDJSON 소비·취소·상태·출처 UI           | 스트림 계약·실제 배포 버전·프록시 버퍼링       |
| 기기 내 대화 보관·삭제                  | 여러 기기 동기화·서버 보관은 필요 시 별도 설계 |
| 로그인 도입 시 콜백·보안 저장·만료 처리 | 모바일 인증 교환·세션 폐기·계정 삭제 계약      |
| 앱 내 답변 신고·처리 상태 안내          | 신고 접수 API·처리 담당·보관/삭제 정책         |
| 요청 중복 방지·한도 안내                | 사용자별 한도·동시성·비용 관측·웹 트래픽 보호  |
| 개인정보·AI 공유 안내                   | 실제 AI 제공자·Discord 로깅·보관 기간 확인     |

앱의 버튼 제한만으로 서버 사용량 제한이 구현됐다고 보지 않는다. 새 서버 의존성을 발견하면 기존 프로젝트의 별도 작업으로 기록한다.

## 검증

`npm run check`, `npm run deps:check`, `npm run doctor`, `npm run export:check`를 사용한다. check는 타입·린트·포맷, export는 iOS/Android JS·자산 번들을 확인한다. Xcode/Gradle 컴파일·서명·실제 기기 동작을 대신하지 않는다.

CI는 PR과 main push에서 설치·check·Expo 호환·양 플랫폼 번들을 검사한다. 실서버·비밀·스토어 계정 없이 실행하고 앱을 배포하지 않는다. P1 parser와 상태 전이가 도입될 때 의미 있는 회귀 fixture를 추가한다.

참고: [Expo 프로젝트 생성](https://docs.expo.dev/more/create-expo/), [src 경로](https://docs.expo.dev/router/reference/src-directory/), [EAS Build](https://docs.expo.dev/build/introduction/).
