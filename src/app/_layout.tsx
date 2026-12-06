import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { installErrorReporting } from '@/lib/errors/installErrorReporting';
import { colors } from '@/theme/colors';

installErrorReporting();

export default function RootLayout() {
  // 기본 테마를 항상 다크 테마(#2A1B12 기반 코코아 다크)로 고정
  const palette = colors.dark;

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: palette.background },
        }}
      />
    </SafeAreaProvider>
  );
}
