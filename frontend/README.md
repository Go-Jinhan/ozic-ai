# Frontend — 오직 AI 모바일 앱

Expo/React Native 앱의 소스와 앱별 설정을 이 폴더에서 관리한다. 공통 작업 지침은 [루트 AGENTS.md](../AGENTS.md)와 [AI_GUIDE](../AI_GUIDE/README.md)를 따른다.

설치는 **저장소 루트에서 `npm ci`**로 한다. 이 폴더에 별도 lockfile을 만들지 않는다.

저장소 루트에서:

```sh
cp frontend/.env.example frontend/.env.local
npm run start:go
npm run check
npm run export:check
```

이 폴더 안에서는 `npm start`, `npm run ios`, `npm run android` 등 앱 스크립트를 직접 실행할 수 있다. 네이티브 클라이언트 생성 시에는 이 폴더에서 `npx expo run:ios` / `npx expo run:android`를 실행한다.

Expo 의존성 추가는 이 폴더에서 `npx expo install <패키지>`로 진행한다. 루트 `package-lock.json`까지 함께 검토한다. EAS 명령도 이 폴더에서 실행한다. 앱의 `app.config.ts`, `eas.json`, `.env.local`, `assets/`는 모두 이 폴더 기준이다.

현재는 준비 화면과 API 타입만 있으며 채팅 연결은 후속 단계다. 백엔드 운영 방식은 [결정 기록](../AI_GUIDE/DECISIONS.md)을 확인한다.
