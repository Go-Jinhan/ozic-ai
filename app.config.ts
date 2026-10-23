import type { ExpoConfig } from 'expo/config';

const isProduction = process.env.OZIC_APP_VARIANT === 'production';
const bundleIdentifier = process.env.OZIC_IOS_BUNDLE_IDENTIFIER?.trim();
const androidPackage = process.env.OZIC_ANDROID_PACKAGE?.trim();
const projectId = process.env.OZIC_EAS_PROJECT_ID?.trim();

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
  userInterfaceStyle: 'automatic',
  icon: './assets/icon.png',
  ios: {
    supportsTablet: false,
    bundleIdentifier: bundleIdentifier || 'com.example.ozicai.dev',
  },
  android: {
    package: androidPackage || 'com.example.ozicai.dev',
    predictiveBackGestureEnabled: true,
  },
  plugins: ['expo-router', 'expo-font'],
  ...(projectId ? { extra: { eas: { projectId } } } : {}),
};

export default config;
