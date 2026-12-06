import type { ExpoConfig } from 'expo/config';

const isProduction = process.env.OZIC_APP_VARIANT === 'production';
const DEFAULT_APP_ID = 'kr.or.reformedchurch.ozicai';
const bundleIdentifier =
  process.env.OZIC_IOS_BUNDLE_IDENTIFIER?.trim() || DEFAULT_APP_ID;
const androidPackage =
  process.env.OZIC_ANDROID_PACKAGE?.trim() || DEFAULT_APP_ID;
const projectId =
  process.env.OZIC_EAS_PROJECT_ID?.trim() ||
  '2450b8a8-3532-44d1-a2c8-bc8a655f1c96';

if (isProduction && (!bundleIdentifier || !androidPackage || !projectId)) {
  throw new Error(
    'Production requires confirmed OZIC_IOS_BUNDLE_IDENTIFIER, OZIC_ANDROID_PACKAGE, and OZIC_EAS_PROJECT_ID.',
  );
}

const config: ExpoConfig = {
  name: '오직 AI',
  slug: 'ozic-ai',
  version: '0.1.0',
  scheme: 'ozic-ai',
  platforms: ['ios', 'android', 'web'],
  orientation: 'portrait',
  userInterfaceStyle: 'dark',
  icon: './assets/icon.png',
  ios: {
    supportsTablet: false,
    bundleIdentifier,
    buildNumber: '1',
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
      NSPhotoLibraryUsageDescription:
        '질문에 첨부할 사진을 선택하기 위해 사진 보관함에 접근합니다.',
    },
  },
  android: {
    package: androidPackage,
    predictiveBackGestureEnabled: true,
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      backgroundColor: '#302016',
    },
  },
  plugins: [
    './plugins/withLocalHistoryBackup.cjs',
    'expo-router',
    'expo-font',
    [
      'expo-splash-screen',
      {
        image: './assets/ozic-answer-ring.png',
        imageWidth: 138,
        resizeMode: 'contain',
        backgroundColor: '#432D20',
      },
    ],
    [
      'expo-image-picker',
      {
        photosPermission:
          '질문에 첨부할 사진을 선택하기 위해 사진 보관함에 접근합니다.',
        cameraPermission: false,
        microphonePermission: false,
      },
    ],
  ],
  ...(projectId ? { extra: { eas: { projectId } } } : {}),
};

export default config;
